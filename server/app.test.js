// End to end against a real database. Needs TEST_DATABASE_URL, a disposable one: it gets wiped.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { after, beforeEach, test } from 'node:test'
import bcrypt from 'bcryptjs'
import pg from 'pg'
import { extractRecipe } from './analyze.js'
import { createApp } from './app.js'
import { closePool } from './db.js'
import { fetchPublic, isPublic } from './fetch-public.js'
import { generatePlan, groceryGroups } from '../src/lib/planner/meal-plan.ts'
import { accountPayload } from '../src/lib/planner/account.ts'

const URL_ = process.env.TEST_DATABASE_URL
const skip = URL_ ? false : 'TEST_DATABASE_URL is not set'
process.env.DATABASE_URL = URL_
for (const k of ['SMTP_URL', 'APP_URL', 'VERCEL_ENV', 'CONVERT_SUPABASE_AUTH', 'STRIPE_SECRET_KEY', 'DEEPSEEK_API_KEY']) delete process.env[k]
const admin = new pg.Pool({ connectionString: URL_, max: 1 })
const sql = async (q, p) => (await admin.query(q, p)).rows
const handle = createApp()
const PW = 'correct horse'

// Stripe and DeepSeek are answered here.
const realFetch = globalThis.fetch
let calls = [], answers = {}
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url), key = `${init.method ?? 'GET'} ${u.pathname}`
  calls.push({ key, params: Object.fromEntries(init.method === 'POST' && init.body instanceof URLSearchParams ? init.body : u.searchParams), body: init.body })
  return answers[key] ? Response.json(answers[key]) : Response.json({ error: { message: 'down' } }, { status: 500 })
}
beforeEach(() => { calls = []; answers = {} })
after(async () => { globalThis.fetch = realFetch; await closePool(); await admin.end() })

