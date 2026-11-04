export type View = "rec" | "crs";

export function BottomNav({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <nav>
      <button className={view === "rec" ? "on" : ""} onClick={() => onChange("rec")}><span>🍳</span>Recettes</button>
      <button className={view === "crs" ? "on" : ""} onClick={() => onChange("crs")}><span>🛒</span>Courses</button>
    </nav>
  );
}
