import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { Clock, Download, RefreshCw, Save, Trash2, UserPlus } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/starter";
import { api } from "@/starter/client";
import type { Session } from "@/lib/session";
import { alternatives, generatePlan, groceryGroups, groceryList, weekdays, type DayPlan, type Diet, type Preferences, type Recipe, type Style } from "@/lib/planner/meal-plan";
import { downloadPdf } from "@/lib/planner/plan-pdf";
import { decodePlan, deleteSaved, encodePlan, readSaved, writeSaved, type SavedPlan } from "@/lib/planner/saved-plan";
import { accountPayload, startDate } from "@/lib/planner/account";

const DRAFT = "recipe-forge.planner.draft"; // survives the trip to sign-in, in this tab only
const FAQ = [
  ["Is the planner free?", "Yes. Build, change and download a seven-day plan without signing up or paying. A free account lets you keep plans and shopping lists."],
  ["Can I use this with Zepbound, Wegovy, Mounjaro or Ozempic?", "Yes. It is a general food-ideas tool that works well for people using GLP-1 medicines. It does not change or advise on your dose; symptoms and nutrition needs vary."],
  ["Does this plan meet my personal nutrition targets?", "It is not a nutrition prescription. Use the meal ideas with your registered dietitian or prescriber to meet your energy, protein, micronutrient and hydration needs."],
  ["What do you do with my choices?", "They stay in your browser unless you save to an account. Then we store the meals, dates and grocery list, and nothing about your medicine or shot day."],
  ["What if a meal does not work for me?", "Choose Swap beside that meal. The grocery list updates to match. Check ingredients for allergens and your own needs."],
];
const select = "mt-1 block w-full h-11 rounded-md border border-emerald-300 bg-white px-3 text-base text-emerald-950";
const primary = "bg-emerald-700 hover:bg-emerald-800 text-white";
const outline = "border-emerald-400 text-emerald-900 hover:bg-emerald-100";

