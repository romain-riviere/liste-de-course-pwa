import { useStore } from "../state/store";

export function Toast() {
  const { toast } = useStore();
  return <div id="toast" className={toast ? "on" : ""} role="status">{toast}</div>;
}
