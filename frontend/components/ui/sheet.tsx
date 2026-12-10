"use client";

import type { ComponentProps } from "react";
import * as DialogPrimitive from "@animate-ui/react/primitives/radix-ui/dialog";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetTitle = DialogPrimitive.Title;
export const SheetClose = DialogPrimitive.Close;

const SIDES = {
  right: "right-0 w-[720px] border-l border-line",
  left: "left-0 w-80 border-r border-line",
};

/** Side sheet: slides in from `side` (Animate UI reads `data-side`). */
export function SheetContent({
  side,
  className = "",
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { side: keyof typeof SIDES }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-scrim" />
      <DialogPrimitive.Content
        data-side={side}
        aria-describedby={undefined}
        className={`fixed inset-y-0 z-50 flex max-w-full flex-col bg-bg ${SIDES[side]} ${className}`}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
