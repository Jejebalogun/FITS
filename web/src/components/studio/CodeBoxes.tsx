"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

/**
 * Six boxes for a texted code: typing moves along, backspace moves back,
 * pasting or autofill fills them all.
 */
export default function CodeBoxes({
  value,
  onChange,
  invalid = false,
  disabled = false,
  autoFocus = false,
  label = "Six-digit code",
}: {
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  label?: string;
}) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? "");

  function focus(index: number) {
    boxes.current[Math.max(0, Math.min(5, index))]?.focus();
  }

  function put(from: number, typed: string) {
    const clean = typed.replace(/\D/g, "");
    if (!clean) return;
    const next = [...digits];
    clean.split("").slice(0, 6 - from).forEach((digit, offset) => {
      next[from + offset] = digit;
    });
    onChange(next.join("").slice(0, 6));
    focus(from + clean.length);
  }

  function onKey(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Backspace") return;
    event.preventDefault();
    const next = [...digits];
    if (next[index]) next[index] = "";
    else if (index > 0) {
      next[index - 1] = "";
      focus(index - 1);
    }
    onChange(next.join(""));
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    put(0, event.clipboardData.getData("text").slice(0, 6));
  }

  return (
    <fieldset disabled={disabled} className="grid max-w-md grid-cols-6 gap-2">
      <legend className="sr-only">{label}</legend>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            boxes.current[index] = node;
          }}
          value={digit}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && index === 0}
          aria-label={`Digit ${index + 1}`}
          aria-invalid={invalid || undefined}
          onChange={(event) => put(index, event.target.value.replace(digit, "") || event.target.value)}
          onKeyDown={(event) => onKey(index, event)}
          onPaste={onPaste}
          onFocus={(event) => event.target.select()}
          className={`h-14 w-full min-w-0 rounded-xl border-2 bg-white text-center font-display text-2xl text-forest-deep caret-clay outline-none transition-colors ${
            invalid ? "border-clay" : "border-forest/15 focus:border-forest-deep"
          } disabled:opacity-60`}
        />
      ))}
    </fieldset>
  );
}
