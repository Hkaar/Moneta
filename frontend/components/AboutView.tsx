"use client";

import { TopBar } from "./TopBar";
import { Tag } from "./Tag";
import { getSources } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";
import { stagger } from "@/lib/motion";

/** Where the data comes from: one card per source, fed by the API. */
export function AboutView() {
  const sources = useLoadable(getSources);

  return (
    <>
      <TopBar crumb="/ moneta / about the data" status="read-only | 3 sources" />
      <div className="content">
        <div className="column">
          <header className="page-header">
            <h1 className="page-title">Where does the data come from?</h1>
            <p className="lead">
              Moneta searches three public sources. Nothing here is live market data or personal advice. This page is
              read-only.
            </p>
          </header>

          {sources.status === "loading" && (
            <div className="cards" aria-label="Loading sources">
              <div className="skeleton skeleton-card" />
              <div className="skeleton skeleton-card" />
            </div>
          )}
          {sources.status === "error" && <p className="error-row">Could not load the source list.</p>}
          {sources.status === "ready" &&
            sources.data.map((source, index) => (
              <article key={source.key} className="dataset-card" style={stagger(index)}>
                <div className="dataset-head">
                  <Tag source={source.key} />
                  <span className="mono-meta">{`source ${index + 1} / ${sources.data.length}`}</span>
                </div>
                <h2 className="dataset-name">{source.name}</h2>
                <p>{source.description}</p>
                <dl className="facts">
                  {(
                    [
                      ["size", source.size],
                      ["years covered", source.years],
                      ["license", source.license],
                      ["used as", source.used_as],
                    ] as const
                  ).map(([key, value]) => (
                    <div key={key} className="fact">
                      <dt>{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="dataset-foot">
                  <a className="mono-link" href={source.url} target="_blank" rel="noopener noreferrer">
                    Open the original dataset →
                  </a>
                  <span className="dataset-url">{source.url.replace(/^https?:\/\/(www\.)?/, "")}</span>
                </div>
              </article>
            ))}
        </div>
      </div>
    </>
  );
}
