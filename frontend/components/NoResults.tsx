import { ExampleChips } from "./ExampleChips";
import { EXAMPLE_QUERIES } from "@/lib/static";

/** Shown when every selected source returned zero matches. */
export function NoResults() {
  return (
    <section className="empty-card" aria-labelledby="no-results-title">
      <p className="label">/ 0 results</p>
      <h2 id="no-results-title" className="h2">
        Nothing matched that search.
      </h2>
      <p>
        Try simpler words, or search for one idea at a time. For example, use “inflation” instead of “why everything
        costs more”.
      </p>
      <ExampleChips queries={EXAMPLE_QUERIES} heading="/ or try one of these" />
    </section>
  );
}