export default function Planner({ session }: { session: Session | null }) {
  useTitle("Free 7-day meal planner");
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState<Preferences>({ shotDay: 6, gentleDays: 2, diet: "any", style: "variety" });
  const [active, setActive] = useState(preferences);
  const [plan, setPlan] = useState<DayPlan[] | null>(null);
  const [seed, setSeed] = useState(0);
  const [checked, setChecked] = useState<string[]>([]);
  const [swapping, setSwapping] = useState<string | null>(null);
  const [hideChecked, setHideChecked] = useState(false);
  const [saved, setSaved] = useState<SavedPlan | null>(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [account, setAccount] = useState<{ meal_plan_id: string; shopping_list_id: string } | null>(null);
  const result = useRef<HTMLElement>(null);

  const show = (value: SavedPlan, message: string) => {
    setPreferences(value.preferences); setActive(value.preferences); setPlan(value.plan); setChecked(value.checked);
    setSwapping(null); setHideChecked(false); setAccount(null); setStatus(message);
    setTimeout(() => result.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };
  useEffect(() => {
    window.scrollTo(0, 0);
    try {
      setSaved(readSaved(window.localStorage));
      const draft = decodePlan(window.sessionStorage.getItem(DRAFT));
      window.sessionStorage.removeItem(DRAFT);
      if (draft) show(draft, session ? "You're signed in. Save your plan below." : "Here's the plan you were working on.");
    } catch { setStatus("Device storage is unavailable. You can still download your plan."); }
  }, []);

  const groups = plan ? groceryGroups(plan) : [];
  const grocery = plan ? groceryList(plan) : [];
  const start = startDate(active);
  const current = (): SavedPlan => ({ preferences: active, plan: plan!, checked: checked.filter((g) => grocery.includes(g)) });

  const generate = (e?: FormEvent) => {
    e?.preventDefault();
    setSeed(seed + 1);
    show({ preferences: { ...preferences }, plan: generatePlan(preferences, seed), checked: [] }, "");
  };
  const swap = (day: number, slot: number, recipe: Recipe) => {
    setPlan((old) => old!.map((d, i) => (i === day ? { ...d, meals: d.meals.map((m, j) => (j === slot ? recipe : m)) } : d)));
    setSwapping(null); setAccount(null);
  };
  const toggle = (g: string) => { setAccount(null); setChecked((old) => (old.includes(g) ? old.filter((x) => x !== g) : [...old, g])); };
  const saveDevice = () => {
    try { writeSaved(window.localStorage, current()); setSaved(current()); setStatus("Plan saved on this device."); }
    catch { setStatus("Could not save on this device. Download the PDF instead."); }
  };
  const forget = () => {
    try { deleteSaved(window.localStorage); setSaved(null); setStatus("Saved plan removed from this device."); }
    catch { setStatus("Could not remove the saved plan."); }
  };
  const saveAccount = async () => {
    if (!session) {
      try { window.sessionStorage.setItem(DRAFT, encodePlan(current())); } catch { /* they can build it again */ }
      navigate("/signup?next=/planner");
      return;
    }
    setSaving(true);
    const { data, error } = await api.rpc("save_planner_week", { payload: accountPayload(plan!, checked, start) });
    setSaving(false);
    if (error) { setStatus(`Your plan wasn't saved: ${error.message}`); return; }
    setAccount(data);
    setStatus("Saved to your meal plans and shopping lists.");
  };
  const set = (patch: Partial<Preferences>) => setPreferences((p) => ({ ...p, ...patch }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-lime-50">
      <Navbar loggedIn={!!session} userEmail={session?.user?.email} session={session} />
      <main className="container mx-auto max-w-6xl px-4 py-8 space-y-10">
        <section className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-emerald-900 text-balance">Know what to eat when nothing sounds good</h1>
            <p className="mt-4 text-lg text-emerald-900/80 max-w-prose">Build a flexible 7-day meal plan around your shot day, tastes and appetite. Swap anything, check off groceries and download it as a PDF.</p>
            <p className="mt-3 text-emerald-800">Free to use. No account, email or payment needed.</p>
            {saved && (
              <div className="mt-6 rounded-lg border border-emerald-300 bg-white p-4">
                <h2 className="font-semibold text-emerald-900">Saved on this device</h2>
                <p className="text-sm text-muted-foreground">{weekdays[saved.preferences.shotDay]} start, {saved.checked.length} groceries checked</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="outline" className={outline} onClick={() => show(saved, "Saved plan restored.")}>Open saved plan</Button>
                  <Button variant="ghost" onClick={forget}><Trash2 className="w-4 h-4 mr-2" />Remove</Button>
                </div>
              </div>
            )}
            {!plan && <p role="status" className="mt-3 text-sm text-emerald-800">{status}</p>}
          </div>
          <form onSubmit={generate} className="rounded-lg border border-emerald-200 bg-white p-5 shadow-sm space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-emerald-900">Shot day
                <select className={select} value={preferences.shotDay} onChange={(e) => set({ shotDay: Number(e.target.value) })}>{weekdays.map((d, i) => <option value={i} key={d}>{d}</option>)}</select>
              </label>
              <label className="text-sm font-medium text-emerald-900">Gentle-meal days
                <select className={select} value={preferences.gentleDays} onChange={(e) => set({ gentleDays: Number(e.target.value) })}>
                  <option value={0}>None, regular variety</option>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => <option value={n} key={n}>{n} {n === 1 ? "day" : "days"} from shot day</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-emerald-900">Food preference
                <select className={select} value={preferences.diet} onChange={(e) => set({ diet: e.target.value as Diet })}><option value="any">No preference</option><option value="vegetarian">Vegetarian (includes eggs and dairy)</option></select>
              </label>
              <label className="text-sm font-medium text-emerald-900">Meal style
                <select className={select} value={preferences.style} onChange={(e) => set({ style: e.target.value as Style })}><option value="variety">A mix of meals</option><option value="mild">Mild flavors</option><option value="quick">Quick preparation</option></select>
              </label>
            </div>
            <p className="text-sm text-muted-foreground">Gentle days are your choice, not a prediction about your medication. Choose portions and meal frequency with your care team so you get enough nutrition all week.</p>
            <Button type="submit" size="lg" className={`w-full ${primary}`}>Generate my 7-day plan</Button>
          </form>
        </section>

        {plan && (
          <section ref={result} aria-labelledby="plan-title" className="space-y-5 scroll-mt-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="plan-title" className="text-2xl font-bold text-emerald-900">Your 7-day meal plan</h2>
                <p className="text-sm text-emerald-800">Starts {format(parseISO(start), "EEEE, MMMM d")}. {active.gentleDays} gentle {active.gentleDays === 1 ? "day" : "days"}, {active.diet === "vegetarian" ? "vegetarian" : "mixed diet"}.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className={outline} onClick={() => generate()}><RefreshCw className="w-4 h-4 mr-2" />New plan</Button>
                <Button variant="outline" className={outline} onClick={saveDevice}><Save className="w-4 h-4 mr-2" />Save on device</Button>
                <Button variant="outline" className={outline} onClick={() => downloadPdf(plan, checked)}><Download className="w-4 h-4 mr-2" />Download PDF</Button>
                <Button className={primary} onClick={saveAccount} disabled={saving || !!account}>
                  {session ? <Save className="w-4 h-4 mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
                  {account ? "Saved" : saving ? "Saving…" : session ? "Save to my account" : "Sign up free to save"}
                </Button>
              </div>
            </div>
            <div role="status" className="text-sm font-medium text-emerald-900">
              {status}{" "}
              {account && <><Link className="underline" to={`/meal-plan/${account.meal_plan_id}`}>Open meal plan</Link> or <Link className="underline" to={`/shopping-list/${account.shopping_list_id}`}>open shopping list</Link>.</>}
            </div>
            <p className="text-sm text-muted-foreground">Saving on this device keeps one plan in this browser, where anyone using it can open it. Saving to your account also adds these meals to your recipe book.</p>
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">These are flexible food ideas, not a nutrition prescription or a calorie limit. Adjust portions, add meals and snacks as needed, and drink fluids according to your care team's guidance. For persistent vomiting or inability to eat or drink enough, contact your healthcare provider.</p>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {plan.map((day, i) => (
                <article key={day.weekday} className="rounded-lg border border-emerald-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm text-muted-foreground">{i === 0 ? "Shot day" : `Day ${i + 1}`}</p>
                      <h3 className="text-lg font-semibold text-emerald-900">{day.weekday}</h3>
                    </div>
                    {day.gentle && <span className="rounded border border-emerald-300 px-2 py-0.5 text-sm text-emerald-800">Gentle options</span>}
                  </div>
                  {day.meals.map((m, j) => {
                    const key = `${i}-${j}`;
                    return (
                      <div key={key} className="mt-3 border-t border-emerald-100 pt-3" data-testid={`meal-${key}`}>
                        <div className="flex justify-between text-sm text-muted-foreground"><span>{m.slot}</span><span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{m.minutes} min</span></div>
                        <h4 className="font-medium text-emerald-950">{m.name}</h4>
                        <div className="mt-1 flex items-start justify-between gap-2">
                          <details className="text-sm">
                            <summary className="cursor-pointer py-2 text-emerald-800">Recipe</summary>
                            <p><strong>Ingredients:</strong> {m.ingredients.join(", ")}.</p>
                            <p className="mt-1">{m.method}</p>
                          </details>
                          <Button variant="ghost" size="sm" aria-expanded={swapping === key} aria-label={`Swap ${m.name}`} onClick={() => setSwapping(swapping === key ? null : key)}><RefreshCw className="w-3.5 h-3.5 mr-1" />Swap</Button>
                        </div>
                        {swapping === key && (
                          <div className="mt-2 space-y-2">
                            <p className="text-sm text-muted-foreground">Choose a replacement:</p>
                            {alternatives(plan, i, j, active).map((a) => <Button key={a.id} variant="outline" className={`w-full h-auto whitespace-normal py-2 ${outline}`} onClick={() => swap(i, j, a)}>{a.name}</Button>)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </article>
              ))}
            </div>

            <div className="rounded-lg border border-emerald-200 bg-white p-5" id="groceries">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-bold text-emerald-900">Grocery list</h2>
                <span className="text-sm text-muted-foreground" data-testid="grocery-count">{grocery.filter((g) => checked.includes(g)).length} of {grocery.length} checked</span>
              </div>
              <p className="text-sm text-muted-foreground">Ingredients from your current plan. Adjust quantities for your household.</p>
              <div className="my-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-emerald-700" checked={hideChecked} onChange={(e) => setHideChecked(e.target.checked)} />Hide checked items</label>
                <Button variant="ghost" size="sm" onClick={() => { setChecked([]); setAccount(null); }}>Clear checked items</Button>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {groups.map((group) => {
                  const items = group.items.filter((g) => !hideChecked || !checked.includes(g));
                  return items.length > 0 && (
                    <section key={group.name}>
                      <h3 className="font-semibold text-emerald-900">{group.name}</h3>
                      {items.map((g) => (
                        <label key={g} className={`flex items-center gap-2 py-1.5 ${checked.includes(g) ? "line-through text-muted-foreground" : ""}`}>
                          <input type="checkbox" className="h-4 w-4 accent-emerald-700" checked={checked.includes(g)} onChange={() => toggle(g)} />{g}
                        </label>
                      ))}
                    </section>
                  );
                })}
                {hideChecked && grocery.every((g) => checked.includes(g)) && <p>Everything is checked.</p>}
              </div>
            </div>
          </section>
        )}

        <section className="max-w-3xl">
          <h2 className="text-2xl font-bold text-emerald-900 mb-3">Questions</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="border-b border-emerald-200 py-3">
              <summary className="cursor-pointer font-medium text-emerald-950">{q}</summary>
              <p className="mt-2 text-emerald-900/80">{a}</p>
            </details>
          ))}
          <p className="mt-4 text-sm text-muted-foreground">Nutrition resources: <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12612741/" target="_blank" rel="noreferrer">Joint advisory on GLP-1 nutrition</a> and <a className="underline" href="https://zepbound.lilly.com/side-effects" target="_blank" rel="noreferrer">Zepbound side-effect guidance</a>. Meal inspiration, not medical advice.</p>
        </section>
      </main>
    </div>
  );
}