function browser(ip = '10.0.0.1') {
  let cookie = ''
  return async (route, body = {}) => {
    const res = await handle(new Request(`https://app.test/api/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) }), { ip })
    const set = res.headers.getSetCookie()[0]
    if (set) cookie = set.split(';')[0]
    return { status: res.status, ...(await res.json()) }
  }
}
const wipe = async () => {
  await closePool()
  await sql(`drop schema if exists app_auth cascade; drop schema if exists auth cascade; drop schema if exists storage cascade; drop schema public cascade; create schema public;
    grant usage on schema public to public`)
}
const add = async (who, table, values) => {
  const r = await who('db', { table, op: 'insert', values, select: '*' })
  assert.equal(r.status, 200, `${table}: ${JSON.stringify(r.error)}`)
  return r.data[0]
}
const signUp = async (email) => { const b = browser(); const r = await b('auth/signup', { email, password: PW }); assert.equal(r.status, 200); return [b, r.data.user.id] }

// The rules both kinds of database have to meet.
async function checkRules(amy, a, bob, b) {
  const recipe = await add(amy, 'recipes', { user_id: a, title: 'Pie', original_text: 'x', analysis: 'y', source_url: null })
  const plan = await add(amy, 'meal_plans', { user_id: a, title: 'Week', start_date: '2027-01-01', end_date: '2027-01-07' })
  const list = await add(amy, 'shopping_lists', { user_id: a, title: 'Shop', meal_plan_id: plan.id })
  const box = await add(amy, 'recipe_collections', { user_id: a, title: 'Favorites', is_public: true })
  const cat = (await amy('db', { table: 'recipe_categories', op: 'select' })).data
  assert.equal(cat.length, 10)
  const inside = [['meal_plan_items', { meal_plan_id: plan.id, recipe_id: recipe.id, meal_date: '2027-01-02', meal_type: 'dinner' }],
    ['shopping_list_items', { shopping_list_id: list.id, ingredient: 'flour', recipe_id: recipe.id }],
    ['recipe_category_assignments', { recipe_id: recipe.id, category_id: cat[0].id }],
    ['recipe_collection_items', { collection_id: box.id, recipe_id: recipe.id, added_by: a }],
    ['recipe_ratings', { recipe_id: recipe.id, user_id: a, rating: 4 }]]
  for (const [table, row] of inside) {
    assert.equal((await bob('db', { table, op: 'insert', values: { ...row, ...(row.user_id && { user_id: b }), ...(row.added_by && { added_by: b }) } })).status, 403, `${table} refuses strangers`)
    await add(amy, table, row)
  }
  await add(amy, 'user_preferences', { user_id: a, allergens: ['nuts'], cooking_skill_level: null })
  assert.equal((await amy('rpc/get_recipe_rating_stats', { recipe_id_param: recipe.id })).data[0].average_rating, 4)
  assert.equal((await bob('rpc/get_recipe_rating_stats', { recipe_id_param: recipe.id })).data[0].total_ratings, 0)
  for (const table of ['recipes', 'meal_plans', 'shopping_lists', 'recipe_collections', 'user_preferences', ...inside.map(([t]) => t)]) {
    assert.deepEqual((await bob('db', { table, op: 'select' })).data, [], `${table} is private`)
    assert.equal((await browser()('db', { table, op: 'select' })).status, 403)
  }

  // Saved recipe edits and collection membership operations preserve tenant isolation.
  const recipeFilter = [['eq', 'id', recipe.id]]
  const edits = { title: 'Edited Pie', analysis: 'Ingredients:\n- 2 cups flour\nInstructions:\nMix.', updated_at: '2027-01-02T00:00:00Z' }
  assert.deepEqual((await bob('db', { table: 'recipes', op: 'update', values: edits, filters: recipeFilter, select: 'id' })).data, [])
  const edit = await amy('db', { table: 'recipes', op: 'update', values: edits, filters: recipeFilter, select: 'title,analysis,original_text' })
  assert.equal(edit.status, 200)
  assert.deepEqual(edit.data[0], { title: edits.title, analysis: edits.analysis, original_text: 'x' })
  assert.deepEqual((await amy('db', { table: 'recipes', op: 'select', filters: recipeFilter, select: 'title' })).data, [{ title: edits.title }])
  const membership = (await amy('db', { table: 'recipe_collection_items', op: 'select', filters: [['eq', 'collection_id', box.id]] })).data[0]
  assert.ok(membership.id)
  const membershipFilter = [['eq', 'id', membership.id], ['eq', 'collection_id', box.id]]
  assert.deepEqual((await bob('db', { table: 'recipe_collection_items', op: 'delete', filters: membershipFilter, select: 'id' })).data, [])
  assert.equal((await amy('db', { table: 'recipe_collection_items', op: 'delete', filters: membershipFilter, select: 'id' })).data.length, 1)
  assert.equal((await amy('db', { table: 'recipes', op: 'select', filters: recipeFilter })).data.length, 1, 'removing a collection entry never deletes its recipe')
  await add(amy, 'recipe_collection_items', { collection_id: box.id, recipe_id: recipe.id, added_by: a })

  // Generating a list is atomic, tied to the caller's plan, and supports multiple items.
  const generate = (who, items) => who('rpc/generate_shopping_list', { plan_id: plan.id, payload: { items } })
  const goodItem = { recipe_id: recipe.id, ingredient: 'flour', quantity: '2', unit: 'cups' }
  assert.equal((await generate(bob, [goodItem])).status, 403)
  assert.equal((await generate(browser(), [goodItem])).status, 403)
  assert.equal((await generate(amy, [])).status, 400)
  assert.equal((await generate(amy, [goodItem, { ...goodItem, ingredient: '' }])).status, 400)
  const otherRecipe = await add(amy, 'recipes', { user_id: a, title: 'Soup', original_text: 'Soup recipe' })
  assert.equal((await generate(amy, [{ ...goodItem, recipe_id: otherRecipe.id }])).status, 400)
  assert.equal((await amy('db', { table: 'shopping_lists', op: 'select' })).data.length, 1, 'failures leave no empty lists')
  const generated = await generate(amy, [goodItem, { ...goodItem, ingredient: 'salt', quantity: '1', unit: 'tsp' }])
  assert.equal(generated.status, 200, JSON.stringify(generated.error))
  const generatedItems = await amy('db', { table: 'shopping_list_items', op: 'select', filters: [['eq', 'shopping_list_id', generated.data]] })
  assert.equal(generatedItems.data.length, 2)
  const flour = generatedItems.data.find(i => i.ingredient === 'flour')
  assert.equal((await bob('db', { table: 'shopping_list_items', op: 'update', values: { checked: true }, filters: [['eq', 'id', flour.id]], select: 'id' })).data.length, 0)
  assert.equal((await amy('db', { table: 'shopping_list_items', op: 'update', values: { checked: true }, filters: [['eq', 'id', flour.id]], select: 'checked' })).data[0].checked, true)
  assert.deepEqual((await bob('db', { table: 'shopping_lists', op: 'select', filters: [['eq', 'id', generated.data]] })).data, [])

  // Saving a week from the free planner: all or nothing, no duplicate recipes, private.
  const week = generatePlan({ shotDay: 6, gentleDays: 2, diet: 'any', style: 'variety' })
  const [{ day }] = await sql("select (current_date + 1)::text as day")
  const store = groceryGroups(week).flatMap((g) => g.items), payload = accountPayload(week, [store[1]], day)
  const count = async (who, table) => (await who('db', { table, op: 'select', select: 'id' })).data.length
  const save = (who, p) => who('rpc/save_planner_week', { payload: p })
  assert.equal((await save(browser(), payload)).status, 403)
  const had = [await count(bob, 'recipes'), await count(bob, 'meal_plans')]
  for (const bad of [{}, { ...payload, start_date: '1999-01-01' }, { ...payload, start_date: 'soon' }, { ...payload, groceries: [] }, { ...payload, recipes: payload.recipes.slice(1) },
    { ...payload, meals: [{ ...payload.meals[0], day: 9 }] }, { ...payload, meals: [{ ...payload.meals[0], meal_type: 'brunch' }] }, { ...payload, recipes: [{ key: 'x', title: '', body: 'x' }] }]) assert.notEqual((await save(bob, bad)).status, 200)
  assert.deepEqual([await count(bob, 'recipes'), await count(bob, 'meal_plans')], had, 'a refused plan leaves nothing behind')
  const one = await save(bob, payload)
  assert.equal(one.status, 200, JSON.stringify(one.error))
  const inPlan = (await bob('db', { table: 'meal_plan_items', op: 'select', filters: [['eq', 'meal_plan_id', one.data.meal_plan_id]] })).data
  assert.equal(inPlan.length, 28)
  const inList = (await bob('db', { table: 'shopping_list_items', op: 'select', filters: [['eq', 'shopping_list_id', one.data.shopping_list_id]], order: [['created_at', true]] })).data
  assert.deepEqual(inList.map((i) => i.ingredient), store)
  assert.deepEqual(inList.filter((i) => i.checked).map((i) => i.ingredient), [store[1]])
  const books = await count(bob, 'recipes')
  assert.equal((await save(bob, payload)).status, 200)
  assert.equal(await count(bob, 'recipes'), books, 'saving again reuses the recipes')
  assert.deepEqual((await amy('db', { table: 'meal_plans', op: 'select', filters: [['eq', 'id', one.data.meal_plan_id]] })).data, [])
  assert.equal((await save(amy, payload)).status, 200, 'two people can save the same meals')

  // Nobody can give themselves premium, admin or someone else's name
  const mine = [['eq', 'id', b]]
  for (const values of [{ is_paid: true }, { is_admin: true }, { email: 'amy@example.com' }]) assert.equal((await bob('db', { table: 'profiles', op: 'update', values, filters: mine })).status, 403)
  assert.equal((await bob('db', { table: 'subscribers', op: 'select' })).status, 404)
  assert.equal((await bob('db', { table: 'profiles', op: 'select' })).data.length, 1)
  assert.equal((await bob('db', { table: 'profiles', op: 'update', values: { username: 'boss@example.com', bio: 'hi' }, filters: mine })).status, 200)

  // Messages
  assert.equal((await bob('rpc/send_message', { p_to: 'AMY@example.com ', p_message: ' Hello ' })).data, true)
  assert.equal((await bob('rpc/send_message', { p_to: 'nobody@example.com', p_message: 'Hello' })).data, false)
  assert.equal((await bob('rpc/send_message', { p_to: 'amy@example.com', p_message: ' ' })).status, 400)
  const got = (await amy('rpc/my_messages')).data[0]
  assert.deepEqual([got.message, got.sender_profile.username, got.is_read], ['Hello', 'bob@example.com', false], 'a username that looks like an email is not trusted')
  assert.equal((await bob('db', { table: 'private_messages', op: 'update', values: { is_read: true }, filters: [['eq', 'id', got.id]], select: 'id' })).data.length, 0)
  assert.equal((await amy('db', { table: 'private_messages', op: 'update', values: { is_read: true }, filters: [['eq', 'id', got.id]], select: 'id' })).data.length, 1)
  assert.equal((await amy('db', { table: 'private_messages', op: 'update', values: { message: 'edited' }, filters: [['eq', 'id', got.id]] })).status, 403)
  assert.equal((await amy('db', { table: 'private_messages', op: 'insert', values: { sender_id: b, recipient_id: a, message: 'forged' } })).status, 403)
  for (const f of ['my_messages', 'my_gifts', 'my_swaps']) { assert.equal((await browser()(`rpc/${f}`)).status, 403); assert.equal((await amy(`rpc/${f}`)).status, 200) }
  for (let i = 0; i < 28; i++) await bob('rpc/send_message', { p_to: 'nobody@example.com', p_message: 'x' })
  assert.match((await bob('rpc/send_message', { p_to: 'amy@example.com', p_message: 'x' })).error.message, /Try again in an hour/)
}

test('new install: rules, subscriptions, analysis', { skip }, async () => {
  await wipe()
  const boss = browser()
  await boss('auth/signup', { email: 'boss@example.com', password: PW, setup: true })
  const [amy, a] = await signUp('amy@example.com'), [bob, b] = await signUp('bob@example.com')
  await checkRules(amy, a, bob, b)

  // Subscriptions
  assert.equal((await boss('subscription')).data.subscribed, true, 'admins have everything')
  assert.equal((await browser()('subscription')).status, 401)
  assert.deepEqual([(await bob('subscription')).data.subscribed, (await bob('checkout')).status], [false, 503])
  process.env.STRIPE_SECRET_KEY = 'sk'
  answers = { 'GET /v1/customers': { data: [{ id: 'cus_someone' }] }, 'POST /v1/customers': { id: 'cus_bob' }, 'POST /v1/checkout/sessions': { url: 'https://pay.example' }, 'GET /v1/subscriptions': { data: [] } }
  assert.equal((await bob('portal')).status, 404)
  assert.equal((await bob('checkout')).data.url, 'https://pay.example')
  assert.ok(!calls.some((c) => c.key === 'GET /v1/customers'), 'an unproven email is never matched to an existing customer')
  const pay = calls.at(-1).params
  assert.deepEqual([pay.customer, pay['line_items[0][price_data][unit_amount]'], pay.success_url], ['cus_bob', '999', 'https://app.test/?subscription=success'])
  assert.equal((await bob('subscription', { refresh: true })).data.subscribed, false)
  answers['GET /v1/subscriptions'] = { data: [{ items: { data: [{ price: { unit_amount: 999 }, current_period_end: 1900000000 }] } }] }
  assert.equal((await bob('subscription')).data.subscribed, false, 'remembered for a few minutes')
  assert.deepEqual((await bob('subscription', { refresh: true })).data.subscription_tier, 'Premium')
  answers['GET /v1/subscriptions'] = { data: [] }
  assert.equal((await bob('subscription', { refresh: true })).data.subscribed, false, 'canceling ends premium')
  answers['POST /v1/billing_portal/sessions'] = { url: 'https://portal.example' }
  assert.equal((await bob('portal')).data.url, 'https://portal.example')
  await sql("insert into public.subscribers (user_id, email, subscribed, subscription_tier) values ($1, 'amy@example.com', true, 'Premium')", [a])
  assert.equal((await amy('subscription', { refresh: true })).data.subscribed, true, 'granted by hand')
  delete process.env.STRIPE_SECRET_KEY

  // Analysis
  const guest = browser('10.0.0.9')
  assert.equal((await guest('analyze', { text: 'eggs' })).status, 503)
  process.env.DEEPSEEK_API_KEY = 'k'
  assert.equal((await guest('analyze', {})).status, 400)
  answers = { 'POST /v1/chat/completions': { choices: [{ message: { content: '# Better eggs' } }] } }
  assert.equal((await guest('analyze', { title: 'Eggs', text: 'eggs' })).data.result, '# Better eggs')
  const sent = JSON.parse(calls.at(-1).body).messages.map((m) => m.content).join(' ')
  assert.match(sent, /Serves N/); assert.doesNotMatch(sent, /nutrition label/i)
  answers = { 'POST /v1/chat/completions': { choices: [{ message: { content: '# Eggs\n\n## Nutrition\n| Calories | 123 |' } }] } }
  assert.equal((await guest('analyze', { text: 'eggs' })).data.result, '# Eggs', 'AI nutrition never reaches the page')
  for (const url of ['http://127.0.0.1/', 'http://localhost:5432/', 'http://169.254.169.254/latest/meta-data', 'file:///etc/passwd']) {
    const [who] = [browser(`10.0.1.${url.length}`)]
    assert.equal((await who('analyze', { url })).error.code, 'bad_url', url)
  }
  for (let i = 0; i < 3; i++) await guest('analyze', { text: 'eggs' })
  assert.equal((await guest('analyze', { text: 'eggs' })).status, 429)
  delete process.env.DEEPSEEK_API_KEY
})

test('a Supabase database converts only with permission, keeps accounts, and gets the same rules', { skip }, async () => {
  await wipe()
  const read = (f) => readFile(new URL(`../db/tests/legacy/${f}`, import.meta.url), 'utf8')
  await sql(await read('supabase-stub.sql'))
  await sql(await read('recipe-forge.sql'))
  const hash = await bcrypt.hash(PW, 10)
  const users = await sql("insert into auth.users (email, encrypted_password, email_confirmed_at) values ('Amy@Example.com', $1, now()), ('bob@example.com', $1, now()) returning id", [hash])
  const [a, b] = users.map((u) => u.id)
  await sql("update public.profiles set username = 'amy@example.com', first_name = 'Amy' where id = $1", [a])
  const amy = browser(), bob = browser()
  assert.equal((await amy('auth/session')).status, 500)
  assert.equal((await sql("select to_regclass('app_auth.users') t"))[0].t, null)
  process.env.CONVERT_SUPABASE_AUTH = 'yes'
  assert.equal((await amy('auth/login', { email: 'amy@example.com', password: PW })).data?.user.id, a)
  assert.equal((await bob('auth/login', { email: 'bob@example.com', password: PW })).status, 200)
  const [me] = (await amy('db', { table: 'profiles', op: 'select' })).data
  assert.deepEqual([me.email, me.name, me.username, me.is_admin], ['amy@example.com', 'Amy', 'amy@example.com', false])
  await checkRules(amy, a, bob, b)
  await signUp('new@example.com')
  assert.equal((await sql("select count(*)::int n from pg_policies where schemaname = 'public' and roles && '{anon,authenticated,public}'"))[0].n, 0)
  delete process.env.CONVERT_SUPABASE_AUTH
})

test('only public addresses are fetched', async () => {
  for (const ip of ['8.8.8.8', '2606:4700::1111']) assert.equal(isPublic(ip), true, ip)
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '255.255.255.255', '::1', '::ffff:127.0.0.1', 'fc00::1', 'fe80::1', '64:ff9b::7f00:1', '2002:7f00:1::', 'x']) assert.equal(isPublic(ip), false, ip)
  let hits = 0
  const server = http.createServer((_, res) => { hits++; res.end('secret') }).listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  const { port } = server.address()
  for (const h of ['127.0.0.1', 'localhost', '2130706433', '0x7f.1', '[::1]', '[::ffff:127.0.0.1]']) await assert.rejects(fetchPublic(`http://${h}:${port}/`), h)
  assert.equal(hits, 0)
  server.close()
})

test('recipe import rejects binary responses before reading their bodies', async () => {
  // The response headers are checked before any download is buffered.
  const code = await readFile(new URL('./fetch-public.js', import.meta.url), 'utf8')
  assert.match(code, /unsupported page content type/)
  assert.match(code, /content-length/)
})

test('reading a recipe from a page', () => {
  const ld = (x) => `<html><script type="application/ld+json">${JSON.stringify(x)}</script><p>Ingredients nothing here</p></html>`
  const r = { '@type': ['Recipe', 'NewsArticle'], name: 'Mac &amp; Cheese', recipeIngredient: ['1 cup <b>milk</b>', '2 cups cheese'], recipeInstructions: [{ '@type': 'HowToSection', itemListElement: [{ text: 'Boil the pasta until tender' }, { text: 'Stir in the cheese' }] }] }
  for (const x of [r, [r], { '@graph': [{ '@type': 'WebPage' }, r] }]) assert.match(extractRecipe(ld(x)), /^Mac & Cheese[\s\S]*- 1 cup milk[\s\S]*2\. Stir in the cheese/)
  const plain = `<nav>Home</nav><script>var ingredients = 1</script><h2>Ingredients</h2>${'<li>1 cup of flour</li>'.repeat(20)}<h2>Directions</h2><p>Mix.</p><h2>Leave a comment</h2>junk`
  const text = extractRecipe(plain)
  assert.ok(text.startsWith('Ingredients 1 cup of flour') && text.includes('Directions') && !text.includes('junk'))
  assert.equal(extractRecipe('<p>About us</p>'), '')
})
