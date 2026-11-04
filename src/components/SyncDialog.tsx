import { useState } from "react";
import { getPasscode } from "../state/sync";
import { useStore } from "../state/store";
import { Dialog } from "./Dialog";

export function SyncDialog({ onClose }: { onClose: () => void }) {
  const { configureSync, hasPasscode } = useStore();
  const [v, setV] = useState(getPasscode());
  const submit = () => {
    onClose();
    configureSync(v);
  };
  return (
    <Dialog title="Synchronisation" onClose={onClose}>
      <p className="sec" style={{ margin: "0 0 8px" }}>
        {hasPasscode ? "Code de synchronisation (vide = désactiver) :" : "Code de synchronisation :"}
      </p>
      <input className="field" type="password" autoFocus value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} aria-label="Code de synchronisation" />
      <div className="tools">
        <button type="button" className="pri" onClick={submit}>Valider</button>
        <button type="button" onClick={onClose}>Annuler</button>
      </div>
    </Dialog>
  );
}
