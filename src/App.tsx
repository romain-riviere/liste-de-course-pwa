import { useEffect, useState } from "react";
import { BottomNav, type View } from "./components/BottomNav";
import { Header } from "./components/Header";
import { RecipeEditor } from "./components/RecipeEditor";
import { RecipeList } from "./components/RecipeList";
import { ShoppingList } from "./components/ShoppingList";
import { Toast } from "./components/Toast";
import { useStore } from "./state/store";

export default function App() {
  const { state, dispatch, notify } = useStore();
  const [view, setView] = useState<View>("crs");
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
          <RecipeEditor key={edit.id} id={edit.id} isNew={edit.isNew} onSave={() => {
            const r = state.recipes.find((x) => x.id === edit.id);
            if (r && (r.name.trim() || r.ings.length || r.tags.length)) notify("Recette enregistrée");
            close();
            scrollTo(0, 0);
          }} />
        ) : view === "rec" ? (
          <RecipeList onOpen={(id, isNew) => { setEdit({ id, isNew }); scrollTo(0, 0); }} />
        ) : (
          <ShoppingList />
        )}
      </main>
      <BottomNav view={view} onChange={go} />
      <Toast />
    </>
  );
}
