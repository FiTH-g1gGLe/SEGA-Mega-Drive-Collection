import gamesData from '../data/games.json'
import { SS_ALIASES, findGame, mediaUrl, summarise, ssUrl, type SSEnv } from './screenscraper'
import { genre, players } from './normalise'
import { checkPassword, isAdmin, loginCookie, logoutCookie } from './auth'

interface Env extends SSEnv {
  ASSETS: Fetcher
  DB: D1Database
  MEDIA?: R2Bucket
  ADMIN_PASSWORD?: string
}

type SeedGame = (typeof gamesData)[number]

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...extra } })

const BATCH = 15 // games per run (info only: 1-2 lookups each; images are fetched the first time someone views them)
const PREFETCH = ['box-2D', 'box-2D-back', 'support-2D', 'sstitle', 'ss'] as const

/** Download a game's images once and keep them in R2. */

// Only European/PAL scans of boxes, carts and manuals. ScreenScraper falls back to US (Genesis)
// or "ss"/world scans when it has no PAL one; those are dropped so the site never shows them.
const PAL_REGIONS = new Set(['eu', 'uk', 'fr', 'de', 'sp', 'it', 'nl', 'se', 'dk', 'fi', 'no', 'pt', 'gr', 'au', 'nz'])
const PACKAGING = new Set(['box-2D', 'box-2D-back', 'box-3D', 'support-2D', 'manuel'])
// from: the ScreenScraper region to download from, when region was relabelled by hand
// (e.g. a UK release sold in the same box as the US one).
type MediaInfo = { type: string; region: string; format?: string; url?: string; from?: string }
function palMedia(json: string | null | undefined): Record<string, MediaInfo> {
  const all = json ? JSON.parse(json) as Record<string, MediaInfo> : {}
  return Object.fromEntries(Object.entries(all).filter(([t, v]) => !PACKAGING.has(t) || PAL_REGIONS.has(v.region)))
}

async function storeMedia(env: Env, key: string, ssId: string, media: Record<string, { region: string }>, hasOwnCover: boolean) {
  if (!env.MEDIA) return
  for (const type of PREFETCH) {
    if (type === 'box-2D' && hasOwnCover) continue
    const info = media[type]
    if (!info) continue
    const r2key = `${key}/${type}`
    if (await env.MEDIA.head(r2key)) continue
    const res = await fetch(mediaUrl(env, ssId, type, info.region))
    const ct = res.headers.get('content-type') ?? ''
    if (!res.ok || !ct.startsWith('image')) continue
    await env.MEDIA.put(r2key, await res.arrayBuffer(), { httpMetadata: { contentType: ct } })
  }
}

