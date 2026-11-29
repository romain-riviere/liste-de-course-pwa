import { useState } from "react";

export function QtyInput({
  value,
  label,
  onCommit,
}: {
  value: number;
  label: string;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="qi"
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      aria-label={label}
      value={draft ?? String(value)}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(
          Math.max(0, parseFloat(e.target.value.replace(",", ".")) || 0),
        );
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
