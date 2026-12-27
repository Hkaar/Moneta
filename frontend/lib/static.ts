import type { Method, Source, TenkItem } from "./types";

/** Display names used before (or without) the API's `/sources` response. */
export const SOURCE_NAMES: Record<Source, string> = {
  glossary: "SEC investing glossary",
  fiqa: "FiQA investor Q&A",
  tenk: "10-K annual reports (2020)",
};

/** Tag label per source (design copy). */
export const TAG_LABEL: Record<Source, string> = {
  glossary: "Definition",
  fiqa: "Community answers",
  tenk: "Seen in filings",
};

/** Noun used in the document panel position line. */
export const SOURCE_NOUN: Record<Source, string> = {
  glossary: "definition",
  fiqa: "community answers",
  tenk: "filings",
};

/** Filter checkbox labels in the results header ("search in:"). */
export const SOURCE_CHECK_LABEL: Record<Source, string> = {
  glossary: "Glossary",
  fiqa: "Community answers",
  tenk: "Filings",
};

export const PANEL_TITLE: Record<Source, string> = {
  glossary: "What does this term mean?",
  fiqa: "What do other investors say?",
  tenk: "How do real companies describe it?",
};

/** Plural noun in the overview "View all N …" button. */
export const VIEW_ALL_NOUN: Record<Source, string> = {
  glossary: "definitions",
  fiqa: "community answers",
  tenk: "filing passages",
};

export const ITEM_LABEL: Record<TenkItem, string> = {
  "1": "Business",
  "1A": "Risk factors",
  "7": "MD&A",
};

export const METHOD_OPTIONS: ReadonlyArray<{ value: Method; label: string }> = [
  { value: "bm25", label: "BM25" },
  { value: "bm25_tuned", label: "BM25 tuned" },
  { value: "synonyms", label: "+ synonyms" },
  { value: "rm3", label: "+ RM3" },
];

export const EXAMPLE_QUERIES = [
  "what is an index fund",
  "why do companies buy back stock",
  "how do companies describe inflation risk",
] as const;

/** Home source cards: static design copy; the API supplies only names. */
export const HOME_SOURCE_COPY: Record<Source, { body: string; meta: string }> = {
  glossary: {
    body: "Plain-language definitions of investing terms.",
    meta: "1 definition per search",
  },
  fiqa: {
    body: "57,638 answers written by investors, 2009–2017.",
    meta: "opinions, not advice",
  },
  tenk: {
    body: "Passages from companies' yearly SEC filings.",
    meta: "real company language",
  },
};

export const FOOTER_NOTE = "Copyright © 2026. Group 8, All rights reserved.";

export const NAV_ITEMS = [
  { label: "Search", href: "/" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "About the data", href: "/about" },
  { label: "Evaluation", href: "/evaluation" },
] as const;

/** Topbar breadcrumb per route. */
export function crumbFor(pathname: string): string {
  if (pathname.startsWith("/search")) return "Results";
  if (pathname.startsWith("/about")) return "About the data";
  if (pathname.startsWith("/evaluation")) return "Evaluation";
  return "Search";
}
