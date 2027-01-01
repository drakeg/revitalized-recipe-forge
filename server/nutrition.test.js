import assert from 'node:assert/strict'
import test from 'node:test'
import { parseShoppingIngredients } from '../src/lib/shoppingIngredients.js'
import { recipeNutrition, recipeSwaps, servingsLine, stripNutrition } from '../src/lib/nutrition/recipe.js'

const LABEL = '\n\n## Nutrition Facts\n| Calories | 9999 |\n|---|---|\n| Protein | 888 g |'
const recipe = (ingredients, serves = 'Serves 4') => `# Creamy Butter Burgers\n\n${serves}\n\n## Ingredients\n${ingredients}\n\n## Instructions\n1. Cook 10 minutes.${LABEL}`

test('numbers come from USDA data, never from the AI label', () => {
  // By hand: 1 lb 80% beef 1152 cal + 4 buns 491 + 4 oz cheddar 458 = 2101, over 4.
  const n = recipeNutrition(recipe('- **1 lb** ground beef\n- 4 hamburger buns\n- 4 oz cheddar\n- Salt to taste'))
  assert.deepEqual([n.ok, n.servings, n.cal, n.skipped], [true, 4, 530, ['Salt to taste']])
  for (const s of ['**Serves 4**', '**Servings:** 4', '*Serves: 4*', 'Yield: 4 servings', '- Serves 4']) assert.equal(recipeNutrition(recipe('- 1 lb ground beef\n- 4 hamburger buns\n- 4 oz cheddar', s)).cal, 530, s)
  assert.equal(recipeNutrition('Serves 4\n\n**Ingredients:**\n| Item | Quantity |\n|---|---|\n| ground beef | 1 lb |\n| hamburger buns | 4 |\n| cheddar | 4 oz |\n\n**Directions:**\nCook.').cal, 530)
})

test('no number at all when it cannot be worked out', () => {
  const why = (t) => { const n = recipeNutrition(t); assert.equal(n.ok, false); assert.equal(n.cal, undefined); return n.why }
  assert.equal(why(recipe('- 1 lb ground beef\n- 4 oz cheddar', '')), 'servings')
  assert.equal(why(recipe('- 1 lb ground beef\n- 4 oz cheddar', 'Makes 24 cookies')), 'servings')
  assert.equal(recipeNutrition(recipe('- 1 lb ground beef\n- 1 cup unobtainium')).item, '1 cup unobtainium')
  assert.equal(why('Just a note'), 'ingredients'); assert.equal(why(null), 'ingredients'); assert.equal(why(''), 'ingredients')
  assert.equal(why(recipe('- 1 lb ground beef\n- 4 oz cheddar\n| 2 cups | sugar |')), 'ingredients', 'a row that cannot be read means the total would be low')
  assert.equal(why('## Ingredients\n- 1 lb beef\n- 1 cup rice\n## Nutrition\nServing: 1 bowl\nServes 4'), 'servings', 'the AI label is not a source for servings either')
})

test('every ingredient group counts', () => {
  const flat = recipeNutrition(recipe('- 1 lb ground beef\n- 1 cup sugar')).cal
  for (const group of ['### For the sauce', '## For the sauce', '**For the sauce:**', 'Sauce:']) {
    const t = recipe(`- 1 lb ground beef\n\n${group}\n- 1 cup sugar`)
    assert.equal(recipeNutrition(t).cal, flat, group)
    assert.equal(parseShoppingIngredients(t).length, 2, group)
  }
  assert.equal(parseShoppingIngredients('## Ingredients\n- 1 egg\n## Equipment\n- 1 pan\n## Instructions\n1. Fry.').length, 1)
})

test('AI nutrition sections are removed in the shapes models write them', () => {
  for (const h of ['## Nutrition', '### Nutrition Facts (per serving)', '**Nutrition Label**', '**Nutrition Facts:**', 'Nutrition Information:', '## Simple Nutrition Label']) {
    const out = stripNutrition(`# Pie\n\n## Instructions\n1. Bake.\n\n---\n\n${h}\n\n**Calories:** 300\n| Fat | 9 g |\n- Protein: 8 g`)
    assert.equal(out, '# Pie\n\n## Instructions\n1. Bake.', h)
  }
  assert.match(stripNutrition('# Pie\n## Nutrition\nCalories 300\n## Notes\nKeeps two days.'), /^# Pie\n## Notes\nKeeps two days\.$/)
  assert.match(stripNutrition('## Instructions\n1. Nutrition yeast goes in last.'), /yeast/)
  assert.equal(servingsLine('# Pie\n**Serves 6**'), 'Serves 6')
})

test('swaps are optional extras with real savings, or none', () => {
  const list = recipeSwaps(recipe('- 1 lb ground beef\n- 1 cup sour cream\n- 4 oz cheddar\n- 4 cups chicken broth'))
  assert.equal(list.length, 3)
  assert.ok(list.every((s) => s.save.cal >= 20 || s.save.sodium >= 100))
  assert.equal(recipeSwaps(recipe('- 1 cup sour cream\n- 1 cup unobtainium'))[0].save, null)
  assert.deepEqual(recipeSwaps(recipe('- 1 lb 93% lean ground beef\n- 4 oz reduced-fat cheddar')), [])
  assert.deepEqual(recipeSwaps(null), [])
})
