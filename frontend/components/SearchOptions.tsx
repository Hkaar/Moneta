"use client";

import { useRouter } from "next/navigation";
import { METHOD_OPTIONS } from "@/lib/static";
import { usePopover } from "@/lib/hooks";
import { hrefFor, type ResultsState } from "@/lib/url";
import type { Method } from "@/lib/types";

/** Ranking method and score visibility; changing either reruns the search. */
export function SearchOptions({ state }: { state: ResultsState }) {
  const router = useRouter();
  const { open, setOpen, rootRef, buttonRef } = usePopover();

  function pickMethod(method: Method) {
    router.push(hrefFor({ ...state, method }), { scroll: false });
  }

  function toggleScores() {
    router.push(hrefFor({ ...state, scores: !state.scores }), { scroll: false });
  }

  return (
    <div className="popover-wrap" ref={rootRef}>
      <button
        type="button"
        ref={buttonRef}
        className="btn btn-outline trigger"
        aria-expanded={open}
        aria-controls="search-options"
        onClick={() => setOpen(!open)}
      >
        Search options
      </button>
      {open && (
        <div className="popover" id="search-options">
          <div className="popover-head">
            <p className="label">/ search options</p>
            <span className="badge">demo</span>
          </div>
          <p className="label">Ranking method</p>
          <div role="listbox" aria-label="Ranking method" className="option-list">
            {METHOD_OPTIONS.map((option) => {
              const selected = state.method === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="option"
                  onClick={() => pickMethod(option.value)}
                >
                  <span>{option.label}</span>
                  {selected && <span aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.scores}
            className="switch"
            onClick={toggleScores}
          >
            <span className="switch-track" aria-hidden="true" />
            <span>Show scores</span>
          </button>
          <p className="popover-note">Changing an option reruns the search. For demoing the evaluation runs.</p>
        </div>
      )}
    </div>
  );
}
