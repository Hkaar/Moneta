"use client";

import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "@/components/animate-ui/icons/sliders-horizontal";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SelectField } from "@/components/ui/select";
import { SwitchField } from "@/components/ui/switch";
import { FIELD, FIELD_LABEL, ICON, POPOVER_NOTE } from "@/components/ui/styles";
import { METHOD_OPTIONS } from "@/lib/static";
import { hrefFor, type ResultsState } from "@/lib/url";
import type { Method } from "@/lib/types";

/** Ranking method and score visibility; changing either reruns the search. */
export function SearchOptions({ state }: { state: ResultsState }) {
  const router = useRouter();

  function pickMethod(method: Method) {
    router.push(hrefFor({ ...state, method, page: 1 }), { scroll: false });
  }

  function toggleScores() {
    router.push(hrefFor({ ...state, scores: !state.scores }), { scroll: false });
  }

  return (
    <Popover>
      <PopoverTrigger data-tour="options-trigger">
        <SlidersHorizontal {...ICON} />
        Search options
      </PopoverTrigger>
      <PopoverContent title="Search options">
        <div className={FIELD}>
          <span id="method-label" className={FIELD_LABEL}>
            Ranking method
          </span>
          <SelectField
            value={state.method}
            onValueChange={(value) => pickMethod(value as Method)}
            options={METHOD_OPTIONS}
            labelledBy="method-label"
          />
        </div>
        <SwitchField checked={state.scores} onCheckedChange={toggleScores}>
          Show scores
        </SwitchField>
        <p className={POPOVER_NOTE}>Changing an option reruns the search. For demoing the evaluation runs.</p>
      </PopoverContent>
    </Popover>
  );
}
