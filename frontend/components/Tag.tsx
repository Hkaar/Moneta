import type { Source } from "@/lib/types";
import { TAG_LABEL } from "@/lib/static";

const TAG_CLASS: Record<Source, string> = {
  glossary: "tag-def",
  fiqa: "tag-com",
  tenk: "tag-fil",
};

/** Source pill: coloured dot plus the design label. */
export function Tag({ source }: { source: Source }) {
  return (
    <span className={`tag ${TAG_CLASS[source]}`}>
      <span className="tag-dot" aria-hidden="true" />
      {TAG_LABEL[source]}
    </span>
  );
}
