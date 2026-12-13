export type ProjectType = "general" | "website" | "app" | "design";

export type AuditStatus = "confirmed" | "unclear" | "missing";

export type AmbiguityCategory =
  | "subjective"
  | "optionality"
  | "unbounded"
  | "contradiction"
  | "none";

export type ScopePillar =
  | "deliverables"
  | "features"
  | "content_assets"
  | "timeline"
  | "constraints"
  | "responsibilities"
  | "definition_of_done";

export type QuestionTone = "whatsapp" | "email";

export interface QuoteSpan {
  start: number;
  end: number;
  text: string;
}

export interface AuditItem {
  id: string;
  pillar: ScopePillar;
  status: AuditStatus;
  title: string;
  detail: string;
  verbatim_quote: string | null;
  span: QuoteSpan | null;
  ambiguity_category: AmbiguityCategory;
  was_downgraded: boolean;
}

export interface BriefField {
  id: string;
  pillar: ScopePillar;
  label: string;
  value: string;
  status: AuditStatus;
  user_confirmed?: boolean;
}

export interface ChecklistItem {
  id: string;
  text: string;
  source_quote: string;
  checked: boolean;
  user_added?: boolean;
}

export interface ClientQuestion {
  id: string;
  priority: "blocker" | "clarifier";
  pillar: ScopePillar;
  question: string;
  why_it_matters: string;
  selected?: boolean;
}

export interface ReadinessScore {
  confirmed_pillars: number;
  total_pillars: 7;
  percentage: number;
  risk_level: "high" | "medium" | "low";
  label: string;
}

export interface AnalyzeRequest {
  raw_request: string;
  project_type: ProjectType;
}

export interface VerificationStats {
  quotes_verified: number;
  hallucinations_blocked: number;
  regex_flags_added: number;
  [key: string]: number;
}

export interface AnalyzeResponse {
  raw_request: string;
  project_type: ProjectType;
  readiness: ReadinessScore;
  audit_items: AuditItem[];
  brief_fields: BriefField[];
  deliverables_checklist: ChecklistItem[];
  out_of_scope_guard: string[];
  client_questions: ClientQuestion[];
  verification_stats: VerificationStats;
}

export interface WorkspaceState {
  analysis: AnalyzeResponse;
  brief_fields: BriefField[];
  deliverables_checklist: ChecklistItem[];
  out_of_scope_guard: string[];
  client_questions: ClientQuestion[];
  question_tone: QuestionTone;
  last_updated: string;
}
