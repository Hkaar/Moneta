"use client";

import type { ComponentProps } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { Button as ButtonPrimitive } from "@animate-ui/react/primitives/buttons/button";

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border font-sans font-medium whitespace-nowrap no-underline squircle transition-colors disabled:pointer-events-none disabled:opacity-50";
const VARIANTS = {
  primary:
    "border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-ink",
  secondary: "border-muted bg-field text-ink hover:border-ink hover:bg-surface",
  ghost: "border-transparent bg-transparent text-accent hover:bg-accent/10",
};
const SIZES = { md: "h-10 px-5 text-sm", sm: "h-9 px-3 text-sm" };

/** Class string of the Moneta button, also for decorative look-alikes. */
export function buttonClass(variant: keyof typeof VARIANTS = "primary", size: keyof typeof SIZES = "md"): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}

type Props = ComponentProps<typeof ButtonPrimitive> & {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
};

/** Moneta button. `asChild` lets it wrap a `<Link>`. Hovering it plays any Animate UI icon inside. */
export function Button({ variant, size, className = "", ...props }: Props) {
  return (
    <AnimateIcon animateOnHover asChild>
      <ButtonPrimitive tapScale={0.97} hoverScale={1} className={`${buttonClass(variant, size)} ${className}`} {...props} />
    </AnimateIcon>
  );
}
