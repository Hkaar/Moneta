import type { ReactNode } from "react";

/** Page header: breadcrumb on the left, mono status with a dot on the right. */
export function TopBar({ crumb, status, live = false }: { crumb: string; status: ReactNode; live?: boolean }) {
  return (
    <header className="topbar">
      <span className="crumb">{crumb}</span>
      <span className="status" role="status" aria-live={live ? "polite" : "off"}>
        <span className="dot" aria-hidden="true" />
        {typeof status === "string" ? status.replaceAll(" | ", "  |  ") : status}
      </span>
    </header>
  );
}
