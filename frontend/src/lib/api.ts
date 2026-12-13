import type { AnalyzeRequest, AnalyzeResponse } from "@/types/veribrief";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ValidationDetailItem {
  loc?: Array<string | number>;
  msg?: string;
}

function formatErrorDetail(detail: unknown): string | null {
  if (typeof detail === "string" && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail)) {
    const parts = detail
      .map((entry: ValidationDetailItem) => {
        if (!entry || typeof entry !== "object") return null;
        const msg = typeof entry.msg === "string" ? entry.msg : null;
        if (!msg) return null;
        const field = Array.isArray(entry.loc)
          ? entry.loc[entry.loc.length - 1]
          : null;
        return field && field !== "body" ? `${String(field)}: ${msg}` : msg;
      })
      .filter((item): item is string => Boolean(item));
    if (parts.length > 0) {
      return parts.join("; ");
    }
  }
  return null;
}

export async function analyzeRequest(
  payload: AnalyzeRequest
): Promise<AnalyzeResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    const target = API_BASE || "this origin (/api/analyze)";
    throw new ApiError(
      `Unable to reach the VeriBrief API at ${target}. Please try again.`
    );
  }

  if (!response.ok) {
    let parsedDetail: string | null = null;
    try {
      const errorBody = (await response.json()) as { detail?: unknown };
      parsedDetail = formatErrorDetail(errorBody?.detail);
    } catch {
      parsedDetail = null;
    }

    if (response.status === 422) {
      throw new ApiError(
        parsedDetail ||
          "Input validation failed. Client request must be between 10 and 5000 characters.",
        422
      );
    }

    if (response.status === 429) {
      throw new ApiError(
        parsedDetail ||
          "Rate limit exceeded (max 20 requests per minute). Please wait a moment and retry.",
        429
      );
    }

    throw new ApiError(
      parsedDetail ||
        `Server error (${response.status}) while auditing the request. Please try again.`,
      response.status
    );
  }

  try {
    return (await response.json()) as AnalyzeResponse;
  } catch {
    throw new ApiError(
      "Received an invalid response format from the VeriBrief API.",
      response.status
    );
  }
}
