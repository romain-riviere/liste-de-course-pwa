import { MAX_PERSONS } from "../state/storage";

export function Stepper({
  value,
  min = 0,
  onChange,
  label,
  zero = "Pas au menu",
}: {
  value: number;
  min?: number;
  onChange: (n: number) => void;
  label: string;
  zero?: string;
}) {
  return (
    <div className={"stepper" + (value > 0 ? " on" : "")} role="group" aria-label={label}>
      <button type="button" className="stp" aria-label="Moins" disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span className="stv" aria-live="polite">
        {value > 0 ? (
          <>
            <b>{value}</b> <span>{value > 1 ? "personnes" : "personne"}</span>
          </>
        ) : (
          <span>{zero}</span>
        )}
      </span>
      <button type="button" className="stp" aria-label="Plus" disabled={value >= MAX_PERSONS} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
