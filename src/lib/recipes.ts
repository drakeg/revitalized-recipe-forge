import { api } from "@/starter/client";

/** Adds each row's recipe as `recipes`, dropping rows whose recipe is gone. */
export async function withRecipes<T extends { recipe_id: string }>(rows: T[]) {
  const ids = [...new Set(rows.map((r) => r.recipe_id))];
  if (!ids.length) return [];
  const { data, error } = await api.from("recipes").select("*").in("id", ids);
  if (error) throw error;
  const byId = new Map<string, any>(data.map((r: any) => [r.id, r]));
  return rows.filter((r) => byId.has(r.recipe_id)).map((r) => ({ ...r, recipes: byId.get(r.recipe_id) }));
}
