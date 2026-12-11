import { useMemo, useState } from 'react'
import { type Game, coverUrl, gbp, owned, status, value } from './data'

type Filter = 'all' | 'owned' | 'cib' | 'noman' | 'nobox' | 'missing'
const FILTERS: [Filter, string, (g: Game) => boolean][] = [
  ['all', 'All PAL', () => true],
  ['owned', 'Owned', owned],
  ['cib', 'Complete', (g) => status(g).code === 'cib'],
  ['noman', 'Missing manual', (g) => !!(g.cart && g.box && !g.manual)],
  ['nobox', 'Missing box', (g) => !!(g.cart && !g.box)],
  ['missing', 'Missing', (g) => !owned(g)],
]
type Sort = 'title' | 'year' | 'value'

const select = 'min-h-11 rounded-[10px] border border-line bg-bg px-3 text-sm text-ink'

export default function Collection({ games, openKey, onOpen, admin, onAdd }: { games: Game[]; openKey: string | null; onOpen: (k: string) => void; admin: boolean; onAdd: () => void }) {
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

  return (
    <>
      <section aria-label="Search and filters" className="rounded-[14px] border border-line bg-surface p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex min-w-[220px] flex-1"><span className="sr-only">Search</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or publisher…"
              className="min-h-11 w-full rounded-[10px] border border-line bg-bg px-3.5 text-ink placeholder:text-[#7D8799]" /></label>
          <button onClick={() => setMore(!more)} aria-expanded={more} className="min-h-11 rounded-[10px] border border-line px-4 text-sm sm:hidden">
            Filters{active ? ` (${active})` : ''}</button>
          <div className={`${more ? 'flex' : 'hidden'} w-full flex-wrap items-center gap-2.5 sm:flex sm:w-auto`}>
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
                className={`min-h-[38px] rounded-[7px] px-3.5 text-[13px] font-medium ${view === v ? 'bg-cobalt text-white' : 'text-ink'}`}>
                {v === 'grid' ? 'Cover grid' : 'Compact list'}</button>))}
          </div>
          </div>
          {admin && <button onClick={onAdd} className="min-h-11 rounded-[10px] border border-line px-4 text-sm font-semibold hover:bg-surface-high">+ Add game</button>}
        </div>
        <div className="mt-3.5 flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-line pt-3.5 sm:flex-wrap">
          {FILTERS.map(([id, label, fn]) => (
            <button key={id} onClick={() => setFilter(id)} aria-pressed={filter === id}
              className={`min-h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-medium ${filter === id ? 'border-cobalt bg-cobalt text-white' : 'border-line text-[#C4C6CF]'}`}>
              {label} <span className="font-mono opacity-85">{games.filter(fn).length}</span></button>))}
          <span className="ml-auto shrink-0 font-mono text-xs text-muted">Showing {shown.length} of {games.length}</span>
        </div>
      </section>

      {shown.length === 0 && <p className="py-10 text-muted">No games match.</p>}

      {view === 'grid' ? (
        <div className="mt-5 grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] sm:gap-x-4 sm:gap-y-5">
          {shown.map((g) => {
            const st = status(g), o = owned(g)
            return (
              <button key={g.key} onClick={() => onOpen(g.key)} className="group text-left" aria-label={`${g.title}, ${o ? st.word : 'missing'}`}>
                <div className={`relative aspect-[785/1079] overflow-hidden rounded-lg bg-surface-high ${openKey === g.key ? 'outline outline-2 outline-offset-[3px] outline-cobalt' : ''}`}>
                  <img loading="lazy" alt="" src={coverUrl(g)} className={`h-full w-full object-cover transition ${o ? '' : 'opacity-45 grayscale'} group-hover:opacity-100`} />
                  {o && <span className={`absolute right-1.5 top-1.5 rounded-[5px] px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] ${st.tone}`}>{st.badge}</span>}
                </div>
                <span className="mt-1.5 block text-xs font-semibold leading-tight sm:mt-2 sm:text-sm">{g.title}</span>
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
                  <span key={k} className={`w-12 rounded-md border border-line py-1 text-center font-mono text-xs ${g[k] ? 'bg-cobalt text-white' : 'text-[#7D8799]'}`}>{k === 'manual' ? 'Man' : k[0].toUpperCase() + k.slice(1)}</span>))}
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
