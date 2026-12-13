"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
} from "@/lib/formatters";
import type { BriefField, ChecklistItem } from "@/types/veribrief";

interface BriefTabProps {
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  outOfScopeGuard: string[];
  onUpdateBriefFields: (fields: BriefField[]) => void;
  onUpdateChecklist: (items: ChecklistItem[]) => void;
  onUpdateOutOfScopeGuard: (guards: string[]) => void;
}

type CopyMode = "markdown" | "plain" | null;

export function BriefTab({
  briefFields,
  checklist,
  outOfScopeGuard,
  onUpdateBriefFields,
  onUpdateChecklist,
  onUpdateOutOfScopeGuard,
}: BriefTabProps) {
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [fieldDraft, setFieldDraft] = useState("");
  const [newDeliverable, setNewDeliverable] = useState("");
  const [newExclusion, setNewExclusion] = useState("");
  const [copiedMode, setCopiedMode] = useState<CopyMode>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async (mode: "markdown" | "plain") => {
    const content =
      mode === "markdown"
        ? formatBriefAsMarkdown(briefFields, checklist, outOfScopeGuard)
        : formatBriefAsPlainText(briefFields, checklist, outOfScopeGuard);

    try {
      await navigator.clipboard.writeText(content);
      setCopiedMode(mode);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedMode(null);
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted context.
    }
  };

  const startResolvingField = (field: BriefField) => {
    setEditingFieldId(field.id);
    setFieldDraft(field.value === "[To be confirmed]" ? "" : field.value);
  };

  const commitFieldEdit = (fieldId: string, rawValue: string) => {
    const trimmed = rawValue.trim();
    const updated = briefFields.map((field) => {
      if (field.id !== fieldId) return field;

      if (!trimmed || trimmed === "[To be confirmed]") {
        return {
          ...field,
          value: "[To be confirmed]",
          status: "missing" as const,
          user_confirmed: false,
        };
      }

      const wasPromotedOrEdited =
        field.status !== "confirmed" ||
        Boolean(field.user_confirmed) ||
        trimmed !== field.value;

      return {
        ...field,
        value: trimmed,
        status: "confirmed" as const,
        user_confirmed: wasPromotedOrEdited,
      };
    });

    onUpdateBriefFields(updated);
    setEditingFieldId(null);
  };

  const handleToggleChecklistItem = (id: string) => {
    onUpdateChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleEditChecklistText = (id: string, text: string) => {
    onUpdateChecklist(
      checklist.map((item) => (item.id === id ? { ...item, text } : item))
    );
  };

  const handleDeleteChecklistItem = (id: string) => {
    onUpdateChecklist(checklist.filter((item) => item.id !== id));
  };

  const handleAddDeliverable = () => {
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;

    const nextItem: ChecklistItem = {
      id: `user-chk-${Date.now()}`,
      text: trimmed,
      source_quote: "",
      checked: false,
      user_added: true,
    };
    onUpdateChecklist([...checklist, nextItem]);
    setNewDeliverable("");
  };

  const handleEditGuard = (index: number, value: string) => {
    onUpdateOutOfScopeGuard(
      outOfScopeGuard.map((guard, idx) => (idx === index ? value : guard))
    );
  };

  const handleDeleteGuard = (index: number) => {
    onUpdateOutOfScopeGuard(
      outOfScopeGuard.filter((_, idx) => idx !== index)
    );
  };

  const handleAddExclusion = () => {
    const trimmed = newExclusion.trim();
    if (!trimmed) return;
    onUpdateOutOfScopeGuard([...outOfScopeGuard, trimmed]);
    setNewExclusion("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-[2.5px] border-ink bg-canvas p-3">
        <span className="font-mono text-xs font-bold uppercase text-ink">
          Export Verified Brief
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCopy("markdown")}
            className="cursor-pointer border-[2.5px] border-ink bg-accent px-3.5 py-1.5 font-mono text-xs font-bold uppercase text-ink shadow-[3px_3px_0px_#111111] transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
          >
            {copiedMode === "markdown" ? "✓ Copied!" : "Copy as Markdown"}
          </button>
          <button
            type="button"
            onClick={() => handleCopy("plain")}
            className="cursor-pointer border-[2.5px] border-ink bg-surface px-3.5 py-1.5 font-mono text-xs font-bold uppercase text-ink shadow-[3px_3px_0px_#111111] transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-neutral-tag hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
          >
            {copiedMode === "plain" ? "✓ Copied!" : "Copy as Plain Text"}
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {copiedMode === "markdown"
            ? "Brief copied as Markdown."
            : copiedMode === "plain"
              ? "Brief copied as plain text."
              : ""}
        </span>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-heading text-lg font-bold text-ink">
            Draft Project Brief (7 Pillars)
          </h3>
          <span className="font-mono text-[11px] font-bold uppercase text-ink/70">
            Resolve gaps to update readiness live
          </span>
        </div>

        <div className="space-y-3">
          {briefFields.map((field) => {
            const isEditing = editingFieldId === field.id;
            const isUnresolved =
              field.value.trim() === "[To be confirmed]" ||
              field.value.trim() === "";

            return (
              <div
                key={field.id}
                className="border-[2.5px] border-ink bg-surface p-3.5 shadow-[3px_3px_0px_#111111]"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase text-ink">
                      {field.label}
                    </span>
                    <span
                      className={`border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                        field.status === "confirmed"
                          ? "bg-confirmed text-ink"
                          : field.status === "unclear"
                            ? "bg-unclear text-ink"
                            : "bg-missing text-ink"
                      }`}
                    >
                      {field.status}
                    </span>
                    {field.user_confirmed && (
                      <span className="border-2 border-ink bg-accent px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-ink">
                        USER CONFIRMED
                      </span>
                    )}
                  </div>

                  {!isEditing && isUnresolved && (
                    <button
                      type="button"
                      onClick={() => startResolvingField(field)}
                      className="cursor-pointer border-2 border-ink bg-accent px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-ink shadow-[2px_2px_0px_#111111] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                    >
                      Resolve
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      autoFocus
                      rows={2}
                      value={fieldDraft}
                      onChange={(e) => setFieldDraft(e.target.value)}
                      onBlur={() => commitFieldEdit(field.id, fieldDraft)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setEditingFieldId(null);
                        } else if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          commitFieldEdit(field.id, fieldDraft);
                        }
                      }}
                      placeholder={`Enter confirmed ${field.label.toLowerCase()} (leave blank to revert to [To be confirmed])...`}
                      className="w-full resize-y border-2 border-ink bg-canvas p-2.5 font-sans text-sm text-ink focus:bg-surface focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-ink/70">
                        Press Enter or click outside to save
                      </span>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => commitFieldEdit(field.id, fieldDraft)}
                        className="cursor-pointer border-2 border-ink bg-confirmed px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : isUnresolved ? (
                  <button
                    type="button"
                    onClick={() => startResolvingField(field)}
                    className="cursor-pointer border-2 border-ink bg-missing px-2.5 py-1 font-mono text-xs font-bold text-ink hover:bg-missing/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                    title="Click to resolve this decision"
                  >
                    [To be confirmed]
                  </button>
                ) : (
                  <textarea
                    rows={2}
                    value={field.value}
                    aria-label={`${field.label} value`}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      onUpdateBriefFields(
                        briefFields.map((item) =>
                          item.id === field.id
                            ? { ...item, value: nextValue }
                            : item
                        )
                      );
                    }}
                    onBlur={(e) => commitFieldEdit(field.id, e.target.value)}
                    className="w-full resize-y border-2 border-ink bg-canvas p-2.5 font-sans text-sm text-ink focus:bg-surface focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-heading text-lg font-bold text-ink">
          Deliverables Checklist
        </h3>

        {checklist.length === 0 ? (
          <p className="border-[2.5px] border-ink bg-canvas p-3.5 font-mono text-xs font-bold text-ink">
            No confirmed deliverables yet. Add one below once confirmed by the
            client.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 border-[2.5px] border-ink bg-surface p-3"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  aria-label={`Toggle ${item.text}`}
                  onChange={() => handleToggleChecklistItem(item.id)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <input
                    type="text"
                    value={item.text}
                    aria-label="Deliverable item text"
                    onChange={(e) =>
                      handleEditChecklistText(item.id, e.target.value)
                    }
                    className={`w-full border-b-2 border-transparent bg-transparent font-sans text-sm font-semibold text-ink focus:border-ink focus:bg-canvas focus:px-1.5 focus:py-0.5 focus:outline-none ${
                      item.checked ? "line-through opacity-65" : ""
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {item.user_added ? (
                      <span className="border border-ink bg-accent px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                        USER ADDED
                      </span>
                    ) : (
                      item.source_quote && (
                        <span className="font-mono text-xs text-ink/75">
                          Source: &ldquo;{item.source_quote}&rdquo;
                        </span>
                      )
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${item.text}`}
                  onClick={() => handleDeleteChecklistItem(item.id)}
                  className="cursor-pointer border-2 border-ink bg-canvas px-2 py-0.5 font-mono text-xs font-bold text-ink hover:bg-missing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newDeliverable}
            onChange={(e) => setNewDeliverable(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddDeliverable();
              }
            }}
            placeholder="+ Add Confirmed Deliverable..."
            className="min-w-[220px] flex-1 border-[2.5px] border-ink bg-canvas px-3 py-2 font-sans text-sm text-ink placeholder:text-ink/50 focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddDeliverable}
            className="cursor-pointer border-[2.5px] border-ink bg-confirmed px-4 py-2 font-mono text-xs font-bold uppercase text-ink shadow-[3px_3px_0px_#111111] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
          >
            + Add
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-heading text-lg font-bold text-ink">
          Explicitly Not Included (Out-of-Scope Guard)
        </h3>

        <ul className="space-y-2">
          {outOfScopeGuard.map((guard, index) => (
            <li
              key={`guard-${index}`}
              className="flex items-center gap-2 border-[2.5px] border-ink bg-canvas px-3 py-2"
            >
              <input
                type="text"
                value={guard}
                aria-label={`Out of scope exclusion ${index + 1}`}
                onChange={(e) => handleEditGuard(index, e.target.value)}
                className="min-w-0 flex-1 bg-transparent font-sans text-sm text-ink focus:bg-surface focus:px-1.5 focus:py-0.5 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Remove exclusion"
                onClick={() => handleDeleteGuard(index)}
                className="cursor-pointer border-2 border-ink bg-surface px-2 py-0.5 font-mono text-xs font-bold text-ink hover:bg-missing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                ×
              </button>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newExclusion}
            onChange={(e) => setNewExclusion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddExclusion();
              }
            }}
            placeholder="+ Add Exclusion..."
            className="min-w-[220px] flex-1 border-[2.5px] border-ink bg-canvas px-3 py-2 font-sans text-sm text-ink placeholder:text-ink/50 focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddExclusion}
            className="cursor-pointer border-[2.5px] border-ink bg-surface px-4 py-2 font-mono text-xs font-bold uppercase text-ink shadow-[3px_3px_0px_#111111] hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-accent hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
          >
            + Add
          </button>
        </div>
      </section>
    </div>
  );
}
