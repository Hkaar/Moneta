"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Tag } from "./Tag";
import { getDocument } from "@/lib/api";
import { SOURCE_NOUN } from "@/lib/static";
import { stagger } from "@/lib/motion";
import { hrefFor, type ResultsState } from "@/lib/url";
import {
  SOURCES,
  type DocumentResponse,
  type Method,
  type ResultBase,
  type SearchResponse,
  type Source,
} from "@/lib/types";

const CLOSE_MS = 220;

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
    return `${m.company} · ${m.ticker} · ${m.year} · Item ${m.item} (${m.item_label}) · passage ${m.passage + 1} of ${m.passage_count}`;
  }
  if (doc.source === "fiqa") {
    const q = doc.meta.question;
    return `FiQA · post #${doc.meta.post_id}${q ? ` · answer to "${q}"` : ""}`;
  }
  return `source: SEC investing glossary · ${doc.meta.slug}`;
}

function heading(doc: DocumentResponse): string {
  if (doc.source === "tenk") return `${doc.meta.company} annual report (10-K)`;
  if (doc.source === "fiqa") return "Investor answer";
  return doc.title;
}

/** Right-side document dialog. Mounted only while `doc` is in the URL (keyed by doc id). */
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
  const closeRef = useRef<() => void>(() => undefined);
  const requestKey = JSON.stringify([docId, state.q, state.method]);
  const [reply, setReply] = useState<Reply | null>(null);

  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const close = () => {
    if (closeTimer.current !== undefined) return;
    setClosing(true);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    closeTimer.current = window.setTimeout(
      () => router.replace(closeHref, { scroll: false }),
      reduce ? 0 : CLOSE_MS,
    );
  };

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    closeRef.current = close;
  });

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

  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  const current = reply?.key === requestKey ? reply : null;
  const doc = current?.doc;

  const prefix = docId.split(":")[0];
  const source = SOURCES.find((s) => s === prefix);
  const rows =
    source && results ? listFor(results, source, state.view === source) : [];
  const index = rows.findIndex((r) => r.id === docId);

  return (
    <div className={closing ? "is-closing" : undefined}>
      <div className="scrim" onClick={close} aria-hidden="true" />
      <div
        className="doc-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-title"
      >
        <header className="doc-head">
          <button type="button" className="mono-link" onClick={close}>
            ← Back to results
          </button>
          <div className="doc-head-right">
            {index >= 0 && source && (
              <span className="mono-meta">{`result ${(results?.offset ?? 0) + index + 1} of ${state.view === source && results ? results.totals[source].toLocaleString("en-US") : rows.length}  |  ${SOURCE_NOUN[source]}`}</span>
            )}
            <button
              ref={closeButton}
              type="button"
              className="icon-btn"
              aria-label="Close"
              onClick={close}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 1l10 10M11 1L1 11"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </header>

        {current?.failed && (
          <div className="doc-body">
            <p className="error-row">This result could not be loaded.</p>
          </div>
        )}
        {!current && (
          <div className="skeleton-stack" aria-label="Loading result">
            <div className="skeleton" style={{ width: "30%", height: 24 }} />
            <div className="skeleton" style={{ height: 36 }} />
            <div className="skeleton" style={{ height: 16, width: "70%" }} />
            <div className="skeleton skeleton-card" />
          </div>
        )}

        {doc && (
          <div className="doc-body">
            <div className="doc-heading">
              <div className="doc-tag-row">
                <Tag source={doc.source} />
                {state.scores && state.q && (
                  <span className="score">
                    BM25 {doc.total_score.toFixed(2)}
                  </span>
                )}
              </div>
              <h2 id="doc-title" className="h2">
                {heading(doc)}
              </h2>
              <p className="mono-meta">{metaLine(doc)}</p>
              {doc.source === "fiqa" && (
                <p className="badge">
                  <span className="badge-glyph" aria-hidden="true">
                    !
                  </span>
                  Opinion, 2009–2017. Not financial advice.
                </p>
              )}
            </div>
            {doc.source === "tenk" && (
              <nav className="pager" aria-label="Passages">
                {doc.prev_id ? (
                  <Link
                    className="mono-link"
                    href={hrefFor({ ...state, doc: doc.prev_id })}
                    replace
                    scroll={false}
                  >
                    ← Previous passage
                  </Link>
                ) : (
                  <span className="pager-spacer" />
                )}
                <span>
                  {[
                    doc.prev_id ? doc.meta.passage : null,
                    doc.meta.passage + 1,
                    doc.next_id ? doc.meta.passage + 2 : null,
                  ]
                    .filter((n): n is number => n !== null)
                    .join("  |  ")}
                </span>
                {doc.next_id ? (
                  <Link
                    className="mono-link"
                    href={hrefFor({ ...state, doc: doc.next_id })}
                    replace
                    scroll={false}
                  >
                    Next passage →
                  </Link>
                ) : (
                  <span className="pager-spacer" />
                )}
              </nav>
            )}
            <div
              className="doc-text"
              dangerouslySetInnerHTML={{ __html: doc.text_html }}
            />

            {doc.explain.length > 0 && (
              <section className="explain" aria-labelledby="explain-title">
                <div className="explain-head">
                  <p className="label">/ why this matched</p>
                  <h3 id="explain-title" className="h3">
                    Why did this match?
                  </h3>
                </div>
                <table className="explain-table">
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="col-term"
                        style={{ textAlign: "left", paddingLeft: 0 }}
                      >
                        term
                      </th>
                      <th scope="col" className="col-count">
                        in passage
                      </th>
                      <th scope="col" className="col-share">
                        share of score
                      </th>
                      <th scope="col" className="col-score">
                        BM25
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.explain.map((row, i) => (
                      <tr
                        key={`${row.expanded ? "x" : "o"}-${row.term}`}
                        className={row.expanded ? "expanded" : undefined}
                      >
                        <td className="col-term">
                          {row.expanded ? `+ ${row.term}` : row.term}
                        </td>
                        <td className="col-count">{row.tf}</td>
                        <td className="col-share">
                          <div className="share">
                            <span className="bar">
                              <span
                                style={{
                                  ...stagger(i),
                                  width: `${(row.score_share * 100).toFixed(1)}%`,
                                }}
                              />
                            </span>
                            <span>{`${Math.round(row.score_share * 100)}%`}</span>
                          </div>
                        </td>
                        <td className="col-score">{row.score.toFixed(2)}</td>
                      </tr>
                    ))}
                    <tr className="total">
                      <td className="col-term">total</td>
                      <td className="col-count">
                        {doc.explain.reduce((sum, row) => sum + row.tf, 0)}
                      </td>
                      <td className="col-share">100%</td>
                      <td className="col-score">
                        {doc.total_score.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p className="note">
                  Terms with + come from query expansion and count at lower
                  weight. Shares add up to the total BM25 score.
                </p>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
