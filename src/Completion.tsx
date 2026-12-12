import { useMemo } from 'react'
import { type Game, coverUrl, gbp, owned, pct, status } from './data'
import { BookOpen, Building2, CircleDashed, Disc3, Download, Gamepad2, Package, Sparkles, Tag, Target, Trophy, Wrench } from 'lucide-react'

type Stats = { total: number; owned: number; cib: number; value: number }

function Bar({ title, sub, a, b, color, foot }: { title: string; sub: string; a: number; b: number; color: string; foot: string }) {
  return (
    <div className="flex-1 basis-[380px] rounded-[14px] border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div><h2 className="font-display text-xl">{title}</h2><p className="mt-1 text-[13px] text-muted">{sub}</p></div>
        <span className="font-mono text-sm" style={{ color }}>{a} / {b} ({pct(a, b)}%)</span>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full" style={{ width: `${pct(a, b)}%`, background: color }} /></div>
      <p className="mt-2.5 font-mono text-xs text-muted">{foot}</p>
    </div>
  )
}

function Hunt({ title, desc, list, tag, onOpen, Icon }: { title: string; desc: string; list: Game[]; tag: string; onOpen: (k: string) => void; Icon: typeof Disc3 }) {
  return (
    <div className="flex flex-1 basis-[300px] flex-col rounded-[14px] border border-line bg-surface p-5">
      <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-high"><Icon size={20} /></span>
      <span className={`rounded-[5px] px-2 py-0.5 font-mono text-[11px] ${tag}`}>{list.length} TITLES</span></div>
      <h3 className="mt-3 font-display text-lg">{title}</h3>
      <p className="mb-3 text-[13px] text-muted">{desc}</p>
      <div className="max-h-[340px] overflow-y-auto border-t border-line">
        {list.length === 0 && <p className="py-3 text-sm text-muted">Nothing here.</p>}
        {list.map((g) => (
          <button key={g.key} onClick={() => onOpen(g.key)} className="flex w-full items-center gap-3 border-b border-line py-2 text-left hover:bg-surface-high">
            <img loading="lazy" src={coverUrl(g)} alt="" className="h-[41px] w-[30px] rounded-sm object-cover" />
            <span className="flex-1 text-sm">{g.title}</span><span className="font-mono text-xs text-muted">{g.year}</span>
          </button>))}
      </div>
    </div>
  )
}

function Breakdown({ title, games, field, Icon }: { title: string; games: Game[]; field: 'publisher' | 'genre'; Icon: typeof Disc3 }) {
  const rows = useMemo(() => {
    const m = new Map<string, { n: number; o: number }>()
    for (const g of games) { const k = g[field]; if (!k || k === 'Unknown') continue; const r = m.get(k) ?? { n: 0, o: 0 }; r.n++; if (owned(g)) r.o++; m.set(k, r) }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10)
  }, [games, field])
  return (
    <div className="flex-1 basis-[380px] rounded-[14px] border border-line bg-surface p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 font-display text-xl"><Icon size={18} className="text-cobalt" /> {title}</h2>
      <div className="flex flex-col gap-3.5">
        {rows.map(([k, r]) => (
          <div key={k}>
            <div className="mb-1.5 flex justify-between text-sm"><span>{k}</span><span className="font-mono text-[13px] text-muted">{r.o} / {r.n}</span></div>
            <div className="h-2 overflow-hidden rounded bg-bg"><div className="h-full bg-cobalt" style={{ width: `${pct(r.o, r.n)}%` }} /></div>
          </div>))}
      </div>
    </div>
  )
}

export default function Completion({ games, stats, onOpen, admin }: { games: Game[]; stats: Stats; onOpen: (k: string) => void; admin: boolean }) {
  const own = games.filter(owned)
  const noMan = games.filter((g) => g.cart && g.box && !g.manual)
  const loose = games.filter((g) => status(g).code === 'loose')
  const missing = games.filter((g) => !owned(g))
  const kpi = (label: string, val: string, sub: string, color = 'var(--color-ink)', Icon: typeof Disc3 = Gamepad2) => (
    <div className="rounded-[14px] border border-line bg-surface p-5">
      <p className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wider text-muted"><Icon size={15} style={{ color }} /> {label}</p>
      <p className="whitespace-nowrap font-mono text-[22px] font-medium sm:text-[30px]" style={{ color }}>{val}</p>
      <p className="mt-1.5 font-mono text-xs text-muted">{sub}</p>
    </div>)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] leading-tight sm:text-[34px]">PAL set completion</h1>
          <p className="mt-1.5 text-muted">How close you are to every PAL Mega Drive release, and what to hunt for next.</p>
        </div>
        {admin && <a href="/api/admin/backup" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm text-ink no-underline hover:bg-surface-high"><Download size={16} /> Download backup</a>}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpi('Owned', `${stats.owned} / ${stats.total}`, `${pct(stats.owned, stats.total)}% of the PAL set`, '#7FA8F5', Gamepad2)}
        {kpi('Complete (CIB)', String(stats.cib), `${pct(stats.cib, stats.owned)}% of what you own`, '#34D399', Trophy)}
        {kpi('Missing manual / box', `${own.filter((g) => !g.manual).length} / ${own.filter((g) => !g.box).length}`, 'upgrades to look out for', '#FBBF24', Wrench)}
        {kpi('Collection value', gbp(stats.value), 'PriceCharting, Dec 2026', '#FFC24D', Sparkles)}
      </div>
      <div className="flex flex-wrap gap-4">
        <Bar title="Overall completion" sub="Games owned in any condition" a={stats.owned} b={stats.total} color="#3B7BEA" foot={`${stats.total - stats.owned} games still to find`} />
        <Bar title="CIB rate" sub="Owned games with cart, box and manual" a={stats.cib} b={stats.owned} color="#34D399" foot={`${stats.owned - stats.cib} owned games to upgrade`} />
      </div>
      <h2 className="mt-2 flex items-center gap-2 font-display text-2xl"><Target size={22} className="text-crimson" /> What to hunt for next</h2>
      <div className="flex flex-wrap gap-4">
        <Hunt title="Needs manual only" desc="You have the cart and box. Just the manual is missing." list={noMan} tag="bg-[#451A03] text-[#FDE68A]" onOpen={onOpen} Icon={BookOpen} />
        <Hunt title="Loose carts" desc="Cart only. Needs the box and manual." list={loose} tag="bg-[#222938] text-[#C4C6CF]" onOpen={onOpen} Icon={Package} />
        <Hunt title="Still to find" desc="PAL games you don't own in any form." list={missing} tag="bg-[#3B1D24] text-[#FFB4B0]" onOpen={onOpen} Icon={CircleDashed} />
      </div>
      <div className="flex flex-wrap gap-4">
        <Breakdown title="Progress by publisher" games={games} field="publisher" Icon={Building2} />
        <Breakdown title="Progress by genre" games={games} field="genre" Icon={Tag} />
      </div>
    </div>
  )
}
