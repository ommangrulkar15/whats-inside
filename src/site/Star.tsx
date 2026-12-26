import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { Orb, Title } from './parts.tsx'
import './star.css'

/** Where the lens rests on each side, in parts of the pack: the star, then the note. */
const REST = [[0.775, 0.36], [0.245, 0.779]], SIDES = ['front', 'back'], ZOOM = 2.3
const soft = { stiffness: 90, damping: 17 }
/** The star on the front, and the small note it leads to. The pack turns by itself while you scroll, the lens follows the cursor, and a click turns it. */
export function Star() {
  const pack = useRef<HTMLButtonElement>(null), lens = useRef<HTMLSpanElement>(null), still = useReducedMotion(), [back, set] = useState(false), [seen, setSeen] = useState(false)
  const own = useRef(false), swiped = useRef(false), start = useRef(0), over = useRef(false)
  const x = useMotionValue(REST[0][0]), y = useMotionValue(REST[0][1]), sx = useSpring(x, soft), sy = useSpring(y, soft), tx = useSpring(0, soft), ty = useSpring(0, soft)
  const turn = useSpring(0, { stiffness: 70, damping: 15 }), spin = useTransform(() => turn.get() * 180 + ty.get())
  // the picture in the lens is the pack itself, larger, moved so that the point under the lens is in its middle
  const shift = (v: () => number, side: 'offsetWidth' | 'offsetHeight') => () => (lens.current?.clientWidth ?? 0) / 2 - v() * (pack.current?.[side] ?? 0) * ZOOM
  const ix = useTransform(shift(() => sx.get(), 'offsetWidth')), iy = useTransform(shift(() => sy.get(), 'offsetHeight')), left = useTransform(() => `${sx.get() * 100}%`), top = useTransform(() => `${sy.get() * 100}%`)
  // the lens changes its picture when the pack is edge-on, not before
  const front = useTransform(() => (turn.get() < 0.5 ? 1 : 0)), rear = useTransform(() => (turn.get() < 0.5 ? 0 : 1))
  const home = (b: boolean) => { x.set(REST[+b][0]); y.set(REST[+b][1]) }
  useEffect(() => {
    if (still) turn.jump(+back); else turn.set(+back)
    if (!over.current) home(back)
    if (back) setSeen(true)
  }, [back])
  useEffect(() => {
    const f = () => {
      const r = pack.current!.getBoundingClientRect(), mid = (r.top + r.height / 2) / innerHeight
      // off the screen: the next visit starts by itself again
      if (r.bottom < 0 || r.top > innerHeight) { own.current = false; return }
      if (!own.current) set((b) => (b ? mid < 0.6 : mid < 0.5))
    }
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  const flip = () => { own.current = true; set((b) => !b) }
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = pack.current!.getBoundingClientRect(), u = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), v = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    over.current = true; x.set(u); y.set(v)
    if (!still) { ty.set((u - 0.5) * 16); tx.set((0.5 - v) * 12) }
  }
  const leave = () => { over.current = false; tx.set(0); ty.set(0); home(back) }
  return <section className="star" id="star"><div className="wrap">
    <div className="star-say"><Title lines={['The front sells,', 'the back tells']} script="follow the star" />
      <p className="lead">See a small * on a pack? It leads to a note, often in tiny print on the back. The demo points it out, then puts both sides together.</p>
      <div className="star-two"><p><small>Front says</small><mark>Badam Milk*</mark></p><motion.p initial={false} animate={{ opacity: seen ? 1 : 0, y: seen || still ? 0 : 14 }} transition={{ delay: seen ? 0.35 : 0 }}><small>The * leads here</small><mark>Moomeadow is only a brand name and does not represent its true nature.</mark></motion.p></div></div>
    <div className="star-pack">
      <button ref={pack} type="button" aria-label={`Badam Milk pack, ${SIDES[+back]}. Turn it over`} onClick={() => { if (swiped.current) { swiped.current = false; return } flip() }} onPointerMove={move} onPointerLeave={leave}
        onPointerDown={(e) => { start.current = e.clientX; swiped.current = false }} onPointerUp={(e) => { if (e.pointerType !== 'mouse' && Math.abs(e.clientX - start.current) > 36) { swiped.current = true; flip() } }}>
        <motion.span className="star-turn" style={{ rotateY: spin, rotateX: tx }}>{SIDES.map((s) => <img key={s} src={`/img/l-moo-${s}.webp`} alt="" width={578} height={900} loading="lazy" draggable={false} />)}</motion.span>
        <motion.i style={{ left, top }} aria-hidden><span ref={lens}>{SIDES.map((s, k) => <motion.img key={s} src={`/img/l-moo-${s}.webp`} alt="" loading="lazy" draggable={false} style={{ x: ix, y: iy, opacity: k ? rear : front, width: `calc(var(--w) * ${ZOOM})` }} />)}</span></motion.i></button>
      <p className="star-hint"><span className="fine">Move over the pack to read it. Click to turn it.</span><span className="touch">Tap or swipe the pack to turn it.</span></p></div>
    <ul className="star-more"><li><h3>In your day</h3><p><b>20 g</b> of added sugar in this whole pack. About 4 teaspoons.</p></li><li><h3>The serving</h3><p>The pack counts <b>25 g</b> as one serving. It holds 4.</p></li><li><h3>Sugar’s other names</h3><p>Here it is printed under <b>3 names</b>: sugar, glucose syrup and invert syrup.</p></li></ul>
    <p className="star-try"><a href="/app/">Try the demo on your own pack <Orb /></a></p></div></section>
}
