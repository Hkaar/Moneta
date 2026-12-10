import type { ReactNode } from "react";
import { Effect } from "@animate-ui/react/primitives/effects/effect";

/** Page header: breadcrumb on the left, mono status with a dot on the right. */
export function TopBar({ crumb, status, live = false }: { crumb: string; status: ReactNode; live?: boolean }) {
  return (
    <Effect asChild fade>
      <header className="sticky top-0 z-[5] flex h-14 items-center justify-between gap-4 border-b border-line bg-bg px-8 max-desk:hidden">
        <span className="truncate font-mono text-xs text-muted">{crumb}</span>
        <span
          className="inline-flex items-center gap-2 whitespace-pre font-mono text-xs text-muted"
          role="status"
          aria-live={live ? "polite" : "off"}
        >
          <span className="relative size-1.5 rounded-full bg-accent" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-accent animate-pulse-ring motion-reduce:animate-none" />
          </span>
          {typeof status === "string" ? status.replaceAll(" | ", "  |  ") : status}
        </span>
      </header>
    </Effect>
  );
}
