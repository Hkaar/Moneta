"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { OnboardingGuide } from "./OnboardingGuide";

const STORAGE_KEY = "moneta.onboarding.v1";

interface OnboardingApi {
  /** Open the guide on demand; pass the clicked control so focus can return to it. */
  open: (opener?: HTMLElement) => void;
}

const OnboardingContext = createContext<OnboardingApi>({
  open: () => undefined,
});

export function useOnboarding(): OnboardingApi {
  return useContext(OnboardingContext);
}

function hasSeen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return true; // storage blocked: do not nag on every page load
  }
}

function markSeen(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, new Date().toISOString());
  } catch {
    // ignore: the guide stays available from the sidebar
  }
}

function isShown(el: HTMLElement): boolean {
  return el.isConnected && el.getClientRects().length > 0;
}

/** Send focus back to the opener, or to the page's search field / heading when it is gone or hidden. */
function restoreFocus(opener: HTMLElement | null): void {
  if (opener && isShown(opener)) {
    opener.focus();
    return;
  }
  const target =
    document.querySelector<HTMLElement>(".searchbar-input") ??
    document.querySelector<HTMLElement>("h1");
  if (!target) return;
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus();
}

/** Shows the guide once on a first visit and again whenever `open()` is called. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Read storage after mount so server and first client render match; the short delay lets the page settle.
    if (hasSeen()) return;
    const timer = window.setTimeout(() => {
      // A shared result link opens the document panel; do not stack two modals (the guide waits for the next visit).
      if (new URLSearchParams(window.location.search).has("doc")) return;
      setVisible(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  const open = useCallback((from?: HTMLElement) => {
    opener.current =
      from ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    setVisible(true);
  }, []);

  const close = useCallback(() => {
    markSeen();
    setVisible(false);
    restoreFocus(opener.current);
    opener.current = null;
  }, []);

  const api = useMemo(() => ({ open }), [open]);

  return (
    <OnboardingContext.Provider value={api}>
      {children}
      {visible && <OnboardingGuide onClose={close} />}
    </OnboardingContext.Provider>
  );
}
