"use client";

import { useEffect, useMemo, useRef } from "react";
import type { AuditItem } from "@/types/veribrief";

interface OriginalRequestPaneProps {
  rawRequest: string;
  auditItems: AuditItem[];
  activeItemId: string | null;
  syncSource: "left" | "right" | null;
  onSelectItem: (itemId: string) => void;
}

interface SpannedItem {
  item: AuditItem;
  start: number;
  end: number;
}

type TextSegment =
  | { kind: "text"; key: string; text: string }
  | { kind: "mark"; key: string; text: string; item: AuditItem };

function buildNonOverlappingSegments(
  rawRequest: string,
  auditItems: AuditItem[],
  activeItemId: string | null
): TextSegment[] {
  const validItems: SpannedItem[] = [];
  for (const item of auditItems) {
    if (
      item.span &&
      (item.status === "confirmed" || item.status === "unclear") &&
      item.span.start >= 0 &&
      item.span.end > item.span.start &&
      item.span.end <= rawRequest.length
    ) {
      validItems.push({
        item,
        start: item.span.start,
        end: item.span.end,
      });
    }
  }

  const chosen: SpannedItem[] = [];
  const activeEntry = activeItemId
    ? validItems.find((entry) => entry.item.id === activeItemId)
    : undefined;

  if (activeEntry) {
    chosen.push(activeEntry);
  }

  const sorted = [...validItems].sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.item.status !== b.item.status) {
      return a.item.status === "unclear" ? -1 : 1;
    }
    return a.end - a.start - (b.end - b.start);
  });

  for (const candidate of sorted) {
    if (activeEntry && candidate.item.id === activeEntry.item.id) {
      continue;
    }
    const overlapsChosen = chosen.some(
      (existing) =>
        candidate.start < existing.end && existing.start < candidate.end
    );
    if (!overlapsChosen) {
      chosen.push(candidate);
    }
  }

  chosen.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const entry of chosen) {
    if (entry.start > cursor) {
      segments.push({
        kind: "text",
        key: `text-${cursor}-${entry.start}`,
        text: rawRequest.slice(cursor, entry.start),
      });
    }
    segments.push({
      kind: "mark",
      key: `mark-${entry.item.id}-${entry.start}-${entry.end}`,
      text: rawRequest.slice(entry.start, entry.end),
      item: entry.item,
    });
    cursor = entry.end;
  }

  if (cursor < rawRequest.length) {
    segments.push({
      kind: "text",
      key: `text-${cursor}-${rawRequest.length}`,
      text: rawRequest.slice(cursor),
    });
  }

  return segments;
}

export function OriginalRequestPane({
  rawRequest,
  auditItems,
  activeItemId,
  syncSource,
  onSelectItem,
}: OriginalRequestPaneProps) {
  const markRefs = useRef<Record<string, HTMLElement | null>>({});

  const segments = useMemo(
    () => buildNonOverlappingSegments(rawRequest, auditItems, activeItemId),
    [rawRequest, auditItems, activeItemId]
  );

  useEffect(() => {
    if (!activeItemId || syncSource !== "right") return;
    const target = markRefs.current[activeItemId];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeItemId, syncSource]);

  return (
    <aside className="nb-card flex flex-col p-5">
      <div className="mb-4 flex items-center justify-between border-b-[2.5px] border-ink pb-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
          ORIGINAL CLIENT REQUEST
        </h2>
        <span className="font-mono text-xs text-ink/70">
          {rawRequest.length} chars
        </span>
      </div>

      <div className="max-h-[60vh] overflow-y-auto break-words whitespace-pre-wrap border-[2.5px] border-ink bg-canvas p-4 font-sans text-sm leading-7 text-ink">
        {segments.map((segment) => {
          if (segment.kind === "text") {
            return <span key={segment.key}>{segment.text}</span>;
          }

          const isActive = segment.item.id === activeItemId;
          const colorClasses =
            segment.item.status === "confirmed"
              ? "bg-[#4ADE80]/50 border-b-2 border-ink"
              : "bg-[#FBBF24]/60 border-b-2 border-ink";

          return (
            <mark
              key={segment.key}
              ref={(el) => {
                markRefs.current[segment.item.id] = el;
              }}
              role="button"
              tabIndex={0}
              onClick={() => onSelectItem(segment.item.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectItem(segment.item.id);
                }
              }}
              className={`cursor-pointer rounded-none px-0.5 text-ink transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${colorClasses} ${
                isActive ? "ring-2 ring-[#111111]" : ""
              }`}
              title={`${segment.item.title} — click to inspect`}
            >
              {segment.text}
            </mark>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t-[2.5px] border-ink pt-3 font-mono text-xs font-bold text-ink">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 border-2 border-ink bg-[#4ADE80]/50" />
          Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 border-2 border-ink bg-[#FBBF24]/60" />
          Unclear / Vague
        </span>
      </div>
    </aside>
  );
}
