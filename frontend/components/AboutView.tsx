"use client";

import { TopBar } from "./TopBar";
import { Tag } from "./Tag";
import { ExternalLink } from "./animate-ui/icons/external-link";
import { Button } from "./ui/button";
import { Rise } from "./ui/rise";
import { Skeleton } from "./ui/skeleton";
import { H1, ICON, LEAD } from "./ui/styles";
import { getSources } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";

/** Where the data comes from: one card per source, fed by the API. */
export function AboutView() {
  const sources = useLoadable(getSources);

  return (
    <>
      <TopBar crumb="About the data" status="Read-only · 3 sources" />
      <div className="flex flex-1 justify-center px-4 pt-6 pb-12 desk:px-8 desk:pt-12 desk:pb-24">
        <div className="flex w-full max-w-[880px] flex-col gap-10 desk:gap-12">
          <header className="flex flex-col gap-6">
            <h1 className={H1}>Where does the data come from?</h1>
            <p className={LEAD}>
              Moneta searches three public sources. Nothing here is live market data or personal advice. This page is
              read-only.
            </p>
          </header>

          {sources.status === "loading" && (
            <div className="flex flex-col gap-4" aria-label="Loading sources">
              <Skeleton className="h-40 rounded-lg" />
              <Skeleton className="h-40 rounded-lg" />
            </div>
          )}
          {sources.status === "error" && (
            <p className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line px-6 py-4">
              Could not load the source list.
            </p>
          )}
          {sources.status === "ready" &&
            sources.data.map((source, index) => (
              <Rise key={source.key} index={index}>
                <article className="flex flex-col gap-4 rounded-lg border border-line bg-bg p-6">
                  <div className="flex">
                    <Tag source={source.key} />
                  </div>
                  <h2 className="text-xl font-semibold">{source.name}</h2>
                  <p>{source.description}</p>
                  <dl className="my-4 flex flex-col">
                    {(
                      [
                        ["size", source.size],
                        ["years covered", source.years],
                        ["license", source.license],
                        ["used as", source.used_as],
                      ] as const
                    ).map(([key, value]) => (
                      <div
                        key={key}
                        className="flex gap-4 border-t border-line py-2 last:border-b max-desk:flex-col max-desk:gap-0"
                      >
                        <dt className="w-32 flex-none font-mono text-[12px]/5 text-muted max-desk:w-auto">{key}</dt>
                        <dd className="flex-1 text-sm">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button asChild variant="secondary" size="sm">
                      <a href={source.url} target="_blank" rel="noopener noreferrer">
                        Open the original dataset
                        <ExternalLink {...ICON} />
                      </a>
                    </Button>
                    <span className="font-mono text-xs text-muted [overflow-wrap:anywhere]">
                      {source.url.replace(/^https?:\/\/(www\.)?/, "")}
                    </span>
                  </div>
                </article>
              </Rise>
            ))}
        </div>
      </div>
    </>
  );
}
