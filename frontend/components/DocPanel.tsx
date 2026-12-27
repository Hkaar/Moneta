"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "./animate-ui/icons/chevron-down";
import { ChevronLeft } from "./animate-ui/icons/chevron-left";
import { ChevronRight } from "./animate-ui/icons/chevron-right";
import { ChevronUp } from "./animate-ui/icons/chevron-up";
import { Tag } from "./Tag";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Rise } from "./ui/rise";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "./ui/sheet";
import { Skeleton } from "./ui/skeleton";
import { H2, H3, ICON, LABEL } from "./ui/styles";
import { getDocument } from "@/lib/api";
import { SOURCE_NOUN } from "@/lib/static";
import { hrefFor, type ResultsState } from "@/lib/url";
import {
  SOURCES,
  type DocumentResponse,
  type Method,
  type ResultBase,
  type SearchResponse,
  type Source,
} from "@/lib/types";

const EXPLAIN_KEY = "moneta.doc.explain";

interface Reply {
  key: string;
  doc?: DocumentResponse;
  failed?: boolean;
}

/** Result list the panel was opened from, so "result i of n" matches what the user sees. */
function listFor(
  results: SearchResponse,
  source: Source,
  full: boolean,
): ResultBase[] {
  if (source === "glossary" && !full)
    return results.panels.glossary.slice(0, 1);
  return results.panels[source];
}

function metaLine(doc: DocumentResponse): string {
  if (doc.source === "tenk") {
    const m = doc.meta;
    return `${m.company} · ${m.ticker} · ${m.year} · Item ${m.item} (${m.item_label})`;
  }
  if (doc.source === "fiqa") {
    const q = doc.meta.question;
    return `FiQA · post #${doc.meta.post_id}${q ? ` · answer to "${q}"` : ""}`;
  }
  return `source: SEC investing glossary · ${doc.meta.slug}`;
}

function heading(doc: DocumentResponse): string {
  if (doc.source === "tenk") return `${doc.meta.company} annual report (10\u2011K)`;
  if (doc.source === "fiqa") return "Investor answer";
  return doc.title;
}

