import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, CircleDashed, Disc3, Gamepad2, LayoutGrid, Library, List, Package, Plus, Search, SlidersHorizontal, Sparkles, Trophy } from 'lucide-react'
import Banner from './Banner'
import { type Game, coverUrl, gbp, owned, pct, status, value } from './data'

type Filter = 'all' | 'owned' | 'cib' | 'noman' | 'nobox' | 'missing'
const FILTERS: [Filter, string, (g: Game) => boolean, typeof Library][] = [
  ['all', 'All PAL', () => true, Library],
  ['owned', 'Owned', owned, Gamepad2],
  ['cib', 'Complete', (g) => status(g).code === 'cib', Trophy],
  ['noman', 'Missing manual', (g) => !!(g.cart && g.box && !g.manual), BookOpen],
  ['nobox', 'Missing box', (g) => !!(g.cart && !g.box), Package],
  ['missing', 'Missing', (g) => !owned(g), CircleDashed],
]
type Sort = 'title' | 'year' | 'value'

const select = 'min-h-11 rounded-[10px] border border-line bg-bg px-3 text-sm text-ink'

type Stats = { total: number; owned: number; cib: number; value: number }

export default function Collection({ games, onOpen, admin, onAdd, onList, stats }: { games: Game[]; onOpen: (k: string) => void; admin: boolean; onAdd: () => void; onList: (keys: string[]) => void; stats: Stats }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const [genre, setGenre] = useState('')
  const [publisher, setPublisher] = useState('')
  const [players, setPlayers] = useState('')
  const [sort, setSort] = useState<Sort>('title')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [more, setMore] = useState(false)
  const active = [genre, publisher, players].filter(Boolean).length

  const opts = (k: 'genre' | 'publisher' | 'players') =>
    [...new Set(games.map((g) => g[k]).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b))
  const genres = useMemo(() => opts('genre'), [games])
  const publishers = useMemo(() => opts('publisher'), [games])
  const playerOpts = useMemo(() => opts('players'), [games])

  const test = FILTERS.find((f) => f[0] === filter)![2]
  const shown = useMemo(() => {
    const ql = q.trim().toLowerCase()
    const list = games.filter((g) => test(g) && (!ql || g.title.toLowerCase().includes(ql) || (g.publisher ?? '').toLowerCase().includes(ql))
      && (!genre || g.genre === genre) && (!publisher || g.publisher === publisher) && (!players || g.players === players))
    if (sort === 'year') list.sort((a, b) => (a.year ?? '9999').localeCompare(b.year ?? '9999') || a.title.localeCompare(b.title))
    if (sort === 'value') list.sort((a, b) => (b.cib ?? 0) - (a.cib ?? 0))
    return list
  }, [games, filter, q, genre, publisher, players, sort])
  useEffect(() => onList(shown.map((g) => g.key)), [shown])
  // On phones, typing in the bottom search bar jumps back up to the results if you'd scrolled past them.
  const results = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = results.current
    if (!el || !q || !window.matchMedia('(max-width: 639px)').matches) return
    const top = el.getBoundingClientRect().top + window.scrollY - 70
    if (window.scrollY > top) window.scrollTo({ top })
  }, [q])

  const hero = [
    { Icon: Gamepad2, label: 'Owned', short: 'Owned', value: `${stats.owned}`, sub: `of ${stats.total} PAL games`, color: '#7FA8F5' },
    { Icon: Trophy, label: 'Complete in box', short: 'CIB', value: `${stats.cib}`, sub: `${pct(stats.cib, stats.owned)}% of what you own`, color: '#34D399' },
    { Icon: Sparkles, label: 'Collection value', short: 'Value', value: gbp(stats.value), sub: 'PriceCharting, Dec 2026', color: '#FFC24D' },
  ]
  return (
    <>
      <Banner>
        <div className="p-4 sm:p-6">
          <div className="mb-1.5 flex justify-between font-mono text-xs text-muted"><span className="flex items-center gap-1.5"><Disc3 size={14} className="text-crimson" /> {stats.owned} / {stats.total} PAL games owned</span><span>{pct(stats.owned, stats.total)}%</span></div>
          <div className="h-3 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full bg-gradient-to-r from-cobalt to-crimson" style={{ width: `${Math.max(pct(stats.owned, stats.total), stats.owned ? 1 : 0)}%` }} /></div>
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-4">
            {hero.map(({ Icon, label, short, value: v, sub, color }) => (
              <div key={label} className="flex items-center gap-3 rounded-xl border border-line bg-bg/60 p-3 sm:p-4">
                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface-high sm:flex"><Icon size={20} style={{ color }} /></span>
                <div className="min-w-0"><p className="truncate text-[11px] uppercase tracking-wider text-muted"><span className="sm:hidden">{short}</span><span className="hidden sm:inline">{label}</span></p>
                  <p className="font-mono text-lg font-medium sm:text-2xl" style={{ color }}>{v}</p><p className="hidden truncate text-xs text-muted sm:block">{sub}</p></div>
              </div>))}
          </div>
        </div>
      </Banner>

      <section ref={results} aria-label="Search and filters" className="rounded-[14px] border border-line bg-surface p-3 sm:p-4">
        {/* On phones this bar is pinned to the bottom of the screen so search is always in reach */}
        <div className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-center gap-2 border-t border-line bg-[#141923]/95 px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.45)] backdrop-blur sm:static sm:z-auto sm:gap-2.5 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
          <label className="relative flex min-w-0 flex-1 sm:min-w-[220px]"><span className="sr-only">Search</span>
            <Search size={17} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or publisher…"
              className="min-h-11 w-full rounded-[10px] border border-line bg-bg pl-10 pr-3.5 text-ink placeholder:text-[#7D8799]" /></label>
          <button onClick={() => setMore(!more)} aria-expanded={more} className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-3.5 text-sm sm:hidden ${more || active ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-bg'}`}>
            <SlidersHorizontal size={16} /> Filters{active ? ` (${active})` : ''}</button>
          <div className={`${more ? 'flex' : 'hidden'} order-first w-full flex-wrap items-center gap-2 pb-1 sm:order-none sm:flex sm:w-auto sm:gap-2.5 sm:pb-0`}>
          <label><span className="sr-only">Genre</span><select className={select} value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="">All genres</option>{genres.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label><span className="sr-only">Publisher</span><select className={`${select} max-w-[180px]`} value={publisher} onChange={(e) => setPublisher(e.target.value)}>
            <option value="">All publishers</option>{publishers.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label><span className="sr-only">Players</span><select className={select} value={players} onChange={(e) => setPlayers(e.target.value)}>
            <option value="">Any players</option>{playerOpts.map((x) => <option key={x} value={x}>{x} player{x === '1' ? '' : 's'}</option>)}</select></label>
          <label><span className="sr-only">Sort</span><select className={select} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="title">Title A–Z</option><option value="year">Year</option><option value="value">Most valuable</option></select></label>
          <div role="group" aria-label="View" className="flex gap-0.5 rounded-[10px] border border-line bg-bg p-[3px]">
            {(['grid', 'list'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[7px] px-3.5 text-[13px] font-medium ${view === v ? 'bg-cobalt text-white' : 'text-ink'}`}>
                {v === 'grid' ? <><LayoutGrid size={15} /> Covers</> : <><List size={15} /> List</>}</button>))}
          </div>
          </div>
          {admin && <button onClick={onAdd} aria-label="Add game" className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-3.5 text-sm font-semibold hover:bg-surface-high sm:bg-transparent sm:px-4"><Plus size={16} /><span className="hidden sm:inline"> Add game</span></button>}
        </div>
        <div className="-mx-3 flex flex-nowrap items-center gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:mt-3.5 sm:px-0 [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:border-t sm:border-line sm:pt-3.5">
          {FILTERS.map(([id, label, fn, Icon]) => (
            <button key={id} onClick={() => setFilter(id)} aria-pressed={filter === id}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium ${filter === id ? 'border-cobalt bg-cobalt text-white' : 'border-line text-[#C4C6CF] hover:border-[#3A4458]'}`}>
              <Icon size={14} /> {label} <span className="font-mono opacity-85">{games.filter(fn).length}</span></button>))}
          <span className="ml-auto shrink-0 font-mono text-xs text-muted">Showing {shown.length} of {games.length}</span>
        </div>
      </section>

      {shown.length === 0 && <p className="py-10 text-muted">No games match.</p>}

      {view === 'grid' ? (
        <div className="mt-5 grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] sm:gap-x-4 sm:gap-y-5">
          {shown.map((g) => {
            const st = status(g), o = owned(g)
            return (
              <button key={g.key} onClick={() => onOpen(g.key)} className="group flex flex-col justify-start text-left" aria-label={`${g.title}, ${o ? st.word : 'missing'}`}>
                <div className="relative aspect-[785/1079] overflow-hidden rounded-lg bg-surface-high shadow-lg shadow-black/40 ring-1 ring-white/5 transition duration-200 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-black/60 group-hover:ring-cobalt/60">
                  <img loading="lazy" alt="" src={coverUrl(g)} className={`h-full w-full object-cover transition duration-200 ${o ? '' : 'opacity-45 grayscale group-hover:opacity-80 group-hover:grayscale-0'}`} />
                  {o && <span className={`absolute right-1.5 top-1.5 rounded-[5px] px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] ${st.tone}`}>{st.badge}</span>}
                </div>
                <span className="mt-1.5 line-clamp-2 text-xs font-semibold leading-tight sm:mt-2 sm:text-sm">{g.title}</span>
                <span className={`mt-0.5 hidden font-mono text-xs sm:block ${o ? '' : 'text-muted'}`} style={o ? { color: 'var(--color-muted)' } : undefined}>
                  {o ? `${st.word} · ${gbp(value(g))}` : [g.year, g.publisher].filter(Boolean).join(' · ')}
                </span>
              </button>)
          })}
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-[14px] border border-line bg-surface">
          {shown.map((g) => {
            const st = status(g), o = owned(g)
            return (
              <button key={g.key} onClick={() => onOpen(g.key)} className="flex w-full min-w-[520px] items-center gap-3.5 border-b border-line px-3.5 py-2 text-left hover:bg-surface-high">
                <img loading="lazy" alt="" src={coverUrl(g)} className={`h-[50px] w-9 rounded object-cover ${o ? '' : 'opacity-45 grayscale'}`} />
                <span className="flex-1 text-sm font-semibold">{g.title}</span>
                <span className="w-12 font-mono text-[13px] text-muted">{g.year}</span>
                <span className="hidden w-36 truncate text-[13px] text-muted sm:block">{g.publisher}</span>
                {(['cart', 'box', 'manual'] as const).map((k) => (
                  <span key={k} className={`w-[60px] rounded-md border border-line py-1 text-center font-mono text-xs ${g[k] ? 'border-cobalt bg-cobalt text-white' : 'text-[#7D8799]'}`}>{k[0].toUpperCase() + k.slice(1)}</span>))}
                <span className="w-20 text-right font-mono text-xs text-muted">{o ? gbp(value(g)) : ''}</span>
                <span className="sr-only">{st.word}</span>
              </button>)
          })}
        </div>
      )}
      <p className="mt-8 text-xs text-[#7D8799]">Prices: PriceCharting snapshot, December 2026, converted to £. Covers: your own scans, plus ScreenScraper.</p>
    </>
  )
}
