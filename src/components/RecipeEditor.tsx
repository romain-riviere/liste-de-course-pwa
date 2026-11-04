import { useRef, useState } from "react";
import { AISLES, CATALOGUE, aisleOf } from "../data/aisles";
import { T, U, em } from "../data/tags";
import { norm } from "../lib/text";
import { useStore } from "../state/store";

export function RecipeEditor({ id, isNew, onBack }: { id: string; isNew: boolean; onBack: () => void }) {
  const { state, dispatch, addIng } = useStore();
  const r = state.recipes.find((x) => x.id === id);
  const [group, setGroup] = useState("fl");
  const [q, setQ] = useState("");
  const [tagsOpen, setTagsOpen] = useState(isNew);
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  if (!r) return null;

  const nq = norm(q);
  const items = nq ? CATALOGUE.filter((c) => c.k.includes(nq)).slice(0, 60) : aisleOf(group).i.map((s) => { const k = s.indexOf(" "); return { e: s.slice(0, k), n: s.slice(k + 1) }; });
  const has = (n: string) => r.ings.some((i) => norm(i.name) === norm(n));

  return (
    <>
      <button className="back" onClick={onBack}>← Mes recettes</button>
      <input ref={nameRef} className="field" autoFocus={isNew} placeholder="Nom de la recette" aria-label="Nom de la recette" value={r.name}
        onChange={(e) => dispatch({ type: "renameRecipe", id, name: e.target.value })} />
      <details className="rayon" open={tagsOpen} onToggle={(e) => setTagsOpen(e.currentTarget.open)}>
        <summary>Catégories {r.tags.length ? `(${r.tags.length})` : ""}</summary>
        {T.map(([k, l, vs]) => (
          <div key={k}>
            <div className="sec">{l}</div>
            <div className="chips">
              {vs.map((x) => {
                const on = r.tags.includes(k + ":" + x);
                return <button key={x} className={"chip" + (on ? " in" : "")} aria-pressed={on} title={x} aria-label={x}
                  onClick={() => dispatch({ type: "toggleTag", id, tag: k + ":" + x })}>{em(x)}</button>;
              })}
            </div>
          </div>
        ))}
        <div className="tools" style={{ padding: "0 14px" }}>
          <button className="pri" onClick={() => { setTagsOpen(false); addRef.current?.focus(); }}>Suite : les ingrédients ↓</button>
        </div>
      </details>
      <p className="sec">Ingrédients de la recette</p>
      <div className="rayon">
        {r.ings.length ? r.ings.map((i, n) => (
          <div className="row" key={i.name} style={n ? undefined : { borderTop: 0 }}>
            <span className="nm">{i.e} {i.name}</span>
            <QtyInput value={i.qty} label={"Quantité : " + i.name} onCommit={(qty) => dispatch({ type: "setIngredient", id, index: n, patch: { qty } })} />
            <select className="ui" value={i.unit} aria-label="Unité" onChange={(e) => dispatch({ type: "setIngredient", id, index: n, patch: { unit: e.target.value } })}>
              {U.map((u) => <option key={u} value={u}>{u || "unité"}</option>)}
            </select>
            <button className="x" aria-label="Retirer" onClick={() => dispatch({ type: "removeIngredient", id, index: n })}>✕</button>
          </div>
        )) : <div className="empty">Aucun ingrédient pour l’instant.</div>}
      </div>
      <p className="sec">Ajouter un ingrédient</p>
      <SearchAdd inputRef={addRef} q={q} setQ={setQ} onAdd={(n, a) => addIng(id, n, null, a)} />
      <div className="chips cats">
        {AISLES.filter((a) => a.i.length).map((a) => (
          <button key={a.id} className={"chip" + (a.id === group ? " in" : "")} onClick={() => { setGroup(a.id); setQ(""); }}>{a.e} {a.n}</button>
        ))}
      </div>
      <div className="rayon">
        <div className="chips" style={{ paddingTop: 14 }}>
          {items.map((p) => (
            <button key={p.e + p.n} className={"chip" + (has(p.n) ? " in" : "")} onClick={() => addIng(id, p.n, p.e)}>{p.e} {p.n}</button>
          ))}
          {q && !items.some((p) => norm(p.n) === nq) && (
            <button className="chip" onClick={() => { addIng(id, q.trim(), null, null); setQ(""); }}>➕ Ajouter « {q.trim()} »</button>
          )}
        </div>
      </div>
    </>
  );
}

function QtyInput({ value, label, onCommit }: { value: number; label: string; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input className="qi" type="number" inputMode="decimal" min="0" step="any" aria-label={label}
      value={draft ?? String(value)}
      onChange={(e) => { setDraft(e.target.value); onCommit(Math.max(0, parseFloat(e.target.value.replace(",", ".")) || 0)); }}
      onBlur={() => setDraft(null)} />
  );
}

function SearchAdd({ q, setQ, onAdd, inputRef }: {
  q: string; setQ: (v: string) => void; onAdd: (n: string, a: string) => void; inputRef: React.Ref<HTMLInputElement>;
}) {
  const [a, setA] = useState("");
  const submit = () => { if (!q.trim()) return; onAdd(q, a); setQ(""); setA(""); };
  return (
    <div className="add2">
      <input ref={inputRef} list="dl" value={q} placeholder="Rechercher ou saisir…" autoComplete="off" aria-label="Ingrédient"
        onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
      <select value={a} onChange={(e) => setA(e.target.value)} aria-label="Rayon">
        <option value="">Rayon auto</option>
        {AISLES.map((x) => <option key={x.id} value={x.id}>{x.e} {x.n}</option>)}
      </select>
      <button className="go" onClick={submit}>Ajouter</button>
    </div>
  );
}
