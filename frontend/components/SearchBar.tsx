"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

const SIZE = {
  large: { box: "h-16 py-3 pr-3 pl-6", prompt: "text-[18px]/6", input: "text-lg" },
  compact: {
    box: "h-12 flex-[1_1_280px] py-1 pr-1 pl-4 max-desk:basis-full",
    prompt: "text-sm/5",
    input: "text-base/6",
  },
};

/**
 * Query field with a mono "/" prefix and a Search button.
 * The parent should pass `key={initialValue}` so a new URL query resets the field.
 */
export function SearchBar({
  initialValue = "",
  size = "large",
  onSubmit,
  tourId,
}: {
  initialValue?: string;
  size?: "large" | "compact";
  onSubmit: (q: string) => void;
  tourId?: string;
}) {
  const [value, setValue] = useState(initialValue);
  const inputId = useId();
  const style = SIZE[size];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = value.trim();
    if (q) onSubmit(q);
  }

  return (
    <form
      className={`flex min-w-0 items-center gap-3 rounded-lg border border-muted bg-field transition-[border-color,box-shadow] duration-[260ms] focus-within:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${style.box}`}
      role="search"
      onSubmit={submit}
      data-tour={tourId}
    >
      <label htmlFor={inputId} className="sr-only">
        Search question
      </label>
      <span
        className={`font-mono font-medium text-accent ${style.prompt}`}
        aria-hidden="true"
      >
        /
      </span>
      <input
        id={inputId}
        data-search-input
        className={`min-w-0 flex-1 appearance-none border-0 bg-transparent font-normal outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden ${style.input}`}
        type="search"
        name="q"
        autoComplete="off"
        placeholder="Ask a question, e.g. what is an index fund"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" variant="primary">
        Search
      </Button>
    </form>
  );
}
