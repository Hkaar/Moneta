"use client";

import { useSyncExternalStore } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { Moon } from "./animate-ui/icons/moon";
import { MoonStar } from "./animate-ui/icons/moon-star";
import { Sun } from "./animate-ui/icons/sun";
import { LABEL } from "./ui/styles";
import { THEMES, THEME_KEY, type Theme } from "./ui/theme";

const EVENT = "moneta:theme";
const THEME_ICONS = { light: Sun, dark: Moon, black: MoonStar } satisfies Record<Theme, unknown>;

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}
const current = () => (document.documentElement.dataset.theme as Theme | undefined) ?? "light";

function apply(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** Light / dark / black picker. The choice is saved in localStorage and applied via `data-theme` on <html>. */
export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribe, current, () => "light");

  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label="Theme">
      <span className={LABEL}>Theme</span>
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-field p-1 squircle">
        {THEMES.map((t) => {
          const Icon = THEME_ICONS[t];
          return (
            <AnimateIcon key={t} animateOnHover asChild>
              <button
                type="button"
                role="radio"
                aria-checked={theme === t}
                onClick={() => apply(t)}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm text-sm capitalize text-muted transition-colors hover:text-ink aria-checked:bg-surface aria-checked:font-medium aria-checked:text-ink"
              >
                <Icon size={14} aria-hidden />
                {t}
              </button>
            </AnimateIcon>
          );
        })}
      </div>
    </div>
  );
}
