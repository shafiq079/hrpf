"use client";
import TranslationText from "@/components/translation/TranslationText";

import { Search, X } from "lucide-react";
import { useRef } from "react";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  id?: string;
  /** Hide the visible label (still available to screen readers). */
  hideLabel?: boolean;
}

/** Reusable search field with clear button. */
export default function SearchInput({
  value,
  onChange,
  label,
  placeholder = "Search...",
  id = "search-input",
  hideLabel = true,
}: SearchInputProps) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-medium text-text"}
      >
        <TranslationText>{label}</TranslationText>
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input translate="no"
          ref={input}
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-11 w-full min-w-0 border border-control-border bg-white py-2.5 ps-9 pe-12 text-base text-text placeholder:text-muted focus-visible:border-teal-dark [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute end-0.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center text-muted transition-colors hover:bg-soft-gray hover:text-navy focus-visible:-outline-offset-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
