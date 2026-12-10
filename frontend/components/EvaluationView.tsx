"use client";

import { TopBar } from "./TopBar";
import { Rise } from "./ui/rise";
import { H1, H2, LABEL, LEAD } from "./ui/styles";
import { getEvaluation } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";
import type { EvaluationRun } from "@/lib/types";

/** Run labels shown with empty values when the published summary is missing. */
const RUNS_UNPUBLISHED: EvaluationRun[] = [
  { run: "R1", method: "tfidf", label: "TF-IDF", description: "Baseline: term frequency and inverse document frequency", ndcg10_fiqa: null, p5_tenk: null },
  { run: "R2", method: "bm25", label: "BM25", description: "Standard BM25 ranking with default settings", ndcg10_fiqa: null, p5_tenk: null },
  { run: "R3", method: "bm25_tuned", label: "BM25 tuned", description: "k1 and b tuned on a validation set", ndcg10_fiqa: null, p5_tenk: null },
  { run: "R4", method: "synonyms", label: "+ synonyms", description: "Adds query expansion with a finance synonym list", ndcg10_fiqa: null, p5_tenk: null },
  { run: "R5", method: "rm3", label: "+ RM3", description: "Adds pseudo-relevance feedback (RM3) on top of R3", ndcg10_fiqa: null, p5_tenk: null },
];

function best(values: ReadonlyArray<number | null>): number | null {
  let top: number | null = null;
  for (const value of values) {
    if (value !== null && (top === null || value > top)) top = value;
  }
  return top;
}

function formatScore(value: number | null): string {
  return value === null ? "n/a" : value.toFixed(3);
}

