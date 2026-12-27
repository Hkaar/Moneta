import { ExampleChips } from "./ExampleChips";
import { Rise } from "./ui/rise";
import { H2 } from "./ui/styles";
import { EXAMPLE_QUERIES } from "@/lib/static";

/** Shown when every selected source returned zero matches. */
export function NoResults() {
  return (
    <Rise index={0}>
      <section
        className="flex flex-col items-start gap-4 rounded-lg border border-line bg-surface p-8 squircle"
        aria-labelledby="no-results-title"
      >
        <h2 id="no-results-title" className={H2}>
          Nothing matched that search.
        </h2>
        <p>
          Try simpler words, or search for one idea at a time. For example, use “inflation” instead of “why everything
          costs more”.
        </p>
        <ExampleChips queries={EXAMPLE_QUERIES} heading="Or try one of these" />
      </section>
    </Rise>
  );
}
