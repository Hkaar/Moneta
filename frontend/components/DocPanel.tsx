"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Tag } from "./Tag";
import { getDocument } from "@/lib/api";
import { SOURCE_NOUN } from "@/lib/static";
import { hrefFor, type ResultsState } from "@/lib/url";
import { SOURCES, type DocumentResponse, type Method, type ResultBase, type SearchResponse, type Source } from "@/lib/types";

interface Reply {
  key: string;
  doc?: DocumentResponse;
  failed?: boolean;
}

/** Result list the panel was opened from, so "result i of n" matches what the user sees. */
function listFor(results: SearchResponse, source: Source): ResultBase[] {
  if (source === "glossary") return results.panels.glossary.slice(0, 1);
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

  const close = () => router.replace(closeHref, { scroll: false });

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
        if (!controller.signal.aborted) setReply({ key: requestKey, failed: true });
      },
    );
    return () => controller.abort();
  }, [requestKey]);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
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
  const rows = source && results ? listFor(results, source) : [];
  const index = rows.findIndex((r) => r.id === docId);

  return (
    <>
      <div className="scrim" onClick={close} aria-hidden="true" />
      <div className="doc-panel" role="dialog" aria-modal="true" aria-labelledby="doc-title">
        <header className="doc-head">
          <button type="button" className="link-btn mono" onClick={close}>
            ← Back to results
          </button>
          {index >= 0 && source && (
            <span className="muted mono">{`result ${index + 1} of ${rows.length} | ${SOURCE_NOUN[source]}`}</span>
          )}
          <button ref={closeButton} type="button" className="icon-btn" aria-label="Close" onClick={close}>
            ✕
          </button>
        </header>

        {current?.failed && <p className="error-row">This result could not be loaded.</p>}
        {!current && <div className="skeleton" aria-label="Loading result" />}

        {doc && (
          <div className="doc-body">
            <div className="doc-title-row">
              <Tag source={doc.source} />
              {state.scores && state.q && <span className="score mono">BM25 {doc.total_score.toFixed(2)}</span>}
            </div>
            <h2 id="doc-title" className="h2">
              {heading(doc)}
            </h2>
            <p className="doc-meta mono">{metaLine(doc)}</p>
            {doc.source === "fiqa" && (
              <p className="badge">
                <span className="badge-glyph" aria-hidden="true">
                  !
                </span>
                Opinion, 2009–2017. Not financial advice.
              </p>
            )}
            {doc.source === "tenk" && (
              <nav className="pager mono" aria-label="Passages">
                {doc.prev_id && (
                  <Link href={hrefFor({ ...state, doc: doc.prev_id })} replace scroll={false}>
                    {`← Previous passage ${doc.meta.passage}`}
                  </Link>
                )}
                <span>{`${doc.meta.passage + 1}`}</span>
                {doc.next_id && (
                  <Link href={hrefFor({ ...state, doc: doc.next_id })} replace scroll={false}>
                    {`Next passage ${doc.meta.passage + 2} →`}
                  </Link>
                )}
              </nav>
            )}
            <div className="doc-text" dangerouslySetInnerHTML={{ __html: doc.text_html }} />

            {doc.explain.length > 0 && (
              <section className="explain" aria-labelledby="explain-title">
                <p className="label">/ why this match</p>
                <h3 id="explain-title" className="h3">
                  Why did this match?
                </h3>
                <table className="explain-table">
                  <thead>
                    <tr>
                      <th scope="col">term</th>
                      <th scope="col">in passage</th>
                      <th scope="col">share of score</th>
                      <th scope="col">BM25</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.explain.map((row) => (
                      <tr key={`${row.expanded ? "x" : "o"}-${row.term}`} className={row.expanded ? "expanded" : undefined}>
                        <td>
                          {row.expanded && <span className="muted">+ </span>}
                          {row.term}
                        </td>
                        <td className="num">{row.tf}</td>
                        <td>
                          <div className="share">
                            <span className="bar">
                              <span style={{ width: `${(row.score_share * 100).toFixed(1)}%` }} />
                            </span>
                            <span className="num">{`${Math.round(row.score_share * 100)}%`}</span>
                          </div>
                        </td>
                        <td className="num">{row.score.toFixed(2)}</td>
                      </tr>
                    ))}
                    <tr className="total">
                      <td>total</td>
                      <td className="num">{doc.explain.reduce((sum, row) => sum + row.tf, 0)}</td>
                      <td className="num">100%</td>
                      <td className="num">{doc.total_score.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="note">
                  Terms with + come from query expansion and count at lower weight. Shares add up to the total BM25
                  score.
                </p>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
