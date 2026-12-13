"""Deterministic brief, readiness score, checklist, and scope-guard builder."""

from app.schemas import (
    ALL_SCOPE_PILLARS,
    AuditItem,
    AuditStatus,
    BriefField,
    ChecklistItem,
    ClientQuestion,
    ReadinessScore,
    ScopePillar,
)

_PILLAR_LABELS: dict[ScopePillar, str] = {
    "deliverables": "Deliverables",
    "features": "Core Features",
    "content_assets": "Content & Assets",
    "timeline": "Timeline & Deadlines",
    "constraints": "Constraints & Budget",
    "responsibilities": "Roles & Responsibilities",
    "definition_of_done": "Definition of Done",
}

_FALLBACK_QUESTIONS: list[tuple[ScopePillar, str, str]] = [
    (
        "deliverables",
        "Which exact deliverables or pages should be included in the initial scope?",
        "Prevents open-ended deliverable expansion after quoting.",
    ),
    (
        "timeline",
        "What target launch date or milestone schedule are you aiming for?",
        "Sets realistic capacity planning and identifies rush requirements.",
    ),
    (
        "content_assets",
        "Will you provide final copy, branding, and imagery, or should content creation be quoted separately?",
        "Avoids delivery delays and unpriced copywriting work.",
    ),
    (
        "constraints",
        "Are there specific technical stack requirements, third-party integrations, or budget bounds to design around?",
        "Prevents incompatible architecture assumptions before estimation.",
    ),
    (
        "responsibilities",
        "Who will handle domain, hosting, and account approvals on your side?",
        "Clarifies launch ownership and third-party setup responsibilities.",
    ),
    (
        "definition_of_done",
        "How many revision rounds and what final sign-off criteria define completion?",
        "Establishes a clear finish line and protects against endless revisions.",
    ),
    (
        "features",
        "Which requested features are mandatory for launch versus optional for a later phase?",
        "Separates core launch scope from nice-to-have additions.",
    ),
]

_OUT_OF_SCOPE_RULES: list[tuple[str, tuple[str, ...], str]] = [
    (
        "content_assets",
        ("copywriting", "copy", "content creation", "photography", "brand assets", "text", "images"),
        "Copywriting, photography, and original brand asset creation unless explicitly confirmed.",
    ),
    (
        "responsibilities",
        ("domain", "dns", "hosting", "server", "deployment"),
        "Domain registration, DNS setup, and paid hosting provisioning unless explicitly confirmed.",
    ),
    (
        "timeline",
        ("maintenance", "support", "retainer", "ongoing updates", "post-launch"),
        "Post-launch maintenance, bug-fix retainers, and ongoing updates unless separately scoped.",
    ),
    (
        "definition_of_done",
        ("revision", "revisions", "iterations", "rounds"),
        "Additional revision rounds beyond the agreed review limit.",
    ),
    (
        "features",
        ("third-party", "license", "paid plugin", "subscription", "api fee"),
        "Third-party software licenses, stock assets, and paid API/plugin subscriptions.",
    ),
]


def build_readiness_score(verified_items: list[AuditItem]) -> ReadinessScore:
    """Compute readiness score strictly from verified audit items across 7 pillars."""
    confirmed_pillars = 0
    for pillar in ALL_SCOPE_PILLARS:
        pillar_items = [item for item in verified_items if item.pillar == pillar]
        has_confirmed = any(item.status == "confirmed" for item in pillar_items)
        has_missing = any(item.status == "missing" for item in pillar_items)
        if has_confirmed and not has_missing:
            confirmed_pillars += 1

    percentage = round((confirmed_pillars / 7) * 100)
    if confirmed_pillars <= 2:
        risk_level = "high"
        label = f"{confirmed_pillars} / 7 Core Decisions Settled — High Risk to Quote"
    elif confirmed_pillars <= 5:
        risk_level = "medium"
        label = f"{confirmed_pillars} / 7 Core Decisions Settled — Moderate Risk to Quote"
    else:
        risk_level = "low"
        label = f"{confirmed_pillars} / 7 Core Decisions Settled — Ready to Quote"

    return ReadinessScore(
        confirmed_pillars=confirmed_pillars,
        total_pillars=7,
        percentage=percentage,
        risk_level=risk_level,
        label=label,
    )


