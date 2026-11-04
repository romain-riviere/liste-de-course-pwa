import { useState, type Ref } from "react";
import { AISLES } from "../data/aisles";
import { Combobox } from "./Combobox";

export function IngredientAdd({
  value,
  onValue,
  placeholder,
  label,
  onAdd,
  inputRef,
}: {
  value: string;
  onValue: (v: string) => void;
  placeholder: string;
  label: string;
  onAdd: (name: string, aisle: string, emoji?: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [a, setA] = useState("");
  const reset = () => {
    onValue("");
    setA("");
  };
  const submit = () => {
    if (!value.trim()) return;
    onAdd(value, a);
    reset();
  };
  return (
    <div className="add2">
      <Combobox
        inputRef={inputRef}
        value={value}
        onChange={onValue}
        placeholder={placeholder}
        label={label}
        onSubmit={submit}
        onPick={(c) => {
          onAdd(c.n, a || c.a, c.e);
          reset();
        }}
      />
      <select value={a} onChange={(e) => setA(e.target.value)} aria-label="Rayon">
        <option value="">Rayon auto</option>
        {AISLES.map((x) => (
          <option key={x.id} value={x.id}>
            {x.e} {x.n}
          </option>
        ))}
      </select>
      <button className="go" onClick={submit}>
        Ajouter
      </button>
    </div>
  );
}

export function QuickAdd({
  placeholder,
  label,
  onAdd,
}: {
  placeholder: string;
  label: string;
  onAdd: (name: string, aisle: string, emoji?: string) => void;
}) {
  const [v, setV] = useState("");
  return <IngredientAdd value={v} onValue={setV} placeholder={placeholder} label={label} onAdd={onAdd} />;
}
