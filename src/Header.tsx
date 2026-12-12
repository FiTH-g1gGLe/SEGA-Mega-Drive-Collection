import type { Page } from './App'
import { gbp, pct } from './data'
import { Gamepad2, Library, LogIn, LogOut, Trophy } from 'lucide-react'

type Props = { page: Page; go: (p: Page) => void; stats: { total: number; owned: number; cib: number; value: number }; admin: boolean; onSignIn: () => void; onSignOut: () => void }

export default function Header({ page, go, stats, admin, onSignIn, onSignOut }: Props) {
  const tab = (p: Page, label: string, Icon: typeof Library) => (
    <a href={p === 'completion' ? '/completion' : '/'} onClick={(e) => { e.preventDefault(); go(p) }}
      aria-current={page === p ? 'page' : undefined}
      aria-label={label} title={label}
      className={`inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2.5 text-[15px] no-underline sm:px-3.5 sm:py-2.5 ${page === p || (p === 'collection' && page === 'game') ? 'bg-surface-high text-ink' : 'text-muted hover:text-ink'}`}>
      <Icon size={17} /> <span className="hidden sm:inline">{label}</span>
    </a>
  )
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-[#141923]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center gap-2 px-3 py-2 sm:gap-6 sm:px-6 sm:py-3">
        <a href="/" onClick={(e) => { e.preventDefault(); go('collection') }} className="flex min-w-0 items-center gap-2.5 text-ink no-underline">
          <img src="/icon.svg" alt="" aria-hidden className="h-9 w-9 sm:h-10 sm:w-10" />
          <span className="flex min-w-0 flex-col leading-[1.05]"><span className="font-mono text-[10px] text-muted sm:text-xs">g1gGLe's</span>
            <span className="truncate font-display text-[16px] font-extrabold tracking-tight sm:text-[21px]">Mega Drive Collection</span></span>
        </a>
        <nav aria-label="Main" className="ml-auto flex gap-1 sm:ml-0">{tab('collection', 'Collection', Library)}{tab('completion', 'Completion', Trophy)}</nav>
        <div className="flex items-center gap-2 sm:ml-auto">
          <span className="hidden items-center gap-2 rounded-full border border-line bg-bg px-3.5 py-2 font-mono text-[13px] text-[#C4C6CF] lg:inline-flex">
            <Gamepad2 size={14} aria-hidden className="text-[#34D399]" />
            {stats.owned} / {stats.total} · {pct(stats.cib, stats.owned)}% CIB
          </span>
          <span className="hidden rounded-full border border-line bg-bg px-3.5 py-2 font-mono text-[13px] text-[#C4C6CF] lg:inline">{gbp(stats.value)}</span>
          {admin
            ? <button onClick={onSignOut} aria-label="Sign out" title="Sign out" className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg border border-cobalt bg-[#002D6F] px-2.5 text-sm font-semibold sm:min-h-11 sm:px-4"><LogOut size={16} /> <span className="hidden sm:inline">Sign out</span></button>
            : <button onClick={onSignIn} aria-label="Sign in" title="Sign in" className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg bg-cobalt px-2.5 text-sm font-semibold text-white sm:min-h-11 sm:px-4"><LogIn size={16} /> <span className="hidden sm:inline">Sign in</span></button>}
        </div>
      </div>
    </header>
  )
}
