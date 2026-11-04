import { useState, type Ref } from "react";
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
  const submit = () => {
    if (!value.trim()) return;
    onAdd(value, "");
    onValue("");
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
          onAdd(c.n, c.a, c.e);
          onValue("");
        }}
      />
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
