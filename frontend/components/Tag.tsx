import type { Source } from "@/lib/types";
import { TAG_LABEL } from "@/lib/static";

const TAG_CLASS: Record<Source, { pill: string; dot: string }> = {
  glossary: { pill: "bg-tag-def/12 text-tag-def-text", dot: "bg-tag-def" },
  fiqa: { pill: "bg-tag-com/12 text-tag-com-text", dot: "bg-tag-com" },
  tenk: { pill: "bg-tag-fil/12 text-tag-fil-text", dot: "bg-tag-fil" },
};

/** Source pill: coloured dot plus the design label. */
export function Tag({ source }: { source: Source }) {
  const { pill, dot } = TAG_CLASS[source];
  return (
    <span
      className={`inline-flex h-6 items-center gap-2 rounded-lg px-2 font-mono text-xs font-medium whitespace-nowrap squircle ${pill}`}
    >
      <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {TAG_LABEL[source]}
    </span>
  );
}
