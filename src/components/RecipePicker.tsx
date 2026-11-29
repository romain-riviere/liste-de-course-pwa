import { useState } from "react";
import { norm } from "../lib/text";
import { MAX_PERSONS } from "../state/storage";
import { useStore } from "../state/store";
import { Dialog } from "./Dialog";
import { Stepper } from "./Stepper";

export function RecipePicker({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const nq = norm(q);
  const rs = state.recipes.filter((r) => r.ings.length > 0 && (!nq || norm(r.name).includes(nq)));
  return (
    <Dialog title="Ajouter une recette" onClose={onClose}>
      {state.recipes.length > 0 && (
        <input
          type="search"
          className="field"
          placeholder="Filtrer par nom…"
          aria-label="Filtrer les recettes"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}
      <div className="picker">
        {rs.length ? (
          rs.map((r) => {
            const n = qty[r.id] ?? 1;
            return (
              <div className="prow" key={r.id}>
                <div className="pname">
                  <b>{r.name || "Sans nom"}</b>
                  <small>
                    {r.persons > 0 ? `Déjà au menu : ${r.persons} pers.` : `${r.ings.length} ingrédient${r.ings.length > 1 ? "s" : ""}`}
                  </small>
                </div>
                <Stepper value={n} min={1} label={"Quantité : " + r.name} onChange={(v) => setQty({ ...qty, [r.id]: v })} />
                <button
                  type="button"
                  className="go"
                  onClick={() => {
                    dispatch({ type: "setPersons", id: r.id, persons: Math.min(MAX_PERSONS, r.persons + n) });
                    setQty({ ...qty, [r.id]: 1 });
                  }}
                >
                  Ajouter
                </button>
              </div>
            );
          })
        ) : (
          <p className="sec" style={{ margin: "8px 0" }}>
            {state.recipes.some((r) => r.ings.length) ? "Aucun résultat." : "Aucune recette avec des ingrédients. Créez-en une dans l’onglet Recettes."}
          </p>
        )}
      </div>
      <div className="tools">
        <button type="button" className="pri" onClick={onClose}>
          Terminer
        </button>
      </div>
    </Dialog>
  );
}
