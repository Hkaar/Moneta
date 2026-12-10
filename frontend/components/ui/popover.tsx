"use client";

import type { ComponentProps, ReactNode } from "react";
import * as PopoverPrimitive from "@animate-ui/react/primitives/radix-ui/popover";
import { Chevron } from "@/components/Chevron";

export const Popover = PopoverPrimitive.Root;

/** Pill trigger with a chevron that flips while open. Put the count badge in `children`. */
export function PopoverTrigger({ children, className = "", ...props }: ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return (
    <PopoverPrimitive.Trigger
      className={`group inline-flex h-12 items-center gap-2 rounded-lg border border-line bg-transparent px-4 text-sm whitespace-nowrap text-muted squircle transition-colors hover:border-muted hover:text-ink data-[state=open]:border-muted data-[state=open]:bg-surface data-[state=open]:text-ink max-desk:w-full max-desk:justify-between ${className}`}
      {...props}
    >
      {children}
      <Chevron className="transition-transform duration-[260ms] group-data-[state=open]:rotate-180" />
    </PopoverPrimitive.Trigger>
  );
}

/** Small round count badge for a trigger. */
export function Count({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-[10px] bg-accent px-1.5 font-mono text-xs text-on-accent">
      {children}
    </span>
  );
}

export function PopoverContent({ title, meta, children }: { title: string; meta: string; children: ReactNode }) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align="end"
        aria-label={title}
        sideOffset={8}
        collisionPadding={16}
        className="z-30 flex w-80 max-w-[calc(100vw-32px)] flex-col gap-4 rounded-lg border border-line bg-field p-4 squircle max-desk:w-[calc(100vw-32px)]"
      >
        <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted">
          <span className="font-medium text-ink">/ {title}</span>
          <span>{meta}</span>
        </div>
        {children}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}
