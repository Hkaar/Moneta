"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "./animate-ui/icons/check";
import { ChevronDown } from "./animate-ui/icons/chevron-down";
import { ListFilter } from "./animate-ui/icons/list-filter";
import { RotateCcw } from "./animate-ui/icons/rotate-ccw";
import { CheckRow } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Count, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  FIELD,
  FIELD_CONTROL,
  FIELD_LABEL,
  ICON,
  POPOVER_FOOT,
  POPOVER_NOTE,
  POPOVER_SECTION,
} from "@/components/ui/styles";
import { ITEM_LABEL } from "@/lib/static";
import { hrefFor, type ResultsState } from "@/lib/url";
import { ITEMS, type Company, type TenkItem } from "@/lib/types";

interface Draft {
  company: string;
  items: TenkItem[];
}

/** Filing filters (company, Item). Edits stay local until Apply writes the URL. */
export function FilterMenu({ state, companies }: { state: ResultsState; companies: Company[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({ company: state.company, items: state.items });

  const active = (state.company ? 1 : 0) + state.items.length;

  function toggleItem(item: TenkItem) {
    setDraft((current) => ({
      ...current,
      items: current.items.includes(item)
        ? current.items.filter((value) => value !== item)
        : [...current.items, item],
    }));
  }

  function apply() {
    router.push(hrefFor({ ...state, company: draft.company, items: draft.items, page: 1 }), { scroll: false });
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft({ company: state.company, items: state.items });
        setOpen(next);
      }}
    >
      <PopoverTrigger data-tour="filter-trigger">
        <ListFilter {...ICON} />
        Filter results
        {active > 0 && <Count>{active}</Count>}
      </PopoverTrigger>
      <PopoverContent title="Filter results" meta={`${active} active`}>
        <p className={POPOVER_SECTION}>Filings</p>
        <div className={FIELD}>
          <label className={FIELD_LABEL} htmlFor="filter-company">
            Company
          </label>
          <div className={FIELD_CONTROL}>
            <select
              id="filter-company"
              className="absolute inset-0 h-full w-full appearance-none rounded-lg border-0 bg-transparent py-0 pr-9 pl-3 font-mono text-[13px]/5 text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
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
            <ChevronDown {...ICON} className="pointer-events-none absolute right-3 text-muted" />
          </div>
        </div>
        <div className={FIELD}>
          <span className={FIELD_LABEL}>Report section</span>
          <div className="flex flex-col gap-1">
            {ITEMS.map((item) => (
              <CheckRow key={item} checked={draft.items.includes(item)} onCheckedChange={() => toggleItem(item)}>
                {`Item ${item} · ${ITEM_LABEL[item]}`}
              </CheckRow>
            ))}
          </div>
        </div>
        <p className={POPOVER_NOTE}>The definition and community answers panels are not filtered.</p>
        <div className={POPOVER_FOOT}>
          <Button variant="secondary" onClick={() => setDraft({ company: "", items: [] })}>
            <RotateCcw {...ICON} />
            Clear all
          </Button>
          <Button variant="primary" onClick={apply}>
            <Check {...ICON} />
            Apply filters
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
