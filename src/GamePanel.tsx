import { useEffect, useState } from 'react'
import { type Game, type GameDetail, USD_TO_GBP, coverUrl, gbp, owned, status, value } from './data'

const IMAGES: [string, string][] = [['box-2D-back', 'Back of box'], ['support-2D', 'Cartridge'], ['sstitle', 'Title screen'], ['ss', 'In game']]

export default function GamePanel({ game, onClose, admin, onToggle, onRemove }: { game: Game; onClose: () => void; admin: boolean; onToggle: (k: string, f: 'cart' | 'box' | 'manual') => void; onRemove: (k: string) => void }) {
  const [d, setD] = useState<GameDetail | null>(null)
  const [big, setBig] = useState<string | null>(null)
  useEffect(() => {
    setD(null); setBig(null)
    fetch(`/api/games/${game.key}`).then((r) => r.json()).then((x) => setD(x as GameDetail)).catch(() => {})
  }, [game.key])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') (big ? setBig(null) : onClose()) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [big, onClose])

  const st = status(game), o = owned(game)
  const media: Record<string, unknown> = d?.media ?? {}
  const imgs = IMAGES.filter(([t]) => media[t])
  const info: [string, string | null | undefined][] = [
    ['Publisher', d?.ss_publisher ?? game.publisher], ['Developer', d?.ss_developer ?? d?.developer],
    ['Released', d?.release ?? game.year], ['Players', d?.ss_players ?? game.players], ['Genre', game.genre],
  ]
  const price = (usd: number | null) => (usd == null ? '—' : gbp(usd * USD_TO_GBP))

  return (
    <aside aria-label={`${game.title} details`}
      className="fixed inset-0 z-30 overflow-y-auto bg-bg lg:sticky lg:inset-auto lg:top-[84px] lg:z-0 lg:max-h-[calc(100vh-100px)] lg:w-[420px] lg:shrink-0 lg:rounded-[14px] lg:border lg:border-line lg:bg-surface">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface-high px-4 py-3.5 sm:px-5">
        <div>
          <p className="font-mono text-xs text-muted">{[game.year, game.publisher].filter(Boolean).join(' · ')}</p>
          <h2 className="font-display text-[22px] leading-tight">{game.title}</h2>
        </div>
        <button onClick={onClose} aria-label="Close details" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-bg">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="flex flex-col gap-5 p-4 sm:p-5">
        <div className="flex gap-2.5">
          <button onClick={() => setBig(coverUrl(game))} className="w-[62%] shrink-0" aria-label="View front cover larger">
            <img src={coverUrl(game)} alt={`${game.title} PAL front cover`} className={`aspect-[785/1079] w-full rounded-lg object-cover ${o ? '' : 'grayscale'}`} />
          </button>
          <div className="flex flex-1 flex-col gap-2.5">
            {(['box-2D-back', 'support-2D'] as const).map((t) => media[t]
              ? <button key={t} onClick={() => setBig(`/api/media/${game.key}/${t}`)} className="flex-1 overflow-hidden rounded-lg bg-surface-high" aria-label={`View ${t === 'support-2D' ? 'cartridge' : 'back of box'} larger`}>
                  <img loading="lazy" src={`/api/media/${game.key}/${t}`} alt="" className="h-full w-full object-contain" /></button>
              : <div key={t} className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-[#3A4458] p-2 text-center text-xs text-muted">{d ? (t === 'support-2D' ? 'No cartridge scan' : 'No back cover') : '…'}</div>)}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-bg px-4 py-3.5">
          <div><p className="text-xs text-muted">Your copy</p><p className="text-base font-semibold">{o ? st.word : 'Not owned'}</p></div>
          {o && <p className="font-mono text-2xl font-medium">{gbp(value(game))}</p>}
        </div>

        <div>
          <p className="mb-2 text-[13px] text-muted">What you have</p>
          <div className="grid grid-cols-3 gap-2">
            {(['cart', 'box', 'manual'] as const).map((k) => (
              <label key={k} className="flex min-h-11 items-center gap-2.5 rounded-lg border border-line bg-bg px-3 text-sm">
                <input type="checkbox" checked={!!game[k]} disabled={!admin} onChange={() => onToggle(game.key, k)} className="h-[18px] w-[18px] accent-cobalt" />
                {k === 'cart' ? 'Cartridge' : k === 'box' ? 'Box' : 'Manual'}
              </label>))}
          </div>
          {!admin && <p className="mt-2 text-xs text-muted">Only the owner can change these.</p>}
        </div>

        {d?.description && <div><p className="mb-1.5 text-[13px] text-muted">About</p><p className="whitespace-pre-line leading-relaxed text-[#C4C6CF]">{d.description}</p></div>}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-[10px] border border-line bg-bg p-3.5">
          {info.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt><dd className="mt-0.5">{v}</dd></div>))}
        </dl>

        <div>
          <p className="mb-2 text-[13px] text-muted">Prices (PriceCharting, in £)</p>
          <div className="grid grid-cols-3 gap-2 font-mono text-sm">
            {([['Loose', game.loose, 'loose'], ['Boxed', game.item_box, 'boxed'], ['Complete', game.cib, 'cib']] as const).map(([l, v, c]) => (
              <div key={l} className={`rounded-lg border bg-bg p-2.5 ${st.code === c ? 'border-cobalt' : 'border-line'}`}>
                <p className="font-sans text-xs text-muted">{l}</p><p className="mt-0.5">{price(v)}</p></div>))}
          </div>
        </div>

        {imgs.filter(([t]) => t === 'sstitle' || t === 'ss').length > 0 && (
          <div>
            <p className="mb-2 text-[13px] text-muted">Screens</p>
            <div className="grid grid-cols-2 gap-2">
              {imgs.filter(([t]) => t === 'sstitle' || t === 'ss').map(([t, l]) => (
                <button key={t} onClick={() => setBig(`/api/media/${game.key}/${t}`)} aria-label={`View ${l} larger`}>
                  <img loading="lazy" src={`/api/media/${game.key}/${t}`} alt={l} className="aspect-[4/3] w-full rounded-lg bg-surface-high object-cover" /></button>))}
            </div>
          </div>
        )}
        {admin && <button onClick={() => onRemove(game.key)} className="self-start text-sm text-[#FFB4B0] underline">Remove this game from the list</button>}
      </div>

      {big && (
        <div role="dialog" aria-label="Image" onClick={() => setBig(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <img src={big} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
        </div>
      )}
    </aside>
  )
}
