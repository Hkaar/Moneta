import Link from "next/link";
import type { ReactNode } from "react";
import { Pagination } from "./Pagination";
import { Tag } from "./Tag";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { ChevronLeft } from "@/components/animate-ui/icons/chevron-left";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Rise } from "@/components/ui/rise";
import { CARD, H2, ICON, LABEL } from "@/components/ui/styles";
import { PANEL_TITLE, VIEW_ALL_NOUN } from "@/lib/static";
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
    <Rise index={index}>
      <Link
        href={href}
        scroll={false}
        data-tour="result-card"
        className="group block rounded-lg no-underline [color:inherit] focus-visible:outline-offset-[3px]"
      >
        <article
          className={`${CARD} group-hover:-translate-y-[2px] group-hover:border-muted group-active:translate-y-0`}
        >
          <div className="flex items-start justify-between gap-4">
            <h3 className={mono ? "font-mono text-xs font-normal text-muted" : "text-xl/7 font-semibold"}>
              {heading}
            </h3>
            {showScore && (
              <span className="font-mono text-xs font-normal whitespace-nowrap text-muted">
                BM25 {score.toFixed(2)}
              </span>
            )}
          </div>
          <p className="block text-base" dangerouslySetInnerHTML={{ __html: snippet }} />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>{footer}</div>
            <span
              aria-hidden="true"
              className={`${buttonClass("secondary", "sm")} ml-auto group-hover:border-ink group-hover:bg-surface`}
            >
              Read full text
              <ArrowRight {...ICON} />
            </span>
          </div>
        </article>
      </Link>
    </Rise>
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
        footer={<p className={LABEL}>source: SEC investing glossary</p>}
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
        footer={<Badge>Opinion, 2009–2017. Not financial advice.</Badge>}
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
    <Rise index={index}>
      <section
        className="flex scroll-mt-20 flex-col gap-4"
        id={`panel-${source}`}
        aria-labelledby={heading}
        data-tour="panel"
      >
        <header className="flex min-h-6 flex-wrap items-center gap-3">
          <Tag source={source} />
          <span className="font-mono text-xs font-normal text-muted">
            {countLabel(source, shown, total, data.offset, full)}
          </span>
          {full && (
            <Button asChild variant="secondary" size="sm" className="ml-auto">
              <Link href={hrefFor({ ...state, view: "", page: 1, doc: "" })} data-tour="panel-action">
                <ChevronLeft {...ICON} />
                Back to all sources
              </Link>
            </Button>
          )}
        </header>
        <h2 id={heading} className={H2}>
          {PANEL_TITLE[source]}
        </h2>
        {total === 0 ? (
          <p className="text-sm text-muted">No matches in this source.</p>
        ) : (
          <div className="flex flex-col gap-4">{cards}</div>
        )}
        {!full && total > shown && (
          <Button asChild variant="secondary" className="w-full">
            <Link href={hrefFor({ ...state, view: source, page: 1, doc: "" })} data-tour="panel-action">
              {`View all ${fmt(total)} ${VIEW_ALL_NOUN[source]}`}
              <ArrowRight {...ICON} />
            </Link>
          </Button>
        )}
        {full && <Pagination state={state} total={total} />}
      </section>
    </Rise>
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
    <div className="flex flex-col gap-12">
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
