import type { Page } from './App'
import { gbp, pct } from './data'
import { Gamepad2, Library, LogIn, LogOut, Trophy } from 'lucide-react'

type Props = { page: Page; go: (p: Page) => void; stats: { total: number; owned: number; cib: number; value: number }; admin: boolean; onSignIn: () => void; onSignOut: () => void }

export default function Header({ page, go, stats, admin, onSignIn, onSignOut }: Props) {
  const tab = (p: Page, label: string, Icon: typeof Library) => (
    <a href={p === 'completion' ? '/completion' : '/'} onClick={(e) => { e.preventDefault(); go(p) }}
      aria-current={page === p ? 'page' : undefined}
      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-[15px] no-underline ${page === p || (p === 'collection' && page === 'game') ? 'bg-surface-high text-ink' : 'text-muted hover:text-ink'}`}>
      <Icon size={16} /> {label}
    </a>
  )
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-[#141923]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <a href="/" onClick={(e) => { e.preventDefault(); go('collection') }} className="flex items-center gap-2.5 text-ink no-underline">
          <img src="/icon.svg" alt="" aria-hidden className="h-9 w-9 sm:h-10 sm:w-10" />
          <span className="flex flex-col leading-[1.05]"><span className="font-mono text-[11px] text-muted sm:text-xs">g1gGLe's</span>
            <span className="font-display text-[18px] font-extrabold tracking-tight sm:text-[21px]">Mega Drive Collection</span></span>
        </a>
        <nav aria-label="Main" className="flex gap-1">{tab('collection', 'Collection', Library)}{tab('completion', 'Completion', Trophy)}</nav>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-3.5 py-2 font-mono text-[13px] text-[#C4C6CF]">
            <Gamepad2 size={14} aria-hidden className="text-[#34D399]" />
            {stats.owned} / {stats.total} · {pct(stats.cib, stats.owned)}% CIB
          </span>
          <span className="hidden rounded-full border border-line bg-bg px-3.5 py-2 font-mono text-[13px] text-[#C4C6CF] sm:inline">{gbp(stats.value)}</span>
          {admin
            ? <button onClick={onSignOut} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-cobalt bg-[#002D6F] px-4 text-sm font-semibold"><LogOut size={15} /> Sign out</button>
            : <button onClick={onSignIn} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cobalt px-4 text-sm font-semibold text-white"><LogIn size={15} /> Sign in</button>}
        </div>
      </div>
    </header>
  )
}
