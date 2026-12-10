"use client";

import { useEffect, useState } from "react";

export type Loadable<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "error" };

/**
 * Load once per mount. `load` must be a stable function (a module-level export),
 * otherwise the request repeats on every render.
 */
export function useLoadable<T>(load: (signal: AbortSignal) => Promise<T>): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: "ready", data });
      },
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, [load]);

  return state;
}
