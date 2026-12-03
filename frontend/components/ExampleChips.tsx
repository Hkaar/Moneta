import Link from "next/link";
import { searchHref } from "@/lib/url";

/** Clickable example queries; each opens a fresh search. */
export function ExampleChips({ queries, heading }: { queries: readonly string[]; heading: string }) {
  return (
    <div className="examples">
      <p className="label">{heading}</p>
      <div className="chip-row">
        {queries.map((q) => (
          <Link key={q} href={searchHref(q)} className="chip">
            {q}
          </Link>
        ))}
      </div>
    </div>
  );
}
