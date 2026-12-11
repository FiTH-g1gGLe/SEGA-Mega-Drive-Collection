import { useState, type FormEvent, type ReactNode } from 'react'

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-[14px] border border-line bg-surface p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 font-display text-xl">{title}</h2>
        {children}
      </div>
    </div>
  )
}

const input = 'min-h-11 w-full rounded-[10px] border border-line bg-bg px-3.5 text-ink'

export function LoginDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) })
    setBusy(false)
    if (r.ok) onDone()
    else setErr(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'Could not sign in')
  }
  return (
    <Dialog title="Owner sign in" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="text-sm text-muted">Password<input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={`${input} mt-1.5`} /></label>
        {err && <p className="text-sm text-[#FFB4B0]">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 text-sm">Cancel</button>
          <button disabled={busy} className="min-h-11 rounded-lg bg-cobalt px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Checking…' : 'Sign in'}</button>
        </div>
      </form>
    </Dialog>
  )
}

export function AddGameDialog({ onClose, onDone }: { onClose: () => void; onDone: (key: string) => void }) {
  const [title, setTitle] = useState('')
  const [year, setYear] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    const r = await fetch('/api/admin/games', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, year }) })
    const j = (await r.json().catch(() => ({}))) as { key?: string; error?: string }
    setBusy(false)
    if (r.ok && j.key) onDone(j.key)
    else setErr(j.error ?? 'Could not add the game')
  }
  return (
    <Dialog title="Add a game" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="text-sm text-muted">PAL title<input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} className={`${input} mt-1.5`} /></label>
        <label className="text-sm text-muted">Year (optional)<input inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} className={`${input} mt-1.5`} /></label>
        <p className="text-xs text-muted">The cover, description and other details are looked up on ScreenScraper automatically.</p>
        {err && <p className="text-sm text-[#FFB4B0]">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 text-sm">Cancel</button>
          <button disabled={busy} className="min-h-11 rounded-lg bg-cobalt px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Looking it up…' : 'Add game'}</button>
        </div>
      </form>
    </Dialog>
  )
}
