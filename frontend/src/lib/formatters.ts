import type {
  BriefField,
  ChecklistItem,
  ClientQuestion,
  QuestionTone,
} from "@/types/veribrief";

export function formatBriefAsMarkdown(
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  outOfScopeGuard: string[]
): string {
  const lines: string[] = ["# Project Brief", ""];

  for (const field of briefFields) {
    const statusLabel = field.status.toUpperCase();
    lines.push(`- **${field.label}** (${statusLabel}): ${field.value}`);
  }

  lines.push("", "## Deliverables Checklist", "");
  if (checklist.length === 0) {
    lines.push("- [ ] [To be confirmed]");
  } else {
    for (const item of checklist) {
      const box = item.checked ? "[x]" : "[ ]";
      lines.push(`- ${box} ${item.text}`);
    }
  }

  lines.push("", "## Explicitly Not Included Unless Confirmed", "");
  if (outOfScopeGuard.length === 0) {
    lines.push("- None specified");
  } else {
    for (const guard of outOfScopeGuard) {
      lines.push(`- ${guard}`);
    }
  }

  return lines.join("\n");
}

export function formatBriefAsPlainText(
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  outOfScopeGuard: string[]
): string {
  const lines: string[] = ["PROJECT BRIEF", "=============", ""];

  for (const field of briefFields) {
    lines.push(`${field.label.toUpperCase()} [${field.status.toUpperCase()}]: ${field.value}`);
  }

  lines.push("", "DELIVERABLES CHECKLIST", "----------------------", "");
  if (checklist.length === 0) {
    lines.push("[ ] [To be confirmed]");
  } else {
    for (const item of checklist) {
      const box = item.checked ? "[x]" : "[ ]";
      lines.push(`${box} ${item.text}`);
    }
  }

  lines.push("", "EXPLICITLY NOT INCLUDED UNLESS CONFIRMED", "----------------------------------------", "");
  if (outOfScopeGuard.length === 0) {
    lines.push("- None specified");
  } else {
    for (const guard of outOfScopeGuard) {
      lines.push(`- ${guard}`);
    }
  }

  return lines.join("\n");
}

export function formatClientQuestionsMessage(
  questions: ClientQuestion[],
  tone: QuestionTone
): string {
  const selected = questions.filter(
    (q) => q.selected !== false && q.question.trim().length > 0
  );

  if (selected.length === 0) {
    return "Select at least one question above to generate a client message.";
  }

  if (tone === "whatsapp") {
    const lines = [
      "Hi! Thanks for sharing the details—before I share an accurate timeline and quote, could you quickly confirm a few points?",
      "",
    ];
    selected.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question.trim()}`);
    });
    return lines.join("\n");
  }

  const blockers = selected.filter((q) => q.priority === "blocker");
  const clarifiers = selected.filter((q) => q.priority === "clarifier");

  const lines = [
    "Subject: Quick clarifications before quoting your project",
    "",
    "Hello,",
    "",
    "Thank you for sharing your project details. Before I finalize an accurate timeline and quote, could you please confirm the following points?",
  ];

  if (blockers.length > 0) {
    lines.push("", "Key Blockers:");
    blockers.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question.trim()}`);
    });
  }

  if (clarifiers.length > 0) {
    lines.push("", "Additional Clarifiers:");
    clarifiers.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question.trim()}`);
    });
  }

  lines.push("", "Once these are confirmed, I can send over a clear scope breakdown and quote.", "", "Best regards,");
  return lines.join("\n");
}
