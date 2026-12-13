"""Unit tests for ambiguity_scanner and quote_verifier."""

from app.schemas import AuditItem
from app.services.ambiguity_scanner import scan_ambiguities
from app.services.quote_verifier import verify_and_ground_items


def test_exact_and_whitespace_normalized_quote_spans() -> None:
    """Exact and whitespace/case-normalized quotes resolve to exact raw_request spans."""
    raw_request = "Please build   a\nLanding   Page with Stripe checkout by May 15."
    items = [
        AuditItem(
            id="item-1",
            pillar="deliverables",
            status="confirmed",
            title="Landing page build",
            detail="Client confirmed a landing page.",
            verbatim_quote="build a landing page",
        ),
        AuditItem(
            id="item-2",
            pillar="features",
            status="confirmed",
            title="Stripe checkout",
            detail="Client confirmed Stripe checkout.",
            verbatim_quote="Stripe checkout",
        ),
        AuditItem(
            id="item-3",
            pillar="timeline",
            status="confirmed",
            title="May 15 launch",
            detail="Client stated May 15 target.",
            verbatim_quote="by May 15",
        ),
    ]

    verified, stats = verify_and_ground_items(raw_request, items)

    assert stats["quotes_verified"] == 3
    assert stats["hallucinations_blocked"] == 0

    for item in verified[:3]:
        assert item.status == "confirmed"
        assert item.span is not None
        assert item.was_downgraded is False
        assert raw_request[item.span.start : item.span.end] == item.span.text

    assert verified[0].span is not None
    assert verified[0].span.text == "build   a\nLanding   Page"
    assert verified[1].span is not None
    assert verified[1].span.text == "Stripe checkout"
    assert verified[2].span is not None
    assert verified[2].span.text == "by May 15"


def test_hallucinated_quote_is_downgraded_to_missing() -> None:
    """Hallucinated LLM quotes are downgraded to missing and counted."""
    raw_request = "Build a modern website quickly"
    items = [
        AuditItem(
            id="item-1",
            pillar="deliverables",
            status="confirmed",
            title="5-page SEO website",
            detail="Includes 5 pages and SEO setup.",
            verbatim_quote="5 pages with SEO",
        ),
        AuditItem(
            id="item-2",
            pillar="deliverables",
            status="confirmed",
            title="Website",
            detail="Client asked for a website.",
            verbatim_quote="website",
        ),
    ]

    verified, stats = verify_and_ground_items(raw_request, items)

    downgraded = verified[0]
    assert downgraded.status == "missing"
    assert downgraded.verbatim_quote is None
    assert downgraded.span is None
    assert downgraded.was_downgraded is True
    assert "Unverified assumption downgraded" in downgraded.detail
    assert stats["hallucinations_blocked"] == 1
    assert stats["quotes_verified"] == 1
    assert stats["regex_flags_added"] == 2


def test_regex_scanner_catches_weasel_words_with_exact_spans() -> None:
    """Regex scanner detects subjective, unbounded, and optionality terms accurately."""
    raw_request = "Build a modern website quickly, maybe launch ASAP and nice to have blog etc."
    matches = scan_ambiguities(raw_request)

    found = {m.phrase.lower(): m for m in matches}
    for term in ("modern", "quickly", "asap", "maybe", "nice to have", "etc."):
        assert term in found
        match = found[term]
        assert raw_request[match.start : match.end] == match.phrase

    assert found["modern"].category == "subjective"
    assert found["quickly"].category == "unbounded"
    assert found["asap"].category == "unbounded"
    assert found["maybe"].category == "optionality"
    assert found["nice to have"].category == "optionality"
    assert found["etc."].category == "unbounded"
    assert "nice" not in found
    assert "etc" not in found
