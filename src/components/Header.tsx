import { useMemo } from "react";
import { aggregate } from "../lib/shopping";
import { useStore } from "../state/store";

export function Header() {
  const { state, sync } = useStore();
  const all = useMemo(() => aggregate(state.recipes, state.extras), [state.recipes, state.extras]);
  const d = all.filter((i) => state.done[i.k]).length;
  return (
    <header>
      <div className="bar">
        <div className="top">
          <h1>Recettes & courses</h1>
          {sync.status === "offline" && (
            <span className="sync" role="status" title="Les modifications seront envoyées au retour de la connexion">
              Hors ligne{sync.pending ? ` · ${sync.pending} en attente` : ""}
            </span>
          )}
        </div>
        <div className="prog"><i style={{ width: all.length ? (d / all.length) * 100 + "%" : "0" }} /></div>
        <div className="sub">
          {all.length ? `${d} sur ${all.length} dans le panier` + (d === all.length ? " — c’est tout !" : "") : "Aucun ingrédient au menu"}
        </div>
      </div>
    </header>
  );
}