/** Published evaluation: best scores, the run table and the metric definitions. */
export function EvaluationView() {
  const evaluation = useLoadable(getEvaluation);
  const summary = evaluation.status === "ready" ? evaluation.data : null;
  const runs = summary?.runs ?? RUNS_UNPUBLISHED;
  const testQueries = summary?.test_queries ?? null;

  const bestNdcg = best(runs.map((r) => r.ndcg10_fiqa));
  const bestP5 = best(runs.map((r) => r.p5_tenk));
  const bestNdcgRun = bestNdcg === null ? undefined : runs.find((r) => r.ndcg10_fiqa === bestNdcg)?.run;
  const bestP5Run = bestP5 === null ? undefined : runs.find((r) => r.p5_tenk === bestP5)?.run;

  const status =
    evaluation.status === "loading"
      ? "loading…"
      : evaluation.status === "error"
        ? "server unreachable"
        : summary
          ? "test set | published numbers"
          : "no results yet";

  const tiles = [
    { label: "nDCG@10 · FiQA", value: formatScore(bestNdcg), note: bestNdcgRun ? `best run: ${bestNdcgRun}` : "n/a" },
    { label: "P@5 · 10-K", value: formatScore(bestP5), note: bestP5Run ? `best run: ${bestP5Run}` : "n/a" },
    { label: "Runs compared", value: String(runs.length), note: `${runs[0].run} to ${runs[runs.length - 1].run}` },
    { label: "Test queries", value: testQueries === null ? "n/a" : String(testQueries), note: "Moneta-20 · 10-K" },
  ];

  return (
    <>
      <TopBar crumb="/ moneta / evaluation" status={status} />
      <div className="flex flex-1 justify-center px-4 pt-6 pb-12 desk:px-8 desk:pt-12 desk:pb-24">
        <div className="flex w-full max-w-[880px] flex-col gap-10 desk:gap-16">
          <header className="flex flex-col gap-6">
            <h1 className={H1}>How well does the search work?</h1>
            <p className={LEAD}>We compared five ranking runs on the same test queries.</p>
          </header>

          <section className="grid grid-cols-4 gap-4 max-desk:grid-cols-2" aria-label="Headline numbers">
            {tiles.map((tile, i) => (
              <Rise key={tile.label} index={i}>
                <div className="flex flex-col gap-2 rounded-lg border border-line p-6 transition-[border-color,transform] duration-[260ms] hover:-translate-y-0.5 hover:border-muted">
                  <p className={LABEL}>{tile.label}</p>
                  <p className="text-[40px]/12 font-medium">{tile.value}</p>
                  <p className={LABEL}>{tile.note}</p>
                </div>
              </Rise>
            ))}
          </section>

          <section className="flex flex-col gap-6" aria-labelledby="runs-title">
            <div className="flex flex-col gap-2">
              <p className={LABEL}>/ runs</p>
              <h2 id="runs-title" className={H2}>
                Which run works best?
              </h2>
            </div>
            <div className="overflow-x-auto rounded-lg border border-line squircle">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th scope="col" className="bg-surface px-2 py-3 text-left font-mono text-xs font-normal text-muted first:pl-6 last:pr-6">
                      Run
                    </th>
                    <th scope="col" className="bg-surface px-2 py-3 text-left font-mono text-xs font-normal text-muted first:pl-6 last:pr-6">
                      Method
                    </th>
                    <th scope="col" className="bg-surface px-2 py-3 text-left font-mono text-xs font-normal text-muted first:pl-6 last:pr-6">
                      What changes
                    </th>
                    <th scope="col" className="bg-surface px-2 py-3 text-right font-mono text-xs font-normal whitespace-nowrap text-muted first:pl-6 last:pr-6">
                      nDCG@10 · FiQA
                    </th>
                    <th scope="col" className="bg-surface px-2 py-3 text-right font-mono text-xs font-normal whitespace-nowrap text-muted first:pl-6 last:pr-6">
                      P@5 · 10-K
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.run} className="transition-colors duration-150 hover:bg-surface/55">
                      <td className="border-t border-line px-2 py-4 text-left align-top font-mono text-[12px]/5 first:pl-6 last:pr-6">
                        {r.run}
                      </td>
                      <td className="border-t border-line px-2 py-4 text-left align-top text-base/5 font-medium whitespace-nowrap first:pl-6 last:pr-6">
                        {r.label}
                      </td>
                      <td className="min-w-[200px] border-t border-line px-2 py-4 text-left align-top text-muted first:pl-6 last:pr-6">
                        {r.description}
                      </td>
                      <td
                        className={`border-t border-line px-2 py-4 text-right align-top font-mono text-[13px]/5 whitespace-nowrap first:pl-6 last:pr-6${r.ndcg10_fiqa !== null && r.ndcg10_fiqa === bestNdcg ? " font-bold" : ""}`}
                      >
                        {formatScore(r.ndcg10_fiqa)}
                      </td>
                      <td
                        className={`border-t border-line px-2 py-4 text-right align-top font-mono text-[13px]/5 whitespace-nowrap first:pl-6 last:pr-6${r.p5_tenk !== null && r.p5_tenk === bestP5 ? " font-bold" : ""}`}
                      >
                        {formatScore(r.p5_tenk)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {summary === null && <p className="text-sm text-muted">Results are not published yet.</p>}
          </section>

          <section className="flex flex-col gap-6" aria-labelledby="metrics-title">
            <div className="flex flex-col gap-2">
              <p className={LABEL}>/ metrics</p>
              <h2 id="metrics-title" className={H2}>
                What do these numbers mean?
              </h2>
            </div>
            <dl className="my-4 flex flex-col gap-4">
              <div className="flex gap-4 max-desk:flex-col max-desk:gap-1">
                <dt className="w-22 flex-none font-mono text-[12px]/[26px] text-accent max-desk:leading-4">nDCG@10</dt>
                <dd className="flex-1">
                  How good the top 10 results are, giving more credit to relevant answers ranked higher. 1.000 is
                  perfect.
                </dd>
              </div>
              <div className="flex gap-4 max-desk:flex-col max-desk:gap-1">
                <dt className="w-22 flex-none font-mono text-[12px]/[26px] text-accent max-desk:leading-4">P@5</dt>
                <dd className="flex-1">Precision at 5: the share of the first 5 results that are relevant.</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
