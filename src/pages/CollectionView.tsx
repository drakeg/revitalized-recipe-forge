import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "@/starter/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import type { Session } from "@/lib/session";

type Recipe = { id: string; title: string };
type Membership = { id: string; recipe_id: string };
export default function CollectionView({ session }: { session: Session | null }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [collection, setCollection] = useState<{ title: string; description: string | null } | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [members, setMembers] = useState<Membership[]>([]);
  const [selection, setSelection] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!session) { navigate("/login", { replace: true }); return; }
    let active = true;
    setLoading(true); setCollection(null); setSelection(""); setError("");
    Promise.all([
      api.from("recipe_collections").select("title,description").eq("id", id).single(),
      api.from("recipes").select("id,title").order("title"),
      api.from("recipe_collection_items").select("id,recipe_id").eq("collection_id", id),
    ]).then(([c, r, m]) => {
      if (!active) return;
      if (c.error || r.error || m.error || !c.data) setError("Collection not available.");
      else { setCollection(c.data); setRecipes(r.data); setMembers(m.data); }
      setLoading(false);
    });
    return () => { active = false; };
  }, [id, session?.user.id, navigate]);
  const add = async () => {
    if (!session || !selection || busy || !collection) return;
    setBusy(true); setError("");
    try {
      const { data, error } = await api.from("recipe_collection_items").insert({ collection_id: id, recipe_id: selection, added_by: session.user.id }).select("id,recipe_id").single();
      if (error || !data) throw new Error(error?.message || "Could not add recipe.");
      setMembers(previous => [...previous, data]); setSelection("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add recipe."); }
    finally { setBusy(false); }
  };
  const remove = async (memberId: string) => {
    if (busy || !collection) return;
    setBusy(true); setError("");
    try {
      const { data, error } = await api.from("recipe_collection_items").delete().eq("id", memberId).eq("collection_id", id).select("id").single();
      if (error || !data) throw new Error(error?.message || "Could not remove recipe.");
      setMembers(previous => previous.filter(m => m.id !== memberId));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not remove recipe."); }
    finally { setBusy(false); }
  };
  const available = recipes.filter(r => !members.some(m => m.recipe_id === r.id));
  if (!session) return null;
  return <div className="min-h-screen bg-emerald-50/50">
    <Navbar loggedIn userEmail={session.user.email} session={session} />
    <main className="max-w-3xl mx-auto py-8 px-4">
      <Link to="/collections" className="text-emerald-700 hover:underline">Back to collections</Link>
      {error && <p role="alert" className="text-red-700 my-4">{error}</p>}
      {loading ? <p className="my-4">Loading…</p> : collection && <>
        <h1 className="text-3xl font-bold text-emerald-800 mt-5">{collection.title}</h1><p className="text-muted-foreground mt-2">{collection.description}</p>
        <div className="bg-white border rounded-lg p-4 my-6">
          <Label htmlFor="collection-recipe">Add a recipe from your book</Label>
          <div className="flex flex-wrap gap-2 mt-2"><select id="collection-recipe" className="border rounded-md p-2 flex-1 min-w-0" value={selection} onChange={e => setSelection(e.target.value)} disabled={busy || !available.length}>
            <option value="">{available.length ? "Choose a recipe" : "No additional recipes"}</option>{available.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select><Button onClick={add} disabled={busy || !selection}>Add</Button></div>
        </div>
        <div className="bg-white border rounded-lg divide-y">{members.length === 0 ? <p className="p-4 text-muted-foreground">No recipes in this collection yet.</p> : members.map(m => <div key={m.id} className="flex items-center justify-between gap-3 p-4">
          <Link className="font-medium text-emerald-800 hover:underline" to={`/recipe/${m.recipe_id}`}>{recipes.find(r => r.id === m.recipe_id)?.title || "Recipe"}</Link><Button variant="outline" size="sm" disabled={busy} onClick={() => remove(m.id)}>Remove</Button>
        </div>)}</div><p className="text-sm text-muted-foreground mt-3">Removing a recipe here does not delete it from your recipe book.</p>
      </>}
    </main>
  </div>;
}
