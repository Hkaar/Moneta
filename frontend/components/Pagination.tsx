import Link from "next/link";
import { MONO_LINK } from "@/components/ui/styles";
import { MAX_RESULTS, PAGE_SIZE, hrefFor, type ResultsState } from "@/lib/url";

/** Page numbers around the current page, with ellipses for the gaps. */
function pageItems(
  page: number,
  pages: number,
): Array<number | "gap-start" | "gap-end"> {
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...wanted]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const out: Array<number | "gap-start" | "gap-end"> = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1)
      out.push(i === 1 ? "gap-start" : "gap-end");
    out.push(n);
  });
  return out;
}

/** Previous / numbered / next links for the single-source view; every link is a real URL. */
export function Pagination({
  state,
  total,
}: {
  state: ResultsState;
  total: number;
}) {
  const reachable = Math.min(total, MAX_RESULTS);
  const pages = Math.max(1, Math.ceil(reachable / PAGE_SIZE));
  if (pages === 1) return null;
  const { page } = state;
  const go = (n: number) => hrefFor({ ...state, page: n, doc: "" });

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 font-mono text-[13px]/5"
      aria-label="Result pages"
    >
      {page > 1 ? (
        <Link className={MONO_LINK} href={go(page - 1)}>
          ← Previous
        </Link>
      ) : (
        <span className="px-1 py-0.5 text-muted opacity-50">← Previous</span>
      )}
      <ol className="flex items-center gap-1 max-desk:order-3 max-desk:flex-[1_0_100%] max-desk:justify-center">
        {pageItems(page, pages).map((item) =>
          typeof item === "string" ? (
            <li key={item} className="min-w-6 text-center text-muted" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-transparent px-2 text-muted no-underline transition-colors hover:border-line hover:text-ink aria-[current=page]:border-muted aria-[current=page]:bg-field aria-[current=page]:font-medium aria-[current=page]:text-ink"
                href={go(item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={`Page ${item}`}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>
      {page < pages ? (
        <Link className={MONO_LINK} href={go(page + 1)}>
          Next →
        </Link>
      ) : (
        <span className="px-1 py-0.5 text-muted opacity-50">Next →</span>
      )}
      {total > MAX_RESULTS && (
        <p className="flex-[1_0_100%] font-mono text-xs text-muted">{`Showing the top ${MAX_RESULTS.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} results.`}</p>
      )}
    </nav>
  );
}
