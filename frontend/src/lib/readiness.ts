import type { BriefField, ReadinessScore } from "@/types/veribrief";

const TOTAL_PILLARS = 7 as const;

export function recalculateReadiness(
  briefFields: BriefField[]
): ReadinessScore {
  const settledCount = briefFields.filter((field) => {
    const trimmed = field.value.trim();
    return (
      field.status === "confirmed" &&
      trimmed.length > 0 &&
      trimmed !== "[To be confirmed]"
    );
  }).length;

  const confirmed_pillars = Math.min(settledCount, TOTAL_PILLARS);
  const percentage = Math.round((confirmed_pillars / TOTAL_PILLARS) * 100);

  let risk_level: ReadinessScore["risk_level"];
  let label: string;

  if (confirmed_pillars <= 2) {
    risk_level = "high";
    label = `${confirmed_pillars} / 7 Core Decisions Settled — High Risk to Quote`;
  } else if (confirmed_pillars <= 5) {
    risk_level = "medium";
    label = `${confirmed_pillars} / 7 Core Decisions Settled — Medium Risk`;
  } else {
    risk_level = "low";
    label = `${confirmed_pillars} / 7 Core Decisions Settled — Ready to Quote`;
  }

  return {
    confirmed_pillars,
    total_pillars: TOTAL_PILLARS,
    percentage,
    risk_level,
    label,
  };
}
