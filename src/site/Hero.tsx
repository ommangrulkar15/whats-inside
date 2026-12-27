import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { Pause, Play } from 'lucide-react'
import { APP, Pill } from './parts.tsx'
import './hero.css'

/** Front and back of each pack, and the print the glass finds there. `at` is where that print sits, `tilt` matches the CSS. */
type Pack = { id: string; cls: string; name: string; w: number; h: number; back: boolean; at: [number, number]; tilt: number; above: string; key: string; below: string }
const PACKS: Pack[] = [
  { id: 'noodles', cls: 't1', name: 'Masala noodles', w: 1396, h: 547, back: true, at: [0.5, 0.5], tilt: 0, above: 'INGREDIENTS: Noodles', key: 'Refined Wheat Flour (Maida) (84%)', below: 'Edible Vegetable Oil (Palmolein)' },
  { id: 'choco', cls: 't2', name: 'Milk chocolate', w: 459, h: 1262, back: true, at: [0.5, 0.4], tilt: 0, above: 'Emulsifier (Soy Lecithin).', key: 'Contains milk and soy.', below: 'NUTRITION per 100 g' },
  { id: 'milk', cls: 't3', name: 'Toned milk', w: 561, h: 767, back: true, at: [0.5, 0.45], tilt: 0, above: 'INGREDIENTS: Toned milk', key: '(cow and buffalo milk)', below: 'Fat 3.0%, SNF 8.5%.' },
  { id: 'bread', cls: 't4', name: 'Whole wheat bread', w: 640, h: 1474, back: false, at: [0.66, 0.9], tilt: -10, above: 'Sugar, Iodised Salt.', key: 'Contains wheat.', below: 'Once opened, use within 2 days.' },
  { id: 'chips', cls: 'lp', name: 'Salted chips', w: 858, h: 947, back: true, at: [0.4, 0.42], tilt: 0, above: 'Antioxidant (INS 319).', key: 'May contain traces of nuts.', below: 'NUTRITION per 100 g' },
]
const CHIPS = PACKS[4], BREAD = PACKS[3], spring = { stiffness: 210, damping: 24, mass: 0.7 }

