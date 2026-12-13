"""Strict Pydantic schemas for VeriBrief analysis requests and responses."""

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

ProjectType = Literal["general", "website", "app", "design"]
AuditStatus = Literal["confirmed", "unclear", "missing"]
AmbiguityCategory = Literal[
    "subjective",
    "optionality",
    "unbounded",
    "contradiction",
    "none",
]
ScopePillar = Literal[
    "deliverables",
    "features",
    "content_assets",
    "timeline",
    "constraints",
    "responsibilities",
    "definition_of_done",
]

ALL_SCOPE_PILLARS: tuple[ScopePillar, ...] = (
    "deliverables",
    "features",
    "content_assets",
    "timeline",
    "constraints",
    "responsibilities",
    "definition_of_done",
)


class QuoteSpan(BaseModel):
    """Exact character span within raw_request."""

    start: int = Field(..., ge=0)
    end: int = Field(..., ge=0)
    text: str


class AuditItem(BaseModel):
    """Single audited requirement, ambiguity, or missing scope decision."""

    id: str
    pillar: ScopePillar
    status: AuditStatus
    title: str
    detail: str
    verbatim_quote: Optional[str] = None
    span: Optional[QuoteSpan] = None
    ambiguity_category: AmbiguityCategory = "none"
    was_downgraded: bool = False


class BriefField(BaseModel):
    """Confirmed brief field or explicit [To be confirmed] placeholder."""

    id: str
    pillar: ScopePillar
    label: str
    value: str
    status: AuditStatus


class ChecklistItem(BaseModel):
    """Actionable deliverable or feature item grounded in a verbatim quote."""

    id: str
    text: str
    source_quote: str
    checked: bool = False


class ClientQuestion(BaseModel):
    """Prioritized follow-up question for unresolved scope items."""

    id: str
    priority: Literal["blocker", "clarifier"]
    pillar: ScopePillar
    question: str
    why_it_matters: str


class ReadinessScore(BaseModel):
    """Summary readiness score across the 7 scope pillars."""

    confirmed_pillars: int = Field(..., ge=0, le=7)
    total_pillars: Literal[7] = 7
    percentage: int = Field(..., ge=0, le=100)
    risk_level: Literal["high", "medium", "low"]
    label: str


class AnalyzeRequest(BaseModel):
    """Incoming client message payload for stateless scope analysis."""

    raw_request: str = Field(..., min_length=10, max_length=5000)
    project_type: ProjectType = "general"

    @field_validator("raw_request")
    @classmethod
    def validate_non_blank_request(cls, value: str) -> str:
        """Reject whitespace-only strings without altering character indices."""
        if len(value.strip()) < 10:
            raise ValueError(
                "raw_request must contain at least 10 non-whitespace characters."
            )
        return value


class AnalyzeResponse(BaseModel):
    """Complete verified analysis payload returned to the client."""

    raw_request: str
    project_type: ProjectType
    readiness: ReadinessScore
    audit_items: list[AuditItem]
    brief_fields: list[BriefField]
    deliverables_checklist: list[ChecklistItem]
    out_of_scope_guard: list[str]
    client_questions: list[ClientQuestion]
    verification_stats: dict[str, int]
