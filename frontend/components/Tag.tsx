import { BookOpen } from "./animate-ui/icons/book-open";
import { FileText } from "./animate-ui/icons/file-text";
import { Users } from "./animate-ui/icons/users";
import type { Source } from "@/lib/types";
import { TAG_LABEL } from "@/lib/static";

const TAG_STYLE = {
  glossary: { pill: "bg-tag-def/12 text-tag-def-text", icon: "text-tag-def", Icon: BookOpen },
  fiqa: { pill: "bg-tag-com/12 text-tag-com-text", icon: "text-tag-com", Icon: Users },
  tenk: { pill: "bg-tag-fil/12 text-tag-fil-text", icon: "text-tag-fil", Icon: FileText },
} satisfies Record<Source, unknown>;

/** Source pill: coloured icon plus the design label. */
export function Tag({ source }: { source: Source }) {
  const { pill, icon, Icon } = TAG_STYLE[source];
  return (
    <span
      className={`inline-flex h-6 items-center gap-2 rounded-lg px-2 font-mono text-xs font-medium whitespace-nowrap squircle ${pill}`}
    >
      <Icon size={14} aria-hidden className={icon} />
      {TAG_LABEL[source]}
    </span>
  );
}
