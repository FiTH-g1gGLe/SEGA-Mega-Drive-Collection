import { useEffect, useMemo, useState } from 'react'
import { type Game, owned, status, value } from './data'
import Header from './Header'
import Collection from './Collection'
import Completion from './Completion'
import GamePanel from './GamePanel'
import { LoginDialog, AddGameDialog } from './Admin'

export type Page = 'collection' | 'completion'

const pageFromPath = (): Page => (location.pathname.startsWith('/completion') ? 'completion' : 'collection')

export default function App() {
  const [games, setGames] = useState<Game[] | null>(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState<Page>(pageFromPath)
  const [openKey, setOpenKey] = useState<string | null>(() => new URLSearchParams(location.search).get('game'))
  const [admin, setAdmin] = useState(false)
  const [dialog, setDialog] = useState<'login' | 'add' | null>(null)
  const load = () => fetch('/api/games').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((x) => setGames(x as Game[]))

  useEffect(() => {
    load().catch(() => setError('Could not load the collection.'))
    fetch('/api/me').then((r) => r.json()).then((m) => setAdmin(!!(m as { admin?: boolean }).admin)).catch(() => {})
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

  const toggle = async (key: string, field: 'cart' | 'box' | 'manual') => {
    const g = games?.find((x) => x.key === key)
    if (!g) return
    const next = { ...g, [field]: g[field] ? 0 : 1 }
    setGames((list) => list!.map((x) => (x.key === key ? next : x)))
    const r = await fetch(`/api/admin/collection/${key}`, { method: 'PUT', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cart: !!next.cart, box: !!next.box, manual: !!next.manual }) })
    if (!r.ok) { setGames((list) => list!.map((x) => (x.key === key ? g : x))); if (r.status === 401) { setAdmin(false); setDialog('login') } }
  }
  const remove = async (key: string) => {
    if (!confirm('Remove this game from the list? (It can be restored from a backup.)')) return
    const r = await fetch(`/api/admin/games/${key}`, { method: 'DELETE' })
    if (r.ok) { setGames((list) => list!.filter((x) => x.key !== key)); go(page) }
  }
  const signOut = async () => { await fetch('/api/logout', { method: 'POST' }); setAdmin(false) }

  return (
    <div className="min-h-screen font-sans text-ink">
      <Header page={page} go={go} stats={stats} admin={admin} onSignIn={() => setDialog('login')} onSignOut={signOut} />
      {error && <p className="mx-auto max-w-[1600px] px-6 py-10 text-[#FFB4B0]">{error}</p>}
      {!games && !error && <p className="mx-auto max-w-[1600px] px-6 py-10 text-muted">Loading the collection…</p>}
      {games && (
        <div className="mx-auto flex max-w-[1600px] items-start gap-6 px-4 pb-16 pt-5 sm:px-6">
          <div className="min-w-0 flex-1">
            {page === 'collection'
              ? <Collection games={games} openKey={openKey} onOpen={(k) => go('collection', k)} admin={admin} onAdd={() => setDialog('add')} />
              : <Completion games={games} stats={stats} onOpen={(k) => go('collection', k)} admin={admin} />}
          </div>
          {open && <GamePanel game={open} onClose={() => go(page)} admin={admin} onToggle={toggle} onRemove={remove} />}
        </div>
      )}
      {dialog === 'login' && <LoginDialog onClose={() => setDialog(null)} onDone={() => { setAdmin(true); setDialog(null) }} />}
      {dialog === 'add' && <AddGameDialog onClose={() => setDialog(null)} onDone={async (key) => { setDialog(null); await load(); go('collection', key) }} />}
    </div>
  )
}
