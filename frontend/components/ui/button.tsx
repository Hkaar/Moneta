"use client";

import type { ComponentProps } from "react";
import { Button as ButtonPrimitive } from "@animate-ui/react/primitives/buttons/button";

const BASE =
  "inline-flex h-10 items-center justify-center rounded-lg px-6 text-sm font-medium whitespace-nowrap no-underline squircle transition-colors";
const VARIANTS = {
  primary:
    "border border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-ink",
  outline: "border border-ink bg-transparent text-ink hover:bg-surface",
};

type Props = ComponentProps<typeof ButtonPrimitive> & { variant?: keyof typeof VARIANTS };

/** Moneta button. `asChild` lets it wrap a `<Link>`. */
export function Button({ variant = "primary", className = "", ...props }: Props) {
  return <ButtonPrimitive tapScale={0.97} hoverScale={1} className={`${BASE} ${VARIANTS[variant]} ${className}`} {...props} />;
}
