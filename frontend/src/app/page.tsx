"use client";

import { useState } from "react";
import { IntakePanel, TopBar } from "@/components/IntakePanel";
import { Workbench } from "@/components/Workbench";
import { analyzeRequest, ApiError } from "@/lib/api";
import type { SampleRequest } from "@/lib/samples";
import type { AnalyzeResponse, ProjectType } from "@/types/veribrief";

export default function Home() {
  const [rawRequest, setRawRequest] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("general");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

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
      setResult(response);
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

  const handleSelectSample = (sample: SampleRequest) => {
    setRawRequest(sample.text);
    setProjectType(sample.projectType);
    setError(null);
  };

  const handleNewRequest = () => {
    setResult(null);
    setError(null);
    setRawRequest("");
    setProjectType("general");
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <TopBar showNewRequest={Boolean(result)} onNewRequest={handleNewRequest} />

      <main className="flex-1 px-4 py-8 sm:px-6">
        {result ? (
          <Workbench result={result} />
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
    </div>
  );
}
