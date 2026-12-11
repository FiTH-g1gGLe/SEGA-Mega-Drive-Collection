import { useEffect, useMemo, useState } from 'react'
import { type Game, owned, status, value } from './data'
import Header from './Header'
import Collection from './Collection'
import Completion from './Completion'
import GamePanel from './GamePanel'

export type Page = 'collection' | 'completion'

const pageFromPath = (): Page => (location.pathname.startsWith('/completion') ? 'completion' : 'collection')

export default function App() {
  const [games, setGames] = useState<Game[] | null>(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState<Page>(pageFromPath)
  const [openKey, setOpenKey] = useState<string | null>(() => new URLSearchParams(location.search).get('game'))

  useEffect(() => {
    fetch('/api/games').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((x) => setGames(x as Game[])).catch(() => setError('Could not load the collection.'))
    const onPop = () => { setPage(pageFromPath()); setOpenKey(new URLSearchParams(location.search).get('game')) }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const go = (p: Page, game: string | null = null) => {
    const url = (p === 'completion' ? '/completion' : '/') + (game ? `?game=${game}` : '')
    history.pushState(null, '', url)
    setPage(p); setOpenKey(game)
    if (!game) scrollTo({ top: 0 })
  }

  const stats = useMemo(() => {
    const list = games ?? []
    const own = list.filter(owned)
    const cib = own.filter((g) => status(g).code === 'cib')
    const total = own.reduce((s, g) => s + (value(g) ?? 0), 0)
    return { total: list.length, owned: own.length, cib: cib.length, value: total }
  }, [games])

  const open = games?.find((g) => g.key === openKey) ?? null

  return (
    <div className="min-h-screen font-sans text-ink">
      <Header page={page} go={go} stats={stats} />
      {error && <p className="mx-auto max-w-[1600px] px-6 py-10 text-[#FFB4B0]">{error}</p>}
      {!games && !error && <p className="mx-auto max-w-[1600px] px-6 py-10 text-muted">Loading the collection…</p>}
      {games && (
        <div className="mx-auto flex max-w-[1600px] items-start gap-6 px-4 pb-16 pt-5 sm:px-6">
          <div className="min-w-0 flex-1">
            {page === 'collection'
              ? <Collection games={games} openKey={openKey} onOpen={(k) => go('collection', k)} />
              : <Completion games={games} stats={stats} onOpen={(k) => go('collection', k)} />}
          </div>
          {open && <GamePanel game={open} onClose={() => go(page)} />}
        </div>
      )}
    </div>
  )
}
