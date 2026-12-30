// Premium, $9.99 a month through Stripe. Each account has its own Stripe customer, so knowing
// someone's email address is never enough to use or see their subscription.
import { getPool } from './db.js'
import { ApiError } from './error.js'

const FRESH = 10 // minutes before asking Stripe again
const db = async (sql, params) => (await getPool().query(sql, params)).rows

async function stripe(method, path, params) {
  if (!process.env.STRIPE_SECRET_KEY) throw new ApiError(503, 'no_billing', 'Subscriptions aren\'t set up on this site yet.')
  const query = new URLSearchParams(params)
  const res = await fetch(`https://api.stripe.com/v1/${path}${method === 'GET' ? `?${query}` : ''}`, {
    method, headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, signal: AbortSignal.timeout(10_000), ...(method === 'POST' && { body: query }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('stripe:', res.status, data.error?.message)
    throw new ApiError(502, 'billing_failed', 'The payment service isn\'t answering. Try again in a moment.')
  }
  return data
}

const account = async (id) => (await db(`select p.is_admin, u.email_confirmed_at is not null confirmed, s.stripe_customer_id customer, s.subscribed, s.subscription_tier tier,
    s.subscription_end "end", s.updated_at > now() - make_interval(mins => ${FRESH}) fresh
  from public.profiles p join app_auth.users u on u.id = p.id left join public.subscribers s on s.user_id = p.id where p.id = $1`, [id]))[0]

async function save(user, { customer = null, subscribed = false, tier = null, end = null }) {
  await db(`insert into public.subscribers (user_id, email, stripe_customer_id, subscribed, subscription_tier, subscription_end) values ($1, $2, $3, $4, $5, $6)
    on conflict (user_id) do update set email = excluded.email, stripe_customer_id = excluded.stripe_customer_id, subscribed = excluded.subscribed,
      subscription_tier = excluded.subscription_tier, subscription_end = excluded.subscription_end, updated_at = now()`, [user.id, user.email, customer, subscribed, tier, end])
  await db('update public.profiles set is_paid = $2 where id = $1 and is_paid <> $2', [user.id, subscribed])
}

// People who paid before accounts were linked are matched by email, once, and only if they have
// proved the address is theirs.
async function findCustomer(user, a) {
  if (a.customer) return a.customer
  if (!a.confirmed) return null
  return (await stripe('GET', 'customers', { email: user.email, limit: '1' })).data[0]?.id ?? null
}

const reply = (subscribed, tier = null, end = null) => ({ subscribed, subscription_tier: tier, subscription_end: end })

// { refresh: true } skips the 10-minute memory, for "I just paid".
export async function subscription({ user, body }) {
  const a = await account(user.id)
  if (a.is_admin) return reply(true, 'Admin')
  // Granted by hand (see the README): no Stripe customer, and no end date or one still to come.
  if (a.subscribed && !a.customer && (!a.end || a.end > new Date())) return reply(true, a.tier, a.end)
  if (!process.env.STRIPE_SECRET_KEY) return reply(false)
  if (a.fresh && body.refresh !== true) return reply(Boolean(a.subscribed), a.tier, a.end)

  const customer = await findCustomer(user, a)
  const sub = customer && (await stripe('GET', 'subscriptions', { customer, status: 'active', limit: '1' })).data[0]
  const item = sub?.items?.data[0]
  const cents = item?.price?.unit_amount ?? 0
  const until = sub?.current_period_end ?? item?.current_period_end
  const now = { customer, subscribed: Boolean(sub), tier: sub ? (cents <= 999 ? 'Premium' : cents <= 1999 ? 'Pro' : 'Enterprise') : null, end: until ? new Date(until * 1000) : null }
  await save(user, now)
  return reply(now.subscribed, now.tier, now.end)
}

export async function checkout({ user, origin }) {
  const a = await account(user.id)
  let customer = await findCustomer(user, a)
  if (!customer) customer = (await stripe('POST', 'customers', { email: user.email, 'metadata[user_id]': user.id })).id
  if (customer !== a.customer) await save(user, { customer })
  const session = await stripe('POST', 'checkout/sessions', {
    mode: 'subscription',
    customer,
    client_reference_id: user.id,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': '999',
    'line_items[0][price_data][recurring][interval]': 'month',
    'line_items[0][price_data][product_data][name]': 'Premium Meal Planning Subscription',
    'line_items[0][price_data][product_data][description]': 'Access to advanced meal planning, shopping lists, and premium features',
    success_url: `${origin}/?subscription=success`,
    cancel_url: `${origin}/?subscription=cancelled`,
  })
  return { url: session.url }
}

export async function portal({ user, origin }) {
  const { customer } = await account(user.id)
  if (!customer) throw new ApiError(404, 'no_customer', 'There\'s no paid subscription on this account.')
  return { url: (await stripe('POST', 'billing_portal/sessions', { customer, return_url: `${origin}/` })).url }
}
