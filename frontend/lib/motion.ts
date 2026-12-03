import type { CSSProperties } from "react";

/** Inline `--i` index consumed by the CSS enter animations to stagger siblings. */
export function stagger(index: number): CSSProperties {
  return { "--i": index } as CSSProperties;
}
