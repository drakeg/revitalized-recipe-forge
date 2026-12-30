// Fetches a web page someone typed the address of, without letting them reach this server's own
// network: every address is checked at the moment of connecting, redirects included.
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'

const blocked = new net.BlockList()
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) blocked.addSubnet(ip, bits, 'ipv4')
// Only ordinary public IPv6 is allowed, minus the ranges that wrap an IPv4 address.
const publicV6 = new net.BlockList()
publicV6.addSubnet('2000::', 3, 'ipv6')
for (const [ip, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16]]) blocked.addSubnet(ip, bits, 'ipv6')

export function isPublic(ip) {
  const v = net.isIP(ip)
  if (v === 4) return !blocked.check(ip, 'ipv4')
  return v === 6 && publicV6.check(ip, 'ipv6') && !blocked.check(ip, 'ipv6')
}

const lookup = (host, options, done) => dns.lookup(host, { ...options, all: true }, (err, list) => {
  if (err) return done(err)
  const ok = list.filter((a) => isPublic(a.address))
  if (!ok.length) return done(new Error('not a public address'))
  return options.all ? done(null, ok) : done(null, ok[0].address, ok[0].family)
})

const once = (url, { signal, maxBytes, headers }) => new Promise((resolve, reject) => {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (net.isIP(host) && !isPublic(host)) { reject(new Error('not a public address')); return }
  const req = (url.protocol === 'https:' ? https : http).get(url, { lookup, signal, headers, agent: false }, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.destroy(); resolve({ redirect: res.headers.location }); return }
    // Refuse non-HTML responses before buffering them. Recipe imports must never
    // turn binary or other remote content into a prompt.
    const type = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    if (type && type !== 'text/html' && type !== 'application/xhtml+xml') {
      res.destroy()
      reject(new Error('unsupported page content type'))
      return
    }
    const declaredSize = Number(res.headers['content-length'])
    if (Number.isFinite(declaredSize) && declaredSize > maxBytes) {
      res.destroy()
      reject(new Error('page too large'))
      return
    }
    let size = 0
    const chunks = []
    res.on('data', (c) => { size += c.length; if (size > maxBytes) res.destroy(new Error('page too large')); else chunks.push(c) })
    res.on('error', reject)
    res.on('end', () => resolve({ status: res.statusCode, type: String(res.headers['content-type'] || ''), text: Buffer.concat(chunks).toString('utf8') }))
  })
  req.on('error', reject)
})

export async function fetchPublic(address, { maxBytes = 3_000_000, timeout = 10_000, headers = {} } = {}) {
  const signal = AbortSignal.timeout(timeout)
  let url = new URL(address)
  for (let hop = 0; hop < 5; hop++) {
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Error('not a web address')
    const out = await once(url, { signal, maxBytes, headers })
    if (!out.redirect) return out
    url = new URL(out.redirect, url)
  }
  throw new Error('too many redirects')
}
