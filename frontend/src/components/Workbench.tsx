"use client";

import { useMemo, useState } from "react";
import { AuditTab, type AuditFilter } from "@/components/AuditTab";
import { BriefTab } from "@/components/BriefTab";
import { OriginalRequestPane } from "@/components/OriginalRequestPane";
import { QuestionsTab } from "@/components/QuestionsTab";
import { ReadinessBar } from "@/components/ReadinessBar";
import { recalculateReadiness } from "@/lib/readiness";
import type {
  BriefField,
  ChecklistItem,
  ClientQuestion,
  QuestionTone,
  WorkspaceState,
} from "@/types/veribrief";

type WorkbenchTab = "audit" | "brief" | "questions";

interface WorkbenchProps {
  workspace: WorkspaceState;
  onUpdateWorkspace: (updater: (prev: WorkspaceState) => WorkspaceState) => void;
}

export function Workbench({ workspace, onUpdateWorkspace }: WorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("audit");
  const [auditFilter, setAuditFilter] = useState<AuditFilter>("all");
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [syncSource, setSyncSource] = useState<"left" | "right" | null>(null);

  const liveReadiness = useMemo(
    () => recalculateReadiness(workspace.brief_fields),
    [workspace.brief_fields]
  );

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

  const handleUpdateBriefFields = (briefFields: BriefField[]) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      brief_fields: briefFields,
    }));
  };

  const handleUpdateChecklist = (checklist: ChecklistItem[]) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      deliverables_checklist: checklist,
    }));
  };

  const handleUpdateOutOfScopeGuard = (guards: string[]) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      out_of_scope_guard: guards,
    }));
  };

  const handleToneChange = (tone: QuestionTone) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      question_tone: tone,
    }));
  };

  const handleUpdateQuestions = (questions: ClientQuestion[]) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      client_questions: questions,
    }));
  };

  const tabs: Array<{ key: WorkbenchTab; label: string }> = [
    { key: "audit", label: "1. Scope Audit" },
    { key: "brief", label: "2. Editable Brief & Checklist" },
    { key: "questions", label: "3. Client Questions" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <ReadinessBar
        readiness={liveReadiness}
        verificationStats={workspace.analysis.verification_stats}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:sticky lg:top-6 lg:col-span-5">
          <OriginalRequestPane
            rawRequest={workspace.analysis.raw_request}
            auditItems={workspace.analysis.audit_items}
            activeItemId={activeItemId}
            syncSource={syncSource}
            onSelectItem={handleSelectFromLeft}
          />
        </div>

        <section className="nb-card min-w-0 p-5 lg:col-span-7">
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
                  id={`tab-${tab.key}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`tabpanel-${tab.key}`}
                  onClick={() => setActiveTab(tab.key)}
                  className={`cursor-pointer border-[2.5px] border-ink px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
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

          <div
            role="tabpanel"
            id={`tabpanel-${activeTab}`}
            aria-labelledby={`tab-${activeTab}`}
          >
            {activeTab === "audit" && (
              <AuditTab
                auditItems={workspace.analysis.audit_items}
                filter={auditFilter}
                activeItemId={activeItemId}
                syncSource={syncSource}
                onFilterChange={setAuditFilter}
                onSelectItem={handleSelectFromRight}
              />
            )}

            {activeTab === "brief" && (
              <BriefTab
                briefFields={workspace.brief_fields}
                checklist={workspace.deliverables_checklist}
                outOfScopeGuard={workspace.out_of_scope_guard}
                onUpdateBriefFields={handleUpdateBriefFields}
                onUpdateChecklist={handleUpdateChecklist}
                onUpdateOutOfScopeGuard={handleUpdateOutOfScopeGuard}
              />
            )}

            {activeTab === "questions" && (
              <QuestionsTab
                questions={workspace.client_questions}
                tone={workspace.question_tone}
                onToneChange={handleToneChange}
                onUpdateQuestions={handleUpdateQuestions}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
