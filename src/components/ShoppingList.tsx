import { useMemo } from "react";
import { AISLES } from "../data/aisles";
import { aggregate, qtxt, toText } from "../lib/shopping";
import { useStore } from "../state/store";
import { QuickAdd } from "./QuickAdd";

export function ShoppingList() {
  const { state, dispatch, notify, addIng } = useStore();
  const all = useMemo(() => aggregate(state.recipes), [state.recipes]);
  const copy = async () => {
    const t = toText(all, state.done);
    if (!t) return notify("Rien à copier");
    try { await navigator.clipboard.writeText(t); notify("Liste copiée"); } catch { notify("Copie impossible"); }
  };
  const groups = AISLES.map((a) => ({
    a,
    its: all.filter((i) => i.a === a.id).sort((x, y) => (+!!state.done[x.k] - +!!state.done[y.k]) || x.name.localeCompare(y.name)),
  })).filter((g) => g.its.length);
  return (
    <>
      <QuickAdd placeholder="Ajout rapide hors recette…" label="Ajout rapide" onAdd={(n, a, e) => addIng("free", n, e ?? null, a)} />
      <div className="list">
      {groups.length ? groups.map(({ a, its }) => {
        const open = !state.open[a.id];
        const left = its.filter((i) => !state.done[i.k]).length;
        return (
          <div className="rayon" key={a.id} style={{ "--c": a.c } as React.CSSProperties}>
            <button className="rh" aria-expanded={open} onClick={() => dispatch({ type: "toggleAisle", id: a.id })}>
              <span>{a.e}</span>{a.n}<span className="n">{left ? left + " à prendre" : "✓ terminé"} {open ? "▾" : "▸"}</span>
            </button>
            {open && its.map((i) => (
              <div className={"row" + (state.done[i.k] ? " done" : "")} key={i.k}>
                <button className="chk" aria-label={"Cocher " + i.name} onClick={() => dispatch({ type: "toggleDone", key: i.k })}>✓</button>
                <button className="nm" onClick={() => dispatch({ type: "toggleDone", key: i.k })}><span className="nl"><span className="em">{i.e}</span> {i.name}</span><small>{i.rs.join(", ")}</small></button>
                <span className="qt">{qtxt(i)}</span>
              </div>
            ))}
          </div>
        );
      }) : (
        <div className="empty"><b>Aucun ingrédient à acheter</b>Ajoutez des ingrédients à vos recettes et choisissez un nombre de personnes sur vos recettes.</div>
      )}
      </div>
      <div className="tools">
        <button onClick={() => { dispatch({ type: "uncheckAll" }); notify("Articles décochés"); }}>Tout décocher</button>
        <button onClick={copy}>Copier en texte</button>
      </div>
    </>
  );
}
