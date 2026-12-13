"""End-to-end FastAPI endpoint tests for VeriBrief with mocked LLM extractor."""

from fastapi.testclient import TestClient
import pytest

from app.main import _rate_limit_buckets, app
from app.schemas import AnalyzeResponse, AuditItem, ClientQuestion
from app.services.llm_extractor import LLMExtractionResult, LLMExtractorError

client = TestClient(app)


@pytest.fixture(autouse=True)
def clear_rate_limit_buckets() -> None:
    """Reset in-memory rate-limit state before each test."""
    _rate_limit_buckets.clear()


def test_health_endpoint() -> None:
    """GET /health and GET /api/health return expected service metadata."""
    for path in ("/health", "/api/health"):
        response = client.get(path)
        assert response.status_code == 200
        assert response.json() == {"status": "ok", "service": "veribrief"}


def test_analyze_end_to_end_with_mocked_extractor(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """POST /api/analyze verifies quotes, blocks hallucinations, and enforces [To be confirmed]."""
    raw_request = "Build a modern website for our bakery with a contact form by June 1."

    def fake_extractor(raw_request: str, project_type: str = "general") -> LLMExtractionResult:
        return LLMExtractionResult(
            audit_items=[
                AuditItem(
                    id="llm-1",
                    pillar="deliverables",
                    status="confirmed",
                    title="Bakery website",
                    detail="Client requested a website for their bakery.",
                    verbatim_quote="website for our bakery",
                ),
                AuditItem(
                    id="llm-2",
                    pillar="features",
                    status="confirmed",
                    title="Contact form",
                    detail="Client requested a contact form.",
                    verbatim_quote="contact form",
                ),
                AuditItem(
                    id="llm-3",
                    pillar="constraints",
                    status="confirmed",
                    title="Invented budget",
                    detail="Budget is $3000.",
                    verbatim_quote="budget is $3000",
                ),
            ],
            client_questions=[
                ClientQuestion(
                    id="q-1",
                    priority="clarifier",
                    pillar="definition_of_done",
                    question="Can you share 2-3 reference websites you like?",
                    why_it_matters="Defines what 'modern' looks like.",
                ),
                ClientQuestion(
                    id="q-2",
                    priority="blocker",
                    pillar="content_assets",
                    question="Will you supply the bakery photos and written copy?",
                    why_it_matters="Content readiness blocks final build.",
                ),
            ],
        )

    monkeypatch.setattr("app.main.extract_audit_and_questions", fake_extractor)

    response = client.post(
        "/api/analyze",
        json={"raw_request": raw_request, "project_type": "website"},
    )
    assert response.status_code == 200

    parsed = AnalyzeResponse.model_validate(response.json())
    assert parsed.raw_request == raw_request
    assert parsed.project_type == "website"
    assert parsed.verification_stats["quotes_verified"] == 2
    assert parsed.verification_stats["hallucinations_blocked"] == 1
    assert parsed.verification_stats["regex_flags_added"] == 1

    brief_by_pillar = {field.pillar: field for field in parsed.brief_fields}
    assert brief_by_pillar["deliverables"].value == "website for our bakery"
    assert brief_by_pillar["features"].value == "contact form"
    for unconfirmed_pillar in (
        "content_assets",
        "timeline",
        "constraints",
        "responsibilities",
        "definition_of_done",
    ):
        assert brief_by_pillar[unconfirmed_pillar].value == "[To be confirmed]"
        assert brief_by_pillar[unconfirmed_pillar].status == "missing"

    assert len(parsed.deliverables_checklist) == 2
    assert parsed.client_questions[0].priority == "blocker"
    assert 4 <= len(parsed.client_questions) <= 7
    assert parsed.readiness.total_pillars == 7
    assert parsed.readiness.confirmed_pillars == 2
    assert parsed.readiness.risk_level == "high"


def test_analyze_rejects_empty_and_oversized_input() -> None:
    """POST /api/analyze returns 422 on empty, blank, short, or >5000 char inputs."""
    empty_resp = client.post("/api/analyze", json={"raw_request": ""})
    assert empty_resp.status_code == 422

    blank_resp = client.post("/api/analyze", json={"raw_request": " " * 20})
    assert blank_resp.status_code == 422

    short_resp = client.post("/api/analyze", json={"raw_request": "Too short"})
    assert short_resp.status_code == 422

    oversized_resp = client.post("/api/analyze", json={"raw_request": "a" * 5001})
    assert oversized_resp.status_code == 422


def test_analyze_propagates_llm_configuration_error(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Missing GEMINI_API_KEY surfaces clear HTTP 503 error instead of fake data."""

    def fake_missing_key(raw_request: str, project_type: str = "general") -> LLMExtractionResult:
        raise LLMExtractorError(
            "GEMINI_API_KEY is not configured on the server.",
            status_code=503,
        )

    monkeypatch.setattr("app.main.extract_audit_and_questions", fake_missing_key)

    response = client.post(
        "/api/analyze",
        json={"raw_request": "Build a simple portfolio website by next month."},
    )
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_analyze_rate_limit_enforced(monkeypatch: pytest.MonkeyPatch) -> None:
    """Exceeding 20 requests per minute from one IP returns HTTP 429."""

    def fake_extractor(raw_request: str, project_type: str = "general") -> LLMExtractionResult:
        return LLMExtractionResult(audit_items=[], client_questions=[])

    monkeypatch.setattr("app.main.extract_audit_and_questions", fake_extractor)

    payload = {"raw_request": "Build a website for our studio."}
    for _ in range(20):
        resp = client.post("/api/analyze", json=payload)
        assert resp.status_code == 200

    blocked = client.post("/api/analyze", json=payload)
    assert blocked.status_code == 429


def test_real_extractor_raises_when_api_key_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Calling extract_audit_and_questions without GEMINI_API_KEY raises 503 LLMExtractorError."""
    from app.services.llm_extractor import extract_audit_and_questions

    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with pytest.raises(LLMExtractorError) as exc_info:
        extract_audit_and_questions("Build a simple portfolio website.", "website")

    assert exc_info.value.status_code == 503
    assert "GEMINI_API_KEY" in exc_info.value.message
