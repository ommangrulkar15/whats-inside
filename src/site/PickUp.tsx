import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import './pickup.css'

/** Only words our made-up packs print, or what one of those words means. */
/** size: picture width, height, how wide it sits beside a chips bag of 1, its tilt, and a nudge to the right in %. */
const PACKS: { id: string; size: [number, number, number, number, number]; name: string[]; facts: [string, string][]; warn: string }[] = [
  { id: 'bread', size: [444, 1021, 0.6, -6, 0], name: ['Wheat', 'bread'], facts: [['Atta', 'means whole wheat flour'], ['88%', 'of it is atta'], ['2 days', 'to finish it, once opened']], warn: 'Contains wheat' },
  { id: 'milk', size: [561, 767, 0.86, 5, 3], name: ['Toned', 'milk'], facts: [['3.0%', 'is fat'], ['SNF', 'means the solids that are not fat'], ['Vitamins A, D', 'are added']], warn: 'Cow and buffalo milk' },
  { id: 'chips', size: [858, 947, 1, -5, 0], name: ['Salted', 'chips'], facts: [['62%', 'is potato'], ['Palmolein', 'means palm oil'], ['INS 319', 'slows oil going stale']], warn: 'May contain traces of nuts' },
  { id: 'noodles', size: [1396, 547, 1.5, -32, 9], name: ['Masala', 'noodles'], facts: [['Maida', 'means refined wheat flour'], ['84%', 'of the noodles is maida'], ['Palmolein', 'means palm oil']], warn: 'Contains wheat' },
  { id: 'biscuits', size: [1272, 423, 1.6, -52, 2], name: ['Butter', 'biscuits'], facts: [['Maida', 'means refined wheat flour'], ['62%', 'is maida'], ['4%', 'is butter']], warn: 'Contains wheat, milk and egg' },
  { id: 'choco', size: [459, 1262, 0.5, 8, 0], name: ['Milk', 'chocolate'], facts: [['Sugar', 'is printed first, so there is more of it than anything else'], ['22%', 'is milk solids'], ['Soy lecithin', 'is an emulsifier. It helps fat mix in']], warn: 'Contains milk and soy' },
  { id: 'masala', size: [643, 1033, 0.86, -5, 0], name: ['Masala', 'chips'], facts: [['58%', 'is potato'], ['Wheat flour', 'is in the seasoning'], ['INS 330', 'is citric acid']], warn: 'Contains wheat. May contain traces of peanuts' },
]
const spring = { type: 'spring', stiffness: 190, damping: 24 } as const

/** One pack fills the screen. Scrolling, the small packs or the arrow keys bring the next one. */
export function PickUp() {
  const box = useRef<HTMLElement>(null), [i, set] = useState(0), p = PACKS[i]
  useEffect(() => {
    const f = () => { const r = box.current!.getBoundingClientRect(); set(Math.max(0, Math.min(PACKS.length - 1, Math.floor((-r.top / (r.height - innerHeight)) * PACKS.length)))) }
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { removeEventListener('scroll', f); removeEventListener('resize', f) }
  }, [])
  // fetch and unpack every picture early, so none flashes in while scrolling
  useEffect(() => { const t = setTimeout(() => PACKS.forEach(({ id }) => ['ph', 'f'].forEach((k) => { const m = new Image(); m.src = `/img/${k}-${id}.webp`; m.decode().catch(() => {}) })), 1500); return () => clearTimeout(t) }, [])
  // the scroll position is the only truth, so a button moves the page to that pack's place
  const go = (j: number) => { const e = box.current!; scrollTo({ top: e.getBoundingClientRect().top + scrollY + ((j + 0.5) / PACKS.length) * (e.offsetHeight - innerHeight), behavior: 'instant' }) }
  const key = (e: React.KeyboardEvent) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = Math.max(0, Math.min(PACKS.length - 1, i + d)); go(j); e.currentTarget.querySelectorAll('button')[j].focus() }
  return <section className="pickup" ref={box} style={{ '--n': PACKS.length } as React.CSSProperties} aria-labelledby="pickup"><div className="stick"><div className="pk-in">
    <div className="pk-photo" aria-hidden><AnimatePresence initial={false}><motion.img key={p.id} src={`/img/ph-${p.id}.webp`} alt="" width={1000} height={1250} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-30%', opacity: 0.4 }} transition={{ duration: 0.6, ease: [0.3, 0.9, 0.3, 1] }} /></AnimatePresence></div>
    <h2 id="pickup" className="pk-lead">Pick up any pack, <i>see what is inside</i></h2>
    <div className="pk-say" aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.div key={p.id} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.22 }}><h3>{p.name.map((x) => <span key={x}>{x} </span>)}</h3><dl>{p.facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></motion.div></AnimatePresence></div>
    <div className="pk-pack" aria-hidden><AnimatePresence initial={false}><motion.img key={p.id} src={`/img/f-${p.id}.webp`} alt="" width={p.size[0]} height={p.size[1]} style={{ width: `${p.size[2] * 100}%`, left: `${50 - p.size[2] * 50 + p.size[4]}%`, y: '-50%' }} initial={{ x: '70%', rotate: 16, opacity: 0 }} animate={{ x: 0, rotate: p.size[3], opacity: 1 }} exit={{ x: '-60%', rotate: -22, opacity: 0 }} transition={spring} /></AnimatePresence></div>
    <div className="pk-lens"><AnimatePresence mode="wait" initial={false}><motion.p key={p.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }}>{p.warn}</motion.p></AnimatePresence><small>Printed on the pack</small></div>
    <div className="pk-nav" role="group" aria-label="Choose a pack" onKeyDown={key}>{PACKS.map((q, j) => <button type="button" key={q.id} aria-pressed={i === j} aria-label={q.name.join(' ')} onClick={() => go(j)}><img src={`/img/f-${q.id}.webp`} alt="" width={q.size[0]} height={q.size[1]} loading="lazy" /></button>)}<span>{i + 1} of {PACKS.length}</span></div>
  </div></div></section>
}
