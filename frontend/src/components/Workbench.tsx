"use client";

import { useState } from "react";
import { AuditTab, type AuditFilter } from "@/components/AuditTab";
import { OriginalRequestPane } from "@/components/OriginalRequestPane";
import { ReadinessBar } from "@/components/ReadinessBar";
import type { AnalyzeResponse } from "@/types/veribrief";

type WorkbenchTab = "audit" | "brief" | "questions";

interface WorkbenchProps {
  result: AnalyzeResponse;
}

export function Workbench({ result }: WorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("audit");
  const [auditFilter, setAuditFilter] = useState<AuditFilter>("all");
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [syncSource, setSyncSource] = useState<"left" | "right" | null>(null);

  const handleSelectFromLeft = (itemId: string) => {
    setActiveTab("audit");
    setAuditFilter("all");
    setActiveItemId(itemId);
    setSyncSource("left");
  };

  const handleSelectFromRight = (itemId: string) => {
    setActiveItemId(itemId);
    setSyncSource("right");
  };

  const tabs: Array<{ key: WorkbenchTab; label: string }> = [
    { key: "audit", label: "1. Scope Audit" },
    { key: "brief", label: "2. Editable Brief & Checklist" },
    { key: "questions", label: "3. Client Questions" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <ReadinessBar
        readiness={result.readiness}
        verificationStats={result.verification_stats}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <OriginalRequestPane
            rawRequest={result.raw_request}
            auditItems={result.audit_items}
            activeItemId={activeItemId}
            syncSource={syncSource}
            onSelectItem={handleSelectFromLeft}
          />
        </div>

        <section className="nb-card p-5 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Workbench Views"
            className="mb-5 flex flex-wrap gap-2 border-b-[2.5px] border-ink pb-4"
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className={`cursor-pointer border-[2.5px] border-ink px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                    isSelected
                      ? "bg-accent text-ink shadow-[3px_3px_0px_#111111]"
                      : "bg-surface text-ink hover:bg-neutral-tag"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "audit" && (
            <AuditTab
              auditItems={result.audit_items}
              filter={auditFilter}
              activeItemId={activeItemId}
              syncSource={syncSource}
              onFilterChange={setAuditFilter}
              onSelectItem={handleSelectFromRight}
            />
          )}

          {activeTab === "brief" && (
            <div className="space-y-6">
              <div className="border-2 border-ink bg-canvas px-3 py-2 font-mono text-xs font-bold text-ink">
                Read-only preview — inline editing and copy actions arrive in
                Phase 3.
              </div>

              <div className="space-y-3">
                <h3 className="font-heading text-lg font-bold text-ink">
                  Structured Project Brief
                </h3>
                <div className="space-y-2.5">
                  {result.brief_fields.map((field) => {
                    const isUnconfirmed = field.value === "[To be confirmed]";
                    return (
                      <div
                        key={field.id}
                        className="border-[2.5px] border-ink bg-surface p-3.5"
                      >
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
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
                        </div>
                        {isUnconfirmed ? (
                          <span className="inline-block border-2 border-ink bg-missing px-2 py-0.5 font-mono text-xs font-bold text-ink">
                            [To be confirmed]
                          </span>
                        ) : (
                          <p className="font-sans text-sm text-ink">
                            {field.value}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-heading text-lg font-bold text-ink">
                  Confirmed Deliverables Checklist
                </h3>
                {result.deliverables_checklist.length === 0 ? (
                  <p className="border-[2.5px] border-ink bg-canvas p-3.5 font-mono text-xs font-bold text-ink">
                    No confirmed deliverables or features verified yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {result.deliverables_checklist.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start gap-3 border-[2.5px] border-ink bg-surface p-3"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-block h-4 w-4 shrink-0 border-2 border-ink bg-canvas"
                        />
                        <div className="space-y-1">
                          <p className="font-sans text-sm font-semibold text-ink">
                            {item.text}
                          </p>
                          <p className="font-mono text-xs text-ink/75">
                            Source: &ldquo;{item.source_quote}&rdquo;
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-heading text-lg font-bold text-ink">
                  Explicitly Not Included Unless Confirmed
                </h3>
                <ul className="space-y-2">
                  {result.out_of_scope_guard.map((guard, index) => (
                    <li
                      key={`${index}-${guard.slice(0, 24)}`}
                      className="border-[2.5px] border-ink bg-canvas px-3.5 py-2.5 font-sans text-sm text-ink"
                    >
                      • {guard}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === "questions" && (
            <div className="space-y-4">
              <div className="border-2 border-ink bg-canvas px-3 py-2 font-mono text-xs font-bold text-ink">
                Read-only preview — tone switcher and 1-click copy arrive in
                Phase 3.
              </div>

              <div className="space-y-3">
                {result.client_questions.map((question) => (
                  <article
                    key={question.id}
                    className="border-[2.5px] border-ink bg-surface p-4 shadow-[3px_3px_0px_#111111]"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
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
                    <h3 className="font-heading text-base font-bold text-ink">
                      {question.question}
                    </h3>
                    <p className="mt-1.5 font-sans text-sm text-ink/80">
                      Why it matters: {question.why_it_matters}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
