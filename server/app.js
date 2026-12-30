// The app's whole API: the starter's accounts and data access (server/api.js) plus recipe
// analysis and subscriptions. api/index.js (Vercel), server/index.js (Node) and Vite all use it.
import config from '../server.config.js'
import { analyze } from './analyze.js'
import { createApi } from './api.js'
import { checkout, portal, subscription } from './billing.js'
import { ApiError } from './error.js'

// [handler, needs an account]
const extra = {
  analyze: [analyze, false],
  subscription: [subscription, true],
  checkout: [checkout, true],
  portal: [portal, true],
}
const routeOf = (request) => {
  const url = new URL(request.url)
  return (url.searchParams.get('__route') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/\/+$/, '')
}

export function createApp() {
  const base = createApi(config)
  return async function handle(request, info = {}) {
    const route = routeOf(request)
    if (!Object.hasOwn(extra, route)) return base(request, info)

    // The starter checks method, origin and cookie, and says who is asking.
    const session = await base(new Request(new URL('/api/auth/session', request.url), { method: request.method, headers: request.headers, ...(request.method === 'POST' && { body: '{}' }) }), info)
    if (!session.ok) return session
    const send = (status, data) => new Response(JSON.stringify(data), { status, headers: session.headers })
    try {
      const { user } = (await session.json()).data
      const [run, signedIn] = extra[route]
      if (signedIn && !user) throw new ApiError(401, 'signed_out', 'Sign in again.')
      const text = await request.text()
      if (text.length > 250_000) throw new ApiError(413, 'too_big', 'That is too much text. Paste just the recipe.')
      let body
      try { body = JSON.parse(text || '{}') } catch { throw new ApiError(400, 'bad_json', 'Bad JSON.') }
      return send(200, { data: await run({ user, body: body ?? {}, ip: info.ip ?? 'unknown', origin: new URL(request.url).origin }) })
    } catch (e) {
      if (e instanceof ApiError) return send(e.status, { error: { code: e.code, message: e.message } })
      console.error(`api ${route} failed:`, e.message)
      return send(500, { error: { code: 'server', message: 'Something went wrong on the server.' } })
    }
  }
}
