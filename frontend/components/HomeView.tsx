"use client";

import { useRouter } from "next/navigation";
import { HighlightText } from "@animate-ui/react/primitives/texts/highlight";
import { ExampleChips } from "./ExampleChips";
import { SearchBar } from "./SearchBar";
import { TopBar } from "./TopBar";
import { Rise } from "./ui/rise";
import { H2, H3, H1, LABEL, LEAD } from "./ui/styles";
import { EXAMPLE_QUERIES, FOOTER_NOTE, HOME_SOURCE_COPY, SOURCE_NAMES } from "@/lib/static";
import { getSources } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";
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
      <div className="flex flex-1 justify-center px-4 pt-6 pb-12 desk:px-8 desk:pt-12 desk:pb-24">
        <div className="flex w-full max-w-[880px] flex-col gap-16 desk:gap-24">
          <section className="flex flex-col gap-6 pt-4 desk:pt-12" aria-labelledby="hero-title">
            <Rise index={0}>
              <h1 id="hero-title" className={H1}>
                <HighlightText
                  text="Learn investing"
                  delay={350}
                  transition={{ duration: 0.7, ease: "easeInOut" }}
                  className="rounded-xs bg-linear-to-r from-marker to-marker px-2"
                />{" "}
                by searching{" "}
                <br className="max-desk:hidden" />
                real answers and real filings.
              </h1>
            </Rise>
            <Rise index={1}>
              <p className={LEAD}>
                Ask a finance question in plain words. We search a glossary, investor answers and annual reports, and
                show each source in its own panel.
              </p>
            </Rise>
            <Rise index={2}>
              <div>
                <SearchBar tourId="home-search" onSubmit={(q) => router.push(searchHref(q))} />
              </div>
            </Rise>
            <Rise index={3}>
              <div>
                <ExampleChips queries={EXAMPLE_QUERIES} heading="/ try an example" />
              </div>
            </Rise>
          </section>

          <section className="flex flex-col gap-6" id="how-it-works" aria-labelledby="how-title">
            <div className="flex flex-col gap-2">
              <p className={LABEL}>/ how it works</p>
              <h2 id="how-title" className={H2}>
                How does it work?
              </h2>
            </div>
            <ol className="grid grid-cols-3 gap-8 max-desk:grid-cols-[minmax(0,1fr)]">
              {STEPS.map((step, i) => (
                <Rise key={step.index} index={i}>
                  <li className="flex flex-col gap-3 border-t border-ink pt-4">
                    <p className="font-mono text-[13px]/5 font-medium text-accent">{`${step.index} /`}</p>
                    <h3 className={H3}>{step.title}</h3>
                    <p className="text-muted">{step.body}</p>
                  </li>
                </Rise>
              ))}
            </ol>
          </section>

          <section className="flex flex-col gap-6" aria-labelledby="sources-title">
            <div className="flex flex-col gap-2">
              <p className={LABEL}>/ sources</p>
              <h2 id="sources-title" className={H2}>
                What do we search?
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-4 max-desk:grid-cols-[minmax(0,1fr)]" data-tour="sources">
              {SOURCES.map((key, i) => (
                <Rise key={key} index={i}>
                  <article className="flex flex-col gap-3 rounded-lg border border-line p-6 squircle transition-[border-color,transform] duration-[260ms] hover:-translate-y-0.5 hover:border-muted">
                    <p className={LABEL}>{HOME_SOURCE_COPY[key].label}</p>
                    <h3 className={H3}>{list?.find((s) => s.key === key)?.name ?? SOURCE_NAMES[key]}</h3>
                    <p className="text-muted">{HOME_SOURCE_COPY[key].body}</p>
                    <p className="font-mono text-xs text-accent">{HOME_SOURCE_COPY[key].meta}</p>
                  </article>
                </Rise>
              ))}
            </div>
          </section>

          <footer className="flex flex-wrap justify-between gap-2 border-t border-line pt-6 font-mono text-xs whitespace-pre-wrap text-muted">
            <p>{FOOTER_NOTE}</p>
            <p className="font-mono">/ moneta  |  information retrieval course project</p>
          </footer>
        </div>
      </div>
    </>
  );
}
