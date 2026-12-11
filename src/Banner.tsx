import { useState, type ReactNode } from 'react'
import { Shuffle } from 'lucide-react'

const B = '#1E64D8', R = '#D92638', W = '#F3F5F9', LB = '#7FA8F5', Y = '#FFC24D'
const px = "'Press Start 2P', monospace", silk = "'Silkscreen', sans-serif", race = "'Racing Sans One', sans-serif", arch = "'Archivo Black', sans-serif"

function Stripes({ widths, h = 8, gap = 8, cols = [B, R], skew = -24, right = false }: { widths: number[]; h?: number; gap?: number; cols?: string[]; skew?: number; right?: boolean }) {
  return (
    <span aria-hidden className="flex flex-col" style={{ gap, alignItems: right ? 'flex-end' : 'flex-start', transform: `skewX(${skew}deg)` }}>
      {widths.map((w, i) => <span key={i} className="block" style={{ width: w, height: h, background: cols[i % cols.length] }} />)}
    </span>
  )
}
const Rule = ({ w }: { w: number }) => (
  <span aria-hidden className="flex flex-col gap-1" style={{ width: w }}><span className="h-[3px]" style={{ background: R }} /><span className="h-[3px]" style={{ background: B }} /></span>
)
const Console = ({ fade = '#0B0E14', dim = 1 }: { fade?: string; dim?: number }) => (
  <>
    <img src="/banner/console.webp" alt="" aria-hidden className="pointer-events-none absolute -right-16 top-1/2 h-[125%] max-w-none -translate-y-1/2 sm:right-0" style={{ opacity: dim }} />
    <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${fade} 30%, ${fade}b3 55%, transparent 85%)` }} />
  </>
)
const Scan = () => <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 4px)' }} />

type Variant = { id: string; name: string; box: string; style?: React.CSSProperties; art: ReactNode }

// Each variant is one of the mockups from the "Logo ideas v2" canvas page.
const VARIANTS: Variant[] = [
  { id: 'classic', name: 'Classic', box: 'border border-line bg-[#121620]',
    style: { backgroundImage: 'linear-gradient(rgba(127,168,245,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(127,168,245,.06) 1px,transparent 1px)', backgroundSize: '40px 40px' },
    art: <>
      <div aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${B} 0 50%, ${R} 50%)` }} />
      <div className="absolute right-6 top-6 hidden sm:block"><Stripes widths={[150, 115, 80]} h={9} gap={9} cols={[B, R, W]} /></div>
      <p className="font-mono text-lg text-muted sm:text-2xl">g1gGLe's</p>
      <p className="font-display text-[34px] font-extrabold leading-[0.95] tracking-tight sm:text-[64px]">Mega Drive Collection</p>
    </> },
  { id: 'wings', name: 'Wings', box: 'border border-line', style: { background: 'radial-gradient(ellipse at center, #1A2132, #0F1218 70%)' },
    art: <div className="flex items-center justify-center gap-4 sm:gap-8">
      <span className="hidden sm:block"><Stripes widths={[150, 115, 80]} h={8} gap={8} cols={[B, R, B]} skew={24} right /></span>
      <span className="sm:hidden"><Stripes widths={[40, 30, 20]} h={5} gap={5} cols={[B, R, B]} skew={24} right /></span>
      <div className="text-center">
        <p className="font-mono text-base text-muted sm:text-2xl">g1gGLe's</p>
        <p className="font-display text-[34px] font-extrabold uppercase leading-[0.95] sm:text-[64px]">Mega Drive</p>
        <p className="mt-1 font-display text-sm font-medium uppercase tracking-[0.45em] sm:text-xl" style={{ color: LB }}>Collection</p>
      </div>
      <span className="hidden sm:block"><Stripes widths={[150, 115, 80]} h={8} gap={8} cols={[B, R, B]} /></span>
      <span className="sm:hidden"><Stripes widths={[40, 30, 20]} h={5} gap={5} cols={[B, R, B]} /></span>
    </div> },
  { id: 'pixel', name: '16-bit pixel', box: 'border-2 border-cobalt bg-[#0A0C12] shadow-[inset_0_0_50px_rgba(30,100,216,0.3)]',
    art: <><Scan /><div className="relative flex flex-col items-center gap-3 text-center sm:gap-5">
      <p style={{ fontFamily: silk, color: Y }} className="text-lg sm:text-2xl">g1gGLe's</p>
      <p style={{ fontFamily: px, textShadow: `3px 3px 0 ${R}, 6px 6px 0 ${B}` }} className="text-[24px] sm:text-[48px]">MEGA DRIVE</p>
      <p style={{ fontFamily: px, color: LB }} className="text-[11px] tracking-[0.3em] sm:text-lg">COLLECTION</p>
    </div></> },
  { id: 'speed', name: 'Blast processing', box: 'border border-line bg-bg',
    art: <>
      <div aria-hidden className="absolute -right-5 top-1/2 flex -translate-y-1/2 flex-col items-end gap-3 opacity-80 sm:opacity-100">
        {[[420, B], [340, R], [380, Y], [260, B]].map(([w, c], i) => <span key={i} className="h-2 rounded-l" style={{ width: `min(${w}px, 55vw)`, background: `linear-gradient(90deg, transparent, ${c})` }} />)}
      </div>
      <div className="relative">
        <p style={{ fontFamily: race, color: Y }} className="text-2xl sm:text-4xl">g1gGLe's</p>
        <p style={{ fontFamily: race, textShadow: `4px 4px 0 ${R}` }} className="-mt-1 text-[54px] leading-[0.95] sm:text-[96px]">Mega Drive</p>
        <p style={{ fontFamily: race, color: LB }} className="mt-1 text-lg tracking-[0.26em] sm:text-3xl">COLLECTION</p>
      </div>
    </> },
  { id: 'badge', name: 'Badge', box: 'border border-line bg-surface',
    art: <div className="flex flex-col items-center gap-2 text-center">
      <p style={{ fontFamily: arch, color: Y }} className="text-xl sm:text-3xl">g1gGLe's</p>
      <div className="flex items-center gap-3 sm:gap-5"><span className="hidden sm:block"><Rule w={100} /></span><span className="sm:hidden"><Rule w={24} /></span>
        <p style={{ fontFamily: arch }} className="text-[34px] leading-none sm:text-[72px]">MEGA DRIVE</p>
        <span className="hidden sm:block"><Rule w={100} /></span><span className="sm:hidden"><Rule w={24} /></span></div>
      <p style={{ fontFamily: arch, color: LB }} className="text-sm tracking-[0.4em] sm:text-2xl">★ COLLECTION ★</p>
    </div> },
  { id: 'console', name: 'Console', box: 'border border-line bg-[#0B0E14]',
    art: <><Console /><div className="relative">
      <p className="font-mono text-lg text-muted sm:text-2xl">g1gGLe's</p>
      <p className="font-display text-[34px] font-extrabold leading-[0.95] tracking-tight sm:text-[60px]">Mega Drive<br />Collection</p>
    </div></> },
  { id: 'speed-console', name: 'Speed + console', box: 'border border-line bg-[#0B0E14]',
    art: <><Console fade="#0B0E14" />
      <div aria-hidden className="absolute left-0 top-[62%] flex flex-col gap-2"><span className="h-1.5" style={{ width: 'min(700px,80vw)', background: `linear-gradient(90deg, ${B}, transparent)` }} /><span className="h-1.5" style={{ width: 'min(560px,65vw)', background: `linear-gradient(90deg, ${R}, transparent)` }} /></div>
      <div className="relative">
        <p style={{ fontFamily: race, color: Y }} className="text-2xl sm:text-4xl">g1gGLe's</p>
        <p style={{ fontFamily: race, textShadow: `4px 4px 0 ${R}` }} className="-mt-1 text-[54px] leading-[0.95] sm:text-[92px]">Mega Drive</p>
        <p style={{ fontFamily: race, color: LB }} className="mt-6 text-lg tracking-[0.3em] sm:mt-8 sm:text-3xl">COLLECTION</p>
      </div>
    </> },
  { id: 'pixel-console', name: 'Pixel + console', box: 'border-2 border-cobalt bg-[#070910] shadow-[inset_0_0_60px_rgba(30,100,216,0.3)]',
    art: <><Console fade="#070910" dim={0.55} /><Scan />
      <div className="relative flex flex-col gap-3 sm:gap-5">
        <p style={{ fontFamily: silk, color: Y }} className="text-lg sm:text-2xl">g1gGLe's</p>
        <p style={{ fontFamily: px, textShadow: `3px 3px 0 ${R}, 6px 6px 0 ${B}` }} className="text-[24px] sm:text-[48px]">MEGA DRIVE</p>
        <p style={{ fontFamily: px, color: LB }} className="text-[11px] tracking-[0.3em] sm:text-lg">COLLECTION</p>
      </div>
    </> },
]

