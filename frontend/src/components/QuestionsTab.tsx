"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatClientQuestionsMessage } from "@/lib/formatters";
import type { ClientQuestion, QuestionTone } from "@/types/veribrief";

interface QuestionsTabProps {
  questions: ClientQuestion[];
  tone: QuestionTone;
  onToneChange: (tone: QuestionTone) => void;
  onUpdateQuestions: (questions: ClientQuestion[]) => void;
}

export function QuestionsTab({
  questions,
  tone,
  onToneChange,
  onUpdateQuestions,
}: QuestionsTabProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const previewMessage = useMemo(
    () => formatClientQuestionsMessage(questions, tone),
    [questions, tone]
  );

  const selectedCount = questions.filter((q) => q.selected !== false).length;

  const handleToggleQuestion = (id: string) => {
    onUpdateQuestions(
      questions.map((q) =>
        q.id === id ? { ...q, selected: q.selected === false } : q
      )
    );
  };

  const handleEditQuestion = (id: string, text: string) => {
    onUpdateQuestions(
      questions.map((q) => (q.id === id ? { ...q, question: text } : q))
    );
  };

  const handleCopyMessage = async () => {
    if (selectedCount === 0) return;
    try {
      await navigator.clipboard.writeText(previewMessage);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted context.
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-[2.5px] border-ink bg-canvas p-3">
        <span className="font-mono text-xs font-bold uppercase text-ink">
          Channel Tone ({selectedCount} selected)
        </span>
        <div
          role="group"
          aria-label="Channel Tone Switcher"
          className="inline-flex border-[2.5px] border-ink bg-surface"
        >
          <button
            type="button"
            onClick={() => onToneChange("whatsapp")}
            className={`cursor-pointer border-r-[2.5px] border-ink px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
              tone === "whatsapp"
                ? "bg-accent text-ink"
                : "bg-surface text-ink hover:bg-neutral-tag"
            }`}
          >
            WhatsApp / Chat
          </button>
          <button
            type="button"
            onClick={() => onToneChange("email")}
            className={`cursor-pointer px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
              tone === "email"
                ? "bg-accent text-ink"
                : "bg-surface text-ink hover:bg-neutral-tag"
            }`}
          >
            Formal Email
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {questions.map((question) => {
          const isSelected = question.selected !== false;
          return (
            <article
              key={question.id}
              className={`border-[2.5px] border-ink bg-surface p-4 shadow-[3px_3px_0px_#111111] ${
                isSelected ? "" : "opacity-65"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  aria-label={`Include question: ${question.question}`}
                  onChange={() => handleToggleQuestion(question.id)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                        question.priority === "blocker"
                          ? "bg-missing text-ink"
                          : "bg-unclear text-ink"
                      }`}
                    >
                      {question.priority.toUpperCase()}
                    </span>
                    <span className="border-2 border-ink bg-neutral-tag px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-ink">
                      {question.pillar.replace(/_/g, " ").toUpperCase()}
                    </span>
                  </div>

                  <textarea
                    rows={2}
                    value={question.question}
                    aria-label="Edit client question"
                    onChange={(e) =>
                      handleEditQuestion(question.id, e.target.value)
                    }
                    className="w-full resize-y border-2 border-ink bg-canvas p-2.5 font-heading text-sm font-bold text-ink focus:bg-surface focus:outline-none"
                  />

                  <p className="font-sans text-xs text-ink/80">
                    Why it matters: {question.why_it_matters}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="space-y-3 border-[2.5px] border-ink bg-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
            Live Message Preview
          </h3>
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={handleCopyMessage}
            className="cursor-pointer border-[2.5px] border-ink bg-accent px-4 py-2 font-mono text-xs font-bold uppercase text-ink shadow-[4px_4px_0px_#111111] transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? "✓ Copied!" : "Copy Message for Client"}
          </button>
          <span className="sr-only" aria-live="polite">
            {copied ? "Client message copied to clipboard." : ""}
          </span>
        </div>

        <pre className="overflow-x-auto whitespace-pre-wrap border-2 border-ink bg-surface p-4 font-sans text-sm leading-relaxed text-ink">
          {previewMessage}
        </pre>
      </section>
    </div>
  );
}
