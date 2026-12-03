"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Tag } from "./Tag";

interface Step {
  title: string;
  body: string;
  visual: ReactNode;
}

const STEPS: readonly Step[] = [
  {
    title: "Ask in plain words",
    body: "Type a question the way you would say it, or just a term. You do not need to know the jargon first.",
    visual: (
      <div className="tour-bar">
        <span className="searchbar-prompt" aria-hidden="true">
          /
        </span>
        <span>what is an index fund</span>
        <span className="btn btn-primary tour-fake-btn">Search</span>
      </div>
    ),
  },
  {
    title: "One question, three panels",
    body: "Moneta searches a glossary, investor answers and annual reports. Each source is ranked on its own, so you can compare how each one explains the idea.",
    visual: (
      <ol className="tour-panels">
        <li>
          <span className="panel-number">01 /</span>
          <Tag source="glossary" />
        </li>
        <li>
          <span className="panel-number">02 /</span>
          <Tag source="fiqa" />
        </li>
        <li>
          <span className="panel-number">03 /</span>
          <Tag source="tenk" />
        </li>
      </ol>
    ),
  },
  {
    title: "Answers are opinions",
    body: "Community answers come from an investing forum, 2009 to 2017. They show how people think, not what you should do. Nothing here is financial advice.",
    visual: (
      <p className="badge">
        <span className="badge-glyph" aria-hidden="true">
          !
        </span>
        Opinion, 2009–2017. Not financial advice.
      </p>
    ),
  },
  {
    title: "Open a result to see why it matched",
    body: "Your search words are highlighted. Open any result to read the full text and a table that shows how much each word added to its score.",
    visual: (
      <p className="tour-snippet">
        Companies <mark>buy back stock</mark> when they think the shares are cheap.
      </p>
    ),
  },
  {
    title: "Tune the search, or see everything",
    body: "Search options lets you compare ranking methods. Filter results narrows the filings. View all pages through every result of one source. You can reopen this guide from the sidebar.",
    visual: (
      <div className="tour-controls">
        <span className="trigger">Filter results</span>
        <span className="trigger">Search options</span>
        <span className="mono-link">View all 22,354 →</span>
      </div>
    ),
  },
];

/** First-visit walkthrough. Calls `onClose` for finish, skip, Esc and scrim clicks alike. */
export function OnboardingGuide({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    closeRef.current = onClose;
  });

  function go(delta: 1 | -1) {
    setDirection(delta === 1 ? "next" : "back");
    setStep((s) => Math.min(STEPS.length - 1, Math.max(0, s + delta)));
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key === "ArrowRight") setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (event.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
      if (focusable.length === 0) return;
      const first = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const current = STEPS[step];

  return (
    <div className="tour-layer">
      <div className="scrim tour-scrim" onClick={onClose} aria-hidden="true" />
      <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" ref={dialogRef}>
        <header className="tour-head">
          <span className="label">{`/ quick tour  |  ${step + 1} of ${STEPS.length}`}</span>
          <button type="button" className="link-btn" onClick={onClose}>
            Skip
          </button>
        </header>

        <div className="tour-step" key={step} data-direction={direction} aria-live="polite">
          <div className="tour-visual">{current.visual}</div>
          <h2 id="tour-title" className="h2">
            {current.title}
          </h2>
          <p className="tour-body">{current.body}</p>
        </div>

        <footer className="tour-foot">
          <ol className="tour-dots" aria-hidden="true">
            {STEPS.map((s, i) => (
              <li key={s.title} data-state={i === step ? "current" : i < step ? "done" : "todo"} />
            ))}
          </ol>
          <div className="tour-actions">
            {step > 0 && (
              <button type="button" className="btn btn-outline" onClick={() => go(-1)}>
                Back
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              data-autofocus
              onClick={() => (last ? onClose() : go(1))}
            >
              {last ? "Start searching" : "Next"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
