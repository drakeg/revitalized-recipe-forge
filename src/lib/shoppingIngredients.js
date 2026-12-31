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
export function parseShoppingIngredients(text) {
  const lines = String(text ?? '').split(/\r?\n/)
  const start = lines.findIndex(line => /^ingredients?$/i.test(heading(line)))
  if (start < 0) return []
  const items = []
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i]
    if (/^(instructions?|directions?|method|nutrition|notes|preparation)\b/i.test(heading(line)) || /^\s*#{1,6}\s/.test(line)) break
    if (line.includes('|')) {
      if (!separator(lines[i + 1] ?? '')) continue
      const headers = cells(line).map(normalize)
      const ingredientIndex = headers.findIndex(s => /^(ingredients?|item|food)$/.test(s))
      const quantityIndex = headers.findIndex(s => /^(quantity|amount|qty|measurement)$/.test(s))
      const unitIndex = headers.findIndex(s => /^(unit|units)$/.test(s))
      i++
      while (i + 1 < lines.length && lines[i + 1].includes('|') && !separator(lines[i + 1])) {
        const row = cells(lines[++i])
        if (ingredientIndex < 0 || row.length !== headers.length || !row[ingredientIndex]) continue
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
    const raw = line.trim().replace(/^(?:[-•*]|\d+[.)])\s+/, '').trim()
    if (!raw || /^[-*_]+$/.test(raw)) continue
    items.push(parseLine(raw))
  }
  return items
}
