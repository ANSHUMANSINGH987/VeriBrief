"use client";

import { useState, useSyncExternalStore } from "react";
import { IntakePanel, TopBar } from "@/components/IntakePanel";
import { Workbench } from "@/components/Workbench";
import { analyzeRequest, ApiError } from "@/lib/api";
import type { SampleRequest } from "@/lib/samples";
import {
  clearWorkspace,
  createWorkspaceFromAnalysis,
  getServerWorkspaceSnapshot,
  getWorkspaceSnapshot,
  saveWorkspace,
  subscribeWorkspace,
} from "@/lib/storage";
import type { ProjectType, WorkspaceState } from "@/types/veribrief";

export default function Home() {
  const [rawRequest, setRawRequest] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("general");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workspace = useSyncExternalStore(
    subscribeWorkspace,
    getWorkspaceSnapshot,
    getServerWorkspaceSnapshot
  );

  const runAudit = async () => {
    const trimmedLength = rawRequest.trim().length;
    if (trimmedLength < 10) {
      setError(
        "Please enter at least 10 non-whitespace characters before running an audit."
      );
      return;
    }
    if (rawRequest.length > 5000) {
      setError(
        "Client request exceeds the 5000-character limit. Please shorten the text and retry."
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await analyzeRequest({
        raw_request: rawRequest,
        project_type: projectType,
      });
      const nextWorkspace = createWorkspaceFromAnalysis(response);
      saveWorkspace(nextWorkspace);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred while auditing the request.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateWorkspace = (
    updater: (prev: WorkspaceState) => WorkspaceState
  ) => {
    const current = getWorkspaceSnapshot();
    if (!current) return;
    const updated: WorkspaceState = {
      ...updater(current),
      last_updated: new Date().toISOString(),
    };
    saveWorkspace(updated);
  };

  const handleSelectSample = (sample: SampleRequest) => {
    setRawRequest(sample.text);
    setProjectType(sample.projectType);
    setError(null);
  };

  const handleClearWorkspace = () => {
    clearWorkspace();
    setError(null);
    setRawRequest("");
    setProjectType("general");
  };

  return (
    <div className="flex flex-1 flex-col overflow-x-hidden bg-canvas">
      <TopBar
        showClearWorkspace={Boolean(workspace)}
        onClearWorkspace={handleClearWorkspace}
      />

      <main className="flex-1 px-4 py-8 sm:px-6">
        {workspace ? (
          <Workbench
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
          />
        ) : (
          <IntakePanel
            rawRequest={rawRequest}
            projectType={projectType}
            isLoading={isLoading}
            error={error}
            onRawRequestChange={(value) => {
              setRawRequest(value);
              if (error) setError(null);
            }}
            onProjectTypeChange={setProjectType}
            onSelectSample={handleSelectSample}
            onSubmit={runAudit}
            onRetry={runAudit}
          />
        )}
      </main>

      <footer className="border-t-[2.5px] border-ink bg-surface px-4 py-3 text-center sm:px-6">
        <p className="font-mono text-xs font-bold text-ink/80">
          VeriBrief by Team Alpha Gambit (Anshuman Singh) • Zero-Storage Privacy
          Mode
        </p>
      </footer>
    </div>
  );
}
