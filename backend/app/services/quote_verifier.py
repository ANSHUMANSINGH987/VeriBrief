"""Deterministic verbatim-quote verification against raw client input."""

from typing import Optional

from app.schemas import AmbiguityCategory, AuditItem, QuoteSpan, ScopePillar
from app.services.ambiguity_scanner import AmbiguityMatch, scan_ambiguities

_UNVERIFIED_SUFFIX = "(Unverified assumption downgraded — not stated in original request)"

_TIME_UNBOUNDED_TERMS = {"asap", "quickly", "soon", "urgent"}


def _build_normalized_index(raw_request: str) -> tuple[str, list[int]]:
    """Build lowercased whitespace-collapsed text with original char index map."""
    norm_chars: list[str] = []
    index_map: list[int] = []
    for idx, ch in enumerate(raw_request):
        if ch.isspace():
            if norm_chars and norm_chars[-1] != " ":
                norm_chars.append(" ")
                index_map.append(idx)
        else:
            norm_chars.append(ch.lower())
            index_map.append(idx)
    return "".join(norm_chars), index_map


def _find_quote_span(
    raw_request: str,
    verbatim_quote: Optional[str],
    norm_text: str,
    index_map: list[int],
) -> Optional[QuoteSpan]:
    """Locate verbatim_quote in raw_request exactly or via normalized match."""
    if not verbatim_quote or not verbatim_quote.strip():
        return None

    exact_idx = raw_request.find(verbatim_quote)
    if exact_idx != -1:
        end_idx = exact_idx + len(verbatim_quote)
        return QuoteSpan(
            start=exact_idx,
            end=end_idx,
            text=raw_request[exact_idx:end_idx],
        )

    quote_norm = " ".join(verbatim_quote.split()).lower()
    if not quote_norm:
        return None

    norm_idx = norm_text.find(quote_norm)
    if norm_idx == -1:
        return None

    start = index_map[norm_idx]
    end = index_map[norm_idx + len(quote_norm) - 1] + 1
    return QuoteSpan(start=start, end=end, text=raw_request[start:end])


def _infer_pillar_for_match(match: AmbiguityMatch) -> ScopePillar:
    """Map a regex ambiguity match to the most relevant ScopePillar."""
    lowered = match.phrase.lower()
    if match.category == "unbounded" and lowered in _TIME_UNBOUNDED_TERMS:
        return "timeline"
    if match.category == "subjective":
        return "definition_of_done"
    return "features"


def _is_covered_by_unclear(match: AmbiguityMatch, items: list[AuditItem]) -> bool:
    """Return True if an existing unclear item already flags this span/phrase."""
    for item in items:
        if item.status != "unclear" or item.span is None:
            continue
        overlaps = not (item.span.end <= match.start or item.span.start >= match.end)
        if overlaps:
            return True
    return False


def verify_and_ground_items(
    raw_request: str,
    items: list[AuditItem],
) -> tuple[list[AuditItem], dict[str, int]]:
    """Verify LLM quotes against raw_request and merge missed regex ambiguities."""
    norm_text, index_map = _build_normalized_index(raw_request)
    verified_items: list[AuditItem] = []

    quotes_verified = 0
    hallucinations_blocked = 0
    regex_flags_added = 0

    for item in items:
        if item.status in ("confirmed", "unclear"):
            span = _find_quote_span(
                raw_request=raw_request,
                verbatim_quote=item.verbatim_quote,
                norm_text=norm_text,
                index_map=index_map,
            )
            if span is not None:
                quotes_verified += 1
                verified_items.append(
                    item.model_copy(
                        update={
                            "verbatim_quote": span.text,
                            "span": span,
                        }
                    )
                )
            else:
                hallucinations_blocked += 1
                detail = item.detail.strip()
                updated_detail = (
                    f"{detail} {_UNVERIFIED_SUFFIX}" if detail else _UNVERIFIED_SUFFIX
                )
                verified_items.append(
                    item.model_copy(
                        update={
                            "status": "missing",
                            "verbatim_quote": None,
                            "span": None,
                            "was_downgraded": True,
                            "detail": updated_detail,
                        }
                    )
                )
        else:
            verified_items.append(
                item.model_copy(
                    update={
                        "verbatim_quote": None,
                        "span": None,
                    }
                )
            )

    regex_matches = scan_ambiguities(raw_request)
    for idx, match in enumerate(regex_matches, start=1):
        if _is_covered_by_unclear(match, verified_items):
            continue
        regex_flags_added += 1
        category: AmbiguityCategory = match.category
        verified_items.append(
            AuditItem(
                id=f"regex-{idx}-{category}",
                pillar=_infer_pillar_for_match(match),
                status="unclear",
                title=f"Ambiguous term: '{match.phrase}'",
                detail=match.rationale,
                verbatim_quote=match.phrase,
                span=QuoteSpan(
                    start=match.start,
                    end=match.end,
                    text=raw_request[match.start : match.end],
                ),
                ambiguity_category=category,
                was_downgraded=False,
            )
        )

    stats = {
        "quotes_verified": quotes_verified,
        "hallucinations_blocked": hallucinations_blocked,
        "regex_flags_added": regex_flags_added,
    }
    return verified_items, stats
