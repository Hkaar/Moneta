/** Repeated utility strings. Tailwind scans this file. */
export const LABEL = "font-mono text-xs text-muted";
export const H1 = "text-5xl font-medium max-desk:text-4xl";
export const H2 = "text-3xl font-medium";
export const H3 = "text-lg font-medium";
export const LEAD = "text-base text-muted";

export const CHIP =
  "inline-flex min-h-8 max-w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1 font-mono text-[13px]/5 no-underline squircle transition";
export const CHIP_LINK = `${CHIP} hover:-translate-y-px hover:border-muted hover:bg-field`;

export const CARD =
  "flex flex-col gap-3 rounded-lg border border-line bg-field p-6 squircle transition-[border-color,transform,background-color] duration-[260ms]";

/** Props for a decorative 16px icon next to a text label. */
export const ICON = { size: 16, "aria-hidden": true } as const;

/** Popover pieces */
export const POPOVER_SECTION = "font-mono text-xs text-muted";
export const POPOVER_NOTE = "border-t border-line pt-3 font-mono text-xs text-muted";
export const POPOVER_FOOT = "flex items-center justify-between gap-2 border-t border-line pt-3";
export const FIELD = "flex flex-col gap-2 squircle";
export const FIELD_LABEL = "text-sm font-medium";
export const FIELD_CONTROL =
  "relative flex h-10 items-center rounded-lg border border-line bg-field px-3 font-mono text-[13px]/5 text-ink squircle transition-colors hover:border-muted";
