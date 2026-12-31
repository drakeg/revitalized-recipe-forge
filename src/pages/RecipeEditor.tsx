import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "@/starter/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import type { Session } from "@/lib/session";

export default function RecipeEditor({ session }: { session: Session | null }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { subscribed, loading: checkingSubscription } = useSubscriptionStatus(session);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(!id);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  useEffect(() => {
    if (!session) { navigate("/login", { replace: true }); return; }
    if (!id) { setLoading(false); setLoaded(true); setTitle(""); setBody(""); setSource(""); return; }
    let active = true;
    setLoaded(false); setLoading(true); setError("");
    api.from("recipes").select("id,title,analysis,original_text,source_url").eq("id", id).single().then(({data, error}) => {
      if (!active) return;
      if (error || !data) setError("Recipe not available.");
      else { setTitle(data.title); setBody(data.analysis || data.original_text || ""); setSource(data.source_url || ""); setLoaded(true); }
      setLoading(false);
    });
    return () => { active = false; };
  }, [id, session?.user.id, navigate]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session || !loaded || saving || !title.trim() || !body.trim() || (!id && !subscribed)) return;
    setSaving(true); setError("");
    try {
      const values = { title: title.trim(), analysis: body.trim(), source_url: source.trim() || null };
      const result = id
        ? await api.from("recipes").update({ ...values, updated_at: new Date().toISOString() }).eq("id", id).select("id").single()
        : await api.from("recipes").insert({ ...values, user_id: session.user.id, original_text: body.trim() }).select("id").single();
      if (result.error || !result.data) throw new Error(result.error?.message || "Recipe was not saved.");
      navigate(`/recipe/${result.data.id}`, { replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save recipe."); }
    finally { setSaving(false); }
  };
  if (!session) return null;
  return <div className="min-h-screen bg-emerald-50/50">
    <Navbar loggedIn userEmail={session.user.email} session={session} />
    <main className="max-w-3xl mx-auto px-4 py-8">
      <Link to="/dashboard" className="text-emerald-700 hover:underline">Back to recipe book</Link>
      <h1 className="text-3xl font-bold text-emerald-800 my-5">{id ? "Edit recipe" : "Add recipe"}</h1>
      {error && <p role="alert" className="text-red-700 mb-4">{error}</p>}
      {loading || (!id && checkingSubscription) ? <p>Loading…</p> : !id && !subscribed ? <p>Premium membership is required to save new recipes. <Link className="underline" to="/dashboard">Manage your subscription</Link>.</p> : loaded && <form onSubmit={save} className="bg-white rounded-lg border p-5 space-y-4">
        <div><Label htmlFor="editor-title">Recipe title</Label><Input id="editor-title" required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} disabled={saving}/></div>
        <div><Label htmlFor="editor-body">Recipe text</Label><Textarea id="editor-body" required rows={18} maxLength={50000} value={body} onChange={e => setBody(e.target.value)} disabled={saving} placeholder={"Ingredients:\n- 2 cups flour\n\nInstructions:\n1. Mix ingredients."}/><p className="text-sm text-muted-foreground mt-1">Use Ingredients and Instructions headings. Your text is saved as entered, without AI analysis.</p></div>
        <div><Label htmlFor="editor-source">Source URL (optional)</Label><Input id="editor-source" type="url" maxLength={2000} value={source} onChange={e => setSource(e.target.value)} disabled={saving}/></div>
        <div className="flex gap-2"><Button type="submit" disabled={saving || !title.trim() || !body.trim()}>{saving ? "Saving…" : "Save recipe"}</Button><Button asChild variant="outline"><Link to={id ? `/recipe/${id}` : "/dashboard"}>Cancel</Link></Button></div>
      </form>}
    </main>
  </div>;
}
