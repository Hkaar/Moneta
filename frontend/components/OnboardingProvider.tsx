"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { OnboardingGuide } from "./OnboardingGuide";

const STORAGE_KEY = "moneta.onboarding.v1";

interface OnboardingApi {
  /** Open the guide on demand (sidebar button). */
  open: () => void;
}

const OnboardingContext = createContext<OnboardingApi>({ open: () => undefined });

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

/** Shows the guide once on a first visit and again whenever `open()` is called. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Read storage after mount so server and first client render match; the short delay lets the page settle.
    if (hasSeen()) return;
    const timer = window.setTimeout(() => setVisible(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const open = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setVisible(true);
  }, []);

  const close = useCallback(() => {
    markSeen();
    setVisible(false);
    opener.current?.focus();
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
