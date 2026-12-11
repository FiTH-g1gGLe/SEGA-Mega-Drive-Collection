import type { Page } from './App'
import { gbp, pct } from './data'

type Props = { page: Page; go: (p: Page) => void; stats: { total: number; owned: number; cib: number; value: number }; admin: boolean; onSignIn: () => void; onSignOut: () => void }

export default function Header({ page, go, stats, admin, onSignIn, onSignOut }: Props) {
  const tab = (p: Page, label: string) => (
    <a href={p === 'completion' ? '/completion' : '/'} onClick={(e) => { e.preventDefault(); go(p) }}
      aria-current={page === p ? 'page' : undefined}
      className={`rounded-lg px-3.5 py-2.5 text-[15px] no-underline ${page === p ? 'bg-surface-high text-ink' : 'text-muted hover:text-ink'}`}>
      {label}
    </a>
  )
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-[#141923]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <a href="/" onClick={(e) => { e.preventDefault(); go('collection') }} className="flex items-center gap-2.5 text-ink no-underline">
          <span aria-hidden className="flex gap-[3px]"><span className="h-[22px] w-[7px] rounded-sm bg-cobalt" /><span className="h-[22px] w-[7px] rounded-sm bg-crimson" /></span>
          <span className="font-display text-[17px] font-bold tracking-wide sm:text-[19px]">MEGA DRIVE PAL ARCHIVE</span>
        </a>
        <nav aria-label="Main" className="flex gap-1">{tab('collection', 'Collection')}{tab('completion', 'Completion')}</nav>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-3.5 py-2 font-mono text-[13px] text-[#C4C6CF]">
            <span aria-hidden className="h-2 w-2 rounded-full bg-[#34D399]" />
            {stats.owned} / {stats.total} · {pct(stats.cib, stats.owned)}% CIB
          </span>
          <span className="hidden rounded-full border border-line bg-bg px-3.5 py-2 font-mono text-[13px] text-[#C4C6CF] sm:inline">{gbp(stats.value)}</span>
          {admin
            ? <button onClick={onSignOut} className="min-h-11 rounded-lg border border-cobalt bg-[#002D6F] px-4 text-sm font-semibold">Signed in ✓ <span className="font-normal text-muted">· sign out</span></button>
            : <button onClick={onSignIn} className="min-h-11 rounded-lg bg-cobalt px-4 text-sm font-semibold text-white">Sign in</button>}
        </div>
      </div>
    </header>
  )
}
