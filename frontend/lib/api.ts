import type {
  Company,
  DocumentResponse,
  EvaluationSummary,
  Method,
  SearchParams,
  SearchResponse,
  SourceInfo,
} from "./types";

const RAW_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const BASE = RAW_BASE.replace(/\/+$/, "");

/** Non-2xx response from the Moneta API. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`API request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { signal, cache: "no-store" });
  if (!res.ok) {
    throw new ApiError(res.status);
  }
  return (await res.json()) as T;
}

/** Run the single search path on the server (`GET /search`). */
export function search(params: SearchParams, signal?: AbortSignal): Promise<SearchResponse> {
  const qs = new URLSearchParams({
    q: params.q,
    method: params.method,
    sources: params.sources.join(","),
    k: String(params.k),
  });
  if (params.offset) {
    qs.set("offset", String(params.offset));
  }
  if (params.company) {
    qs.set("company", params.company);
  }
  if (params.items && params.items.length > 0) {
    qs.set("items", params.items.join(","));
  }
  return request<SearchResponse>(`/search?${qs.toString()}`, signal);
}

/** Full document with explanation for one result id (`GET /document/{id}`). */
export function getDocument(
  id: string,
  q: string,
  method: Method,
  signal?: AbortSignal,
): Promise<DocumentResponse> {
  const qs = new URLSearchParams({ q, method });
  return request<DocumentResponse>(`/document/${encodeURIComponent(id)}?${qs.toString()}`, signal);
}

export function getSources(signal?: AbortSignal): Promise<SourceInfo[]> {
  return request<SourceInfo[]>("/sources", signal);
}

export function getCompanies(signal?: AbortSignal): Promise<Company[]> {
  return request<Company[]>("/companies", signal);
}

/** Published evaluation numbers; `null` when the API has none yet (404). */
export async function getEvaluation(signal?: AbortSignal): Promise<EvaluationSummary | null> {
  try {
    return await request<EvaluationSummary>("/evaluation", signal);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}
