import assert from 'node:assert/strict'
import test from 'node:test'
import { alternatives, generatePlan, groceryGroups, groceryList, recipes, weekdays } from '../src/lib/planner/meal-plan.ts'
import { buildPlanPdf } from '../src/lib/planner/plan-pdf.ts'
import { decodePlan, deleteSaved, encodePlan, readSaved, writeSaved } from '../src/lib/planner/saved-plan.ts'
import { accountPayload, startDate } from '../src/lib/planner/account.ts'

test('all 336 preference combinations give seven days, suitable recipes and two swaps', () => {
  let n = 0
  for (let shotDay = 0; shotDay < 7; shotDay++) for (let gentleDays = 0; gentleDays < 8; gentleDays++) for (const diet of ['any', 'vegetarian']) for (const style of ['mild', 'variety', 'quick']) {
    const p = { shotDay, gentleDays, diet, style }, plan = generatePlan(p, 4)
    assert.equal(plan.length, 7)
    assert.equal(plan[0].weekday, weekdays[shotDay])
    assert.equal(plan.filter((d) => d.gentle).length, gentleDays)
    plan.forEach((d, i) => d.meals.forEach((m, j) => {
      if (diet === 'vegetarian') assert(m.vegetarian)
      if (d.gentle || style === 'mild') assert(m.mild)
      assert.equal(alternatives(plan, i, j, p).length, 2)
    }))
    n++
  }
  assert.equal(n, 336)
})

test('55 recipes; each grocery is listed once; the PDF has the week, the note and the list', () => {
  assert.equal(recipes.length, 55)
  assert.equal(new Set(recipes.map((r) => r.id)).size, 55)
  const plan = generatePlan({ shotDay: 6, gentleDays: 2, diet: 'any', style: 'variety' }, 7)
  const items = groceryGroups(plan).flatMap((g) => g.items)
  assert.deepEqual([...items].sort(), [...groceryList(plan)].sort())
  const pdf = buildPlanPdf(plan, [items[0]])
  for (const s of [...weekdays, 'not a nutrition prescription', 'Grocery checklist', `[x] ${items[0]}`]) assert.ok(pdf.includes(s), s)
  assert.ok(!pdf.includes('PostDose'))
  const start = Number(pdf.match(/startxref\n(\d+)/)[1])
  assert.equal(pdf.slice(start, start + 4), 'xref')
  pdf.slice(start).split('\n').filter((l) => /^\d{10} 00000 n/.test(l)).forEach((l, i) => assert.ok(pdf.slice(Number(l.slice(0, 10))).startsWith(`${i + 1} 0 obj`)))
})

test('a plan saved on the device comes back; anything altered is refused', () => {
  const preferences = { shotDay: 2, gentleDays: 3, diet: 'vegetarian', style: 'variety' }, plan = generatePlan(preferences, 1)
  plan[0].meals[0] = alternatives(plan, 0, 0, preferences)[0]
  const original = { preferences, plan, checked: [groceryList(plan)[0]] }
  assert.deepEqual(decodePlan(encodePlan(original)), original)
  assert.equal(decodePlan('{invalid'), null)
  const bad = JSON.parse(encodePlan(original)); bad.meals[0][2] = 'd1'
  assert.equal(decodePlan(JSON.stringify(bad)), null)
  const m = new Map(), storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }
  writeSaved(storage, original); assert.deepEqual(readSaved(storage), original); deleteSaved(storage); assert.equal(readSaved(storage), null)
})

test('what goes to an account: dates, meals and groceries, no medicine details', () => {
  const p = { shotDay: 6, gentleDays: 2, diet: 'any', style: 'variety' }, plan = generatePlan(p), friday = new Date(2027, 0, 1)
  assert.equal(startDate(p, friday), '2027-01-02')
  assert.equal(startDate({ ...p, shotDay: 5 }, friday), '2027-01-01')
  assert.equal(startDate({ ...p, shotDay: 4 }, friday), '2027-01-07')
  const out = accountPayload(plan, [groceryList(plan)[0]], '2027-01-02')
  assert.equal(out.meals.length, 28)
  assert.equal(out.groceries.filter((g) => g.checked).length, 1)
  assert.ok(out.meals.every((m) => out.recipes.some((r) => r.key === m.key)))
  assert.doesNotMatch(JSON.stringify(out), /shot|gentle|dose|GLP/i)
})
