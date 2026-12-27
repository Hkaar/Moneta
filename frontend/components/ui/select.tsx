"use client";

import * as SelectPrimitive from "@animate-ui/react/primitives/radix-ui/select";
import { Check } from "@/components/animate-ui/icons/check";
import { ChevronDown } from "@/components/animate-ui/icons/chevron-down";
import { ICON } from "./styles";

export type SelectOption = { value: string; label: string };

/** Animated select for short lists. */
export function SelectField({
  value,
  onValueChange,
  options,
  labelledBy,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  labelledBy: string;
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        aria-labelledby={labelledBy}
        className="group flex h-10 w-full items-center justify-between rounded-lg border border-line bg-field px-3 font-mono text-[13px]/5 text-ink squircle transition-colors hover:border-muted data-[state=open]:border-accent"
      >
        <SelectPrimitive.Value />
        <ChevronDown {...ICON} className="text-muted transition-transform group-data-[state=open]:rotate-180" />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-50 w-(--radix-select-trigger-width) rounded-lg border border-line bg-field p-1 squircle"
        >
          <SelectPrimitive.Viewport>
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value}
                className="flex h-9 cursor-pointer items-center justify-between gap-2 rounded-sm px-3 font-mono text-[13px]/5 outline-none data-highlighted:bg-surface data-[state=checked]:bg-surface"
              >
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check {...ICON} className="text-accent" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
