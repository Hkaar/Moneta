import Link from "next/link";
import { stagger } from "@/lib/motion";
import { searchHref } from "@/lib/url";

/** Clickable example queries; each opens a fresh search. */
export function ExampleChips({ queries, heading }: { queries: readonly string[]; heading: string }) {
  return (
    <div className="examples">
      <p className="label">{heading}</p>
      <div className="chip-row">
        {queries.map((q, i) => (
          <Link key={q} href={searchHref(q)} className="chip" style={stagger(i + 2)}>
            <span className="chip-prefix" aria-hidden="true">
              /
            </span>
            {q}
          </Link>
        ))}
      </div>
    </div>
  );
}
