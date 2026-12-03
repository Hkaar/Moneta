"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ITEM_LABEL } from "@/lib/static";
import { usePopover } from "@/lib/hooks";
import { hrefFor, type ResultsState } from "@/lib/url";
import { ITEMS, type Company, type TenkItem } from "@/lib/types";

interface Draft {
  company: string;
  items: TenkItem[];
}

/** Filing filters (company, Item). Edits stay local until Apply writes the URL. */
export function FilterMenu({ state, companies }: { state: ResultsState; companies: Company[] }) {
  const router = useRouter();
  const { open, setOpen, rootRef, buttonRef } = usePopover();
  const [draft, setDraft] = useState<Draft>({ company: state.company, items: state.items });

  const active = (state.company ? 1 : 0) + state.items.length;

  function toggleOpen() {
    if (!open) setDraft({ company: state.company, items: state.items });
    setOpen(!open);
  }

  function toggleItem(item: TenkItem) {
    setDraft((current) => ({
      ...current,
      items: current.items.includes(item)
        ? current.items.filter((value) => value !== item)
        : [...current.items, item],
    }));
  }

  function apply() {
    router.push(hrefFor({ ...state, company: draft.company, items: draft.items }), { scroll: false });
    setOpen(false);
  }

  return (
    <div className="popover-wrap" ref={rootRef}>
      <button
        type="button"
        ref={buttonRef}
        className="btn btn-outline trigger"
        aria-expanded={open}
        aria-controls="filter-results"
        onClick={toggleOpen}
      >
        Filter results
        {active > 0 && <span className="count">{active}</span>}
      </button>
      {open && (
        <div className="popover" id="filter-results">
          <div className="popover-head">
            <p className="label">/ filter results</p>
            <span className="muted mono">{active} active</span>
          </div>
          <p className="label">/ filings</p>
          <label className="field-label" htmlFor="filter-company">
            Company
          </label>
          <select
            id="filter-company"
            className="field"
            value={draft.company}
            onChange={(event) => setDraft((current) => ({ ...current, company: event.target.value }))}
          >
            <option value="">All companies</option>
            {companies.map((company) => (
              <option key={company.cik} value={company.ticker}>
                {`${company.name} (${company.ticker})`}
              </option>
            ))}
          </select>
          <p className="label">Report section</p>
          <div className="check-list">
            {ITEMS.map((item) => (
              <label key={item} className="check">
                <input type="checkbox" checked={draft.items.includes(item)} onChange={() => toggleItem(item)} />
                <span>{`Item ${item} · ${ITEM_LABEL[item]}`}</span>
              </label>
            ))}
          </div>
          <p className="popover-note">The definition and community answers panels are not filtered.</p>
          <div className="popover-foot">
            <button type="button" className="link-btn" onClick={() => setDraft({ company: "", items: [] })}>
              Clear all
            </button>
            <button type="button" className="btn btn-primary" onClick={apply}>
              Apply filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
