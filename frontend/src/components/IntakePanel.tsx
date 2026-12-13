"use client";

import { SAMPLE_REQUESTS, type SampleRequest } from "@/lib/samples";
import type { ProjectType } from "@/types/veribrief";

const PROJECT_TYPES: Array<{ value: ProjectType; label: string }> = [
  { value: "general", label: "General" },
  { value: "website", label: "Website" },
  { value: "app", label: "App" },
  { value: "design", label: "Design" },
];

interface TopBarProps {
  showClearWorkspace: boolean;
  onClearWorkspace: () => void;
}

export function TopBar({
  showClearWorkspace,
  onClearWorkspace,
}: TopBarProps) {
  return (
    <header className="border-b-[3px] border-ink bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-heading text-2xl font-bold tracking-tight text-ink">
            VeriBrief
          </span>
          <span className="border-[2.5px] border-ink bg-accent px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-ink">
            ALPHA GAMBIT // ZERO-INVENTION AUDIT
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="border-2 border-ink bg-canvas px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-ink/80">
            LOCAL ONLY • ZERO SERVER STORAGE
          </span>

          {showClearWorkspace && (
            <button
              type="button"
              onClick={onClearWorkspace}
              className="cursor-pointer border-[2.5px] border-ink bg-missing px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-ink shadow-[4px_4px_0px_#111111] transition-transform hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              Clear Workspace
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

interface IntakePanelProps {
  rawRequest: string;
  projectType: ProjectType;
  isLoading: boolean;
  error: string | null;
  onRawRequestChange: (value: string) => void;
  onProjectTypeChange: (value: ProjectType) => void;
  onSelectSample: (sample: SampleRequest) => void;
  onSubmit: () => void;
  onRetry: () => void;
}

export function IntakePanel({
  rawRequest,
  projectType,
  isLoading,
  error,
  onRawRequestChange,
  onProjectTypeChange,
  onSelectSample,
  onSubmit,
  onRetry,
}: IntakePanelProps) {
  const charCount = rawRequest.length;
  const trimmedCount = rawRequest.trim().length;
  const isLengthValid = trimmedCount >= 10 && charCount <= 5000;

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6">
      <div className="nb-card p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-ink">
              Audit a Client Request
            </h1>
            <p className="mt-1 font-sans text-sm text-ink/80">
              Paste a raw client message. Every confirmed detail is verified
              verbatim; unstated decisions remain explicit gaps.
            </p>
          </div>
          <span
            className={`border-2 border-ink px-2.5 py-1 font-mono text-xs font-bold ${
              charCount > 5000
                ? "bg-missing text-ink"
                : isLengthValid
                  ? "bg-confirmed text-ink"
                  : "bg-neutral-tag text-ink"
            }`}
          >
            {charCount} / 5000 chars (10–5000)
          </span>
        </div>

        <div className="space-y-5">
          <div>
            <label
              htmlFor="client-request-input"
              className="mb-2 block font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Raw Client Message
            </label>
            <textarea
              id="client-request-input"
              rows={7}
              value={rawRequest}
              onChange={(e) => onRawRequestChange(e.target.value)}
              disabled={isLoading}
              placeholder="Paste a WhatsApp message, email, or project note here..."
              className="w-full resize-y border-[3px] border-ink bg-canvas p-4 font-sans text-base leading-relaxed text-ink placeholder:text-ink/45 focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            />
          </div>

          <div className="space-y-2">
            <span className="block font-mono text-xs font-bold uppercase tracking-wider text-ink">
              Project Type (Optional)
            </span>
            <div className="flex flex-wrap gap-2">
              {PROJECT_TYPES.map((option) => {
                const selected = projectType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onProjectTypeChange(option.value)}
                    className={`cursor-pointer border-[2.5px] border-ink px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
                      selected
                        ? "bg-ink text-surface"
                        : "bg-surface text-ink hover:bg-neutral-tag"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block font-mono text-xs font-bold uppercase tracking-wider text-ink">
              1-Click Samples
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onSelectSample(sample)}
                  className="cursor-pointer border-[2.5px] border-ink bg-neutral-tag px-3 py-1.5 font-mono text-xs font-bold text-ink transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onSubmit}
              disabled={isLoading}
              className="cursor-pointer border-[3px] border-ink bg-accent px-6 py-3 font-heading text-base font-bold uppercase tracking-wide text-ink shadow-[5px_5px_0px_#111111] transition-transform hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-[1px_1px_0px_#111111] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Auditing Request..." : "Audit Request"}
            </button>
          </div>
        </div>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="nb-card space-y-4 p-6"
        >
          <div className="flex items-center gap-3">
            <span className="inline-block h-3.5 w-3.5 animate-pulse border-2 border-ink bg-accent" />
            <p className="font-mono text-sm font-bold text-ink">
              Extracting scope &amp; verifying verbatim quotes...
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="h-36 animate-pulse border-[2.5px] border-ink bg-neutral-tag md:col-span-5" />
            <div className="space-y-3 md:col-span-7">
              <div className="h-10 animate-pulse border-[2.5px] border-ink bg-neutral-tag" />
              <div className="h-24 animate-pulse border-[2.5px] border-ink bg-neutral-tag" />
            </div>
          </div>
        </div>
      )}

      {error && !isLoading && (
        <div
          role="alert"
          aria-live="polite"
          className="border-[3px] border-[#F87171] bg-surface p-5 shadow-[5px_5px_0px_#111111]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block border-2 border-ink bg-missing px-2 py-0.5 font-mono text-xs font-bold uppercase text-ink">
                Audit Error
              </span>
              <p className="font-sans text-sm font-medium text-ink">{error}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="cursor-pointer border-[2.5px] border-ink bg-surface px-4 py-1.5 font-mono text-xs font-bold uppercase text-ink shadow-[3px_3px_0px_#111111] transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-accent hover:shadow-[2px_2px_0px_#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
