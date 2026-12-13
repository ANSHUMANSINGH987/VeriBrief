"""VeriBrief FastAPI application entry point."""

import os
import threading
import time
from collections import defaultdict, deque

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import AnalyzeRequest, AnalyzeResponse
from app.services.brief_builder import (
    build_brief_fields,
    build_deliverables_checklist,
    build_out_of_scope_guard,
    build_readiness_score,
    prioritize_client_questions,
)
from app.services.llm_extractor import LLMExtractorError, extract_audit_and_questions
from app.services.quote_verifier import verify_and_ground_items

load_dotenv()

raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

RATE_LIMIT_REQUESTS = 20
RATE_LIMIT_WINDOW_SECONDS = 60.0
_rate_limit_buckets: dict[str, deque[float]] = defaultdict(deque)
_rate_limit_lock = threading.Lock()

app = FastAPI(title="VeriBrief API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _enforce_rate_limit(client_ip: str) -> None:
    """Enforce lightweight in-memory per-IP rate limiting."""
    now = time.monotonic()
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    with _rate_limit_lock:
        bucket = _rate_limit_buckets[client_ip]
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= RATE_LIMIT_REQUESTS:
            raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded. Maximum 20 requests per minute.",
            )
        bucket.append(now)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "ok", "service": "veribrief"}


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze_brief(payload: AnalyzeRequest, request: Request) -> AnalyzeResponse:
    """Statelessly analyze a client request with deterministic quote verification."""
    client_ip = request.client.host if request.client else "unknown"
    _enforce_rate_limit(client_ip)

    try:
        extraction = extract_audit_and_questions(
            raw_request=payload.raw_request,
            project_type=payload.project_type,
        )
    except LLMExtractorError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    verified_items, verification_stats = verify_and_ground_items(
        raw_request=payload.raw_request,
        items=extraction.audit_items,
    )

    readiness = build_readiness_score(verified_items)
    brief_fields = build_brief_fields(verified_items)
    deliverables_checklist = build_deliverables_checklist(verified_items)
    out_of_scope_guard = build_out_of_scope_guard(verified_items)
    client_questions = prioritize_client_questions(
        extraction.client_questions,
        verified_items,
    )

    return AnalyzeResponse(
        raw_request=payload.raw_request,
        project_type=payload.project_type,
        readiness=readiness,
        audit_items=verified_items,
        brief_fields=brief_fields,
        deliverables_checklist=deliverables_checklist,
        out_of_scope_guard=out_of_scope_guard,
        client_questions=client_questions,
        verification_stats=verification_stats,
    )
