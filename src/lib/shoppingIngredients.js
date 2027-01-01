// Parse readable ingredient lists and common Markdown ingredient tables, never nutrition tables.
const heading = line => line.trim().replace(/^#{1,6}\s*/, '').replace(/^\*\*|\*\*$/g, '').replace(/:$/, '').trim()
const cells = line => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim())
const separator = line => line.includes('|') && cells(line).every(s => /^:?-{2,}:?$/.test(s))
const normalize = s => s.toLowerCase().replace(/[^a-z ]/g, '').trim()
function parseLine(raw) {
  const match = raw.match(/^(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)(?:\s*(cups?|tsp|tbsp|teaspoons?|tablespoons?|grams?|g|kg|oz|ounces?|lbs?|pounds?|ml|l|liters?|pinch(?:es)?)(?=\s))?\s+(.+)$/i)
  return match ? { quantity: match[1], unit: match[2] ?? null, ingredient: match[3] }
    : { quantity: null, unit: null, ingredient: raw }
}
export const formatShoppingIngredient = item => [item.quantity, item.unit, item.ingredient].filter(Boolean).join(' ')
const STOP = /^(instructions?|directions?|steps?|method|nutrition(al)?|notes?|preparation|equipment|tools|tips?|storage|variations?|substitutions?|serving suggestions?)\b/i
const level = line => line.match(/^\s*(#{1,6})\s/)?.[1].length ?? 0
const isStop = line => STOP.test(heading(line)) && (level(line) > 0 || /^\s*(\*\*|[a-z])/i.test(line) && heading(line).split(/\s+/).length <= 3)
// "For the sauce:" names a group of ingredients and isn't one itself.
const groupName = raw => /:\s*(\*\*)?\s*$/.test(raw) || /^\*\*\s*for\b[^*]*\*\*$/i.test(raw)

export const parseShoppingIngredients = text => readIngredients(text).items

/** { items, dropped }: dropped counts table rows that couldn't be read. */
export function readIngredients(text) {
  const lines = String(text ?? '').split(/\r?\n/)
  const start = lines.findIndex(line => /^ingredients?$/i.test(heading(line)))
  if (start < 0) return { items: [], dropped: 0 }
  const items = []
  let dropped = 0
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i]
    if (isStop(line)) break
    if (level(line)) {
      // "### Sauce" groups ingredients when it is below the Ingredients heading or the steps are still to come.
      if (level(line) > level(lines[start]) && level(lines[start]) || lines.slice(i + 1).some(l => /^(instructions?|directions?|steps?|method)\b/i.test(heading(l)) && isStop(l))) continue
      break
    }
    if (line.includes('|')) {
      if (!separator(lines[i + 1] ?? '')) { dropped++; continue }
      const headers = cells(line).map(normalize)
      const ingredientIndex = headers.findIndex(s => /^(ingredients?|item|food)$/.test(s))
      const quantityIndex = headers.findIndex(s => /^(quantity|amount|qty|measurement)$/.test(s))
      const unitIndex = headers.findIndex(s => /^(unit|units)$/.test(s))
      i++
      while (i + 1 < lines.length && lines[i + 1].includes('|') && !separator(lines[i + 1])) {
        const row = cells(lines[++i])
        if (ingredientIndex < 0 || row.length !== headers.length || !row[ingredientIndex]) { dropped++; continue }
        const ingredient = row[ingredientIndex]
        const amount = quantityIndex < 0 ? '' : row[quantityIndex]
        const unit = unitIndex < 0 ? '' : row[unitIndex]
        if (unit) items.push({ quantity: amount || null, unit, ingredient })
        else if (amount) {
          const parsed = parseLine(amount + ' ' + ingredient)
          items.push(parsed.quantity ? parsed : { quantity: amount, unit: null, ingredient })
        } else items.push(parseLine(ingredient))
      }
      continue
    }
    const bare = line.trim().replace(/^(?:[-•*]|\d+[.)])\s+/, '').trim()
    if (!bare || /^[-*_]+$/.test(bare) || groupName(bare)) continue
    items.push(parseLine(bare.replace(/\*\*|__/g, '').trim()))
  }
  return { items, dropped }
}
