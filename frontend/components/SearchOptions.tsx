"use client";

import { useRouter } from "next/navigation";
import { Chevron } from "./Chevron";
import { METHOD_OPTIONS } from "@/lib/static";
import { usePopover } from "@/lib/hooks";
import { hrefFor, type ResultsState } from "@/lib/url";
import type { Method } from "@/lib/types";

/** Ranking method and score visibility; changing either reruns the search. */
export function SearchOptions({ state }: { state: ResultsState }) {
  const router = useRouter();
  const { open, setOpen, rootRef, buttonRef } = usePopover();
  const current = METHOD_OPTIONS.find((o) => o.value === state.method) ?? METHOD_OPTIONS[1];

  function pickMethod(method: Method) {
    router.push(hrefFor({ ...state, method, page: 1 }), { scroll: false });
  }

  function toggleScores() {
    router.push(hrefFor({ ...state, scores: !state.scores }), { scroll: false });
  }

  return (
    <div className="popover-wrap" ref={rootRef}>
      <button
        type="button"
        ref={buttonRef}
        className="trigger"
        aria-expanded={open}
        aria-controls="search-options"
        onClick={() => setOpen(!open)}
      >
        Search options
        <Chevron />
      </button>
      {open && (
        <div className="popover" id="search-options">
          <div className="popover-head">
            <span className="popover-title">/ search options</span>
            <span>demo</span>
          </div>
          <div className="dialog-field">
            <span className="field-label" id="method-label">
              Ranking method
            </span>
            <div className="select select-active" aria-hidden="true">
              <span className="select-value">{current.label}</span>
              <Chevron />
            </div>
            <div role="listbox" aria-labelledby="method-label" className="menu">
              {METHOD_OPTIONS.map((option) => {
                const selected = state.method === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className="menu-option"
                    onClick={() => pickMethod(option.value)}
                  >
                    <span>{option.label}</span>
                    {selected && (
                      <span className="menu-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="button" role="switch" aria-checked={state.scores} className="switch" onClick={toggleScores}>
            <span className="switch-track" aria-hidden="true" />
            <span>Show scores</span>
          </button>
          <p className="popover-note">Changing an option reruns the search. For demoing the evaluation runs.</p>
        </div>
      )}
    </div>
  );
}
