import Link from "next/link";
import type { ReactNode } from "react";
import { Pagination } from "./Pagination";
import { Tag } from "./Tag";
import { PANEL_NUMBER, PANEL_TITLE } from "@/lib/static";
import { stagger } from "@/lib/motion";
import { hrefFor, type ResultsState } from "@/lib/url";
import type { SearchResponse, Source } from "@/lib/types";

/** One clickable result: the whole card opens the document panel. */
function ResultCard({
  href,
  heading,
  mono,
  score,
  showScore,
  snippet,
  footer,
  index,
}: {
  href: string;
  heading: string;
  mono: boolean;
  score: number;
  showScore: boolean;
  snippet: string;
  footer?: ReactNode;
  index: number;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      className="card-link"
      style={stagger(index)}
    >
      <article className="card">
        <div className="result-head">
          <h3 className={mono ? "result-title mono" : "result-title"}>
            {heading}
          </h3>
          {showScore && (
            <span className="score mono">BM25 {score.toFixed(2)}</span>
          )}
        </div>
        <p className="snippet" dangerouslySetInnerHTML={{ __html: snippet }} />
        {footer}
      </article>
    </Link>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");

/** Count line in the panel header; the glossary overview shows one entry, so it is not "of N". */
function countLabel(
  source: Source,
  shown: number,
  total: number,
  offset: number,
  full: boolean,
): string {
  if (full)
    return shown > 0
      ? `${fmt(offset + 1)}–${fmt(offset + shown)} of ${fmt(total)} results`
      : "0 results";
  if (source === "glossary") return shown > 0 ? "1 result" : "0 results";
  return `${shown} of ${fmt(total)} results`;
}

function Panel({
  source,
  state,
  data,
  index,
}: {
  source: Source;
  state: ResultsState;
  data: SearchResponse;
  index: number;
}) {
  const total = data.totals[source];
  const full = state.view === source;
  const scores = state.scores;
  const heading = `${source}-heading`;

  let cards: ReactNode;
  let shown: number;
  if (source === "glossary") {
    const rows = full ? data.panels.glossary : data.panels.glossary.slice(0, 1);
    shown = rows.length;
    cards = rows.map((r, i) => (
      <ResultCard
        key={r.id}
        index={i}
        href={hrefFor({ ...state, doc: r.id })}
        heading={r.title}
        mono={false}
        score={r.score}
        showScore={scores}
        snippet={r.snippet_html}
        footer={<p className="result-source">source: SEC investing glossary</p>}
      />
    ));
  } else if (source === "fiqa") {
    const rows = data.panels.fiqa;
    shown = rows.length;
    cards = rows.map((r, i) => (
      <ResultCard
        key={r.id}
        index={i}
        href={hrefFor({ ...state, doc: r.id })}
        heading={r.title}
        mono
        score={r.score}
        showScore={scores}
        snippet={r.snippet_html}
        footer={
          <p className="badge">
            <span className="badge-glyph" aria-hidden="true">
              !
            </span>
            Opinion, 2009–2017. Not financial advice.
          </p>
        }
      />
    ));
  } else {
    const rows = data.panels.tenk;
    shown = rows.length;
    cards = rows.map((r, i) => (
      <ResultCard
        key={r.id}
        index={i}
        href={hrefFor({ ...state, doc: r.id })}
        heading={r.title}
        mono
        score={r.score}
        showScore={scores}
        snippet={r.snippet_html}
      />
    ));
  }

  return (
    <section
      className="panel"
      id={`panel-${source}`}
      aria-labelledby={heading}
      style={stagger(index)}
    >
      <header className="panel-head">
        <span className="panel-number mono">{PANEL_NUMBER[source]} /</span>
        <Tag source={source} />
        <span className="panel-count">
          {countLabel(source, shown, total, data.offset, full)}
        </span>
        {full ? (
          <Link
            className="mono-link panel-action"
            href={hrefFor({ ...state, view: "", page: 1, doc: "" })}
          >
            ← All panels
          </Link>
        ) : (
          total > shown && (
            <Link
              className="mono-link panel-action"
              href={hrefFor({ ...state, view: source, page: 1, doc: "" })}
            >
              {`View all ${fmt(total)} →`}
            </Link>
          )
        )}
      </header>
      <h2 id={heading} className="h2">
        {PANEL_TITLE[source]}
      </h2>
      {total === 0 ? (
        <p className="muted-line">No matches in this source.</p>
      ) : (
        <div className="cards">{cards}</div>
      )}
      {full && <Pagination state={state} total={total} />}
    </section>
  );
}

/** The selected source panels in the fixed design order. */
export function ResultPanels({
  state,
  data,
}: {
  state: ResultsState;
  data: SearchResponse;
}) {
  return (
    <div className="panels">
      {(state.view ? [state.view] : state.sources).map((source, i) => (
        <Panel
          key={`${source}-${state.page}`}
          source={source}
          state={state}
          data={data}
          index={i}
        />
      ))}
    </div>
  );
}
