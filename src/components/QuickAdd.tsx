import { useState } from "react";
import { AISLES } from "../data/aisles";


export function QuickAdd({ placeholder, label, onAdd, inputRef }: {
  placeholder: string; label: string;
  onAdd: (name: string, aisle: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const [v, setV] = useState("");
  const [a, setA] = useState("");
  const submit = () => {
    if (!v.trim()) return;
    onAdd(v, a);
    setV("");
    setA("");
  };
  return (
    <div className="add2">
      <input ref={inputRef} list="dl" value={v} placeholder={placeholder} autoComplete="off" aria-label={label}
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
      <select value={a} onChange={(e) => setA(e.target.value)} aria-label="Rayon">
        <option value="">Rayon auto</option>
        {AISLES.map((x) => <option key={x.id} value={x.id}>{x.e} {x.n}</option>)}
      </select>
      <button className="go" onClick={submit}>Ajouter</button>
    </div>
  );
}
