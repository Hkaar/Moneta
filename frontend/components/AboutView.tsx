"use client";

import { TopBar } from "./TopBar";
import { Tag } from "./Tag";
import { getSources } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";

/** Where the data comes from: one card per source, fed by the API. */
export function AboutView() {
  const sources = useLoadable(getSources);

  return (
    <>
      <TopBar crumb="/ moneta / about the data" status="read-only | 3 sources" />
      <div className="content">
        <div className="column">
          <header>
            <h1 className="section-title">Where does the data come from?</h1>
            <p className="hero-lead">
              Moneta searches three public sources. Nothing here is live market data or personal advice. This page is
              read-only.
            </p>
          </header>

          {sources.status === "loading" && <div className="skeleton" aria-label="Loading sources" />}
          {sources.status === "error" && <p className="error-row">Could not load the source list.</p>}
          {sources.status === "ready" &&
            sources.data.map((source, index) => (
              <article key={source.key} className="source-page-card">
                <Tag source={source.key} />
                <p className="label">{`source ${index + 1} / ${sources.data.length}`}</p>
                <h2>{source.name}</h2>
                <p>{source.description}</p>
                <dl className="facts">
                  <dt>size</dt>
                  <dd>{source.size}</dd>
                  <dt>years covered</dt>
                  <dd>{source.years}</dd>
                  <dt>license</dt>
                  <dd>{source.license}</dd>
                  <dt>used as</dt>
                  <dd>{source.used_as}</dd>
                </dl>
                <a className="text-link" href={source.url} target="_blank" rel="noopener noreferrer">
                  Open the original dataset →
                </a>
                <span className="source-meta">{source.url.replace(/^https?:\/\//, "")}</span>
              </article>
            ))}
        </div>
      </div>
    </>
  );
}
