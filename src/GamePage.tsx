import { useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, Building2, Calendar, ChevronLeft, ChevronRight, CodeXml, Disc3, Gamepad2, Image, Info, Package, PoundSterling, Tag, Trash2, Users, X } from 'lucide-react'
import { type Game, type GameDetail, USD_TO_GBP, coverUrl, gbp, owned, status, value } from './data'

type Props = {
  game: Game; prev: Game | null; next: Game | null; admin: boolean
  onBack: () => void; onGo: (k: string) => void
  onToggle: (k: string, f: 'cart' | 'box' | 'manual') => void; onRemove: (k: string) => void
}

const PARTS = [
  { k: 'cart', label: 'Cartridge', Icon: Disc3 },
  { k: 'box', label: 'Box', Icon: Package },
  { k: 'manual', label: 'Manual', Icon: BookOpen },
] as const

/** "1992-12-18" -> "18 Dec 1992"; "1992" stays "1992". */
function niceDate(r?: string | null): string | null {
  if (!r) return null
  const m = r.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/)
  if (!m) return r
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return [m[3] ? String(+m[3]) : '', m[2] ? months[+m[2] - 1] : '', m[1]].filter(Boolean).join(' ')
}

export default function GamePage({ game, prev, next, admin, onBack, onGo, onToggle, onRemove }: Props) {
  const [d, setD] = useState<GameDetail | null>(null)
  const [shot, setShot] = useState<string>('front')
  const [big, setBig] = useState<string | null>(null)

  useEffect(() => {
    setD(null); setShot('front'); scrollTo({ top: 0 })
    fetch(`/api/games/${game.key}`).then((r) => r.json()).then((x) => setD(x as GameDetail)).catch(() => {})
  }, [game.key])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === 'Escape') big ? setBig(null) : onBack()
      if (e.key === 'ArrowLeft' && prev && !big) onGo(prev.key)
      if (e.key === 'ArrowRight' && next && !big) onGo(next.key)
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [big, prev, next])

  const st = status(game), o = owned(game)
  const media: Record<string, unknown> = d?.media ?? {}
  const views = [
    { id: 'front', label: 'Front', src: coverUrl(game) },
    ...(media['box-2D-back'] ? [{ id: 'back', label: 'Back', src: `/api/media/${game.key}/box-2D-back` }] : []),
    ...(media['support-2D'] ? [{ id: 'cart', label: 'Cartridge', src: `/api/media/${game.key}/support-2D` }] : []),
  ]
  const current = views.find((v) => v.id === shot) ?? views[0]
  const screens = (['sstitle', 'ss'] as const).filter((t) => media[t])
  const facts: { Icon: typeof Calendar; label: string; value?: string | null }[] = [
    { Icon: Calendar, label: 'Released', value: niceDate(d?.release) ?? game.year },
    { Icon: Building2, label: 'Publisher', value: d?.ss_publisher ?? game.publisher },
    { Icon: CodeXml, label: 'Developer', value: d?.ss_developer ?? d?.developer },
    { Icon: Users, label: 'Players', value: (d?.ss_players ?? game.players) ? `${d?.ss_players ?? game.players} player${(d?.ss_players ?? game.players) === '1' ? '' : 's'}` : null },
    { Icon: Tag, label: 'Genre', value: d?.genre ?? game.genre },
  ]
  const prices = [
    { label: 'Loose cart', usd: game.loose, code: 'loose' },
    { label: 'Boxed', usd: game.item_box, code: 'boxed' },
    { label: 'Complete (CIB)', usd: game.cib, code: 'cib' },
  ]

  return (
    <article className="relative">
      {/* blurred cover backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-5 h-[420px] overflow-hidden">
        <img src={coverUrl(game)} alt="" className={`h-full w-full scale-110 object-cover opacity-25 blur-3xl ${o ? '' : 'grayscale'}`} />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-bg" />
      </div>

      <div className="relative">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface/80 px-4 text-sm hover:bg-surface-high">
            <ArrowLeft size={16} /> Back to collection</button>
          <div className="ml-auto flex gap-2">
            <button disabled={!prev} onClick={() => prev && onGo(prev.key)} aria-label={prev ? `Previous: ${prev.title}` : 'No previous game'}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-surface/80 px-3 text-sm disabled:opacity-40"><ChevronLeft size={16} /><span className="hidden max-w-[160px] truncate sm:inline">{prev?.title}</span></button>
            <button disabled={!next} onClick={() => next && onGo(next.key)} aria-label={next ? `Next: ${next.title}` : 'No next game'}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-surface/80 px-3 text-sm disabled:opacity-40"><span className="hidden max-w-[160px] truncate sm:inline">{next?.title}</span><ChevronRight size={16} /></button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
          {/* gallery */}
          <div className="mx-auto w-full max-w-[260px] sm:max-w-[340px] lg:max-w-none">
            <button onClick={() => setBig(current.src)} className="block w-full overflow-hidden rounded-xl bg-surface-high shadow-2xl shadow-black/50" aria-label={`View ${current.label} larger`}>
              <img src={current.src} alt={`${game.title} — ${current.label}`}
                className={`w-full ${current.id === 'front' ? 'aspect-[785/1079] object-cover' : 'aspect-[785/1079] object-contain p-3'} ${o || current.id !== 'front' ? '' : 'grayscale'}`} />
            </button>
            {views.length > 1 && (
              <div className="mt-3 flex gap-2.5">
                {views.map((v) => (
                  <button key={v.id} onClick={() => setShot(v.id)} aria-pressed={shot === v.id}
                    className={`flex-1 overflow-hidden rounded-lg border-2 bg-surface-high ${shot === v.id ? 'border-cobalt' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                    <img src={v.src} alt="" className="aspect-[4/3] w-full object-cover" />
                    <span className="block py-1 text-center text-xs text-muted">{v.label}</span>
                  </button>))}
              </div>)}
          </div>

          {/* details */}
          <div className="flex min-w-0 flex-col gap-6">
            <div>
              <p className="flex items-center gap-2 text-sm text-muted"><Gamepad2 size={16} className="text-cobalt" /> PAL Mega Drive</p>
              <h1 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">{game.title}</h1>
              <div className="mt-3 flex flex-wrap gap-2">
                {[game.year, game.genre, game.players && `${game.players} player${game.players === '1' ? '' : 's'}`].filter(Boolean).map((t) => (
                  <span key={t as string} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-[#C4C6CF]">{t}</span>))}
              </div>
            </div>

            <div className={`flex flex-wrap items-center gap-4 rounded-xl border p-5 ${o ? 'border-cobalt/60 bg-[#0F1A30]' : 'border-line bg-surface'}`}>
              <div className={`flex h-12 w-12 items-center justify-center rounded-full ${o ? 'bg-cobalt' : 'bg-surface-high'}`}>
                {o ? <Gamepad2 size={24} /> : <X size={22} className="text-muted" />}
              </div>
              <div className="flex-1">
                <p className="text-xs uppercase tracking-wider text-muted">Your copy</p>
                <p className="text-xl font-semibold">{o ? st.word : 'Not in the collection yet'}</p>
              </div>
              {o && <div className="text-right"><p className="text-xs uppercase tracking-wider text-muted">Worth about</p><p className="font-mono text-3xl">{gbp(value(game))}</p></div>}
            </div>

            <div>
              <p className="mb-2.5 text-sm text-muted">What's on the shelf</p>
              <div className="grid grid-cols-3 gap-2.5">
                {PARTS.map(({ k, label, Icon }) => {
                  const on = !!game[k]
                  return (
                    <button key={k} disabled={!admin} onClick={() => onToggle(game.key, k)} aria-pressed={on}
                      className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-4 text-sm transition ${on ? 'border-cobalt bg-[#0F1A30] text-ink' : 'border-line bg-surface text-muted'} ${admin ? 'hover:border-cobalt cursor-pointer' : 'cursor-default'}`}>
                      <Icon size={26} className={on ? 'text-[#7FA8F5]' : ''} />
                      {label}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${on ? 'bg-cobalt text-white' : 'bg-surface-high'}`}>{on ? 'Have it' : 'Missing'}</span>
                    </button>)
                })}
              </div>
              {!admin && <p className="mt-2 text-xs text-muted">Only the owner can change these.</p>}
            </div>

            {d?.description && (
              <section>
                <h2 className="mb-2 flex items-center gap-2 font-display text-xl"><Info size={18} className="text-cobalt" /> About the game</h2>
                <p className="whitespace-pre-line leading-relaxed text-[#C4C6CF]">{d.description}</p>
              </section>)}
            {!d && <p className="text-muted">Loading details…</p>}

            <section className="grid grid-cols-2 gap-2 sm:gap-2.5">
              {facts.filter((f) => f.value).map(({ Icon, label, value: v }) => (
                <div key={label} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface p-2.5 sm:gap-3 sm:p-3.5">
                  <span className="hidden h-10 w-10 shrink-0 sm:flex items-center justify-center rounded-lg bg-surface-high"><Icon size={18} className="text-[#7FA8F5]" /></span>
                  <div className="min-w-0"><p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted"><Icon size={12} className="text-[#7FA8F5] sm:hidden" />{label}</p><p className="truncate text-[15px] sm:text-base">{v}</p></div>
                </div>))}
            </section>

            <section>
              <h2 className="mb-2.5 flex items-center gap-2 font-display text-xl"><PoundSterling size={18} className="text-[#FFC24D]" /> What it's worth</h2>
              <div className="overflow-hidden rounded-xl border border-line">
                {prices.map((p) => (
                  <div key={p.code} className={`flex items-center justify-between border-b border-line px-4 py-3 last:border-0 ${st.code === p.code ? 'bg-[#0F1A30]' : 'bg-surface'}`}>
                    <span className="flex items-center gap-2">{p.label}{st.code === p.code && <span className="rounded-full bg-cobalt px-2 py-0.5 text-[11px] text-white">yours</span>}</span>
                    <span className="font-mono">{p.usd == null ? '—' : gbp(p.usd * USD_TO_GBP)}</span>
                  </div>))}
              </div>
              <p className="mt-1.5 text-xs text-muted">PriceCharting, December 2026, converted to £.</p>
            </section>
          </div>
        </div>

        {screens.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl"><Image size={18} className="text-cobalt" /> Screens</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {screens.map((t) => (
                <button key={t} onClick={() => setBig(`/api/media/${game.key}/${t}`)} className="overflow-hidden rounded-xl border border-line bg-surface-high" aria-label={`View ${t === 'sstitle' ? 'title screen' : 'screenshot'} larger`}>
                  <img loading="lazy" src={`/api/media/${game.key}/${t}`} alt={t === 'sstitle' ? 'Title screen' : 'In-game screenshot'} className="aspect-[4/3] w-full object-cover [image-rendering:pixelated]" />
                </button>))}
            </div>
          </section>)}

        {admin && (
          <button onClick={() => onRemove(game.key)} className="mt-10 inline-flex items-center gap-2 text-sm text-[#FFB4B0] hover:underline"><Trash2 size={15} /> Remove this game from the list</button>)}
      </div>

      {big && (
        <div role="dialog" aria-label="Image" onClick={() => setBig(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <img src={big} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
        </div>)}
    </article>
  )
}
