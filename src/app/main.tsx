import { StrictMode, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { ArrowLeft, House, Maximize2, Smartphone, ScanLine, Settings2, Soup, Users } from 'lucide-react'
import '@fontsource/archivo-narrow/700.css'
import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import './app.css'
import { Doodles } from '../Doodles.tsx'
import { DEMO, Store, useStore } from './store.tsx'
import { NavCtx, Sheet, type Nav, type View } from './ui.tsx'
import { Compare, Food, Guest, HistoryView, Home, People, PersonView, Result, Scan, Search, Settings, WordView } from './screens.tsx'

type Spot = { v: View; p: Record<string, string>; k: number }
const TABS: [View, string, ReactNode][] = [['home', 'Home', <House />], ['food', 'My food', <Soup />], ['scan', 'Scan', <ScanLine />], ['people', 'People', <Users />], ['settings', 'Settings', <Settings2 />]]
let key = 0
/** On a computer the app sits in a phone: always 390 x 844, scaled evenly to fit. */
const fit = () => (innerWidth >= 640 && !DEMO && !localStorage.getItem('whats-inside-big') ? Math.min(1, (innerHeight - 40) / 872) : 0)
const Clock = () => { const f = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: false }), [t, set] = useState(f); useEffect(() => { const i = setInterval(() => set(f()), 10000); return () => clearInterval(i) }, []); return <div className="clock" aria-hidden><b>{t}</b><i /></div> }
const spot = (v: View, p: Record<string, string> = {}): Spot => ({ v, p, k: ++key })

