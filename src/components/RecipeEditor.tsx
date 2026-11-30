import { useRef, useState } from "react";
import { T, U, em, tagValue } from "../data/tags";
import { IngredientAdd } from "./QuickAdd";
import { QtyInput } from "./QtyInput";
import { norm } from "../lib/text";
import { useStore } from "../state/store";

export function RecipeEditor({
  id,
  isNew,
  onSave,
}: {
  id: string;
  isNew: boolean;
  onSave: () => void;
}) {
  const { state, dispatch, addIng, notify } = useStore();
  const r = state.recipes.find((x) => x.id === id);
  const [q, setQ] = useState("");
  const [tagsOpen, setTagsOpen] = useState(isNew);
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  if (!r) return null;

  return (
    <>
      <div className="editbar">
        <input
          ref={nameRef}
          className="field"
          autoFocus={isNew}
          placeholder="Nom de la recette"
          aria-label="Nom de la recette"
          value={r.name}
          onChange={(e) =>
            dispatch({ type: "renameRecipe", id, name: e.target.value })
          }
        />
        <button className="pri save" onClick={onSave}>
          ✓ Enregistrer
        </button>
        <button
          className="del"
          title="Supprimer la recette"
          aria-label="Supprimer la recette"
          onClick={() => {
            if (confirm("Supprimer cette recette ?")) {
              dispatch({ type: "deleteRecipe", id });
              notify("Recette supprimée");
            }
          }}
        >
          🗑️
        </button>
      </div>
      <details
        className="rayon"
        open={tagsOpen}
        onToggle={(e) => setTagsOpen(e.currentTarget.open)}
      >
        <summary>
          Catégories {r.tags.length ? `(${r.tags.length})` : ""}
        </summary>
        {T.map(([k, l, vs]) => (
          <div key={k}>
            <div className="sec">{l}</div>
            <div className="chips">
              {vs.map((x) => {
                const on = r.tags.includes(k + ":" + x);
                return (
                  <button
                    key={x}
                    className={"chip" + (on ? " in" : "")}
                    aria-pressed={on}
                    onClick={() =>
                      dispatch({ type: "toggleTag", id, tag: k + ":" + x })
                    }
                  >
                    <span className="em">{em(x)}</span> {x}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="tools" style={{ padding: "0 14px" }}>
          <button
            className="pri"
            onClick={() => {
              setTagsOpen(false);
              addRef.current?.focus();
            }}
          >
            Suite : les ingrédients ↓
          </button>
        </div>
      </details>
      {!tagsOpen && r.tags.length > 0 && (
        <div className="sel" aria-label="Catégories sélectionnées">
          {r.tags.map((t) => (
            <span className="sel-tag" key={t}>
              <span className="em">{em(tagValue(t))}</span> {tagValue(t)}
            </span>
          ))}
        </div>
      )}
      <p className="sec">Ingrédients de la recette</p>
      <div className="rayon">
        {r.ings.length ? (
          r.ings.map((i, n) => (
            <div
              className="row"
              key={i.name}
              style={n ? undefined : { borderTop: 0 }}
            >
              <span className="nm">
                {i.e} {i.name}
              </span>
              <QtyInput
                value={i.qty}
                label={"Quantité : " + i.name}
                onCommit={(qty) =>
                  dispatch({
                    type: "setIngredient",
                    id,
                    key: norm(i.name),
                    patch: { qty },
                  })
                }
              />
              <select
                className="ui"
                value={i.unit}
                aria-label="Unité"
                onChange={(e) =>
                  dispatch({
                    type: "setIngredient",
                    id,
                    key: norm(i.name),
                    patch: { unit: e.target.value },
                  })
                }
              >
                {U.map((u) => (
                  <option key={u} value={u}>
                    {u || "unité"}
                  </option>
                ))}
              </select>
              <button
                className="x"
                aria-label="Retirer"
                onClick={() =>
                  dispatch({ type: "removeIngredient", id, key: norm(i.name) })
                }
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <div className="empty">Aucun ingrédient pour l’instant.</div>
        )}
      </div>
      <p className="sec">Ajouter un ingrédient</p>
      <IngredientAdd
        inputRef={addRef}
        value={q}
        onValue={setQ}
        placeholder="Rechercher ou saisir…"
        label="Ingrédient"
        onAdd={(n, a, e) => addIng(id, n, e ?? null, a)}
      />
    </>
  );
}
