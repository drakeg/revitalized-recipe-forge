import { groceryGroups, type DayPlan, type Preferences, type Slot } from './meal-plan.ts'

const MEAL_TYPE: Record<Slot, string> = { Breakfast: 'breakfast', Lunch: 'lunch', Dinner: 'dinner', 'Snack ideas': 'snack' }
const pad = (n: number) => String(n).padStart(2, '0')

/** The next date that falls on the plan's first weekday (today counts), as YYYY-MM-DD in local time. */
export function startDate(preferences: Preferences, today = new Date()) {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ((preferences.shotDay - today.getDay() + 7) % 7))
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** What save_planner_week (db/migrations/0006_planner.sql) takes. Only meals and groceries: no medicine or shot-day details. */
export function accountPayload(plan: DayPlan[], checked: string[], start: string) {
  const recipes = [...new Map(plan.flatMap((d) => d.meals).map((m) => [m.id, m])).values()]
  return {
    start_date: start,
    recipes: recipes.map((m) => ({
      key: m.id, title: m.name,
      body: `# ${m.name}\n\nIngredients:\n${m.ingredients.map((i) => `- ${i}`).join('\n')}\n\nInstructions:\n1. ${m.method}`,
    })),
    meals: plan.flatMap((d, day) => d.meals.map((m) => ({ key: m.id, day, meal_type: MEAL_TYPE[m.slot] }))),
    groceries: groceryGroups(plan).flatMap((g) => g.items).map((ingredient) => ({ ingredient, checked: checked.includes(ingredient) })),
  }
}
