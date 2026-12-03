import Link from "next/link";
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
    <nav className="pagination" aria-label="Result pages">
      {page > 1 ? (
        <Link className="mono-link" href={go(page - 1)}>
          ← Previous
        </Link>
      ) : (
        <span className="pagination-off">← Previous</span>
      )}
      <ol className="pagination-pages">
        {pageItems(page, pages).map((item) =>
          typeof item === "string" ? (
            <li key={item} className="pagination-gap" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                className="page-link"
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
        <Link className="mono-link" href={go(page + 1)}>
          Next →
        </Link>
      ) : (
        <span className="pagination-off">Next →</span>
      )}
      {total > MAX_RESULTS && (
        <p className="pagination-note">{`Showing the top ${MAX_RESULTS.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} results.`}</p>
      )}
    </nav>
  );
}
