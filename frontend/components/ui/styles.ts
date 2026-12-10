/** Repeated utility strings. Tailwind scans this file. */
export const LABEL = "font-mono text-xs text-muted";
export const MONO_META = "font-mono text-xs text-muted whitespace-pre-wrap";
export const H1 = "text-5xl font-medium max-desk:text-4xl";
export const H2 = "text-3xl font-medium";
export const H3 = "text-lg font-medium";
export const LEAD = "text-base text-muted";

const MONO_LINK_BASE =
  "inline-flex items-center gap-1 rounded-sm border-0 bg-transparent px-1 py-0.5 font-mono text-[13px]/5 font-medium text-accent underline decoration-1 underline-offset-[3px] hover:bg-accent/10";
export const MONO_LINK = `${MONO_LINK_BASE} transition-colors`;
export const LINK_BUTTON = MONO_LINK_BASE;

export const CHIP =
  "inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-3 font-mono text-[13px]/5 whitespace-nowrap no-underline squircle transition";
export const CHIP_LINK = `${CHIP} hover:-translate-y-px hover:border-muted hover:bg-field`;

export const CARD =
  "flex flex-col gap-3 rounded-lg border border-line bg-transparent p-6 squircle transition-[border-color,transform,background-color] duration-[260ms]";

/** Popover pieces */
export const POPOVER_SECTION = "font-mono text-xs text-muted";
export const POPOVER_NOTE = "border-t border-line pt-3 font-mono text-xs text-muted";
export const POPOVER_FOOT = "flex items-center justify-between gap-2 border-t border-line pt-3";
export const FIELD = "flex flex-col gap-2 squircle";
export const FIELD_LABEL = "text-sm font-medium";
export const FIELD_CONTROL =
  "relative flex h-10 items-center rounded-lg border border-line bg-field px-3 font-mono text-[13px]/5 text-ink squircle transition-colors hover:border-muted";
