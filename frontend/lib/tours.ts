/** Guided tours (driver.js): which element to spotlight and what to say. Copy follows the app's plain-language rules. */

export type TourId = "home" | "results" | "site";

export interface TourStep {
  /** CSS selector; omit for a centred message. Steps whose element is missing or hidden are skipped. */
  element?: string;
  title: string;
  description: string;
  side?: "top" | "right" | "bottom" | "left";
}

const TRIGGER: TourStep = {
  element: '[data-tour="tour-trigger"]',
  title: "Reopen this tour",
  description: "Open it again from here whenever you like. It follows the page you are on.",
  side: "right",
};

export const TOURS: Record<TourId, readonly TourStep[]> = {
  home: [
    {
      title: "Welcome to Moneta",
      description:
        "Ask a finance question and compare a definition, investor answers and real company filings. This tour takes about a minute.",
    },
    {
      element: '[data-tour="home-search"]',
      title: "Ask in plain words",
      description: "Type a question the way you would say it, or just a term. You do not need the jargon first.",
      side: "bottom",
    },
    {
      element: '[data-tour="examples"]',
      title: "Not sure what to ask?",
      description: "Pick an example to see how a search looks.",
      side: "top",
    },
    {
      element: '[data-tour="sources"]',
      title: "Three sources, ranked separately",
      description:
        "A glossary for definitions, investor answers for opinions, and annual reports for real wording. Each source gets its own panel.",
      side: "top",
    },
    {
      element: 'nav[aria-label="Primary"]',
      title: "Where the data comes from",
      description: "About the data lists every source and its license. Evaluation shows how well each ranking method works.",
      side: "right",
    },
    TRIGGER,
  ],
  results: [
    {
      element: '[data-tour="results-search"]',
      title: "Refine your question",
      description: "Change the words and search again. Everything else on this page stays as you set it.",
      side: "bottom",
    },
    {
      element: '[data-tour="search-in"]',
      title: "Choose your sources",
      description: "Untick a source to leave it out. At least one always stays on.",
      side: "bottom",
    },
    {
      element: '[data-tour="filter-trigger"]',
      title: "Narrow the filings",
      description: "Filter by company or by report section: business, risk factors or MD&A. Only the filings panel is filtered.",
      side: "bottom",
    },
    {
      element: '[data-tour="options-trigger"]',
      title: "Compare ranking methods",
      description: "Switch between BM25, tuned BM25, synonyms and RM3 to see how expansion changes the results, or hide the scores.",
      side: "bottom",
    },
    {
      element: '[data-tour="panel"]',
      title: "One panel per source",
      description:
        "Each source is ranked on its own, so scores are not comparable across panels. Community answers are opinions, not advice.",
      side: "top",
    },
    {
      element: '[data-tour="result-card"]',
      title: "Open a result",
      description: "Your words are highlighted. Open a result to read the full text and see how much each word added to its score.",
      side: "top",
    },
    {
      element: '[data-tour="panel-action"]',
      title: "See every result",
      description: "View all pages through up to 1,000 results of one source.",
      side: "left",
    },
    TRIGGER,
  ],
  site: [
    {
      title: "Moneta",
      description:
        "Moneta searches a glossary, investor answers and annual reports, one panel per source. Use search to try it.",
    },
    {
      element: 'nav[aria-label="Primary"]',
      title: "Move around",
      description: "Search, how it works, the data behind it and the evaluation are one click away.",
      side: "right",
    },
    TRIGGER,
  ],
};

/** Tour that matches the page. Only `home` and `results` start by themselves. */
export function tourFor(pathname: string): TourId {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/search")) return "results";
  return "site";
}

/** Element that must exist before an automatic tour starts. */
export const READY_SELECTOR: Partial<Record<TourId, string>> = {
  home: '[data-tour="home-search"]',
  results: '[data-tour="panel"]',
};
