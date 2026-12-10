"use client";

import type { ReactElement } from "react";
import { Effect } from "@animate-ui/react/primitives/effects/effect";

/** Staggered fade + rise entrance. `children` must be one DOM element or a ref-forwarding component. */
export function Rise({ index = 0, children }: { index?: number; children: ReactElement }) {
  return (
    <Effect asChild fade slide={{ direction: "up", offset: 12 }} delay={index * 70}>
      {children}
    </Effect>
  );
}
