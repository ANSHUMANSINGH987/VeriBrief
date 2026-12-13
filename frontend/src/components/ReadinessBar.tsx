"use client";

import type { ReadinessScore, VerificationStats } from "@/types/veribrief";

interface ReadinessBarProps {
  readiness: ReadinessScore;
  verificationStats: VerificationStats;
}

const RISK_COLOR_MAP: Record<ReadinessScore["risk_level"], string> = {
  high: "bg-missing",
  medium: "bg-unclear",
  low: "bg-confirmed",
};

export function ReadinessBar({
  readiness,
  verificationStats,
}: ReadinessBarProps) {
  const fillClass = RISK_COLOR_MAP[readiness.risk_level];
  const quotesVerified = verificationStats.quotes_verified ?? 0;
  const hallucinationsBlocked = verificationStats.hallucinations_blocked ?? 0;
  const regexFlagsAdded = verificationStats.regex_flags_added ?? 0;

  return (
    <section
      aria-label="Scope Readiness and Verification Proof"
      aria-live="polite"
      className="nb-card p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              {readiness.label}
            </h2>
            <span className="border-2 border-ink bg-canvas px-2 py-0.5 font-mono text-xs font-bold text-ink">
              {readiness.percentage}% READY
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={readiness.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={readiness.label}
            className="h-5 w-full overflow-hidden border-[2.5px] border-ink bg-canvas"
          >
            <div
              className={`h-full border-r-[2.5px] border-ink transition-all duration-300 ${fillClass}`}
              style={{
                width: `${Math.max(readiness.percentage, 4)}%`,
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
          <span className="border-[2.5px] border-ink bg-confirmed px-3 py-1.5 font-mono text-xs font-bold text-ink">
            ✓ {quotesVerified} Quotes Verified
          </span>
          <span className="inline-flex items-center gap-1.5 border-[2.5px] border-ink bg-surface px-3 py-1.5 font-mono text-xs font-bold text-ink">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 shrink-0 fill-none stroke-current"
              strokeWidth="1.8"
            >
              <path d="M8 1.5L2.5 3.8v4c0 3.3 2.3 5.8 5.5 6.7 3.2-.9 5.5-3.4 5.5-6.7v-4L8 1.5z" />
            </svg>
            {hallucinationsBlocked} Hallucinations Blocked
          </span>
          <span className="border-[2.5px] border-ink bg-unclear px-3 py-1.5 font-mono text-xs font-bold text-ink">
            ⚑ {regexFlagsAdded} Weasel Words Flagged
          </span>
        </div>
      </div>
    </section>
  );
}
