import { useEffect, useState } from "react";
import { CATALOGUE } from "./data/aisles";
import { BottomNav, type View } from "./components/BottomNav";
import { Header } from "./components/Header";
import { RecipeEditor } from "./components/RecipeEditor";
import { RecipeList } from "./components/RecipeList";
import { ShoppingList } from "./components/ShoppingList";
import { Toast } from "./components/Toast";
import { useStore } from "./state/store";

export default function App() {
  const { state, dispatch } = useStore();
  const [view, setView] = useState<View>("rec");
  const [edit, setEdit] = useState<{ id: string; isNew: boolean } | null>(null);

  useEffect(() => {
    if (edit && !state.recipes.some((r) => r.id === edit.id)) setEdit(null);
  }, [edit, state.recipes]);

  const close = () => {
    if (edit) dispatch({ type: "finishEdit", id: edit.id });
    setEdit(null);
  };
  const go = (v: View) => { close(); setView(v); scrollTo(0, 0); };

  return (
    <>
      <Header />
      <main>
        {edit ? (
          <RecipeEditor key={edit.id} id={edit.id} isNew={edit.isNew} onBack={() => { close(); scrollTo(0, 0); }} />
        ) : view === "rec" ? (
          <RecipeList onOpen={(id, isNew) => { setEdit({ id, isNew }); scrollTo(0, 0); }} />
        ) : (
          <ShoppingList />
        )}
      </main>
      <datalist id="dl">{CATALOGUE.map((c) => <option key={c.k} value={c.n} />)}</datalist>
      <BottomNav view={view} onChange={go} />
      <Toast />
    </>
  );
}