/** Right-side document sheet. Open while `doc` is in the URL; keeps the last document while it animates out. */
export function DocPanel({
  docId,
  state,
  results,
}: {
  docId: string;
  state: ResultsState;
  results: SearchResponse | undefined;
}) {
  const router = useRouter();
  const closeHref = hrefFor({ ...state, doc: "" });
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [kept, setKept] = useState(docId);
  if (docId !== "" && docId !== kept) setKept(docId);
  const shownId = docId || kept;

  return (
    <Sheet
      open={docId !== ""}
      onOpenChange={(next) => {
        if (!next) router.replace(closeHref, { scroll: false });
      }}
    >
      <SheetContent
        side="right"
        className="max-desk:w-full"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          opener.current = document.activeElement as HTMLElement | null;
          closeButton.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus();
        }}
      >
        {shownId !== "" && (
          <DocBody
            key={shownId}
            docId={shownId}
            state={state}
            results={results}
            closeButton={closeButton}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

/** One document: fetches it, then shows header, text and the BM25 explanation. Remounted per document id. */
function DocBody({
  docId,
  state,
  results,
  closeButton,
}: {
  docId: string;
  state: ResultsState;
  results: SearchResponse | undefined;
  closeButton: React.RefObject<HTMLButtonElement | null>;
}) {
  const requestKey = JSON.stringify([docId, state.q, state.method]);
  const [reply, setReply] = useState<Reply | null>(null);
  const reduce = useReducedMotion();
  const [showExplain, setShowExplain] = useState(() => {
    try {
      return window.localStorage.getItem(EXPLAIN_KEY) !== "hidden";
    } catch {
      return true;
    }
  });
  function toggleExplain() {
    const next = !showExplain;
    setShowExplain(next);
    try {
      window.localStorage.setItem(EXPLAIN_KEY, next ? "shown" : "hidden");
    } catch {}
  }

  useEffect(() => {
    const [id, q, method] = JSON.parse(requestKey) as [string, string, Method];
    const controller = new AbortController();
    getDocument(id, q, method, controller.signal).then(
      (doc) => {
        if (!controller.signal.aborted) setReply({ key: requestKey, doc });
      },
      () => {
        if (!controller.signal.aborted)
          setReply({ key: requestKey, failed: true });
      },
    );
    return () => controller.abort();
  }, [requestKey]);

  const current = reply?.key === requestKey ? reply : null;
  const doc = current?.doc;

  const prefix = docId.split(":")[0];
  const source = SOURCES.find((s) => s === prefix);
  const rows =
    source && results ? listFor(results, source, state.view === source) : [];
  const index = rows.findIndex((r) => r.id === docId);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-16 flex-none items-center justify-between gap-4 border-b border-line bg-bg px-6 max-desk:px-4">
        <SheetClose asChild>
          <Button ref={closeButton} type="button" variant="secondary" size="sm">
            <ChevronLeft {...ICON} />
            Back to results
          </Button>
        </SheetClose>
        {index >= 0 && source && (
          <span className={`${LABEL} min-w-0 truncate`}>{`result ${(results?.offset ?? 0) + index + 1} of ${state.view === source && results ? results.totals[source].toLocaleString("en-US") : rows.length} · ${SOURCE_NOUN[source]}`}</span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        {current?.failed && (
          <div className="px-8 py-6 max-desk:px-4 max-desk:pb-12">
            <p className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line px-6 py-4">
              This result could not be loaded.
            </p>
          </div>
        )}
        {!doc && <SheetTitle className="sr-only">Document</SheetTitle>}
        {!current && (
          <div
            className="flex flex-col gap-4 px-8 py-6"
            aria-label="Loading result"
          >
            <Skeleton className="h-6 w-[30%]" />
            <Skeleton className="h-9" />
            <Skeleton className="h-4 w-[70%]" />
            <Skeleton className="h-40 rounded-lg" />
          </div>
        )}

        {doc && (
          <Rise index={0}>
            <div className="flex flex-col gap-6 px-8 py-8 max-desk:px-4 max-desk:pb-12">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <Tag source={doc.source} />
                  {state.scores && state.q && (
                    <span className="font-mono text-xs whitespace-nowrap text-muted">
                      BM25 {doc.total_score.toFixed(2)}
                    </span>
                  )}
                </div>
                <SheetTitle asChild>
                  <h2 className={H2}>{heading(doc)}</h2>
                </SheetTitle>
                <p className="font-mono text-[13px]/5 whitespace-pre-wrap text-muted">{metaLine(doc)}</p>
                {doc.source === "fiqa" && (
                  <Badge>Opinion, 2009–2017. Not financial advice.</Badge>
                )}
              </div>
              {doc.source === "tenk" && (
                <nav
                  className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-line pb-3"
                  aria-label="Passages"
                >
                  {doc.prev_id ? (
                    <Button asChild variant="secondary" size="sm" className="justify-self-start">
                      <Link
                        href={hrefFor({ ...state, doc: doc.prev_id })}
                        replace
                        scroll={false}
                        aria-label="Previous passage"
                      >
                        <ChevronLeft {...ICON} />
                        Previous
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-self-start"
                      aria-label="Previous passage"
                      disabled
                    >
                      <ChevronLeft {...ICON} />
                      Previous
                    </Button>
                  )}
                  <span className={LABEL}>{`Passage ${doc.meta.passage + 1} of ${doc.meta.passage_count}`}</span>
                  {doc.next_id ? (
                    <Button asChild variant="secondary" size="sm" className="justify-self-end">
                      <Link
                        href={hrefFor({ ...state, doc: doc.next_id })}
                        replace
                        scroll={false}
                        aria-label="Next passage"
                      >
                        Next
                        <ChevronRight {...ICON} />
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-self-end"
                      aria-label="Next passage"
                      disabled
                    >
                      Next
                      <ChevronRight {...ICON} />
                    </Button>
                  )}
                </nav>
              )}
              <div
                className="flex flex-col gap-5 text-lg/8 max-desk:text-base/7"
                dangerouslySetInnerHTML={{ __html: doc.text_html }}
              />

              {doc.explain.length > 0 && (
                <section
                  className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6 squircle max-desk:p-4"
                  aria-labelledby="explain-title"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 id="explain-title" className={H3}>
                      Why did this match?
                    </h3>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      aria-expanded={showExplain}
                      aria-controls="explain-body"
                      onClick={toggleExplain}
                    >
                      {showExplain ? <ChevronUp {...ICON} /> : <ChevronDown {...ICON} />}
                      {showExplain ? "Hide details" : "Show details"}
                    </Button>
                  </div>
                  {showExplain && (
                    <div id="explain-body" className="flex flex-col gap-4">
                  <table className="w-full table-fixed border-collapse font-mono text-sm">
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="border-b border-line py-2 pl-0 text-left align-middle font-mono text-xs font-medium text-muted"
                        >
                          term
                        </th>
                        <th
                          scope="col"
                          className="w-[104px] border-b border-line py-2 pl-4 text-right font-mono text-xs font-medium text-muted max-desk:w-16"
                        >
                          in passage
                        </th>
                        <th
                          scope="col"
                          className="w-[176px] border-b border-line py-2 pl-4 text-left font-mono text-xs font-medium text-muted max-desk:w-[108px]"
                        >
                          share of score
                        </th>
                        <th
                          scope="col"
                          className="w-20 border-b border-line py-2 pl-4 text-right font-mono text-xs font-medium text-muted max-desk:w-14"
                        >
                          BM25
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {doc.explain.map((row, i) => (
                        <tr key={`${row.expanded ? "x" : "o"}-${row.term}`}>
                          <td
                            className={`border-b border-line py-2 pl-0 text-left align-middle ${row.expanded ? "font-normal text-muted" : "font-medium"}`}
                          >
                            {row.expanded ? `+ ${row.term}` : row.term}
                          </td>
                          <td className="border-b border-line py-2 pl-4 text-right align-middle">
                            {row.tf}
                          </td>
                          <td className="border-b border-line py-2 pl-4 text-right align-middle">
                            <div className="flex items-center gap-3">
                              <span className="inline-block h-1.5 w-24 flex-none overflow-hidden rounded-[3px] bg-line max-desk:w-12">
                                <motion.span
                                  className="block h-full origin-left bg-accent"
                                  style={{
                                    width: `${(row.score_share * 100).toFixed(1)}%`,
                                  }}
                                  initial={reduce ? false : { scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{
                                    duration: 0.48,
                                    delay: 0.2 + i * 0.06,
                                    ease: [0.2, 0.7, 0.2, 1],
                                  }}
                                />
                              </span>
                              <span>{`${Math.round(row.score_share * 100)}%`}</span>
                            </div>
                          </td>
                          <td className="border-b border-line py-2 pl-4 text-right align-middle">
                            {row.score.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td className="border-b border-line py-2 pl-0 text-left align-middle">
                          total
                        </td>
                        <td className="border-b border-line py-2 pl-4 text-right align-middle">
                          {doc.explain.reduce((sum, row) => sum + row.tf, 0)}
                        </td>
                        <td className="border-b border-line py-2 pl-4 text-left align-middle">
                          100%
                        </td>
                        <td className="border-b border-line py-2 pl-4 text-right align-middle font-medium">
                          {doc.total_score.toFixed(2)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <p className={LABEL}>
                    Terms with + come from query expansion and count at lower
                    weight. Shares add up to the total BM25 score.
                  </p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </Rise>
        )}
      </div>
    </div>
  );
}
