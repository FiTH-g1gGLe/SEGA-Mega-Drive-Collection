export interface SSEnv {
  SS_DEVID: string
  SS_DEVPASSWORD: string
  SS_USER: string
  SS_PASSWORD: string
}

const BASE = 'https://api.screenscraper.fr/api2/'
const SOFT = 'MDPALArchive'
const MEGADRIVE = '1'

export function ssUrl(env: SSEnv, endpoint: string, params: Record<string, string>) {
  const u = new URL(BASE + endpoint)
  u.search = new URLSearchParams({
    devid: env.SS_DEVID, devpassword: env.SS_DEVPASSWORD, softname: SOFT, output: 'json',
    ssid: env.SS_USER, sspassword: env.SS_PASSWORD, ...params,
  }).toString()
  return u
}

type Txt = { text: string; langue?: string; region?: string }
type Media = { type: string; region?: string; format?: string; url: string }
export type SSGame = {
  id: string
  noms?: Txt[]
  synopsis?: Txt[]
  joueurs?: { text: string }
  editeur?: { text: string }
  developpeur?: { text: string }
  dates?: Txt[]
  genres?: { noms: Txt[] }[]
  medias?: Media[]
}

const REGION_ORDER = ['eu', 'uk', 'fr', 'de', 'wor', 'ss', 'us', 'jp']
const rank = (r?: string) => { const i = REGION_ORDER.indexOf(r ?? ''); return i < 0 ? 99 : i }

/** Best media of a type, preferring European versions. Returns the type+region we'd request later. */
export function pickMedia(g: SSGame, type: string) {
  const m = (g.medias ?? []).filter((x) => x.type === type).sort((a, b) => rank(a.region) - rank(b.region))[0]
  return m ? { type: m.type, region: m.region ?? '', format: m.format ?? 'png' } : null
}

export const MEDIA_TYPES = ['box-2D', 'box-2D-back', 'support-2D', 'sstitle', 'ss', 'box-3D', 'manuel'] as const

export function summarise(g: SSGame) {
  const en = (arr?: Txt[]) => arr?.find((x) => x.langue === 'en')?.text ?? arr?.[0]?.text ?? null
  const date = g.dates?.sort((a, b) => rank(a.region) - rank(b.region))[0]?.text ?? null
  const media: Record<string, unknown> = {}
  for (const t of MEDIA_TYPES) { const m = pickMedia(g, t); if (m) media[t] = m }
  return {
    ss_id: g.id,
    description: en(g.synopsis),
    players: g.joueurs?.text ?? null,
    publisher: g.editeur?.text ?? null,
    developer: g.developpeur?.text ?? null,
    release: date,
    genre: en(g.genres?.[0]?.noms),
    media_json: JSON.stringify(media),
  }
}

async function getJson(u: URL) {
  const res = await fetch(u, { headers: { 'user-agent': 'MDPALArchive/1.0' } })
  const text = await res.text()
  if (!res.ok) return { ok: false as const, status: res.status, text }
  try { return { ok: true as const, data: JSON.parse(text) } } catch { return { ok: false as const, status: res.status, text } }
}

/** Find a game: first by its No-Intro ROM name, then by a title search. */
export async function findGame(env: SSEnv, title: string, nointro: string | null, aliases?: string[]): Promise<{ game: SSGame | null; error?: string }> {
  if (nointro) {
    const r = await getJson(ssUrl(env, 'jeuInfos.php', { systemeid: MEGADRIVE, romtype: 'rom', romnom: nointro + '.md' }))
    if (r.ok && r.data?.response?.jeu) return { game: r.data.response.jeu }
    if (!r.ok && r.status !== 404 && r.status !== 400) return { game: null, error: `${r.status} ${r.text.slice(0, 80)}` }
  }
  // Search by our title first, then by any known ScreenScraper names for games whose PAL title differs.
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '')
  const names = [title, ...(aliases ?? [])]
  let fallback: SSGame | null = null
  for (const name of names) {
    const s = await getJson(ssUrl(env, 'jeuRecherche.php', { systemeid: MEGADRIVE, recherche: name }))
    if (!s.ok) { if (s.status === 404) continue; return { game: null, error: `${s.status} ${s.text.slice(0, 80)}` } }
    const list: SSGame[] = (s.data?.response?.jeux ?? []).filter((j: SSGame) => j.id)
    const exact = list.find((j) => j.noms?.some((n) => names.some((w) => norm(n.text) === norm(w))))
    if (exact) return { game: exact }
    fallback ??= list[0] ?? null
  }
  return { game: fallback }
}

/** URL for downloading one media file of a game (credentials added server-side). */
export function mediaUrl(env: SSEnv, ssId: string, type: string, region: string, maxwidth = 800) {
  return ssUrl(env, 'mediaJeu.php', { systemeid: MEGADRIVE, jeuid: ssId, media: region ? `${type}(${region})` : type, maxwidth: String(maxwidth), outputformat: type.startsWith('ss') ? 'png' : 'jpg' })
}

/** Other names ScreenScraper knows these games by (PAL titles often differ). */
export const SS_ALIASES: Record<string, string[]> = {
  'champions-world-class-soccer-endorsed-by-ryan-giggs': ['Champions World Class Soccer'],
  'chakan-the-forever-man': ['Chakan', 'Chakan : The Forever Man'],
  'disney-collection-quackshot-and-castle-of-illusion': ['Disney Collection', 'Castle of Illusion / Quackshot', 'Classic Collection Disney'],
  'double-hits': ['Double Hits : Micro Machines / Psycho Pinball', 'Double Hits: Micro Machines / Psycho Pinball', 'Double Hits - Micro Machines 'double-hits': ['Double Hits', 'Double Hit'], Psycho Pinball', 'Micro Machines / Psycho Pinball'],
  'ghouls-n-ghosts': ["Ghouls'n Ghosts", "Ghouls 'n Ghosts", 'Ghouls N Ghosts', 'Dai Makaimura'],
  'james-pond-3-operation-starfish': ['James Pond 3', 'James Pond 3 : Operation Starfi5h', 'Operation Starfish'],
  'lotus-ii-r-e-c-s': ['Lotus II', 'Lotus II : RECS', 'Lotus 2', 'Lotus II R.E.C.S.'],
  'sensible-soccer-european-champions': ['Sensible Soccer', 'Sensible Soccer : European Champions'],
  'the-duel-test-drive-ii': ['The Duel : Test Drive II', 'Test Drive II : The Duel', 'Test Drive II', 'The Duel'],
  'the-smurfs-travel-the-world': ['The Smurfs Travel the World', 'Smurfs Travel the World', 'Les Schtroumpfs Autour du Monde', 'The Smurfs 2'],
  'winter-olympics-lillehammer-94': ['Winter Olympics', 'Winter Olympic Games', "Winter Olympics : Lillehammer '94"],
}
