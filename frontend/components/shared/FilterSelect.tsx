"use client";
import TranslationText from "@/components/translation/TranslationText";

interface FilterSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  /** Label for the "all" option (value is empty string). */
  allLabel?: string;
  id: string;
}

/** Accessible labelled select used in filter bars. */
export default function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel = "All",
  id,
}: FilterSelectProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        <TranslationText>{label}</TranslationText>
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full min-w-0 border border-control-border bg-white px-3 py-2 text-base text-text focus-visible:border-teal-dark"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
