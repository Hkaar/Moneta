"use client";

import { useSyncExternalStore } from "react";
import { LABEL } from "./ui/styles";
import { THEMES, THEME_KEY, type Theme } from "./ui/theme";

const EVENT = "moneta:theme";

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
      <span className={LABEL}>/ theme</span>
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-field p-1 squircle">
        {THEMES.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            onClick={() => apply(t)}
            className="h-8 rounded-sm text-sm capitalize text-muted transition-colors hover:text-ink aria-checked:bg-surface aria-checked:font-medium aria-checked:text-ink"
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
