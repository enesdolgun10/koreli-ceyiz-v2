"use client";

import { useState } from "react";
import { slugify } from "@/lib/slug";

const NEW = "+";

type Props = {
  label: string;
  value: string;
  choices: string[];
  onChange: (value: string) => void;
  /** Yazılanı düzene sokar: "BEJ" -> "Bej". */
  tidy: (text: string) => string;
  none: string;
  add: string;
  placeholder: string;
  className: string;
  invalid?: boolean;
};

/** Renk ve marka: daha önce yazılanlardan seçilir ya da yenisi yazılır. */
export function ChoiceSelect({ label, value, choices, onChange, tidy, none, add, placeholder, className, invalid }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  const finish = () => {
    const typed = tidy(draft ?? "");
    setDraft(null);
    // "sarı" yazılınca var olan "Sarı" kullanılır, ikincisi açılmaz.
    if (slugify(typed)) onChange(choices.find((name) => slugify(name) === slugify(typed)) ?? typed);
  };

  if (draft !== null) {
    return (
      <input
        autoFocus
        className={className}
        value={draft}
        maxLength={60}
        placeholder={placeholder}
        aria-label={label}
        enterKeyHint="done"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={finish}
        onKeyDown={(event) => {
          if (event.key === "Escape") setDraft(null);
          if (event.key !== "Enter") return;
          event.preventDefault(); // Form gönderilmesin.
          finish();
        }}
      />
    );
  }
  return (
    <select className={`${className} ${value ? "" : "text-gri"}`} value={value} aria-label={label} aria-invalid={invalid} onChange={(event) => (event.target.value === NEW ? setDraft("") : onChange(event.target.value))}>
      <option value="">{none}</option>
      {choices.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
      <option value={NEW}>{add}</option>
    </select>
  );
}