function App() {
  const { s, d } = useStore(), ask = new URLSearchParams(location.search).get('open') as View | null
  const [stack, set] = useState<Spot[]>(() => [spot(ask ?? 'home')]), [dir, setDir] = useState(1), [sh, setSh] = useState<{ t: string; b: ReactNode; k: number } | null>(null), [msg, setMsg] = useState<{ t: string; k: number } | null>(null), here = stack.at(-1)!, main = useRef<HTMLElement>(null), [z, setZ] = useState(fit), framed = z > 0 || DEMO && innerWidth > 300
  useEffect(() => { const f = () => setZ(fit()); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const dark = !['result', 'person'].includes(stack.at(-1)!.v)
  const pop = useCallback(() => { setDir(-1); setSh(null); set((x) => (x.length > 1 ? x.slice(0, -1) : [spot('home')])) }, [])
  // the phone's own back button closes a sheet, then goes back a screen
  const sheetOpen = useRef(false); sheetOpen.current = !!sh
  // with nothing left to close here, back keeps going until it reaches the website
  const root = useRef(false); root.current = stack.length === 1 && here.v === 'home'
  useEffect(() => { const f = () => (sheetOpen.current ? setSh(null) : root.current ? history.back() : pop()); addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [pop])
  const nav = useMemo<Nav>(() => ({
    go: (v, p) => { setSh(null); setDir(1); if (!DEMO) history.pushState(null, ''); set((x) => (TABS.some(([t]) => t === v && t !== 'scan') && !p ? [spot(v)] : [...x.filter((y) => !(v === 'result' && y.v === 'scan')), spot(v, p)])) },
    back: pop, sheet: (t, b) => { if (!DEMO) history.pushState(null, ''); setSh({ t, b, k: ++key }) }, close: () => setSh(null), say: (t) => setMsg({ t, k: ++key }),
  }), [pop])
  // the home page can point the demo at a screen
  useEffect(() => { if (!DEMO) return; const f = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.show) { d({ t: 'samples' }); /* a moment later, or the old screen never finishes leaving */ setTimeout(() => nav.go(e.data.show, e.data.p), 50) } }; addEventListener('message', f); return () => removeEventListener('message', f) }, [nav])
  useEffect(() => { if (DEMO) parent.postMessage('ready', location.origin) }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 2200); return () => clearTimeout(t) }, [msg])
  useEffect(() => { if (!s.undo) return; const u = s.undo, t = setTimeout(() => d({ t: 'set', patch: { undo: undefined } }), 6000); return () => { void u; clearTimeout(t) } }, [s.undo])
  useEffect(() => { main.current?.scrollTo(0, 0); if (here.k > 1 && (here.v !== 'search' || here.p.kinds)) main.current?.focus({ preventScroll: true }) }, [here.k])
  const p = here.p, tabs = !['scan', 'person', 'search', 'guest', 'word', 'history'].includes(here.v)
  return <NavCtx.Provider value={nav}>{z > 0 && <><Doodles drift /><div className="peek" aria-hidden>{['bread', 'noodles', 'choco', 'masala'].map((n) => <img key={n} src={`/img/f-${n}.webp`} alt="" />)}</div></>}{!DEMO && <a className="leave" href="/"><ArrowLeft />Back to the website</a>}{!DEMO && <button type="button" className="leave size" onClick={() => { if (localStorage.getItem('whats-inside-big')) localStorage.removeItem('whats-inside-big'); else localStorage.setItem('whats-inside-big', '1'); setZ(fit()) }}>{z > 0 ? <><Maximize2 />Bigger view</> : <><Smartphone />Phone view</>}</button>}{!DEMO && <aside className="demo-tag"><b>Demo page</b><span>Not the real app. That comes later.</span></aside>}<div className="phone" data-demo={DEMO || undefined} data-framed={framed || undefined} data-sized={z > 0 || undefined} style={z ? { zoom: z } : undefined}>{z > 0 && <><s /><s /><u /></>}<div className="glassy"><main ref={main} tabIndex={-1} data-view={here.v} data-tabs={tabs || undefined}>
      <AnimatePresence mode="popLayout" initial={false} custom={dir}><motion.div key={here.k} className="view" custom={dir} variants={{ in: (x: number) => ({ x: x * 40, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (x: number) => ({ x: x * -24, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} data-top={dark ? 'dark' : 'light'}>{framed && <Clock />}
        {here.v === 'home' ? <Home /> : here.v === 'people' ? <People /> : here.v === 'guest' ? <Guest /> : here.v === 'word' ? <WordView at={p.w} /> : here.v === 'scan' ? <Scan ask={p.ask} over={p.over} /> : here.v === 'result' ? <Result id={p.id} /> : here.v === 'food' ? <Food tab={p.tab} /> : here.v === 'compare' ? <Compare a={p.a} b={p.b} /> : here.v === 'person' ? <PersonView id={p.id} /> : here.v === 'search' ? <Search kinds={p.kinds} kind={p.kind} /> : here.v === 'history' ? <HistoryView /> : <Settings />}</motion.div></AnimatePresence></main>
    {tabs && here.v !== 'result' && <nav className="tabs" aria-label="Main">{TABS.map(([v, l, i]) => <motion.button type="button" key={v} whileTap={{ scale: 0.92 }} className={v === 'scan' ? 'fab' : ''} aria-current={here.v === v ? 'page' : undefined} onClick={() => here.v !== v && nav.go(v)}><i>{i}</i>{l}</motion.button>)}</nav>}
    <AnimatePresence>{s.undo && <motion.div className="toast" role="status" key="undo" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}><span>{s.undo.label}</span><button type="button" onClick={() => d({ t: 'undo' })}>Undo</button></motion.div>}{!s.undo && msg && <motion.div className="toast" role="status" key={msg.k} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}><span>{msg.t}</span></motion.div>}</AnimatePresence>
    <AnimatePresence>{sh && <Sheet key={sh.k} title={sh.t} onClose={() => setSh(null)}>{sh.b}</Sheet>}</AnimatePresence></div></div></NavCtx.Provider>
}
createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user"><Store><App /></Store></MotionConfig></StrictMode>)
if ('serviceWorker' in navigator && import.meta.env.PROD && !DEMO) {
  // on the first visit everything loads before the helper is awake, so ask for it once more to keep it for offline
  if (!navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => performance.getEntriesByType('resource').forEach((r) => { if (r.name.startsWith(location.origin)) void fetch(r.name).catch(() => {}) }), { once: true })
  void navigator.serviceWorker.register('/sw.js')
}
