// Parse the ingredient section only; preserve unknown descriptors as part of the ingredient.
export function parseShoppingIngredients(text) {
  const lines = String(text ?? '').split(/\r?\n/)
  const heading = line => line.trim().replace(/^#{1,6}\s*/, '').replace(/^\*\*|\*\*$/g, '').replace(/:$/, '').trim()
  const start = lines.findIndex(line => /^ingredients?$/i.test(heading(line)))
  if (start < 0) return []
  const items = []
  for (const line of lines.slice(start + 1)) {
    if (/^(instructions?|directions?|method|nutrition|notes|preparation)\b/i.test(heading(line)) || /^\s*#{1,6}\s/.test(line)) break
    // Only plain/bulleted ingredient lines, not markdown table syntax.
    const raw = line.trim().replace(/^[-•*]\s+/, '').trim()
    if (!raw || raw.includes('|') || /^[-*_]+$/.test(raw)) continue
    const match = raw.match(/^(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)(?:\s*(cups?|tsp|tbsp|teaspoons?|tablespoons?|grams?|g|kg|oz|ounces?|lbs?|pounds?|ml|l|liters?|pinch(?:es)?)(?=\s))?\s+(.+)$/i)
    items.push(match
      ? { quantity: match[1], unit: match[2] ?? null, ingredient: match[3] }
      : { quantity: null, unit: null, ingredient: raw })
  }
  return items
}