async function seedIfEmpty(env: Env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM games').first<{ n: number }>()
  if ((row?.n ?? 0) > 0) return 0
  const cols = ['key', 'title', 'pc_id', 'pc_slug', 'loose', 'cib', 'new', 'item_box', 'genre', 'year', 'players', 'publisher', 'developer', 'cover', 'pc_img', 'nointro', 'hidden'] as const
  const stmt = env.DB.prepare(`INSERT OR IGNORE INTO games (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
  const rows = (gamesData as SeedGame[]).map((g) => stmt.bind(...cols.map((c) => (g as any)[c] ?? null)))
  for (let i = 0; i < rows.length; i += 100) await env.DB.batch(rows.slice(i, i + 100))
  return rows.length
}

/** Fetch ScreenScraper info for the next few games that don't have it yet. */
async function fetchBatch(env: Env, limit = BATCH) {
  const todo = await env.DB.prepare(
    `SELECT g.key, g.title, g.nointro, g.cover FROM games g LEFT JOIN game_meta m ON m.game_key = g.key
     WHERE m.game_key IS NULL OR (m.status = 'error' AND m.tries < 3) OR (m.status = 'notfound' AND m.tries < 2) ORDER BY g.title LIMIT ?`,
  ).bind(limit).all<{ key: string; title: string; nointro: string | null; cover: string | null }>()
  const done: string[] = []
  for (const g of todo.results) {
    const { game, error } = await findGame(env, g.title, g.nointro, SS_ALIASES[g.key])
    if (game) {
      const s = summarise(game)
      await env.DB.prepare(
        `INSERT INTO game_meta (game_key, ss_id, description, players, publisher, developer, release, genre, media_json, status, tries)
         VALUES (?,?,?,?,?,?,?,?,?,'ok',1)
         ON CONFLICT(game_key) DO UPDATE SET ss_id=excluded.ss_id, description=excluded.description, players=excluded.players,
           publisher=excluded.publisher, developer=excluded.developer, release=excluded.release, genre=excluded.genre,
           media_json=excluded.media_json, status='ok', tries=game_meta.tries+1, fetched_at=datetime('now')`,
      ).bind(g.key, s.ss_id, s.description, s.players, s.publisher, s.developer, s.release, s.genre, s.media_json).run()
      done.push(g.key)
    } else {
      const status = error ? 'error' : 'notfound'
      await env.DB.prepare(
        `INSERT INTO game_meta (game_key, status, tries, description) VALUES (?,?,1,?)
         ON CONFLICT(game_key) DO UPDATE SET status=excluded.status, tries=game_meta.tries+1, description=excluded.description, fetched_at=datetime('now')`,
      ).bind(g.key, status, error ?? null).run()
      if (error?.startsWith('429') || error?.startsWith('430') || error?.startsWith('431')) break // quota / rate limit: stop for now
    }
  }
  return { processed: todo.results.length, found: done.length }
}

async function listGames(env: Env) {
  const r = await env.DB.prepare(
    `SELECT g.key, g.title, g.year, COALESCE(g.publisher, m.publisher) AS publisher, m.genre AS ss_genre, g.genre AS lr_genre,
            m.players AS ss_players, g.players AS lr_players, g.loose, g.cib, g.item_box, g.cover, g.pc_img,
            m.ss_id, m.media_json, COALESCE(c.cart,0) AS cart, COALESCE(c.box,0) AS box, COALESCE(c.manual,0) AS manual
     FROM games g LEFT JOIN game_meta m ON m.game_key = g.key LEFT JOIN collection c ON c.game_key = g.key
     WHERE g.hidden = 0 ORDER BY g.title COLLATE NOCASE`,
  ).all()
  return r.results.map((g: any) => {
    const media = Object.keys(palMedia(g.media_json))
    const out = { ...g, media, genre: genre(g.ss_genre, g.lr_genre), players: players(g.ss_players, g.lr_players) }
    delete out.media_json; delete out.ss_genre; delete out.lr_genre; delete out.ss_players; delete out.lr_players
    return out
  })
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname

    if (path === '/api/health') {
      const n = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM games) AS games, (SELECT COUNT(*) FROM collection WHERE cart+box+manual>0) AS owned,
        (SELECT COUNT(*) FROM game_meta WHERE status='ok') AS info_ok, (SELECT COUNT(*) FROM game_meta WHERE status='notfound') AS info_notfound,
        (SELECT COUNT(*) FROM game_meta WHERE status='error') AS info_error`).first()
      return json({ ok: true, r2: !!env.MEDIA, ...n })
    }

    // ---- Owner sign-in ----
    if (path === '/api/me') return json({ admin: await isAdmin(request, env.ADMIN_PASSWORD), setup: !!env.ADMIN_PASSWORD }, 200, { 'cache-control': 'no-store' })
    if (path === '/api/login' && request.method === 'POST') {
      if (!env.ADMIN_PASSWORD) return json({ error: 'No admin password has been set yet.' }, 503)
      const body = await request.json<{ password?: string }>().catch(() => ({ password: '' }))
      await new Promise((r) => setTimeout(r, 400)) // slow down guessing
      if (!(await checkPassword(body.password ?? '', env.ADMIN_PASSWORD))) return json({ error: 'Wrong password' }, 401)
      return json({ admin: true }, 200, { 'set-cookie': await loginCookie(env.ADMIN_PASSWORD) })
    }
    if (path === '/api/logout' && request.method === 'POST') return json({ admin: false }, 200, { 'set-cookie': logoutCookie })

    if (path.startsWith('/api/admin/')) {
      if (!(await isAdmin(request, env.ADMIN_PASSWORD))) return json({ error: 'Sign in first' }, 401)

      // Tick / untick cart, box, manual
      const col = path.match(/^\/api\/admin\/collection\/([a-z0-9-]+)$/)
      if (col && request.method === 'PUT') {
        const b = await request.json<{ cart?: boolean; box?: boolean; manual?: boolean }>()
        await env.DB.prepare(`INSERT INTO collection (game_key, cart, box, manual) VALUES (?,?,?,?)
          ON CONFLICT(game_key) DO UPDATE SET cart=excluded.cart, box=excluded.box, manual=excluded.manual, updated_at=datetime('now')`)
          .bind(col[1], b.cart ? 1 : 0, b.box ? 1 : 0, b.manual ? 1 : 0).run()
        return json({ ok: true })
      }

      // Download a full backup
      if (path === '/api/admin/backup') {
        const games = await env.DB.prepare('SELECT * FROM games').all()
        const collection = await env.DB.prepare('SELECT * FROM collection').all()
        const day = new Date().toISOString().slice(0, 10)
        return new Response(JSON.stringify({ exported: new Date().toISOString(), games: games.results, collection: collection.results }, null, 1), {
          headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="md-pal-archive-backup-${day}.json"` },
        })
      }

      // Add a game (fetches its info from ScreenScraper straight away)
      if (path === '/api/admin/games' && request.method === 'POST') {
        const b = await request.json<{ title?: string; year?: string }>()
        const title = (b.title ?? '').trim()
        if (!title) return json({ error: 'Title needed' }, 400)
        let key = title.toLowerCase().replace(/&/g, 'and').replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        if (await env.DB.prepare('SELECT 1 FROM games WHERE key = ?').bind(key).first()) key += '-' + Date.now().toString(36).slice(-4)
        await env.DB.prepare('INSERT INTO games (key, title, year) VALUES (?,?,?)').bind(key, title, b.year || null).run()
        const { game } = await findGame(env, title, null)
        if (game) {
          const s = summarise(game)
          await env.DB.prepare(`INSERT OR REPLACE INTO game_meta (game_key, ss_id, description, players, publisher, developer, release, genre, media_json, status, tries)
            VALUES (?,?,?,?,?,?,?,?,?,'ok',1)`).bind(key, s.ss_id, s.description, s.players, s.publisher, s.developer, s.release, s.genre, s.media_json).run()
          if (!b.year && s.release) await env.DB.prepare('UPDATE games SET year = ? WHERE key = ?').bind(s.release.slice(0, 4), key).run()
        }
        return json({ ok: true, key, found: !!game })
      }

      // Hide (remove) a game, or bring it back
      const hide = path.match(/^\/api\/admin\/games\/([a-z0-9-]+)$/)
      if (hide && request.method === 'DELETE') {
        await env.DB.prepare('UPDATE games SET hidden = 1 WHERE key = ?').bind(hide[1]).run()
        return json({ ok: true })
      }
      return json({ error: 'not found' }, 404)
    }

    // Runs one small batch of the ScreenScraper fetch (only touches games not fetched yet, so it's safe to call repeatedly).
    if (path === '/api/jobs/fetch') {
      await seedIfEmpty(env)
      const r = await fetchBatch(env)
      const left = await env.DB.prepare(`SELECT COUNT(*) AS n FROM games g LEFT JOIN game_meta m ON m.game_key = g.key
        WHERE m.game_key IS NULL OR (m.status = 'error' AND m.tries < 3)`).first<{ n: number }>()
      return json({ ...r, remaining: left?.n ?? 0 }, 200, { 'cache-control': 'no-store' })
    }

    if (path === '/api/games') {
      await seedIfEmpty(env)
      // Quietly look up a few games still missing ScreenScraper info whenever the site is opened.
      ctx.waitUntil(fetchBatch(env, 4).catch(() => {}))
      return json(await listGames(env), 200, { 'cache-control': 'no-store' })
    }

    const one = path.match(/^\/api\/games\/([a-z0-9-]+)$/)
    if (one) {
      const g = await env.DB.prepare(
        `SELECT g.*, m.description, m.release, m.developer AS ss_developer, m.publisher AS ss_publisher, m.players AS ss_players, m.genre AS ss_genre, m.ss_id, m.media_json
         FROM games g LEFT JOIN game_meta m ON m.game_key = g.key WHERE g.key = ?`,
      ).bind(one[1]).first<any>()
      if (!g) return json({ error: 'not found' }, 404)
      g.media = palMedia(g.media_json)
      g.genre = genre(g.ss_genre, g.genre)
      g.ss_players = players(g.ss_players, g.players)
      delete g.media_json
      return json(g)
    }

    // Images from ScreenScraper: served from R2 when stored, otherwise fetched once and cached at the edge.
    const med = path.match(/^\/api\/media\/([a-z0-9-]+)\/([A-Za-z0-9-]+)$/)
    if (med) {
      const [, key, type] = med
      const r2key = `${key}/${type}`
      const m = await env.DB.prepare('SELECT ss_id, media_json FROM game_meta WHERE game_key = ?').bind(key).first<{ ss_id: string; media_json: string }>()
      const info = palMedia(m?.media_json)[type]
      // A picture comes from ScreenScraper, or from a scan URL set by hand for games ScreenScraper doesn't have.
      if (!info || (!m?.ss_id && !info.url)) return new Response('no image', { status: 404 })
      if (env.MEDIA) {
        const obj = await env.MEDIA.get(r2key)
        if (obj) return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType ?? 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } })
      }
      const cache = (caches as unknown as { default: Cache }).default
      const hit = await cache.match(request)
      if (hit) return hit
      const res = await fetch(info.url ?? mediaUrl(env, m!.ss_id, type, info.from ?? info.region), { headers: { 'user-agent': 'MDPALArchive/1.0' } })
      if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('image')) return new Response('image unavailable', { status: 502 })
      const buf = await res.arrayBuffer()
      const ct = res.headers.get('content-type') ?? 'image/png'
      if (env.MEDIA) await env.MEDIA.put(r2key, buf, { httpMetadata: { contentType: ct } })
      const out = new Response(buf, { headers: { 'content-type': ct, 'cache-control': 'public, max-age=31536000, immutable' } })
      await cache.put(request, out.clone())
      return out
    }

    // Checks the ScreenScraper logins work, without ever returning them.
    if (path === '/api/screenscraper/check') {
      const res = await fetch(ssUrl(env, 'ssuserInfos.php', {}))
      const text = await res.text()
      try {
        const u = JSON.parse(text).response.ssuser
        return json({ ok: true, user: u.id, maxThreads: u.maxthreads, requestsToday: u.requeststoday, maxRequestsPerDay: u.maxrequestsperday })
      } catch {
        return json({ ok: false, status: res.status, message: text.slice(0, 200) }, 502)
      }
    }

    return env.ASSETS.fetch(request)
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil((async () => {
      await seedIfEmpty(env)
      await fetchBatch(env)
    })())
  },
} satisfies ExportedHandler<Env>
