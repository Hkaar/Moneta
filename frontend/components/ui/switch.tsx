"use client";

import * as SwitchPrimitive from "@animate-ui/react/primitives/radix-ui/switch";

/** Label + animated switch. */
export function SwitchField({
  checked,
  onCheckedChange,
  children,
}: {
  checked: boolean;
  onCheckedChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 self-start rounded-lg py-1 pr-2 pl-1 text-sm">
      <SwitchPrimitive.Root
        checked={checked}
        onCheckedChange={() => onCheckedChange()}
        className="inline-flex h-5 w-9 shrink-0 items-center rounded-[10px] border border-line bg-surface transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent"
      >
        <SwitchPrimitive.Thumb className="block size-4 translate-x-px rounded-full bg-muted data-[state=checked]:translate-x-[17px] data-[state=checked]:bg-on-accent" />
      </SwitchPrimitive.Root>
      {children}
    </label>
  );
}
