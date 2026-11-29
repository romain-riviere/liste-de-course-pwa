import { useMemo, useState } from "react";
import { AISLES } from "../data/aisles";
import { U } from "../data/tags";
import { norm } from "../lib/text";
import { aggregate, qtxt, toText } from "../lib/shopping";
import { useStore } from "../state/store";
import { QtyInput } from "./QtyInput";
import { QuickAdd } from "./QuickAdd";
import { RecipePicker } from "./RecipePicker";
import { Stepper } from "./Stepper";

export function ShoppingList() {
  const { state, dispatch, notify, addExtra } = useStore();
  const [picking, setPicking] = useState(false);
  const menu = state.recipes.filter((r) => r.persons > 0);
  const all = useMemo(() => aggregate(state.recipes, state.extras), [state.recipes, state.extras]);
  const others = useMemo(() => {
    const m: Record<string, string> = {};
    aggregate(state.recipes).forEach((i) => (m[i.k] = qtxt(i)));
    return m;
  }, [state.recipes]);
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
      <QuickAdd placeholder="Ajouter un article (lait, pommes…)" label="Ajouter un article" onAdd={(n, a, e) => addExtra(n, e ?? null, a)} />
      <div className="tools">
        <button className="pri" onClick={() => setPicking(true)}>＋ Ajouter une recette</button>
      </div>
      {menu.length > 0 && (
        <div className="menu">
          <p className="sec">Recettes dans la liste</p>
          {menu.map((r) => (
            <div className="mrow" key={r.id}>
              <span className="mname">{r.name || "Sans nom"}</span>
              <Stepper value={r.persons} label={"Quantité : " + r.name} zero="Retirée" onChange={(n) => dispatch({ type: "setPersons", id: r.id, persons: n })} />
              <button className="del" aria-label={"Retirer " + r.name} title="Retirer de la liste" onClick={() => { dispatch({ type: "setPersons", id: r.id, persons: 0 }); notify("Recette retirée"); }}>✕</button>
            </div>
          ))}
        </div>
      )}
      <div className="list">
      {groups.length ? groups.map(({ a, its }) => {
        const open = !state.open[a.id];
        const left = its.filter((i) => !state.done[i.k]).length;
        return (
          <div className="rayon" key={a.id} style={{ "--c": a.c } as React.CSSProperties}>
            <button className="rh" aria-expanded={open} onClick={() => dispatch({ type: "toggleAisle", id: a.id })}>
              <span>{a.e}</span>{a.n}<span className="n">{left ? left + " à prendre" : "✓ terminé"} {open ? "▾" : "▸"}</span>
            </button>
            {open && its.map((i) => {
              const fi = state.extras.findIndex((x) => norm(x.name) === i.k);
              const fing = fi >= 0 ? state.extras[fi] : null;
              return (
              <div className={"row" + (state.done[i.k] ? " done" : "")} key={i.k}>
                <button className="chk" aria-label={"Cocher " + i.name} onClick={() => dispatch({ type: "toggleDone", key: i.k })}>✓</button>
                <button className="nm" onClick={() => dispatch({ type: "toggleDone", key: i.k })}><span className="nl"><span className="em">{i.e}</span> {i.name}</span><small>{i.rs.join(", ")}</small></button>
                {fing ? (
                  <div className="qctl">
                    {others[i.k] && <span className="qo">{others[i.k]} +</span>}
                    <span className="qin">
                      <QtyInput
                        value={fing.qty}
                        label={"Quantité : " + fing.name}
                        onCommit={(qty) => dispatch({ type: "setExtra", index: fi, patch: { qty } })}
                      />
                      <select
                        className="ui"
                        value={fing.unit}
                        aria-label={"Unité : " + fing.name}
                        onChange={(e) => dispatch({ type: "setExtra", index: fi, patch: { unit: e.target.value } })}
                      >
                        {U.map((u) => <option key={u} value={u}>{u || "unité"}</option>)}
                      </select>
                    </span>
                  </div>
                ) : (
                  <span className="qt">{qtxt(i)}</span>
                )}
                {fing && <button className="x" aria-label={"Retirer " + fing.name} title="Retirer" onClick={() => dispatch({ type: "removeExtra", index: fi })}>✕</button>}
              </div>
              );
            })}
          </div>
        );
      }) : (
        <div className="empty"><b>Aucun ingrédient à acheter</b>Ajoutez un article ci-dessus, ou ajoutez les ingrédients d’une recette.</div>
      )}
      </div>
      <div className="tools">
        <button onClick={() => { dispatch({ type: "uncheckAll" }); notify("Articles décochés"); }}>Tout décocher</button>
        <button onClick={copy}>Copier en texte</button>
        <button
          className="danger"
          disabled={!all.length}
          onClick={() => {
            if (confirm("Vider toute la liste de courses ? Les articles ajoutés à l’unité seront supprimés et les recettes retirées de la liste (elles ne sont pas supprimées).")) {
              dispatch({ type: "clearList" });
              notify("Liste vidée");
            }
          }}
        >
          Vider la liste
        </button>
      </div>
      {picking && <RecipePicker onClose={() => setPicking(false)} />}
    </>
  );
}
