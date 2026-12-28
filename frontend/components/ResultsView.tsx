"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DocPanel } from "./DocPanel";
import { FilterMenu } from "./FilterMenu";
import { NoResults } from "./NoResults";
import { ResultPanels } from "./ResultPanels";
import { SearchBar } from "./SearchBar";
import { SearchOptions } from "./SearchOptions";
import { TopBar } from "./TopBar";
import { ArrowDown } from "./animate-ui/icons/arrow-down";
import { RefreshCw } from "./animate-ui/icons/refresh-cw";
import { X } from "./animate-ui/icons/x";
import { Button } from "./ui/button";
import { CheckRow } from "./ui/checkbox";
import { RemovableChip } from "./ui/chip";
import { Rise } from "./ui/rise";
import { Skeleton } from "./ui/skeleton";
import { CHIP, ICON, LABEL } from "./ui/styles";
import { getCompanies, search } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";
import { ITEM_LABEL, SOURCE_CHECK_LABEL, TAG_LABEL } from "@/lib/static";
import {
  DEFAULT_METHOD,
  PAGE_SIZE,
  hrefFor,
  parseState,
  type ResultsState,
} from "@/lib/url";
import {
  SOURCES,
  type Method,
  type Company,
  type SearchResponse,
  type Source,
  type TenkItem,
} from "@/lib/types";

const SLOW_AFTER_MS = 6000;

/** Everything that changes the search request. `attempt` lets "Try again" re-run the same query. */
interface SearchKey {
  q: string;
  method: Method;
  sources: Source[];
  company: string;
  items: TenkItem[];
  view: Source | "";
  page: number;
  attempt: number;
}

