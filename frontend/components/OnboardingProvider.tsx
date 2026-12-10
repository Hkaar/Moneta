"use client";

import { driver, type DriveStep, type Driver } from "driver.js";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { READY_SELECTOR, TOURS, tourFor, type TourId } from "@/lib/tours";

const STORAGE_PREFIX = "moneta.tour.v2.";
const AUTO_START_DELAY_MS = 800; // let the page's enter animations finish before measuring elements
const READY_POLL_MS = 200;
const READY_TIMEOUT_MS = 8000;

interface OnboardingApi {
  /** Run the tour for the current page; pass the clicked control so focus can return to it. */
  open: (opener?: HTMLElement) => void;
}

const OnboardingContext = createContext<OnboardingApi>({ open: () => undefined });

export function useOnboarding(): OnboardingApi {
  return useContext(OnboardingContext);
}

function hasSeen(id: TourId): boolean {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + id) !== null;
  } catch {
    return true; // storage blocked: do not nag on every page load
  }
}

function markSeen(id: TourId): void {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + id, new Date().toISOString());
  } catch {
    // ignore: the tour stays available from the sidebar
  }
}

function isShown(el: Element | null): el is HTMLElement {
  return el instanceof HTMLElement && el.isConnected && el.getClientRects().length > 0;
}

/** Send focus back to the opener, or to the page's search field / heading when it is gone or hidden. */
function restoreFocus(opener: HTMLElement | null): void {
  if (isShown(opener)) {
    opener.focus();
    return;
  }
  const target = document.querySelector<HTMLElement>("[data-search-input]") ?? document.querySelector<HTMLElement>("h1");
  if (!target) return;
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus();
}

/** Overlay colour from the design tokens, so no hex value lives in a component. */
function overlayColor(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--color-overlay").trim() || "black";
}

/** Runs the driver.js tour for the current page: once on a first visit, and on demand from the sidebar. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const active = useRef<Driver | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const start = useCallback((id: TourId) => {
    active.current?.destroy();
    const steps: DriveStep[] = TOURS[id]
      .filter((step) => !step.element || isShown(document.querySelector(step.element)))
      .map((step) => ({
        element: step.element,
        popover: { title: step.title, description: step.description, side: step.side, align: "start" },
      }));
    if (steps.length === 0) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tour = driver({
      steps,
      popoverClass: "moneta-tour",
      showProgress: true,
      progressText: "{{current}} of {{total}}",
      nextBtnText: "Next",
      prevBtnText: "Back",
      doneBtnText: "Done",
      closeBtnLabel: "Skip tour",
      overlayColor: overlayColor(),
      overlayOpacity: 0.4,
      stagePadding: 8,
      stageRadius: 8,
      animate: !reduceMotion,
      smoothScroll: !reduceMotion,
      onDestroyed: (_el, _step, { reason }) => {
        if (reason === "replaced" || reason === "api") return; // interrupted by another tour or by navigation
        markSeen(id);
        active.current = null;
        restoreFocus(opener.current);
        opener.current = null;
      },
    });
    active.current = tour;
    tour.drive();
  }, []);

  useEffect(() => {
    const id = tourFor(pathname);
    const ready = READY_SELECTOR[id];
    if (!ready || hasSeen(id)) return;

    let waited = 0;
    let startTimer: number | undefined;
    const poll = window.setInterval(() => {
      waited += READY_POLL_MS;
      // A shared result link opens the document panel; do not stack the tour on it (it waits for the next visit).
      if (new URLSearchParams(window.location.search).has("doc") || waited > READY_TIMEOUT_MS) {
        window.clearInterval(poll);
        return;
      }
      if (isShown(document.querySelector(ready))) {
        window.clearInterval(poll);
        startTimer = window.setTimeout(() => start(id), AUTO_START_DELAY_MS);
      }
    }, READY_POLL_MS);

    return () => {
      window.clearInterval(poll);
      window.clearTimeout(startTimer);
      active.current?.destroy();
      active.current = null;
    };
  }, [pathname, start]);

  const open = useCallback(
    (from?: HTMLElement) => {
      opener.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      start(tourFor(window.location.pathname));
    },
    [start],
  );

  const api = useMemo(() => ({ open }), [open]);

  return <OnboardingContext.Provider value={api}>{children}</OnboardingContext.Provider>;
}
