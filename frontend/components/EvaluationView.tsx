"use client";

import { TopBar } from "./TopBar";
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

  return (
    <>
      <TopBar crumb="/ moneta / evaluation" status={status} />
      <div className="content">
        <div className="column">
          <header>
            <h1 className="section-title">How well does the search work?</h1>
            <p className="hero-lead">We compared five ranking runs on the same test queries.</p>
          </header>

          <section className="stats" aria-label="Headline numbers">
            <div className="source-page-card">
              <p className="label">nDCG@10 · FiQA</p>
              <p className="stat-value">{formatScore(bestNdcg)}</p>
              <p className="stat-caption">{bestNdcgRun ? `best run: ${bestNdcgRun}` : "n/a"}</p>
            </div>
            <div className="source-page-card">
              <p className="label">P@5 · 10-K</p>
              <p className="stat-value">{formatScore(bestP5)}</p>
              <p className="stat-caption">{bestP5Run ? `best run: ${bestP5Run}` : "n/a"}</p>
            </div>
            <div className="source-page-card">
              <p className="label">Runs compared</p>
              <p className="stat-value">{runs.length}</p>
              <p className="stat-caption">{`${runs[0].run} to ${runs[runs.length - 1].run}`}</p>
            </div>
            <div className="source-page-card">
              <p className="label">Test queries</p>
              <p className="stat-value">{testQueries ?? "n/a"}</p>
              <p className="stat-caption">Moneta-20 · 10-K</p>
            </div>
          </section>

          <section aria-labelledby="runs-title">
            <p className="label">/ runs</p>
            <h2 id="runs-title" className="section-title">
              Which run works best?
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Run</th>
                    <th scope="col">Method</th>
                    <th scope="col">What changes</th>
                    <th scope="col" className="num">
                      nDCG@10 · FiQA
                    </th>
                    <th scope="col" className="num">
                      P@5 · 10-K
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.run}>
                      <td>{r.run}</td>
                      <td>{r.label}</td>
                      <td>{r.description}</td>
                      <td className={r.ndcg10_fiqa !== null && r.ndcg10_fiqa === bestNdcg ? "num best" : "num"}>
                        {formatScore(r.ndcg10_fiqa)}
                      </td>
                      <td className={r.p5_tenk !== null && r.p5_tenk === bestP5 ? "num best" : "num"}>
                        {formatScore(r.p5_tenk)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {summary === null && <p className="muted-line">Results are not published yet.</p>}
          </section>

          <section aria-labelledby="metrics-title">
            <p className="label">/ metrics</p>
            <h2 id="metrics-title" className="section-title">
              What do these numbers mean?
            </h2>
            <div className="source-page-card">
              <h3 className="h3">nDCG@10</h3>
              <p>
                How good the top 10 results are, giving more credit to relevant answers ranked higher. 1.000 is perfect.
              </p>
              <h3 className="h3">P@5</h3>
              <p>Precision at 5: the share of the first 5 results that are relevant.</p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
