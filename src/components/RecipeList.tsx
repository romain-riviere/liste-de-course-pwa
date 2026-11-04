import { useState } from "react";
import { em, tagValue } from "../data/tags";
import { norm } from "../lib/text";
import { newId } from "../lib/text";
import { useStore } from "../state/store";

export function RecipeList({ onOpen }: { onOpen: (id: string, isNew: boolean) => void }) {
  const { state, dispatch, notify } = useStore();
  const [q, setQ] = useState("");
  const nq = norm(q);
  const rs = state.recipes.filter((r) => !nq || norm(r.name + " " + r.tags.map(tagValue).join(" ")).includes(nq));
  return (
    <>
      <div className="tools">
        <button className="pri" onClick={() => { const id = newId(); dispatch({ type: "newRecipe", id }); onOpen(id, true); }}>＋ Nouvelle recette</button>
        <button title="Vider le menu" aria-label="Retirer toutes les recettes du menu" onClick={() => { dispatch({ type: "clearPlan" }); notify("Menu vidé"); }}>🗑️</button>
      </div>
      <input className="field" type="search" placeholder="Filtrer par nom ou catégorie…" aria-label="Filtrer les recettes" value={q} onChange={(e) => setQ(e.target.value)} />
      {rs.length ? rs.map((r) => (
        <div className="rayon" key={r.id}>
          <button className="rh" onClick={() => onOpen(r.id, false)}>
            <span>🍳</span><span>{r.name || "Sans nom"}</span>
            <span className="n">{r.ings.length} ingrédient{r.ings.length > 1 ? "s" : ""} ▸</span>
          </button>
          {r.tags.length > 0 && (
            <div className="tg">{r.tags.map((t) => <span className="tag" key={t} title={tagValue(t)}>{em(tagValue(t))}</span>)}</div>
          )}
          <div className="rf">
            <label>
              <input type="checkbox" checked={r.plan} onChange={(e) => dispatch({ type: "togglePlan", id: r.id, plan: e.target.checked })} /> Au menu (incluse dans les courses)
            </label>
            <button className="sm" onClick={() => dispatch({ type: "duplicateRecipe", id: r.id })}>Dupliquer</button>
            <button className="sm" onClick={() => { if (confirm("Supprimer cette recette ?")) dispatch({ type: "deleteRecipe", id: r.id }); }}>Supprimer</button>
          </div>
        </div>
      )) : (
        <div className="empty"><b>{state.recipes.length ? "Aucun résultat" : "Aucune recette"}</b>Une recette = un nom, des catégories, puis ses ingrédients.</div>
      )}
    </>
  );
}
