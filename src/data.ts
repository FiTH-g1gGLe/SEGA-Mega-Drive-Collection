export const USD_TO_GBP = 0.75 // fixed at the time of the PriceCharting snapshot (Dec 2026)

export type Game = {
  key: string
  title: string
  year: string | null
  publisher: string | null
  genre: string | null
  players: string | null
  loose: number | null
  cib: number | null
  item_box: number | null
  cover: string | null
  pc_img: string | null
  ss_id: string | null
  media: string[]
  cart: number
  box: number
  manual: number
}

export type GameDetail = Game & {
  description: string | null
  release: string | null
  developer: string | null
  ss_developer: string | null
  ss_publisher: string | null
  ss_players: string | null
  media: Record<string, { region: string }>
}

export type Status = { code: 'cib' | 'boxed' | 'loose' | 'part' | 'none'; badge: string; word: string; tone: string }

export const owned = (g: Game) => !!(g.cart || g.box || g.manual)

export function status(g: Game): Status {
  if (g.cart && g.box && g.manual) return { code: 'cib', badge: 'CIB', word: 'Complete', tone: 'bg-[#064E3B] text-[#A7F3D0]' }
  if (g.cart && g.box) return { code: 'boxed', badge: 'Boxed', word: 'Boxed, no manual', tone: 'bg-[#451A03] text-[#FDE68A]' }
  if (g.cart) return { code: 'loose', badge: 'Loose', word: 'Loose cart', tone: 'bg-[#222938] text-[#C4C6CF]' }
  if (g.box || g.manual) return { code: 'part', badge: 'Part', word: 'Box or manual only', tone: 'bg-[#222938] text-[#C4C6CF]' }
  return { code: 'none', badge: '', word: 'Not owned', tone: '' }
}

/** Value of the copy you own, in £ (null if not owned or no price). */
export function value(g: Game): number | null {
  const s = status(g).code
  const usd = s === 'cib' ? g.cib : s === 'boxed' ? g.item_box : s === 'loose' ? g.loose : null
  return usd == null ? null : usd * USD_TO_GBP
}

export const gbp = (n: number | null | undefined) =>
  n == null ? '£—' : '£' + (n >= 100 ? Math.round(n).toLocaleString('en-GB') : n.toFixed(2))

export function coverUrl(g: Pick<Game, 'cover' | 'key' | 'media' | 'pc_img'>) {
  if (g.cover) return `/covers/${g.cover}.webp`
  if (g.media?.includes('box-2D')) return `/api/media/${g.key}/box-2D`
  // PriceCharting's photo of the PAL box, then a plain placeholder — never a US/Genesis scan
  return g.pc_img ? g.pc_img.replace('/60.jpg', '/1600.jpg') : '/covers/_none.svg'
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
