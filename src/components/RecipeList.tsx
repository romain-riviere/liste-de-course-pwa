import { useState } from "react";
import { T, em, tagValue } from "../data/tags";
import { newId, norm } from "../lib/text";
import { useStore } from "../state/store";
import { Stepper } from "./Stepper";

export function RecipeList({
  onOpen,
}: {
  onOpen: (id: string, isNew: boolean) => void;
}) {
  const { state, dispatch, notify } = useStore();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const nq = norm(q);
  const rs = state.recipes.filter(
    (r) =>
      (!tag || r.tags.includes(tag)) &&
      (!nq || norm(r.name + " " + r.tags.map(tagValue).join(" ")).includes(nq)),
  );
  return (
    <>
      <div className="tools">
        <button
          className="pri"
          onClick={() => {
            const id = newId();
            dispatch({ type: "newRecipe", id });
            onOpen(id, true);
          }}
        >
          ＋ Nouvelle recette
        </button>
        <button
          title="Vider le menu"
          aria-label="Retirer toutes les recettes du menu"
          onClick={() => {
            dispatch({ type: "clearPlan" });
            notify("Menu vidé");
          }}
        >
          Vider le menu
        </button>
      </div>
      <div className="filters">
        <input
          type="search"
          placeholder="Filtrer par nom…"
          aria-label="Filtrer les recettes"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label="Filtrer par catégorie"
        >
          <option value="">Toutes les catégories</option>
          {T.map(([k, l, vs]) => (
            <optgroup key={k} label={l}>
              {vs.map((x) => (
                <option key={x} value={k + ":" + x}>
                  {em(x)} {x}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="list">
        {rs.length ? (
          rs.map((r) => (
            <div className="rayon" key={r.id}>
              <button className="rh" onClick={() => onOpen(r.id, false)}>
                <span>🍳</span>
                <span>{r.name || "Sans nom"}</span>
                <span className="n">
                  {r.ings.length} ingrédient{r.ings.length > 1 ? "s" : ""} ▸
                </span>
              </button>
              {r.tags.length > 0 && (
                <div className="tg">
                  {r.tags.map((t) => (
                    <span className="tag" key={t} title={tagValue(t)}>
                      {em(tagValue(t))}
                    </span>
                  ))}
                </div>
              )}
              <div className="rf">
                <Stepper
                  value={r.persons}
                  label={"Nombre de personnes : " + (r.name || "recette")}
                  onChange={(n) => dispatch({ type: "setPersons", id: r.id, persons: n })}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="empty">
            <b>{state.recipes.length ? "Aucun résultat" : "Aucune recette"}</b>
            Une recette = un nom, des catégories, puis ses ingrédients.
          </div>
        )}
      </div>
    </>
  );
}
