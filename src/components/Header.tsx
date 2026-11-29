import { useMemo, useState } from "react";
import { aggregate } from "../lib/shopping";
import { useStore } from "../state/store";
import { SyncDialog } from "./SyncDialog";

export function Header() {
  const { state, hasPasscode } = useStore();
  const [dlg, setDlg] = useState(false);
  const all = useMemo(() => aggregate(state.recipes, state.extras), [state.recipes, state.extras]);
  const d = all.filter((i) => state.done[i.k]).length;
  return (
    <header>
      <div className="bar">
        <div className="top">
          <h1>Recettes & courses</h1>
          <button className="ib" aria-label="Synchronisation" title={hasPasscode ? "Synchronisation activée" : "Synchronisation"} onClick={() => setDlg(true)}>
            ☁️
          </button>
        </div>
        <div className="prog"><i style={{ width: all.length ? (d / all.length) * 100 + "%" : "0" }} /></div>
        <div className="sub">
          {all.length ? `${d} sur ${all.length} dans le panier` + (d === all.length ? " — c’est tout !" : "") : "Aucun ingrédient au menu"}
        </div>
      </div>
      {dlg && <SyncDialog onClose={() => setDlg(false)} />}
    </header>
  );
}