/** Packs show their selling side. Under the glass a pack turns over and its small print gets big. Bread has no back: its print hides in a corner. */
export function Hero() {
  const [stop, setStop] = useState(false), sky = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null), glass = useRef<HTMLDivElement>(null), still = useReducedMotion()
  const [on, setOn] = useState<Pack | null>(null), [lost, setLost] = useState(false), [away, setAway] = useState(true), x = useMotionValue(0), y = useMotionValue(0), sx = useSpring(x, spring), sy = useSpring(y, spring), touched = useRef(false), rest = useRef(0)
  // the rays rest while they are off screen, so the rest of the page scrolls smoothly
  useEffect(() => { const o = new IntersectionObserver(([e]) => { sky.current!.dataset.rest = String(!e.isIntersecting) }); o.observe(sky.current!); return () => o.disconnect() }, [])
  const goTo = (p: Pack, jump = false) => {
    const e = hero.current!.querySelector<HTMLElement>(`.${p.cls}`)!, r = e.getBoundingClientRect(), h = hero.current!.getBoundingClientRect(), a = (p.tilt * Math.PI) / 180, dx = (p.at[0] - 0.5) * e.offsetWidth, dy = (p.at[1] - 0.5) * e.offsetHeight
    const to = [r.left + r.width / 2 - h.left + dx * Math.cos(a) - dy * Math.sin(a), r.top + r.height / 2 - h.top + dx * Math.sin(a) + dy * Math.cos(a)]
    // the whole glass stays on the screen
    const half = glass.current!.offsetWidth / 2 + 8; to[0] = Math.min(h.width - half, Math.max(half, to[0])); to[1] = Math.min(h.height - half, to[1])
    x.set(to[0]); y.set(to[1]); if (jump || still) { sx.jump(to[0]); sy.jump(to[1]) }
    setLost(false); setAway(false); setOn(p)
  }
  // it shows how it works once: the bread's tiny corner first, then the chips turn over. Any touch of the mouse, finger or keyboard ends the show
  useEffect(() => {
    const t = [setTimeout(() => !touched.current && goTo(still ? CHIPS : BREAD, true), still ? 100 : 1500), setTimeout(() => !still && !touched.current && goTo(CHIPS), 4200)], back = () => { if (!touched.current) goTo(CHIPS, true) }
    addEventListener('resize', back); return () => { t.forEach(clearTimeout); clearTimeout(rest.current); removeEventListener('resize', back) }
  }, [still])
  const follow = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    touched.current = true; clearTimeout(rest.current)
    const h = hero.current!.getBoundingClientRect(), el = e.target as HTMLElement, b = el.closest<HTMLElement>('[data-pack]'), p = PACKS.find((q) => q.id === b?.dataset.pack) ?? null
    x.set(e.clientX - h.left); y.set(e.clientY - h.top); if (away) { sx.jump(e.clientX - h.left); sy.jump(e.clientY - h.top) }
    setAway(!!el.closest('.pill, .raystop')); setOn(p)
    // on the bread the glass only helps where the print is
    setLost(!!p && !p.back && (() => { const r = b!.getBoundingClientRect(); return (e.clientY - r.top) / r.height < 0.74 })())
  }
  const leave = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') rest.current = window.setTimeout(() => goTo(CHIPS), 700) }
  const pack = (p: Pack) => <button type="button" key={p.id} className={`pkb ${p.cls}`} data-pack={p.id} data-turned={(on === p && p.back) || undefined} style={{ aspectRatio: `${p.w} / ${p.h}` }} aria-pressed={on === p} aria-label={`${p.name}. ${p.back ? 'Turn it over' : 'Look in the corner'}`}
    onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType === 'mouse') return; touched.current = true; goTo(on === p && p !== CHIPS ? CHIPS : p) }} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { touched.current = true; goTo(p) } }}>
    <span className="flip"><img src={`/img/f-${p.id}.webp`} alt="" width={p.w} height={p.h} draggable={false} />{p.back && <img className="bk" src={`/img/k-${p.id}.webp`} alt="" width={p.w} height={p.h} draggable={false} />}</span></button>
  const say = on && !lost
  return <section className="hero" ref={hero} data-stop={stop || undefined} onPointerMove={follow} onPointerLeave={leave}><div className="sky glow" ref={sky} aria-hidden><div className="rays" /></div>
    <div className="big"><h1><span className="sm">Small print,</span> <span className="mb">Made big</span></h1><p className="hand">read it before you eat it</p></div>
    <p className="hero-say">Photograph the back of a food pack. See what it prints in big words, checked for each person at home.</p>
    <div className="trio" role="group" aria-label="Five food packs. Choose one to read its small print.">{PACKS.slice(0, 3).map(pack)}<div className="fly">{pack(BREAD)}</div>{pack(CHIPS)}</div>
    <motion.div className="glass" style={{ x: sx, y: sy }} aria-hidden><div ref={glass} data-away={away || undefined} data-small={!on || undefined}><i /><div data-clear={!say || undefined}>{on && (lost ? <p key="lost"><b>Where is it?</b>Try the corner</p> : <p key={on.id}>{on.above}<b data-long={on.key.length > 28 || undefined}>{on.key}</b><span className="tail">{on.below}</span></p>)}</div></div></motion.div>
    <p className="sr" aria-live="polite">{say && touched.current ? `${on.name} prints: ${on.key}` : ''}</p>
    <Pill href={APP} kind="lime">Open the app</Pill>
    <button type="button" className="raystop" aria-label={stop ? 'Move the light' : 'Stop the light'} onClick={() => setStop(!stop)}>{stop ? <Play /> : <Pause />}</button></section>
}
