import {
  ITEMS,
  METHODS,
  SOURCES,
  type Method,
  type Source,
  type TenkItem,
} from "./types";

export const DEFAULT_METHOD: Method = "bm25_tuned";

/** Everything the results page keeps in the URL. */
export interface ResultsState {
  q: string;
  method: Method;
  sources: Source[];
  scores: boolean;
  company: string;
  items: TenkItem[];
  doc: string;
  /** One source shown in full, paged; empty for the three-panel overview. */
  view: Source | "";
  /** 1-based page within `view`. */
  page: number;
}

/** Results per page in the single-source view. */
export const PAGE_SIZE = 10;
/** Deepest rank the API serves (offset + k). */
export const MAX_RESULTS = 1000;

/** Minimal read interface, satisfied by `URLSearchParams` and `ReadonlyURLSearchParams`. */
export interface ParamReader {
  get(name: string): string | null;
}

function isMethod(value: string): value is Method {
  return (METHODS as readonly string[]).includes(value);
}

function isSource(value: string): value is Source {
  return (SOURCES as readonly string[]).includes(value);
}

function isItem(value: string): value is TenkItem {
  return (ITEMS as readonly string[]).includes(value);
}

/** Read the results state from the URL; unknown values fall back to defaults. */
export function parseState(params: ParamReader): ResultsState {
  const method = params.get("method") ?? "";
  const requested = (params.get("sources") ?? "").split(",").filter(isSource);
  const sources =
    requested.length > 0
      ? SOURCES.filter((s) => requested.includes(s))
      : [...SOURCES];
  const items = (params.get("items") ?? "")
    .split(",")
    .filter(isItem)
    .filter((item, i, all) => all.indexOf(item) === i);
  const view = params.get("view") ?? "";
  const page = Number.parseInt(params.get("page") ?? "1", 10);
  return {
    q: (params.get("q") ?? "").trim(),
    method: isMethod(method) ? method : DEFAULT_METHOD,
    sources: [...sources],
    scores: params.get("scores") !== "0",
    company: (params.get("company") ?? "").trim(),
    items,
    doc: params.get("doc") ?? "",
    view: isSource(view) ? view : "",
    page:
      Number.isFinite(page) && page > 1
        ? Math.min(page, MAX_RESULTS / PAGE_SIZE)
        : 1,
  };
}

/** Serialise state; defaults are omitted so the URL stays short. */
export function hrefFor(state: ResultsState): string {
  const qs = new URLSearchParams();
  if (state.q) qs.set("q", state.q);
  if (state.method !== DEFAULT_METHOD) qs.set("method", state.method);
  if (state.sources.length !== SOURCES.length)
    qs.set("sources", state.sources.join(","));
  if (!state.scores) qs.set("scores", "0");
  if (state.company) qs.set("company", state.company);
  if (state.items.length > 0) qs.set("items", state.items.join(","));
  if (state.view) qs.set("view", state.view);
  if (state.view && state.page > 1) qs.set("page", String(state.page));
  if (state.doc) qs.set("doc", state.doc);
  const query = qs.toString();
  return query ? `/search?${query}` : "/search";
}

/** Link to a fresh search for `q` with default options. */
export function searchHref(q: string): string {
  return `/search?${new URLSearchParams({ q }).toString()}`;
}