interface Reply {
  key: string;
  data?: SearchResponse;
  failed?: boolean;
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

/** Results page: URL-driven state, one search request per change, panels and document dialog. */
export function ResultsView() {
  const router = useRouter();
  const state: ResultsState = parseState(useSearchParams());
  const companies = useLoadable(getCompanies);
  const companyList: Company[] =
    companies.status === "ready" ? companies.data : [];

  const [attempt, setAttempt] = useState(0);
  const [reply, setReply] = useState<Reply | null>(null);
  const [slowKey, setSlowKey] = useState<string | null>(null);

  const key = JSON.stringify({
    q: state.q,
    method: state.method,
    sources: state.sources,
    company: state.company,
    items: state.items,
    view: state.view,
    page: state.page,
    attempt,
  } satisfies SearchKey);

  useEffect(() => {
    const request = JSON.parse(key) as SearchKey;
    if (request.q === "") return;
    const controller = new AbortController();
    const timer = setTimeout(() => setSlowKey(key), SLOW_AFTER_MS);
    search(
      {
        q: request.q,
        method: request.method,
        sources: request.view ? [request.view] : request.sources,
        k: request.view ? PAGE_SIZE : 3,
        offset: request.view ? (request.page - 1) * PAGE_SIZE : 0,
        company: request.company || undefined,
        items: request.items,
      },
      controller.signal,
    ).then(
      (data) => {
        if (!controller.signal.aborted) setReply({ key, data });
      },
      () => {
        if (!controller.signal.aborted) setReply({ key, failed: true });
      },
    );
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [key]);

  // Keep the last answer on screen while a changed request is in flight; only the current key's failure is shown.
  const current = reply?.key === key ? reply : undefined;
  // Keep the last answer on screen while a changed request loads, but not across overview <-> single-source views.
  const shown =
    reply &&
    (reply.key === key ||
      (JSON.parse(reply.key) as SearchKey).view === state.view)
      ? reply.data
      : undefined;
  const waiting = current === undefined;
  const failed = current?.failed === true;
  const slow = waiting && slowKey === key;

  const noMatches =
    shown !== undefined &&
    shown.totals.glossary + shown.totals.fiqa + shown.totals.tenk === 0;
  const selected = SOURCES.filter((s) => state.sources.includes(s));
  // Only for the query on screen: `shown` can still hold the previous answer while loading.
  const suggestion = shown?.query === state.q.trim() ? shown.did_you_mean : null;
  const companyName =
    companyList.find((c) => c.ticker === state.company)?.name ?? state.company;

  const status = failed
    ? "Offline"
    : shown
      ? shown.totals.glossary + shown.totals.fiqa + shown.totals.tenk === 0
        ? `0 matches · ${seconds(shown.took_ms)}`
        : `${selected.length} sources · ${seconds(shown.took_ms)}`
      : "Searching…";

  /** Any change to the query, sources or filters starts again at page 1 of that view. */
  function go(next: ResultsState) {
    const view = next.view && next.sources.includes(next.view) ? next.view : "";
    router.push(hrefFor({ ...next, view, page: 1 }), { scroll: false });
  }

  function toggleSource(source: Source) {
    const next = state.sources.includes(source)
      ? state.sources.filter((s) => s !== source)
      : SOURCES.filter((s) => s === source || state.sources.includes(s));
    go({ ...state, sources: next });
  }

  return (
    <>
      <TopBar crumb="Results" status={status} />
      <div className="flex flex-1 justify-center px-8 pt-12 pb-24 max-desk:px-4 max-desk:pt-6 max-desk:pb-12">
        <div className="flex w-full max-w-[880px] flex-col gap-12 max-desk:gap-10">
          <Rise index={0}>
            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex items-center gap-2 max-desk:relative max-desk:flex-wrap">
                <SearchBar
                  key={state.q}
                  size="compact"
                  initialValue={state.q}
                  tourId="results-search"
                  onSubmit={(q) => go({ ...state, q, doc: "" })}
                />
                <div className="contents max-desk:flex max-desk:flex-[1_0_100%] max-desk:gap-2 max-desk:[&>*]:flex-1">
                  <FilterMenu state={state} companies={companyList} />
                  <SearchOptions state={state} />
                </div>
              </div>

              {!state.view && (
                <div
                  className="flex flex-wrap items-center gap-2 max-desk:flex-col max-desk:items-start max-desk:gap-0"
                  role="group"
                  aria-labelledby="search-in-label"
                  data-tour="search-in"
                >
                  <span id="search-in-label" className={LABEL}>
                    Search in
                  </span>
                  {SOURCES.map((source) => {
                    const checked = state.sources.includes(source);
                    return (
                      <CheckRow
                        key={source}
                        checked={checked}
                        disabled={checked && state.sources.length === 1}
                        onCheckedChange={() => toggleSource(source)}
                      >
                        {SOURCE_CHECK_LABEL[source]}
                      </CheckRow>
                    );
                  })}
                </div>
              )}

              {state.q === "" && (
                <p className="text-sm text-muted">
                  Type a question to search the three sources.
                </p>
              )}

              {state.q !== "" && (
                <>
                  {suggestion && (
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span>Did you mean</span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => go({ ...state, q: suggestion, doc: "" })}
                      >
                        {suggestion}
                      </Button>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
                    <span>
                      {noMatches
                        ? "0 sources matched"
                        : `${state.view ? 1 : selected.length} ${state.view ? "source" : "sources"} searched`}
                      {shown ? ` · ${seconds(shown.took_ms)}` : ""}
                    </span>
                    {shown && shown.expanded_terms.length > 0 && (
                      <>
                        <span>Also searched:</span>
                        {shown.expanded_terms.map((term) => (
                          <span key={term} className={CHIP}>
                            {term}
                          </span>
                        ))}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => go({ ...state, method: DEFAULT_METHOD })}
                        >
                          <X {...ICON} />
                          Turn off expansion
                        </Button>
                      </>
                    )}
                  </div>

                  {(state.company !== "" || state.items.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={LABEL}>filters:</span>
                      {state.company !== "" && (
                        <RemovableChip
                          label={`filings: ${companyName}`}
                          removeLabel="Remove company filter"
                          onRemove={() => go({ ...state, company: "" })}
                        />
                      )}
                      {state.items.map((item) => (
                        <RemovableChip
                          key={item}
                          label={`filings: Item ${item} (${ITEM_LABEL[item]})`}
                          removeLabel={`Remove Item ${item} filter`}
                          onRemove={() =>
                            go({
                              ...state,
                              items: state.items.filter((i) => i !== item),
                            })
                          }
                        />
                      ))}
                    </div>
                  )}

                  {!noMatches && !state.view && (
                    <nav
                      className="flex flex-wrap items-center gap-2 border-t border-line pt-3 font-mono text-xs text-muted"
                      aria-label="Jump to panel"
                    >
                      <span>Jump to</span>
                      {selected.map((source) => (
                        <Button key={source} asChild variant="secondary" size="sm">
                          <a href={`#panel-${source}`}>
                            {TAG_LABEL[source]}
                            <ArrowDown {...ICON} />
                          </a>
                        </Button>
                      ))}
                    </nav>
                  )}
                </>
              )}
            </div>
          </Rise>

          {state.q !== "" && (
            <>
              {failed && (
                <Rise index={0}>
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line px-6 py-4">
                    <p>Could not reach the search server.</p>
                    <Button
                      variant="secondary"
                      onClick={() => setAttempt((a) => a + 1)}
                    >
                      <RefreshCw {...ICON} />
                      Try again
                    </Button>
                  </div>
                </Rise>
              )}

              {!failed && waiting && !shown && slow && (
                <p className="text-sm text-muted">
                  The server is waking up. This can take about a minute.
                </p>
              )}

              {!failed && !shown && (
                <Rise index={0}>
                  <div className="flex flex-col gap-4" aria-label="Searching">
                    <Skeleton className="h-40 rounded-lg" />
                    <Skeleton className="h-40 rounded-lg" />
                  </div>
                </Rise>
              )}

              {!failed &&
                shown &&
                (shown.totals.glossary +
                  shown.totals.fiqa +
                  shown.totals.tenk ===
                0 ? (
                  <NoResults />
                ) : (
                  <ResultPanels state={state} data={shown} />
                ))}
            </>
          )}
        </div>
      </div>

      <DocPanel docId={state.doc} state={state} results={shown} />
    </>
  );
}
