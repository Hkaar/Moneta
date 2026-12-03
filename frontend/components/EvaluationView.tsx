"use client";

import { TopBar } from "./TopBar";
import { getEvaluation } from "@/lib/api";
import { useLoadable } from "@/lib/hooks";
import { stagger } from "@/lib/motion";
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
      <div className="content">
        <div className="column column-wide">
          <header className="page-header">
            <h1 className="page-title">How well does the search work?</h1>
            <p className="lead">We compared five ranking runs on the same test queries.</p>
          </header>

          <section className="tiles" aria-label="Headline numbers">
            {tiles.map((tile, i) => (
              <div key={tile.label} className="tile" style={stagger(i)}>
                <p className="label">{tile.label}</p>
                <p className="tile-value">{tile.value}</p>
                <p className="label">{tile.note}</p>
              </div>
            ))}
          </section>

          <section className="section" aria-labelledby="runs-title">
            <div className="section-head">
              <p className="label">/ runs</p>
              <h2 id="runs-title" className="h2">
                Which run works best?
              </h2>
            </div>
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
                      <td className="cell-run">{r.run}</td>
                      <td className="cell-method">{r.label}</td>
                      <td className="cell-desc">{r.description}</td>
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

          <section className="section" aria-labelledby="metrics-title">
            <div className="section-head">
              <p className="label">/ metrics</p>
              <h2 id="metrics-title" className="h2">
                What do these numbers mean?
              </h2>
            </div>
            <dl className="metric-notes">
              <div className="metric-note">
                <dt className="metric-name">nDCG@10</dt>
                <dd>
                  How good the top 10 results are, giving more credit to relevant answers ranked higher. 1.000 is
                  perfect.
                </dd>
              </div>
              <div className="metric-note">
                <dt className="metric-name">P@5</dt>
                <dd>Precision at 5: the share of the first 5 results that are relevant.</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
