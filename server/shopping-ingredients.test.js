import test from 'node:test'
import assert from 'node:assert/strict'
import { parseShoppingIngredients } from '../src/lib/shoppingIngredients.js'

test('shopping ingredients retain fractions, units and descriptors; stop before instructions and nutrition', () => {
  assert.deepEqual(parseShoppingIngredients('## Ingredients\n- 1 1/2 cups flour\n- 3 large eggs\n- 200g butter\n- salt to taste\n## Instructions\nMix.\n## Nutrition\nCalories: 50'), [
    { quantity: '1 1/2', unit: 'cups', ingredient: 'flour' },
    { quantity: '3', unit: null, ingredient: 'large eggs' },
    { quantity: '200', unit: 'g', ingredient: 'butter' },
    { quantity: null, unit: null, ingredient: 'salt to taste' }
  ])
})
test('no ingredient heading or recognized table returns no items rather than instructions or table markup', () => {
  assert.deepEqual(parseShoppingIngredients('This mentions ingredients.\nMix the sauce.'), [])
  assert.deepEqual(parseShoppingIngredients('**Ingredients:**\n| Unknown | Quantity |\n| --- | --- |\n| Flour | 1 cup |\n**Directions:**\nMix.'), [])
})


test('legacy tables support amount and separate unit columns in any order', () => {
  assert.deepEqual(parseShoppingIngredients('**Ingredients:**\n| Item | Quantity |\n| --- | --- |\n| Flour | 1 cup |\n| Salt | to taste |\n**Directions:**\nMix.'), [
    { ingredient: 'Flour', quantity: '1', unit: 'cup' },
    { ingredient: 'Salt', quantity: 'to taste', unit: null }
  ])
  assert.deepEqual(parseShoppingIngredients('## Ingredients\n| Unit | Ingredient | Amount |\n|:---|---|---:|\n| g | Butter | 200 |\n## Nutrition\n| Calories | 50 |'), [
    { ingredient: 'Butter', quantity: '200', unit: 'g' }
  ])
})