function pick(not?: string) {
  let last: string | null = not ?? null
  if (!not) { try { last = localStorage.getItem('mdc-banner') } catch { /* storage unavailable */ } }
  const pool = VARIANTS.filter((v) => v.id !== last)
  const v = pool[Math.floor(Math.random() * pool.length)]
  try { localStorage.setItem('mdc-banner', v.id) } catch { /* storage unavailable */ }
  return v
}

/** Random banner on each visit (never the same one twice in a row), with a shuffle button. */
export default function Banner({ children }: { children?: ReactNode }) {
  const [v, setV] = useState(() => pick())
  return (
    <section aria-label="g1gGLe's Mega Drive Collection" className="mb-5 overflow-hidden rounded-[18px] border border-line bg-surface">
      <div className={`relative flex min-h-[190px] flex-col justify-center overflow-hidden rounded-t-[18px] px-5 py-7 sm:min-h-[260px] sm:px-14 ${v.box}`} style={v.style}>
        {v.art}
        <button onClick={() => setV(pick(v.id))} title="Show another banner"
          className="absolute bottom-3 right-3 z-10 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 text-xs text-[#C4C6CF] backdrop-blur hover:text-white">
          <Shuffle size={13} /> <span className="hidden sm:inline">{v.name} ·</span> Shuffle
        </button>
      </div>
      {children}
    </section>
  )
}
