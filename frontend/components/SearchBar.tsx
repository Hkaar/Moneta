"use client";

import { useId, useState, type FormEvent } from "react";

/**
 * Query field with a mono "/" prefix and a Search button.
 * The parent should pass `key={initialValue}` so a new URL query resets the field.
 */
export function SearchBar({
  initialValue = "",
  size = "large",
  onSubmit,
}: {
  initialValue?: string;
  size?: "large" | "compact";
  onSubmit: (q: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = value.trim();
    if (q) onSubmit(q);
  }

  return (
    <form className={`searchbar searchbar-${size}`} role="search" onSubmit={submit}>
      <label htmlFor={inputId} className="visually-hidden">
        Search question
      </label>
      <span className="searchbar-prompt" aria-hidden="true">
        /
      </span>
      <input
        id={inputId}
        className="searchbar-input"
        type="search"
        name="q"
        autoComplete="off"
        placeholder="Ask a question, e.g. what is an index fund"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit" className="btn btn-primary">
        Search
      </button>
    </form>
  );
}
