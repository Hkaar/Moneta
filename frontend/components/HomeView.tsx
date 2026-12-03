"use client";

import { useRouter } from "next/navigation";
import { ExampleChips } from "./ExampleChips";
import { SearchBar } from "./SearchBar";
import { TopBar } from "./TopBar";
import { EXAMPLE_QUERIES, FOOTER_NOTE, HOME_SOURCE_COPY, SOURCE_NAMES } from "@/lib/static";
import { getSources } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";
import { stagger } from "@/lib/motion";
import { searchHref } from "@/lib/url";
import { SOURCES } from "@/lib/types";

const STEPS = [
  {
    index: "01",
    title: "You ask in plain words",
    body: "Type a question or a term the way you would say it. No jargon needed.",
  },
  {
    index: "02",
    title: "We search 3 sources",
    body: "A glossary, investor Q&A and annual reports, ranked with BM25.",
  },
  {
    index: "03",
    title: "You see a definition, answers and real examples",
    body: "Each source gets its own panel, so you can compare how each explains it.",
  },
] as const;

/** Home page body: hero search, how it works, and the three sources. */
export function HomeView() {
  const router = useRouter();
  const sources = useLoadable(getSources);
  const list = sources.status === "ready" ? sources.data : undefined;

  const status =
    sources.status === "loading"
      ? "connecting…"
      : sources.status === "error"
        ? "server unreachable"
        : "index ready | 3 sources";

  return (
    <>
      <TopBar crumb="/ moneta / search" status={status} />
      <div className="content">
        <div className="column column-home">
          <section className="hero" aria-labelledby="hero-title">
            <h1 id="hero-title" className="h1" style={stagger(0)}>
              <span className="marker">Learn investing</span> by searching{" "}
              <br />
              real answers and real filings.
            </h1>
            <p className="lead" style={stagger(1)}>
              Ask a finance question in plain words. We search a glossary, investor answers and annual reports, and show
              each source in its own panel.
            </p>
            <div style={stagger(2)}>
              <SearchBar onSubmit={(q) => router.push(searchHref(q))} />
            </div>
            <div style={stagger(3)}>
              <ExampleChips queries={EXAMPLE_QUERIES} heading="/ try an example" />
            </div>
          </section>

          <section className="section" id="how-it-works" aria-labelledby="how-title">
            <div className="section-head">
              <p className="label">/ how it works</p>
              <h2 id="how-title" className="h2">
                How does it work?
              </h2>
            </div>
            <ol className="steps">
              {STEPS.map((step, i) => (
                <li key={step.index} className="step" style={stagger(i)}>
                  <p className="step-number">{`${step.index} /`}</p>
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-body">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="section" aria-labelledby="sources-title">
            <div className="section-head">
              <p className="label">/ sources</p>
              <h2 id="sources-title" className="h2">
                What do we search?
              </h2>
            </div>
            <div className="source-grid">
              {SOURCES.map((key, i) => (
                <article key={key} className="source-card" style={stagger(i)}>
                  <p className="label">{HOME_SOURCE_COPY[key].label}</p>
                  <h3 className="source-title">{list?.find((s) => s.key === key)?.name ?? SOURCE_NAMES[key]}</h3>
                  <p className="source-body">{HOME_SOURCE_COPY[key].body}</p>
                  <p className="source-meta mono">{HOME_SOURCE_COPY[key].meta}</p>
                </article>
              ))}
            </div>
          </section>

          <footer className="site-foot">
            <p>{FOOTER_NOTE}</p>
            <p className="mono">/ moneta  |  information retrieval course project</p>
          </footer>
        </div>
      </div>
    </>
  );
}
