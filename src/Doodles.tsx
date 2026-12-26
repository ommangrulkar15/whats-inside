import { useEffect, useRef, useState } from 'react'
import { Banana, Barcode, Bean, Candy, Carrot, Cookie, Croissant, CupSoda, Egg, Leaf, Milk, Nut, Pause, Play, Popcorn, Sandwich, ScanLine, Search, Soup, Sparkles, Wheat } from 'lucide-react'
import './doodles.css'

// icon, left %, top %, size, tilt, how far it follows the pointer. The middle stays free for the phone
const SPOTS = [[Cookie, 6, 20, 92, -12, 26], [Wheat, 19, 12, 76, 14, 14], [Search, 27, 27, 62, -8, 34], [Soup, 9, 43, 108, 8, 18], [Nut, 24, 48, 58, 20, 30], [Milk, 16, 66, 84, -10, 22], [Barcode, 29, 68, 74, 6, 12], [Bean, 5, 80, 60, 24, 32], [Croissant, 23, 86, 96, -14, 20], [Sparkles, 33, 10, 44, 0, 40], [Candy, 72, 13, 72, 12, 20], [Popcorn, 88, 24, 104, 10, 16], [Egg, 78, 34, 58, -14, 34], [ScanLine, 70, 50, 64, 6, 14], [Sandwich, 90, 50, 92, -8, 24], [Leaf, 80, 58, 54, 22, 36], [CupSoda, 73, 74, 88, 8, 18], [Banana, 92, 77, 78, -16, 28], [Carrot, 84, 89, 84, 12, 22], [Cookie, 66, 91, 52, 30, 38]] as const

/** Snack drawings behind a phone: they draw themselves once, follow the pointer a little and, with `drift`, float until paused. */
export function Doodles({ drift = false }: { drift?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [still, setStill] = useState(false)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const f = (e: PointerEvent) => { box.current?.style.setProperty('--px', String(e.clientX / innerWidth - 0.5)); box.current?.style.setProperty('--py', String(e.clientY / innerHeight - 0.5)) }
    addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f)
  }, [])
  return <><div ref={box} className="doodles" data-drift={(drift && !still) || undefined} aria-hidden>{SPOTS.map(([Icon, x, y, s, r, d], i) => <span key={i} style={{ left: `${x}%`, top: `${y}%`, '--r': `${r}deg`, '--d': `${d}px`, '--t': `${6 + (i % 5) * 1.3}s`, '--w': `${i * 0.07}s`, '--s': `${s}px` } as React.CSSProperties}><Icon strokeWidth={1.3} /></span>)}</div>
    {drift && <button type="button" className="pausebtn" onClick={() => setStill(!still)}>{still ? <><Play />Move</> : <><Pause />Pause</>}</button>}</>
}
