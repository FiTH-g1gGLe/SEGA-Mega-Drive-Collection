import gamesData from '../data/games.json'
import { findGame, mediaUrl, summarise, ssUrl, type SSEnv } from './screenscraper'
import { genre, players } from './normalise'

interface Env extends SSEnv {
  ASSETS: Fetcher
  DB: D1Database
  MEDIA?: R2Bucket
}

type SeedGame = (typeof gamesData)[number]

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...extra } })

const BATCH = 15 // games per run (info only: 1-2 lookups each; images are fetched the first time someone views them)
const PREFETCH = ['box-2D', 'box-2D-back', 'support-2D', 'sstitle', 'ss'] as const

/** Download a game's images once and keep them in R2. */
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
  const cols = ['key', 'title', 'pc_id', 'pc_slug', 'loose', 'cib', 'new', 'item_box', 'genre', 'year', 'players', 'publisher', 'developer', 'cover', 'pc_img', 'nointro'] as const
  const stmt = env.DB.prepare(`INSERT OR IGNORE INTO games (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
  const rows = (gamesData as SeedGame[]).map((g) => stmt.bind(...cols.map((c) => (g as any)[c] ?? null)))
  for (let i = 0; i < rows.length; i += 100) await env.DB.batch(rows.slice(i, i + 100))
  return rows.length
}

/** Fetch ScreenScraper info for the next few games that don't have it yet. */
async function fetchBatch(env: Env, limit = BATCH) {
  const todo = await env.DB.prepare(
    `SELECT g.key, g.title, g.nointro, g.cover FROM games g LEFT JOIN game_meta m ON m.game_key = g.key
     WHERE m.game_key IS NULL OR (m.status = 'error' AND m.tries < 3) ORDER BY g.title LIMIT ?`,
  ).bind(limit).all<{ key: string; title: string; nointro: string | null; cover: string | null }>()
  const done: string[] = []
  for (const g of todo.results) {
    const { game, error } = await findGame(env, g.title, g.nointro)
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
    const media = g.media_json ? Object.keys(JSON.parse(g.media_json)) : []
    const out = { ...g, media, genre: genre(g.ss_genre, g.lr_genre), players: players(g.ss_players, g.lr_players) }
    delete out.media_json; delete out.ss_genre; delete out.lr_genre; delete out.ss_players; delete out.lr_players
    return out
  })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname

    if (path === '/api/health') {
      const n = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM games) AS games, (SELECT COUNT(*) FROM collection WHERE cart+box+manual>0) AS owned,
        (SELECT COUNT(*) FROM game_meta WHERE status='ok') AS info_ok, (SELECT COUNT(*) FROM game_meta WHERE status='notfound') AS info_notfound,
        (SELECT COUNT(*) FROM game_meta WHERE status='error') AS info_error`).first()
      return json({ ok: true, r2: !!env.MEDIA, ...n })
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
      return json(await listGames(env), 200, { 'cache-control': 'no-store' })
    }

    const one = path.match(/^\/api\/games\/([a-z0-9-]+)$/)
    if (one) {
      const g = await env.DB.prepare(
        `SELECT g.*, m.description, m.release, m.developer AS ss_developer, m.publisher AS ss_publisher, m.players AS ss_players, m.genre AS ss_genre, m.ss_id, m.media_json
         FROM games g LEFT JOIN game_meta m ON m.game_key = g.key WHERE g.key = ?`,
      ).bind(one[1]).first<any>()
      if (!g) return json({ error: 'not found' }, 404)
      g.media = g.media_json ? JSON.parse(g.media_json) : {}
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
      if (env.MEDIA) {
        const obj = await env.MEDIA.get(r2key)
        if (obj) return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType ?? 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } })
      }
      const cache = (caches as unknown as { default: Cache }).default
      const hit = await cache.match(request)
      if (hit) return hit
      const m = await env.DB.prepare('SELECT ss_id, media_json FROM game_meta WHERE game_key = ?').bind(key).first<{ ss_id: string; media_json: string }>()
      const info = m?.media_json ? JSON.parse(m.media_json)[type] : null
      if (!m?.ss_id || !info) return new Response('no image', { status: 404 })
      const res = await fetch(mediaUrl(env, m.ss_id, type, info.region))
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
