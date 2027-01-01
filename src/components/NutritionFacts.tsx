import { recipeNutrition, recipeSwaps } from "@/lib/nutrition/recipe";
import { saving } from "@/lib/nutrition/swaps";

const reason = (why: string, item?: string) =>
  why === "servings" ? "the recipe doesn't say how many it serves"
    : why === "unknown" ? `“${item}” couldn't be measured`
      : why === "few" ? "too few ingredients have amounts"
        : why === "odd" ? "the amounts don't add up to a believable serving"
          : "the ingredient list couldn't be read";

/** Offered, not pushed: closed until someone opens it. */
function Swaps({ text }: { text: string | null }) {
  const list = recipeSwaps(text);
  if (!list.length) return null;
  return (
    <details className="mt-3" data-testid="swaps">
      <summary className="cursor-pointer py-2 font-medium text-emerald-800">Want it a little lighter? A few easy swaps</summary>
      <p className="text-sm text-muted-foreground">Only if you feel like it. The recipe is good just as it is.</p>
      <ul className="mt-2 ml-5 list-disc space-y-2">
        {list.map((s) => (
          <li key={s.from}><strong>{s.to}</strong> instead of {s.from}{saving(s.save) && `: ${saving(s.save)}`}. <span className="text-sm text-muted-foreground">{s.tip}</span></li>
        ))}
      </ul>
    </details>
  );
}

/** Nutrition estimate and optional swaps for a recipe. */
export default function NutritionFacts({ text }: { text: string | null }) {
  return <div><Estimate text={text} /><Swaps text={text} /></div>;
}

/** Per-serving estimate worked out from the ingredient list, or the reason there isn't one. */
function Estimate({ text }: { text: string | null }) {
  const n = recipeNutrition(text);
  if (!n.ok) {
    return <p className="text-sm text-muted-foreground" data-testid="nutrition-none">No nutrition estimate: {reason(n.why, n.item)}.</p>;
  }
  const rows = [["Calories", n.cal], ["Fat", `${n.fat} g`], ["Sodium", `${n.sodium} mg`], ["Protein", `${n.protein} g`]];
  return (
    <section data-testid="nutrition" aria-label="Nutrition estimate">
      <h3 className="text-lg font-semibold text-lime-800 mb-3">Estimated nutrition per serving</h3>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-lime-300 bg-lime-50 p-3">
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt className="text-sm text-lime-900">{name}</dt>
            <dd className="text-xl font-semibold text-emerald-900">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-muted-foreground">
        Worked out from the ingredient list with USDA data.
        {n.frying && " Frying oil isn't counted."}
        {n.skipped.length > 0 && ` Not counted: ${n.skipped.join("; ")}.`}
      </p>
    </section>
  );
}
