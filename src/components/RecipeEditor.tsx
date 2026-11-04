import { useRef, useState } from "react";
import { AISLES, aisleOf } from "../data/aisles";
import { T, U, em, tagValue } from "../data/tags";
import { search } from "../lib/search";
import { norm, searchKey } from "../lib/text";
import { IngredientAdd } from "./QuickAdd";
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
  const [group, setGroup] = useState("fl");
  const [q, setQ] = useState("");
  const [tagsOpen, setTagsOpen] = useState(isNew);
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  if (!r) return null;

  const nq = searchKey(q);
  const items = nq
    ? search(q, 60)
    : aisleOf(group).i.map((s) => {
        const k = s.indexOf(" ");
        return { e: s.slice(0, k), n: s.slice(k + 1) };
      });
  const has = (n: string) => r.ings.some((i) => norm(i.name) === norm(n));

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
                    index: n,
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
                    index: n,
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
                  dispatch({ type: "removeIngredient", id, index: n })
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
      <div className="chips cats">
        {AISLES.filter((a) => a.i.length).map((a) => (
          <button
            key={a.id}
            className={"chip" + (a.id === group ? " in" : "")}
            onClick={() => {
              setGroup(a.id);
              setQ("");
            }}
          >
            {a.e} {a.n}
          </button>
        ))}
      </div>
      <div className="rayon">
        <div className="chips" style={{ paddingTop: 14 }}>
          {items.map((p) => (
            <button
              key={p.e + p.n}
              className={"chip" + (has(p.n) ? " in" : "")}
              onClick={() => addIng(id, p.n, p.e)}
            >
              {p.e} {p.n}
            </button>
          ))}
          {q && !items.some((p) => searchKey(p.n) === nq) && (
            <button
              className="chip"
              onClick={() => {
                addIng(id, q.trim(), null, null);
                setQ("");
              }}
            >
              ➕ Ajouter « {q.trim()} »
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function QtyInput({
  value,
  label,
  onCommit,
}: {
  value: number;
  label: string;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="qi"
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      aria-label={label}
      value={draft ?? String(value)}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(
          Math.max(0, parseFloat(e.target.value.replace(",", ".")) || 0),
        );
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
