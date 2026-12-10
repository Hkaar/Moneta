import Link from "next/link";
import { Rise } from "./ui/rise";
import { CHIP_LINK, LABEL } from "./ui/styles";
import { searchHref } from "@/lib/url";

/** Clickable example queries; each opens a fresh search. */
export function ExampleChips({ queries, heading }: { queries: readonly string[]; heading: string }) {
  return (
    <div className="flex w-full flex-col gap-2" data-tour="examples">
      <p className={LABEL}>{heading}</p>
      <div className="flex flex-wrap gap-2">
        {queries.map((q, i) => (
          <Rise key={q} index={i + 2}>
            <Link href={searchHref(q)} className={CHIP_LINK}>
              <span className="font-medium text-accent" aria-hidden="true">
                /
              </span>
              {q}
            </Link>
          </Rise>
        ))}
      </div>
    </div>
  );
}
