"""Deterministic regex-based ambiguity and weasel-word scanner."""

import re
from dataclasses import dataclass

from app.schemas import AmbiguityCategory


@dataclass(frozen=True)
class AmbiguityMatch:
    """Exact substring match of an ambiguous or risky phrase in raw_request."""

    phrase: str
    start: int
    end: int
    category: AmbiguityCategory
    rationale: str


_AMBIGUITY_RULES: list[tuple[str, AmbiguityCategory, str]] = [
    # Subjective
    ("user-friendly", "subjective", "Subjective UX quality with no measurable acceptance criteria."),
    ("professional", "subjective", "Subjective aesthetic term; clarify style references and expectations."),
    ("minimal", "subjective", "Subjective design density term; clarify layout and content scope."),
    ("modern", "subjective", "Subjective design term; ask for 2-3 reference examples."),
    ("clean", "subjective", "Subjective visual term without concrete layout criteria."),
    ("simple", "subjective", "Subjective complexity term; underlying workflows may still be complex."),
    ("nice", "subjective", "Subjective quality term that cannot be objectively verified."),
    ("premium", "subjective", "Subjective brand tier term; clarify polish and motion expectations."),
    ("sleek", "subjective", "Subjective visual term without concrete UI specifications."),
    ("fast", "subjective", "Unmeasured performance expectation; clarify target load time or metrics."),
    ("good", "subjective", "Subjective quality term without measurable acceptance criteria."),
    ("fresh", "subjective", "Subjective visual direction term; clarify specific design changes."),
    # Unbounded
    ("and more", "unbounded", "Open-ended scope phrase that invites unbounded deliverables."),
    ("everything", "unbounded", "Unbounded all-inclusive wording; enumerate exact deliverables."),
    ("unlimited", "unbounded", "Unbounded commitment; cap revision rounds, pages, or support hours."),
    ("complete", "unbounded", "Unbounded scope claim; clarify exact components included."),
    ("quickly", "unbounded", "Unbounded timeline expectation; agree on a specific calendar date."),
    ("urgent", "unbounded", "Unbounded urgency; confirm exact deadline and rush terms."),
    ("soon", "unbounded", "Vague timeline expectation; confirm an exact target launch date."),
    ("asap", "unbounded", "Unbounded urgency with no target date or milestone schedule."),
    ("etc.", "unbounded", "Open-ended list marker ('etc.') leaves deliverables undefined."),
    ("etc", "unbounded", "Open-ended list marker ('etc') leaves deliverables undefined."),
    ("full", "unbounded", "Unbounded scope modifier; clarify exact included modules or pages."),
    # Optionality
    ("nice to have", "optionality", "Optional feature language; clarify whether it is in v1 or Phase 2."),
    ("if possible", "optionality", "Conditional requirement; confirm whether it is mandatory or deferred."),
    ("could also", "optionality", "Tentative scope addition; confirm inclusion and budget impact."),
    ("eventually", "optionality", "Deferred timeline language; clarify v1 vs. future phase."),
    ("probably", "optionality", "Uncertain requirement; confirm whether it is committed in scope."),
    ("ideally", "optionality", "Aspirational requirement; confirm whether it is required for launch."),
    ("maybe", "optionality", "Tentative requirement; confirm inclusion before quoting."),
    ("might", "optionality", "Uncertain requirement; clarify whether to include or exclude."),
]


def _compile_pattern(phrase: str) -> re.Pattern[str]:
    """Compile a case-insensitive word-boundary regex for a phrase."""
    escaped = re.escape(phrase)
    if phrase.endswith("."):
        return re.compile(rf"\b{escaped}(?!\w)", re.IGNORECASE)
    return re.compile(rf"\b{escaped}\b", re.IGNORECASE)


_COMPILED_RULES: list[tuple[re.Pattern[str], AmbiguityCategory, str]] = [
    (_compile_pattern(phrase), category, rationale)
    for phrase, category, rationale in sorted(
        _AMBIGUITY_RULES,
        key=lambda item: len(item[0]),
        reverse=True,
    )
]


def scan_ambiguities(raw_request: str) -> list[AmbiguityMatch]:
    """Scan raw_request for risky phrases and return deduplicated matches."""
    candidates: list[AmbiguityMatch] = []
    for pattern, category, rationale in _COMPILED_RULES:
        for match in pattern.finditer(raw_request):
            candidates.append(
                AmbiguityMatch(
                    phrase=raw_request[match.start() : match.end()],
                    start=match.start(),
                    end=match.end(),
                    category=category,
                    rationale=rationale,
                )
            )

    candidates.sort(key=lambda m: (m.start, -(m.end - m.start)))

    deduped: list[AmbiguityMatch] = []
    last_end = -1
    for candidate in candidates:
        if candidate.start >= last_end:
            deduped.append(candidate)
            last_end = candidate.end

    return deduped