def build_brief_fields(verified_items: list[AuditItem]) -> list[BriefField]:
    """Build one grounded BriefField per pillar without inventing unconfirmed values."""
    fields: list[BriefField] = []
    for pillar in ALL_SCOPE_PILLARS:
        pillar_items = [item for item in verified_items if item.pillar == pillar]
        confirmed = [item for item in pillar_items if item.status == "confirmed"]

        if not confirmed:
            fields.append(
                BriefField(
                    id=f"brief-{pillar}",
                    pillar=pillar,
                    label=_PILLAR_LABELS[pillar],
                    value="[To be confirmed]",
                    status="missing",
                )
            )
            continue

        snippets = list(
            dict.fromkeys(
                item.verbatim_quote.strip()
                if item.verbatim_quote and item.verbatim_quote.strip()
                else item.title
                for item in confirmed
            )
        )
        has_unresolved = any(
            item.status in ("unclear", "missing") for item in pillar_items
        )
        status: AuditStatus = "unclear" if has_unresolved else "confirmed"
        fields.append(
            BriefField(
                id=f"brief-{pillar}",
                pillar=pillar,
                label=_PILLAR_LABELS[pillar],
                value="; ".join(snippets),
                status=status,
            )
        )

    return fields


def build_deliverables_checklist(
    verified_items: list[AuditItem],
) -> list[ChecklistItem]:
    """Generate checkable items strictly from verified confirmed deliverables/features."""
    checklist: list[ChecklistItem] = []
    idx = 1
    for item in verified_items:
        if (
            item.status == "confirmed"
            and item.pillar in ("deliverables", "features")
            and item.verbatim_quote
        ):
            checklist.append(
                ChecklistItem(
                    id=f"chk-{idx}",
                    text=item.title,
                    source_quote=item.verbatim_quote,
                    checked=False,
                )
            )
            idx += 1
    return checklist


def build_out_of_scope_guard(verified_items: list[AuditItem]) -> list[str]:
    """Draft polite out-of-scope guard statements for unconfirmed risk areas."""
    confirmed_items = [item for item in verified_items if item.status == "confirmed"]
    confirmed_corpus = " ".join(
        f"{item.title} {item.detail} {item.verbatim_quote or ''}".lower()
        for item in confirmed_items
    )

    guards: list[str] = []
    for _pillar, keywords, statement in _OUT_OF_SCOPE_RULES:
        if any(keyword in confirmed_corpus for keyword in keywords):
            continue
        guards.append(statement)
    return guards


def prioritize_client_questions(
    questions: list[ClientQuestion],
    verified_items: list[AuditItem],
) -> list[ClientQuestion]:
    """Sort blockers first, supplement if needed from unresolved pillars, and cap at 4-7."""
    priority_rank = {"blocker": 0, "clarifier": 1}
    sorted_questions = sorted(
        questions,
        key=lambda q: priority_rank.get(q.priority, 1),
    )

    deduped: list[ClientQuestion] = []
    seen_texts: set[str] = set()
    for question in sorted_questions:
        normalized = question.question.strip().lower()
        if not normalized or normalized in seen_texts:
            continue
        seen_texts.add(normalized)
        deduped.append(question)

    if len(deduped) < 4:
        covered_pillars = {q.pillar for q in deduped}
        unresolved_pillars = {
            item.pillar
            for item in verified_items
            if item.status in ("missing", "unclear")
        }
        next_idx = len(deduped) + 1
        for pillar, text, rationale in _FALLBACK_QUESTIONS:
            if len(deduped) >= 4:
                break
            if pillar in unresolved_pillars and pillar not in covered_pillars:
                deduped.append(
                    ClientQuestion(
                        id=f"q-fallback-{next_idx}",
                        priority="blocker",
                        pillar=pillar,
                        question=text,
                        why_it_matters=rationale,
                    )
                )
                covered_pillars.add(pillar)
                next_idx += 1

        for pillar, text, rationale in _FALLBACK_QUESTIONS:
            if len(deduped) >= 4:
                break
            normalized = text.lower()
            if normalized not in seen_texts:
                deduped.append(
                    ClientQuestion(
                        id=f"q-fallback-{next_idx}",
                        priority="clarifier",
                        pillar=pillar,
                        question=text,
                        why_it_matters=rationale,
                    )
                )
                seen_texts.add(normalized)
                next_idx += 1

    return deduped[:7]
