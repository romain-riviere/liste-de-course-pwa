export type View = "rec" | "crs";

export function BottomNav({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <nav aria-label="Navigation principale">
      <button className={view === "rec" ? "on" : ""} aria-current={view === "rec" ? "page" : undefined} onClick={() => onChange("rec")}>
        <span>🍳</span>
        <b>Recettes</b>
      </button>
      <button className={view === "crs" ? "on" : ""} aria-current={view === "crs" ? "page" : undefined} onClick={() => onChange("crs")}>
        <span>🛒</span>
        <b>Courses</b>
      </button>
    </nav>
  );
}
