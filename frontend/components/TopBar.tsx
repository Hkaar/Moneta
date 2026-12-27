import type { ReactNode } from "react";
import { Effect } from "@animate-ui/react/primitives/effects/effect";

/** Page header: page name on the left, mono status on the right. */
export function TopBar({ crumb, status, live = false }: { crumb: string; status: ReactNode; live?: boolean }) {
  return (
    <Effect asChild fade>
      <header className="sticky top-0 z-[5] flex h-14 items-center justify-between gap-4 border-b border-line bg-bg px-8 max-desk:hidden">
        <span className="truncate font-mono text-xs text-muted">{crumb}</span>
        <span
          className="font-mono text-xs whitespace-nowrap text-muted"
          role="status"
          aria-live={live ? "polite" : "off"}
        >
          {status}
        </span>
      </header>
    </Effect>
  );
}
