import { useMemo, useState } from 'react'
import games from '../data/games.json'

type Game = { title: string; cover: string | null; pc_img: string; year: string; publisher?: string }

const list = games as Game[]

export default function App() {
  const [q, setQ] = useState('')
  const shown = useMemo(() => list.filter((g) => g.title.toLowerCase().includes(q.toLowerCase())), [q])
  return (
    <div className="min-h-screen font-sans">
      <header className="sticky top-0 z-10 border-b border-line bg-[#141923]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-4 px-6 py-3">
          <span className="flex items-center gap-2.5">
            <span aria-hidden className="flex gap-[3px]">
              <span className="h-[22px] w-[7px] rounded-sm bg-cobalt" />
              <span className="h-[22px] w-[7px] rounded-sm bg-crimson" />
            </span>
            <span className="font-display text-[19px] font-bold tracking-wide">MEGA DRIVE PAL ARCHIVE</span>
          </span>
          <span className="ml-auto rounded-full border border-line px-3.5 py-2 font-mono text-[13px] text-muted">{list.length} PAL games</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1600px] px-6 py-5">
        <label className="block">
          <span className="sr-only">Search</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title…"
            className="min-h-11 w-full rounded-[10px] border border-line bg-surface px-4 text-ink placeholder:text-muted" />
        </label>
        <p className="mt-3 font-mono text-xs text-muted">Showing {shown.length} of {list.length}</p>
        <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-5">
          {shown.map((g) => (
            <div key={g.title}>
              <div className="aspect-[785/1079] overflow-hidden rounded-lg bg-surface-high">
                <img loading="lazy" alt="" className="h-full w-full object-cover"
                  src={g.cover ? `/covers/${g.cover}.webp` : g.pc_img.replace('/60.jpg', '/240.jpg')} />
              </div>
              <p className="mt-2 text-sm font-semibold leading-tight">{g.title}</p>
              <p className="mt-0.5 font-mono text-xs text-muted">{g.year}{g.publisher ? ` · ${g.publisher}` : ''}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
