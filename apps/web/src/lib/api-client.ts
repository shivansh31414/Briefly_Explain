import type {
  ApiResponse,
  ClarificationQuestion,
  Decision,
  DeveloperHandoff,
  KnowledgeGraph,
  ProjectAnalysis,
  ProjectBrief,
} from "@briefready/shared";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly code: string = "NETWORK_ERROR",
    public readonly status?: number
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
  } catch {
    throw new ApiClientError(
      "Could not reach the BriefReady API server. Make sure the API is running.",
      "NETWORK_ERROR"
    );
  }

  let body: ApiResponse<T>;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      "Received an unexpected response from the server.",
      "INVALID_RESPONSE",
      response.status
    );
  }

  if (!response.ok || !body.success) {
    const err = body.success ? undefined : body.error;
    throw new ApiClientError(
      err?.message ?? "Request failed.",
      err?.code ?? "REQUEST_FAILED",
      response.status
    );
  }

  return body.data;
}

export const apiClient = {
  health() {
    return requestJson<{ status: string; mode: "live" | "mock"; model: string }>(
      "/api/health"
    );
  },

  analyzeRequest(originalRequest: string) {
    return requestJson<ProjectAnalysis>("/api/analysis", {
      method: "POST",
      body: JSON.stringify({ originalRequest }),
    });
  },

  regenerateQuestions(project: ProjectAnalysis) {
    return requestJson<{ questions: ClarificationQuestion[]; graph: KnowledgeGraph }>(
      `/api/analysis/${encodeURIComponent(project.id)}/questions`,
      {
        method: "POST",
        body: JSON.stringify({ project }),
      }
    );
  },

  generateTradeoffs(project: ProjectAnalysis, decisionIds?: string[]) {
    return requestJson<{ decisions: Decision[]; graph: KnowledgeGraph }>(
      `/api/analysis/${encodeURIComponent(project.id)}/tradeoffs`,
      {
        method: "POST",
        body: JSON.stringify({ project, decisionIds }),
      }
    );
  },

  generateBrief(project: ProjectAnalysis) {
    return requestJson<{ brief: ProjectBrief }>(
      `/api/analysis/${encodeURIComponent(project.id)}/brief`,
      {
        method: "POST",
        body: JSON.stringify({ project }),
      }
    );
  },

  generateHandoff(project: ProjectAnalysis) {
    return requestJson<{ handoff: DeveloperHandoff }>(
      `/api/analysis/${encodeURIComponent(project.id)}/handoff`,
      {
        method: "POST",
        body: JSON.stringify({ project }),
      }
    );
  },
};
