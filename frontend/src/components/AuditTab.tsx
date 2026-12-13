"use client";

import { useEffect, useRef } from "react";
import type { AuditItem, AuditStatus } from "@/types/veribrief";

export type AuditFilter = "all" | AuditStatus;

interface AuditTabProps {
  auditItems: AuditItem[];
  filter: AuditFilter;
  activeItemId: string | null;
  syncSource: "left" | "right" | null;
  onFilterChange: (filter: AuditFilter) => void;
  onSelectItem: (itemId: string) => void;
}

const STATUS_BADGE_MAP: Record<AuditStatus, { label: string; classes: string }> =
  {
    confirmed: {
      label: "CONFIRMED",
      classes: "bg-confirmed text-ink",
    },
    unclear: {
      label: "UNCLEAR",
      classes: "bg-unclear text-ink",
    },
    missing: {
      label: "MISSING",
      classes: "bg-missing text-ink",
    },
  };

const PILLAR_LABEL_MAP: Record<AuditItem["pillar"], string> = {
  deliverables: "DELIVERABLES",
  features: "FEATURES",
  content_assets: "CONTENT & ASSETS",
  timeline: "TIMELINE",
  constraints: "CONSTRAINTS",
  responsibilities: "RESPONSIBILITIES",
  definition_of_done: "DEFINITION OF DONE",
};

export function AuditTab({
  auditItems,
  filter,
  activeItemId,
  syncSource,
  onFilterChange,
  onSelectItem,
}: AuditTabProps) {
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const counts = {
    all: auditItems.length,
    confirmed: auditItems.filter((item) => item.status === "confirmed").length,
    unclear: auditItems.filter((item) => item.status === "unclear").length,
    missing: auditItems.filter((item) => item.status === "missing").length,
  };

  const visibleItems =
    filter === "all"
      ? auditItems
      : auditItems.filter((item) => item.status === filter);

  useEffect(() => {
    if (!activeItemId || syncSource !== "left") return;
    const card = cardRefs.current[activeItemId];
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeItemId, syncSource, filter]);

  const filterButtons: Array<{ key: AuditFilter; label: string }> = [
    { key: "all", label: `All (${counts.all})` },
    { key: "confirmed", label: `Confirmed (${counts.confirmed})` },
    { key: "unclear", label: `Unclear (${counts.unclear})` },
    { key: "missing", label: `Missing (${counts.missing})` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {filterButtons.map((btn) => {
          const isSelected = filter === btn.key;
          return (
            <button
              key={btn.key}
              type="button"
              onClick={() => onFilterChange(btn.key)}
              className={`cursor-pointer border-[2.5px] border-ink px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
                isSelected
                  ? "bg-ink text-surface"
                  : "bg-surface text-ink hover:bg-neutral-tag"
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <div className="border-[2.5px] border-ink bg-canvas p-6 text-center font-mono text-xs font-bold uppercase text-ink/70">
          No audit items match this filter.
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleItems.map((item) => {
            const statusMeta = STATUS_BADGE_MAP[item.status];
            const isActive = item.id === activeItemId;
            const hasHighlightableQuote = Boolean(item.verbatim_quote);

            return (
              <article
                key={item.id}
                ref={(el) => {
                  cardRefs.current[item.id] = el;
                }}
                data-item-id={item.id}
                onClick={() => {
                  if (hasHighlightableQuote) {
                    onSelectItem(item.id);
                  }
                }}
                className={`border-[2.5px] border-ink bg-surface p-4 transition-transform ${
                  hasHighlightableQuote ? "cursor-pointer" : ""
                } ${
                  isActive
                    ? "shadow-[5px_5px_0px_#111111] ring-2 ring-[#111111]"
                    : "shadow-[3px_3px_0px_#111111]"
                }`}
              >
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${statusMeta.classes}`}
                  >
                    {statusMeta.label}
                  </span>
                  <span className="border-2 border-ink bg-neutral-tag px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-ink">
                    {PILLAR_LABEL_MAP[item.pillar]}
                  </span>
                  {item.ambiguity_category !== "none" && (
                    <span className="border-2 border-ink bg-canvas px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-ink">
                      {item.ambiguity_category.toUpperCase()}
                    </span>
                  )}
                </div>

                {item.was_downgraded && (
                  <div className="mb-2.5 inline-block border-2 border-ink bg-ink px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wide text-accent">
                    GUARDRAIL: UNVERIFIED ASSUMPTION DOWNGRADED
                  </div>
                )}

                <h3 className="font-heading text-base font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-1 font-sans text-sm leading-snug text-ink/85">
                  {item.detail}
                </p>

                {item.verbatim_quote && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectItem(item.id);
                    }}
                    className="mt-3 block w-full cursor-pointer border-2 border-ink bg-canvas px-3 py-2 text-left font-mono text-xs text-ink transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                    title="Highlight verbatim quote in Original Client Request"
                  >
                    &ldquo;{item.verbatim_quote}&rdquo;
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
