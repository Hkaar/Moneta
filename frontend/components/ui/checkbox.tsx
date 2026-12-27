"use client";

import * as CheckboxPrimitive from "@animate-ui/react/primitives/radix-ui/checkbox";
import { Check } from "@/components/animate-ui/icons/check";

/** Label + animated checkbox. Callers toggle their own state in `onCheckedChange`. */
export function CheckRow({
  checked,
  onCheckedChange,
  disabled,
  children,
}: {
  checked: boolean;
  onCheckedChange: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="relative inline-flex min-h-9 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm squircle transition-colors hover:bg-surface/70">
      <CheckboxPrimitive.Root
        checked={checked}
        onCheckedChange={() => onCheckedChange()}
        disabled={disabled}
        className="flex size-4 flex-none items-center justify-center rounded-sm border border-muted bg-field transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        <CheckboxPrimitive.Indicator>
          <Check size={12} strokeWidth={3} aria-hidden className="text-on-accent" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {children}
    </label>
  );
}
