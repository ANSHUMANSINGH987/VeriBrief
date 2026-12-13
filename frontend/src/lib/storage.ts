import type { AnalyzeResponse, WorkspaceState } from "@/types/veribrief";

export const WORKSPACE_STORAGE_KEY = "veribrief_workspace_v1";
const WORKSPACE_CHANGE_EVENT = "veribrief:workspace-change";

let cachedRaw: string | null = null;
let cachedWorkspace: WorkspaceState | null = null;

function parseWorkspace(raw: string): WorkspaceState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.analysis ||
      !Array.isArray(parsed.brief_fields) ||
      !Array.isArray(parsed.deliverables_checklist) ||
      !Array.isArray(parsed.out_of_scope_guard) ||
      !Array.isArray(parsed.client_questions)
    ) {
      return null;
    }

    return {
      analysis: parsed.analysis,
      brief_fields: parsed.brief_fields,
      deliverables_checklist: parsed.deliverables_checklist,
      out_of_scope_guard: parsed.out_of_scope_guard,
      client_questions: parsed.client_questions.map((q) => ({
        ...q,
        selected: q.selected ?? true,
      })),
      question_tone: parsed.question_tone === "email" ? "email" : "whatsapp",
      last_updated:
        typeof parsed.last_updated === "string"
          ? parsed.last_updated
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function createWorkspaceFromAnalysis(
  analysis: AnalyzeResponse
): WorkspaceState {
  return {
    analysis,
    brief_fields: analysis.brief_fields.map((field) => ({ ...field })),
    deliverables_checklist: analysis.deliverables_checklist.map((item) => ({
      ...item,
    })),
    out_of_scope_guard: [...analysis.out_of_scope_guard],
    client_questions: analysis.client_questions.map((question) => ({
      ...question,
      selected: question.selected ?? true,
    })),
    question_tone: "whatsapp",
    last_updated: new Date().toISOString(),
  };
}

export function loadWorkspace(): WorkspaceState | null {
  return getWorkspaceSnapshot();
}

export function getWorkspaceSnapshot(): WorkspaceState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedWorkspace;
    }
    cachedRaw = raw;
    cachedWorkspace = raw ? parseWorkspace(raw) : null;
    return cachedWorkspace;
  } catch {
    return cachedWorkspace;
  }
}

export function getServerWorkspaceSnapshot(): WorkspaceState | null {
  return null;
}

export function subscribeWorkspace(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WORKSPACE_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener(WORKSPACE_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(WORKSPACE_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function saveWorkspace(state: WorkspaceState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const raw = JSON.stringify(state);
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedWorkspace = state;
    window.dispatchEvent(new Event(WORKSPACE_CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly.
  }
}

export function clearWorkspace(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    cachedRaw = null;
    cachedWorkspace = null;
    window.dispatchEvent(new Event(WORKSPACE_CHANGE_EVENT));
  } catch {
    // Ignore storage errors cleanly.
  }
}
