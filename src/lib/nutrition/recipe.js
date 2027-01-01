// Nutrition for a recipe written in Markdown. The sums are in nutrition.js, copied from drakeg/lost-plates;
// this hands it only the serving count and the ingredient list. Numbers never come from the AI.
import { readIngredients, formatShoppingIngredient } from '../shoppingIngredients.js'
import { estimate, servings } from './nutrition.js'
import { swaps } from './swaps.js'

const plain = (s) => s.replace(/\*\*|__|`/g, '').replace(/^\s*(?:#{1,6}|>)\s*/, '').replace(/\|/g, ' ').replace(/^\s*[-*•]\s+/, '').trim()
const NUTRITION = /^\s*(?:#{1,6}\s*|\*\*\s*|__\s*)?(?:simple |estimated |approximate )?nutrition(?:al)?(?: (?:facts?|info(?:rmation)?|labels?|values?|table|estimates?|breakdown))?\s*(?:\([^)]*\))?\s*:?\s*(?:\*\*|__)?\s*:?\s*(?:\([^)]*\))?\s*$/i
const HEADING = /^\s*(?:#{1,6}\s+\S|\*\*[^*]+\*\*:?\s*$)/

/** The recipe without any nutrition section an AI (or an import) wrote into it. */
export function stripNutrition(text) {
  const out = []
  let skipping = false
  for (const line of String(text ?? '').split(/\r?\n/)) {
    if (NUTRITION.test(line)) { skipping = true; continue }
    // Bold names inside the label, such as "**Calories**", are still part of it.
    if (skipping && HEADING.test(line) && !/calorie|carb|protein|\bfat\b|fiber|fibre|sugar|sodium|per serving/i.test(line)) skipping = false
    if (!skipping) out.push(line)
  }
  return out.join('\n').replace(/(?:\n\s*(?:-{3,}|\*{3,})?\s*)+$/, '').trim()
}

/** The line that says how many people it serves, or null. */
export const servingsLine = (text) => stripNutrition(text).split('\n').map(plain).find((l) => l.length < 200 && servings(l)) ?? null

/** { ok: true, cal, fat, sodium, protein, ... } per serving, or { ok: false, why, item? }. */
export function recipeNutrition(text) {
  const { items, dropped } = readIngredients(stripNutrition(text))
  if (!items.length) return { ok: false, why: 'ingredients' }
  const serves = servingsLine(text)
  if (!serves) return { ok: false, why: 'servings' }
  // Part of the list couldn't be read, so a total would be too low.
  if (dropped) return { ok: false, why: 'ingredients' }
  return estimate(simple(serves, items))
}

const simple = (serves, items) => [serves, ...items.map((i) => plain(formatShoppingIngredient(i)))].filter(Boolean).join('\n')

/** Up to three optional swaps (see swaps.js). Savings only when the recipe's nutrition can be worked out. */
export function recipeSwaps(text) {
  const { items } = readIngredients(stripNutrition(text))
  return swaps(simple(recipeNutrition(text).ok ? servingsLine(text) : null, items))
}
