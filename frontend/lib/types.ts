/** Shapes served by the Moneta API (plan Step 7). */

export const SOURCES = ["glossary", "fiqa", "tenk"] as const;
export type Source = (typeof SOURCES)[number];

export const METHODS = ["bm25", "bm25_tuned", "synonyms", "rm3"] as const;
export type Method = (typeof METHODS)[number];

export const ITEMS = ["1", "1A", "7"] as const;
export type TenkItem = (typeof ITEMS)[number];

export interface GlossaryMeta {
  slug: string;
}

export interface FiqaMeta {
  post_id: string;
  question: string | null;
}

export interface TenkMeta {
  cik: number;
  company: string;
  ticker: string;
  year: number;
  item: TenkItem;
  item_label: string;
  passage: number;
  passage_count: number;
}

export interface ResultBase {
  id: string;
  title: string;
  snippet_html: string;
  score: number;
}

export interface GlossaryResult extends ResultBase {
  meta: GlossaryMeta;
}

export interface FiqaResult extends ResultBase {
  meta: FiqaMeta;
}

export interface TenkResult extends ResultBase {
  meta: TenkMeta;
}

export interface SearchPanels {
  glossary: GlossaryResult[];
  fiqa: FiqaResult[];
  tenk: TenkResult[];
}

export type Totals = Record<Source, number>;

export interface SearchResponse {
  query: string;
  method: Method;
  expanded_terms: string[];
  /** The query with typos corrected, or null. The search itself uses the query as typed. */
  did_you_mean: string | null;
  took_ms: number;
  totals: Totals;
  offset: number;
  panels: SearchPanels;
}

export interface ExplainRow {
  term: string;
  tf: number;
  score: number;
  score_share: number;
  expanded: boolean;
}

interface DocumentBase {
  id: string;
  title: string;
  text_html: string;
  prev_id: string | null;
  next_id: string | null;
  explain: ExplainRow[];
  total_score: number;
}

export interface GlossaryDocument extends DocumentBase {
  source: "glossary";
  meta: GlossaryMeta;
}

export interface FiqaDocument extends DocumentBase {
  source: "fiqa";
  meta: FiqaMeta;
}

export interface TenkDocument extends DocumentBase {
  source: "tenk";
  meta: TenkMeta;
}

export type DocumentResponse = GlossaryDocument | FiqaDocument | TenkDocument;

export interface SourceInfo {
  key: Source;
  name: string;
  description: string;
  size: string;
  years: string;
  license: string;
  url: string;
  used_as: string;
}

export interface Company {
  cik: number;
  ticker: string;
  name: string;
}

export interface EvaluationRun {
  run: string;
  method: string;
  label: string;
  description: string;
  ndcg10_fiqa: number | null;
  p5_tenk: number | null;
}

export interface EvaluationSummary {
  runs: EvaluationRun[];
  test_queries: number | null;
}

export interface SearchParams {
  q: string;
  method: Method;
  sources: readonly Source[];
  k: number;
  offset?: number;
  company?: string;
  items?: readonly TenkItem[];
}
