import Link from "next/link";
import type { ReactNode } from "react";
import { Tag } from "./Tag";
import { PANEL_NUMBER, PANEL_TITLE } from "@/lib/static";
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
}: {
  href: string;
  heading: string;
  mono: boolean;
  score: number;
  showScore: boolean;
  snippet: string;
  footer?: ReactNode;
}) {
  return (
    <Link href={href} scroll={false} className="card-link">
      <article className="card">
        <div className="result-head">
          <h3 className={mono ? "result-title mono" : "result-title"}>{heading}</h3>
          {showScore && <span className="score mono">BM25 {score.toFixed(2)}</span>}
        </div>
        <p className="snippet" dangerouslySetInnerHTML={{ __html: snippet }} />
        {footer}
      </article>
    </Link>
  );
}

/** Count line in the panel header; the glossary shows one entry, so it is not "of N". */
function countLabel(source: Source, shown: number, total: number): string {
  if (source === "glossary") return shown > 0 ? "1 result" : "0 results";
  return `${shown} of ${total} results`;
}

function Panel({ source, state, data }: { source: Source; state: ResultsState; data: SearchResponse }) {
  const total = data.totals[source];
  const scores = state.scores;
  const heading = `${source}-heading`;

  let cards: ReactNode;
  let shown: number;
  if (source === "glossary") {
    const rows = data.panels.glossary.slice(0, 1);
    shown = rows.length;
    cards = rows.map((r) => (
      <ResultCard
        key={r.id}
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
    cards = rows.map((r) => (
      <ResultCard
        key={r.id}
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
    cards = rows.map((r) => (
      <ResultCard
        key={r.id}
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
    <section className="panel" id={`panel-${source}`} aria-labelledby={heading}>
      <header className="panel-head">
        <span className="panel-number mono">{PANEL_NUMBER[source]} /</span>
        <Tag source={source} />
        <span className="muted mono">{countLabel(source, shown, total)}</span>
      </header>
      <h2 id={heading} className="h2">
        {PANEL_TITLE[source]}
      </h2>
      {total === 0 ? <p className="muted-line">No matches in this source.</p> : <div className="cards">{cards}</div>}
    </section>
  );
}

/** The selected source panels in the fixed design order. */
export function ResultPanels({ state, data }: { state: ResultsState; data: SearchResponse }) {
  return (
    <div className="panels">
      {state.sources.map((source) => (
        <Panel key={source} source={source} state={state} data={data} />
      ))}
    </div>
  );
}
