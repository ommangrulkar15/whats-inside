import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import * as Tabs from '@radix-ui/react-tabs'
import { Camera, ClipboardPaste, Equal, Eraser, PenLine, Plus, X } from 'lucide-react'
import 'lenis/dist/lenis.css'
import '@fontsource/anton/400.css'
import '@fontsource/allura/400.css'
import '@fontsource/archivo-narrow/700.css'
import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import './site.css'
import './onphone.css'
import { Doodles } from '../Doodles.tsx'
import { Hero } from './Hero.tsx'
import { PickUp } from './PickUp.tsx'
import { Star } from './Star.tsx'
import { APP, Orb, Pill, Title } from './parts.tsx'
import { ALLERGENS, CHOICES, checkAll, firstIngredient, readAdditives } from '../app/engine.ts'
import './flow.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const TRY: [string, string, object][] = [
  ['See who avoids it', 'Open the milk. Asha avoids milk.', { show: 'result', p: { id: 's-milk' } }],
  ['Find the small warning', 'Open the chips. Kabir avoids nuts.', { show: 'result', p: { id: 's-salted' } }],
  ['Read a pack for real', 'Choose one of six packs and watch it read.', { show: 'scan', p: { ask: 'sample' } }],
  ['Compare two breads', 'One of them lists maida first.', { show: 'compare', p: { a: 's-wheat', b: 's-brown' } }],
  ['Change what Kabir avoids', 'Every pack is checked again.', { show: 'person', p: { id: 'p-kabir' } }],
  ['Make the text huge', 'Try Largest, then Dark.', { show: 'settings' }],
  ['Follow the star', 'Open Badam Milk*, then turn it to the front.', { show: 'result', p: { id: 's-moo' } }],
]
/** Shrinks a phone evenly until it fits the window. */
function useFit(h: number) { const f = () => Math.min(1, Math.max(0.62, (innerHeight - 48) / h)), [z, set] = useState(f); useEffect(() => { const g = () => set(f()); addEventListener('resize', g); return () => removeEventListener('resize', g) }, []); return innerWidth > 900 ? z : 1 }
function Play() {
  const f = useRef<HTMLIFrameElement>(null), sec = useRef<HTMLElement>(null), [near, setNear] = useState(false), [on, set] = useState(-1), zoom = useFit(874), ready = useRef(false), want = useRef<object | null>(null)
  // a tap before the app has loaded waits for it
  useEffect(() => { const g = (e: MessageEvent) => { if (e.origin === location.origin && e.data === 'ready') { ready.current = true; if (want.current) f.current?.contentWindow?.postMessage(want.current, location.origin) } }; addEventListener('message', g); return () => removeEventListener('message', g) }, [])
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); o.disconnect() } }, { rootMargin: '600px' }); o.observe(sec.current!); const t = setTimeout(() => setNear(true), 3500); /* load the app before anyone scrolls to it, not during the scroll */ return () => { o.disconnect(); clearTimeout(t) } }, [])
  return <section className="play" id="play" ref={sec}><div className="wrap panel"><Doodles /><div className="say"><Title lines={['Use it', 'right here']} script="an interactive demo" /><p className="lead">This phone is a demo with sample packs, for a quick look. The real app is right below.</p><ul className="tries">{TRY.map(([a, b, m], i) => <li key={a}><button type="button" aria-pressed={on === i} onClick={() => { set(i); want.current = m; if (ready.current) f.current?.contentWindow?.postMessage(m, location.origin); if (innerWidth <= 900) document.querySelector('.device')!.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }) }}><span><b>{a}</b><small>{b}</small></span><Orb /></button></li>)}</ul><Pill href="/app/" kind="lime">Open demo full screen</Pill></div>
    <div className="device" style={{ zoom }}><s /><s /><u />{near && <iframe ref={f} src="/app/?demo" title="What’s Inside? interactive demo, with sample packs" allow="web-share; clipboard-write" />}</div></div></section>
}

/** The real app: a code for people on a computer, a button for people on a phone. */
function OnPhone() {
  return <section className="onphone" id="app"><div className="wrap"><div className="say"><Title lines={['Now on', 'your phone']} script="the real app" /><p className="lead">An early version, and it is free. It is a web app, so it opens in your browser. You can put it on your home screen from there.</p>
      <ul><li>Finds the veg or non-veg mark in your photo</li><li>Reads the packing date, use-by date and price</li><li>Shows you around the first time</li></ul>
      <div className="get"><figure><img src="/img/app-code.svg" alt="A code that opens the app" width={168} height={168} /><figcaption>Point your phone’s camera here</figcaption></figure><Pill href={APP}>Open the app</Pill></div></div>
    <div className="three">{[['history', 'History: what came home and what was eaten'], ['home', 'Home: four ways to check a pack'], ['result', 'The answer: may contain nuts, with a line for each person']].map(([n, t]) => <img key={n} className={n} src={`/img/a-${n}.webp`} alt={t} width={390} height={844} loading="lazy" />)}</div></div></section>
}

const Mini = () => <svg viewBox="0 0 20 26" aria-hidden><path d="m1 2 2.25 2L5.5 2l2.25 2L10 2l2.25 2 2.25-2 2.25 2L19 2v22l-2.25-2-2.25 2-2.25-2L10 24l-2.25-2-2.25 2-2.25-2L1 24z" /></svg>

const NEVER: [string, string][] = [['This is safe.', 'It reads labels. It does not test food.'], ['Healthy: 72 / 100.', 'A score hides the reason. Printed figures do not.'], ['This made you ill.', 'Notes can show a pattern, never a cause.'], ['Probably 14 March.', 'If a character is unclear, it shows a gap.']]
/** The real app. The one after it is only a design. */
const NOW = 5
const STEPS: [string, string, string][] = [
  ['Version 1', 'It said “None declared”', 'The pack prints “may contain traces of nuts”, and Kabir avoids nuts. The screen led with the date and missed the warning.'],
  ['Version 2', 'Right, but it felt like a form', 'The warning came first, with a line for each person. It was correct, but plain and hard to scan.'],
  ['Version 3', 'The print got big', 'A lens lifts the printed warning off the pack. It still asked for three photos.'],
  ['Version 4', 'One photo of the back', 'People come first, then the dates and the numbers.'],
  ['Version 5, the demo', 'The front sells, the back tells', 'It follows the small * on the front to its note on the back and shows both. It gives no verdict.'],
  ['Version 6, the real app', 'It reads your own packs', 'A new Home, a history of every pack, and a guide for the first time. It finds the veg mark by itself. We are still improving how it reads.'],
  ['Version 7, only a design', 'Read it better with AI', 'When a pack is too shiny to read, a button could send that one photo to an AI. It would only copy the printed words, and you would check them. Designed, not built.'],
]

const FAQ: [string, string][] = [
  ['Is there a real app?', 'Yes, an early version. It is a web app that opens in your phone’s browser. The phone on this page is only a demo, with sample packs.'],
  ['Is it free?', 'Yes, the app and the demo. There is nothing to pay, no adverts and no account.'],
  ['Where do my photos go?', 'Nowhere. They are read on your own device. Small pictures of your packs stay in your browser, and you can delete everything in Settings. If the app sees a barcode, it looks up only that number. You can switch that off.'],
  ['Is it a doctor or a nutritionist?', 'No. It is not a doctor, a nutritionist or a food expert, and it gives no health advice. It shows what the pack prints. For a health or allergy question, ask a doctor.'],
  ['Can it tell me a food is safe?', 'No. It reads labels, it does not test food. If something is not printed, the pack may still contain it.'],
  ['What if it reads something wrong?', 'It can. You always see what it read next to your photo, and you can correct it before anything is checked. If a number is unclear, it is left empty instead of guessed.'],
  ['Which languages can it read?', 'English print only, for now. Hindi and Marathi are designed but not built yet.'],
  ['Does it work without internet?', 'Yes, after you have opened it and read one pack online. Only the barcode lookup needs a connection.'],
  ['Where does barcode information come from?', 'Open Food Facts, a free public list that anyone can add to. It may be old, so those facts are marked “From the web” and what your pack prints always counts more.'],
  ['Can I download it?', 'It is not in an app store. Open it in your phone’s browser, then put it on your home screen. It opens like an app from there.'],
]
function Versions() {
  const [v, set] = useState(NOW)
  return <section className="versions" id="versions"><div className="wrap"><Tabs.Root className="say" value={String(v)} onValueChange={(x) => set(+x)}><Title lines={['One idea,', 'seven versions']} script="the sixth is real" /><Tabs.List className="vtabs" aria-label="Versions">{STEPS.map(([n], i) => <Tabs.Trigger key={n} value={String(i)} aria-label={n}>{i === v && <motion.i layoutId="ver" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}<span>{i + 1}</span></Tabs.Trigger>)}</Tabs.List>
      {STEPS.map(([n, a, b], i) => <Tabs.Content key={n} value={String(i)}><motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}><small>{n}</small><h3>{a}</h3><p>{b}</p></motion.div></Tabs.Content>)}</Tabs.Root>
    <div className="fan">{STEPS.map(([n], i) => { const far = i - v, at = Math.sign(far) * Math.min(2, Math.abs(far)); return <motion.button type="button" tabIndex={-1} key={n} aria-label={`Show ${n.toLowerCase()}`} aria-hidden={Math.abs(far) > 2 || undefined} onClick={() => set(i)} initial={false} animate={{ x: `${at * 30}%`, scale: 1 - Math.abs(at) * 0.13, rotate: at * 5, zIndex: 5 - Math.abs(far), opacity: Math.abs(far) > 2 ? 0 : 1, filter: far ? 'brightness(.72)' : 'brightness(1)' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}><img src={`/img/v${i + 1}.webp`} alt={`${n}, a phone screen`} width={390} height={844} loading="lazy" /></motion.button> })}</div></div></section>
}

/** What it is not, said plainly and early. The guide numbers and barcode facts are the only things not from the pack, so they are named here too. */
const NOT = ['A doctor', 'A nutritionist', 'A food expert', 'A food lab', 'A government service']
const Only = () => <section className="only" id="only"><div className="wrap"><Title lines={['It reads the pack.', 'Nothing more']} script="that is the whole job" />
    <div className="only-grid"><div className="only-pack"><img src="/img/f-back.webp" alt="The back of a made-up chips pack, full of small print" loading="lazy" /><p>Everything starts with this print.</p></div>
      <div className="only-does"><h3>What it does</h3><ul><li>Shows the words your pack prints, big</li><li>Says what a printed word means, like maida</li><li>Adds up the printed numbers for the whole pack</li></ul><p>Two things do not come from your pack, and they always carry their name: the daily guide for sugar and salt, from ICMR-NIN, and barcode facts, from Open Food Facts.</p></div>
      <div className="only-not"><h3>What it is not</h3><ul>{NOT.map((x) => <li key={x}><X aria-hidden />{x}</li>)}</ul><p>It gives no health advice. For a health or allergy question, ask a doctor.</p></div></div></div></section>

/** Every outside fact on this page, where it is from, and how closely we read it. */
const SOURCES: [string, string, string, string?][] = [
  ['81% looked only for the date. 1 in 3 label readers checked nutrition and ingredients', 'Vemula and others, Public Health Nutrition, 2014. 1,832 supermarket shoppers in New Delhi and Hyderabad. We read the summary, not the full paper.', 'Open the study', 'https://doi.org/10.1017/s1368980013002231'],
  ['The Supreme Court and warning signs', '3S and Our Health Society v. Union of India, 2026 INSC 1275, 26 November 2026. We read legal news reports, not the full judgment.', 'Open the report', 'https://www.verdictum.in/supreme-court/3s-and-our-health-society-v-union-of-india-and-others-2026-insc-1275-1626532'],
  ['Up to 25 g of added sugar and 5 g of salt a day, and a 5 g teaspoon', 'Dietary Guidelines for Indians, ICMR-National Institute of Nutrition, 2024. For adults. In one place it says 20 to 25 g of sugar.', 'Open the guide', 'https://nin.res.in/dietaryguidelines/pdfjs/locale/DGI_2024.pdf'],
  ['The first ingredient is the biggest, and a “may contain” line is optional', 'FSSAI Labelling and Display Regulations, 2020, version of 4 December 2026.', 'Open the rules', 'https://www.fssai.gov.in/docs/food-law/regulations/Comp_Labelling_Display_Version_IX_04_12_2026.pdf'],
  ['What an INS number means', 'The International Numbering System for food additives, as listed on Wikipedia.', 'Open the list', 'https://en.wikipedia.org/wiki/International_Numbering_System_for_Food_Additives'],
  ['46%, 43% and 15% of unhappy reviews', 'Our own count, December 2026. 302 App Store reviews of 8 similar apps, 118 of them unhappy. 200 Google Play reviews of one Indian app, 71 of them unhappy, and 100 of another, with too few unhappy ones to count. Read with Claude, an AI assistant, and counted by keyword, so treat them as a guide.', ''],
  ['4 of 6 warning photos read in full', 'Our own test at home, 25 December 2026: 26 photos of 6 real packs from one kitchen. Too small to promise anything.', ''],
]

const LABELS: [string, string][] = [['Biscuits', 'Ingredients: Refined Wheat Flour (Maida), Sugar, Palmolein, Milk Solids, Raising Agents (INS 500, INS 503), Salt. May contain traces of soy and almonds.'], ['Noodles', 'Ingredients: Wheat Flour, Palm Oil, Salt, Wheat Gluten. Tastemaker: Spices (Onion Powder, Garlic Powder), Flavour Enhancer (INS 635). Made in a facility that also handles milk and mustard.'], ['Chutney', 'Ingredients: Groundnuts (60%), Red Chilli, Garlic, Salt, Tamarind. Contains groundnut.']]
const ADD = ['maida', 'palmolein', 'whey', 'groundnut', 'INS 621', 'may contain sesame']
const cut = (t: string, words: string[]) => { const w = [...new Set(words)].filter(Boolean).sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return w.length ? t.split(new RegExp(`(${w.join('|')})`, 'gi')) : [t] }
function TypeIt() {
  const [t, set] = useState(LABELS[0][1]), [note, setNote] = useState(''), area = useRef<HTMLTextAreaElement>(null), finds = useMemo(() => checkAll(t, [...ALLERGENS, ...CHOICES]), [t]), first = firstIngredient(t), add = readAdditives(t).filter((a) => a.name)
  const own = !LABELS.some(([, x]) => x === t), write = (x: string) => { set(x); setNote('') }
  const paste = async () => { try { const x = (await navigator.clipboard.readText()).trim(); if (x) write(x.slice(0, 3000)); else setNote('Nothing is copied yet.') } catch { area.current!.focus(); area.current!.select(); setNote('Your browser asks you to paste by hand. Press Ctrl and V.') } }
  return <section className="typeit"><div className="wrap"><div className="split"><Title lines={['Try any label']} script="go on, type" /><p className="lead">Got a pack beside you? Type what it prints, or paste it. The words we know light up as you go.</p></div>
    <div className="bench"><div className="desk"><div className="chips" role="group" aria-label="What to read"><button type="button" aria-pressed={own} onClick={() => { write(''); area.current!.focus() }}><PenLine />Type my own</button>{LABELS.map(([n, x]) => <button type="button" key={n} aria-pressed={t === x} onClick={() => write(x)}>{n}</button>)}</div>
        <label className="sheet"><span className="sr">Label text</span><span className="ghost" aria-hidden>{cut(t, finds.map((f) => f.word)).map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x))}{'\n '}</span><textarea ref={area} value={t} maxLength={3000} spellCheck={false} placeholder="Ingredients: wheat flour, sugar, palmolein…" onChange={(e) => write(e.target.value)} /></label>
        <div className="adds"><span>Add a word</span>{ADD.map((x) => <button type="button" key={x} onClick={() => write(t.trim() ? `${t.trim().replace(/[,.]$/, '')}, ${x}` : `Ingredients: ${x}`)}><Plus />{x}</button>)}</div>
        <div className="tools"><button type="button" onClick={paste}><ClipboardPaste />Paste</button><button type="button" onClick={() => { write(''); area.current!.focus() }}><Eraser />Clear</button><a href="/app/?open=scan"><Camera />Use a photo</a><p role="status">{note}</p></div></div>
      <div className="out"><p className="count" role="status"><b>{finds.length}</b> {finds.length === 1 ? 'thing' : 'things'} found</p><AnimatePresence initial={false} mode="popLayout">{finds.map((f) => <motion.div layout key={f.avoid} className={f.kind} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}><small>{f.kind === 'contains' ? 'Contains' : f.kind === 'may' ? 'May contain' : 'Look again'}</small><b>{f.avoid}</b><span>printed as “{f.word}”</span></motion.div>)}</AnimatePresence>{!finds.length && <p>{t.trim() ? 'Nothing we know is printed here. That does not mean the food is free from it.' : 'Start typing, or tap a word under the box.'}</p>}
        <p className="extra">{first && <>Printed first: <b>{first}</b>. </>}{add.map((a) => <span key={a.code}><b>INS {a.code}</b> is {a.name!.replace(/^([A-Z])(?=[a-z])/, (c) => c.toLowerCase())}. {a.job}. </span>)}</p></div></div></div></section>
}

const WORDS = [['Palmolein', 'palm oil'], ['Casein', 'milk'], ['Maida', 'refined wheat flour'], ['Groundnut', 'peanut'], ['INS 621', 'MSG'], ['Sooji', 'wheat'], ['Whey', 'milk'], ['INS 330', 'citric acid'], ['Khoya', 'milk']]
const RULES: [string, string, string][] = [['46%', 'of 71 unhappy reviews of one Indian app mention price.', 'So there is nothing to pay'], ['43%', 'of 118 unhappy App Store reviews mention price or trials.', 'So you scan first, no questions'], ['15%', 'of those 71 Indian reviews mention sign-up or login.', 'So there is no account']]

const LINKS = [['how', 'How it works'], ['app', 'The app'], ['versions', 'Versions'], ['story', 'Case study'], ['faq', 'Questions']]
/** Three pieces: far apart at the top of the page, side by side once you scroll. */
function Menu() {
  const [near, setNear] = useState(false), [open, setOpen] = useState(false), [at, setAt] = useState<string>(), burger = useRef<HTMLButtonElement>(null)
  useEffect(() => { const f = () => { setNear(scrollY > 140); setAt(LINKS.findLast(([id]) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight * 0.4)?.[0]) }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); burger.current!.focus() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [open])
  const links = (slide: boolean) => LINKS.map(([id, t]) => <a key={id} href={`#${id}`} aria-current={at === id ? 'location' : undefined} onClick={() => setOpen(false)}>{slide && at === id && <motion.i layoutId="here" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}<span>{t}</span></a>)
  const move = { layout: 'position', layoutDependency: near, transition: { type: 'spring', stiffness: 210, damping: 27 } } as const
  return <motion.header layoutRoot className="menu" data-near={near || undefined}><motion.a {...move} href="/" className="logo"><img src="/logo.svg" alt="" width={40} height={40} />What’s Inside?</motion.a><nav className="links" aria-label="Main">{links(true)}</nav><motion.div {...move} className="end"><Pill href={APP}>Open the app</Pill><button ref={burger} type="button" className="burger" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>{open ? <X /> : <Equal />}</button></motion.div>{open && <nav className="drop" aria-label="Menu">{links(false)}<Pill href={APP} kind="lime">Open the app</Pill></nav>}</motion.header>
}

/** One big sentence with small pictures inside it. The words fill in and the pictures change as you scroll. */
const TURN = ['noodles', 'biscuits', 'choco', 'masala', 'milk']
function Sentence() {
  const box = useRef<HTMLDivElement>(null), [i, set] = useState(0)
  useEffect(() => { if (calm) return; const t = ScrollTrigger.create({ trigger: box.current, start: 'top bottom', end: 'bottom top', onUpdate: (q) => set(Math.min(TURN.length - 1, Math.floor(q.progress * TURN.length))) }); return () => t.kill() }, [])
  const w = (t: string) => t.split(' ').map((x, k) => <span className="w" key={x + k}>{x} </span>)
  return <div className="sentence" ref={box}><h2>{w('Photograph the back of a')}<span className="pic pk" aria-hidden><AnimatePresence initial={false}><motion.img key={TURN[i]} src={`/img/f-${TURN[i]}.webp`} alt="" initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '-110%' }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} /></AnimatePresence></span> {w('pack. The')}<span className="pic tiny" aria-hidden><small>tiny print</small></span> {w('gets big and')}<span className="pic who" aria-hidden><u>A</u><u>K</u></span> {w('everyone at home gets checked.')}</h2>
    <p>Made for people who shop for someone else</p><ul>{['Parents', 'Allergies', 'Tired eyes', 'Shared kitchens'].map((x) => <li key={x}>{x}</li>)}</ul><Pill href="/app/">Try your own pack</Pill></div>
}

function Site() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { if (calm) return; const l = new Lenis({ anchors: { offset: -90 }, lerp: 0.12 }); l.on('scroll', ScrollTrigger.update); const tick = (t: number) => l.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); return () => { gsap.ticker.remove(tick); l.destroy() } }, [])
  useGSAP(() => {
    if (calm) return
    const all = <T extends HTMLElement>(q: string) => gsap.utils.toArray<T>(q), wide = innerWidth > 900
    // hero: the words rise, the handwriting is drawn, the packs come up with the sun
    gsap.timeline({ defaults: { ease: 'power4.out' } }).from('.sm, .mb', { yPercent: 60, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, 0.1).fromTo('.hand', { clipPath: 'inset(-40% 100% -40% -5%)' }, { clipPath: 'inset(-40% -12% -40% -5%)', duration: 1, ease: 'power2.inOut' }, 0.6)
      .from('.lp', { yPercent: 40, autoAlpha: 0, duration: 1 }, 0.25).from('.t1, .t4', { x: 90, yPercent: 40, rotate: 0, autoAlpha: 0, duration: 1, stagger: 0.12 }, 0.45).from('.t2, .t3', { x: -90, yPercent: 40, rotate: 0, autoAlpha: 0, duration: 1, stagger: 0.12 }, 0.45).from('.hero-say, .hero > .pill', { y: 20, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 0.8)
    // the hand-over: the bread glides out of the hero into its place in Pick up any pack, which then fills in around it
    {
      const $ = (q: string) => root.current!.querySelector<HTMLElement>(q)!, trio = $('.trio'), t4 = $('.t4'), pack = $('.pk-pack'), pick = $('.pickup')
      // layout boxes ignore transforms, so these stay right while things move. Bread is the first pack in PickUp: 0.6 wide, tilted -6; in the hero it is tilted -10
      const from = () => ({ x: trio.offsetLeft - trio.offsetWidth / 2 + t4.offsetLeft + t4.offsetWidth / 2, y: trio.offsetTop + t4.offsetTop + t4.offsetHeight / 2 })
      const show = (done: boolean) => { gsap.set(pack, { opacity: done ? 1 : 0 }); gsap.set('.fly', { autoAlpha: done ? 0 : 1 }) }
      show(false)
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: pick, start: () => 0, end: 'top top', scrub: true, invalidateOnRefresh: true, onUpdate: (q) => show(q.progress === 1), onRefresh: (q) => show(q.progress === 1) } })
        .fromTo('.fly', { x: 0, y: 0, scale: 1, rotation: 0, transformOrigin: () => `${t4.offsetLeft + t4.offsetWidth / 2}px ${t4.offsetTop + t4.offsetHeight / 2}px` }, { x: () => pack.offsetLeft - from().x, y: () => pick.offsetTop + pack.offsetTop - $('.hero').offsetTop - from().y, scale: () => (pack.offsetWidth * 0.6) / t4.offsetWidth, rotation: 4, duration: 1, ease: 'sine.inOut' }, 0)
        .fromTo('.pk-photo, .pk-say, .pk-lens, .pk-nav, .pk-lead', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.7)
    }
    gsap.fromTo('.sentence .w, .sentence .pic', { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.sentence', start: 'top 82%', end: 'top 30%', scrub: 0.4 } })
    // the three steps act themselves out once: scan, magnify, check
    gsap.timeline({ scrollTrigger: { trigger: '.how ol', start: 'top 60%' } }).fromTo('.shot > s', { top: '14%', autoAlpha: 1 }, { top: '88%', duration: 1.1, ease: 'sine.inOut', repeat: 3, yoyo: true }, 0.5).to('.shot > s', { autoAlpha: 0, duration: 0.3 }).from('.two > div', { scale: 0.3, duration: 0.8, ease: 'back.out(1.6)' }, 1.1).from('.three p', { x: 60, autoAlpha: 0, duration: 0.5, stagger: 0.18, ease: 'power3.out' }, 1.6)
    // every headline
    all('main .title').forEach((t) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 84%' } }).from(t.querySelectorAll('.ln > span'), { yPercent: 115, duration: 0.9, ease: 'power4.out', stagger: 0.09 })
      const s = t.querySelector('.script'); if (s) tl.fromTo(s, { clipPath: 'inset(-40% 100% -40% -5%)' }, { clipPath: 'inset(-40% -12% -40% -5%)', duration: 0.9, ease: 'power2.inOut' }, 0.45)
    })
    // words slide only while you scroll, so nothing moves by itself
    all('.belt > div').forEach((r, i) => gsap.fromTo(r, { xPercent: i ? -34 : 0 }, { xPercent: i ? 0 : -34, ease: 'none', scrollTrigger: { trigger: '.belt', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }))
    gsap.from('.how ol li', { y: wide ? 90 : 0, rotate: (i) => (wide ? (i - 1) * 5 : 0), autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.how ol', start: 'top 82%' } })
    all('.bento > *').forEach((c) => gsap.from(c, { scale: 0.88, y: 60, ease: 'none', scrollTrigger: { trigger: c, start: 'top 100%', end: 'top 62%', scrub: 0.5 } }))
    all('.bento .drift, .last .photo img').forEach((c) => gsap.fromTo(c, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: c.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }))
    if (wide) gsap.from('.device', { yPercent: 16, rotate: 5, ease: 'none', scrollTrigger: { trigger: '.play', start: 'top 90%', end: 'top 10%', scrub: 0.6 } })
    gsap.from('.crowd svg', { scale: 0, duration: 0.5, ease: 'back.out(2)', stagger: { each: 0.012, from: 'random' }, scrollTrigger: { trigger: '.crowd', start: 'top 78%' } })
    gsap.fromTo('.crowd svg:nth-child(n + 82)', { fill: '#0f3d2b' }, { fill: '#d6f26a', duration: 0.4, stagger: 0.05, scrollTrigger: { trigger: '.crowd', start: 'top 45%' } })
    // rule cards stack: each one shrinks back as the next slides over it
    if (wide) all('.rules li').slice(0, -1).forEach((c, i, a) => gsap.to(c.firstElementChild, { scale: 0.9 + i * 0.03, ease: 'none', scrollTrigger: { trigger: a[i + 1] ?? c.nextElementSibling, start: 'top 85%', end: 'top 20%', scrub: true } }))
    all('.never li').forEach((li) => gsap.fromTo(li.querySelector('b'), { '--cut': '0%' }, { '--cut': '100%', ease: 'none', scrollTrigger: { trigger: li, start: 'top 72%', end: 'top 45%', scrub: 0.4 } }))
    gsap.from('.word span', { yPercent: 105, ease: 'none', stagger: 0.06, scrollTrigger: { trigger: '.word', start: 'top 100%', end: 'bottom 100%', scrub: 0.6 } })
  }, { scope: root })
  return <div ref={root}><Menu />
    <main><div className="scene"><Hero />
      <PickUp /></div>
      <section className="belt" aria-label="Words the app knows">{[0, 1].map((r) => <div key={r}>{[...WORDS, ...WORDS].map(([a, b], i) => <span key={i} aria-hidden={i >= WORDS.length || r === 1 || undefined}><b>{a}</b> means {b}</span>)}</div>)}</section>
      <section className="how" id="how"><div className="wrap"><Sentence />
        <ol tabIndex={0} aria-label="Three steps"><li><div className="shot"><em>Photograph</em><img src="/img/f-back.webp" alt="" loading="lazy" /><i /><i /><i /><i /><s /></div><h3>1. Take a photo</h3><p>Of the small print. It is read on your phone and never uploaded.</p></li><li><div className="shot two"><em>See it big</em><div><small>May contain</small><b>nuts</b><small>printed on the pack</small></div></div><h3>2. See what matters</h3><p>The most serious printed line comes first. If a word is unclear, it asks you to look.</p></li><li><div className="shot three"><em>Decide</em><p className="w"><u>K</u>May contain nuts. Kabir avoids tree nuts</p><p><u>A</u>Asha: nothing on the list is printed</p><p className="t"><b>119</b> days left</p></div><h3>3. Decide for everyone</h3><p>Each person gets their own line, with the days left and the salt in the whole pack.</p></li></ol></div></section>
      <Only />
      <section className="what"><div className="wrap bento"><a className="tall photo" href="#play"><img className="drift" src="/img/home.webp" alt="Two people cooking together" loading="lazy" /><div><h3>One scan, everyone checked</h3><p>Add the people you feed and what they avoid.</p></div><Orb /></a><div className="limey"><div><h3>Meet the lens</h3><p>Words in the lens are printed on your pack.</p></div><img className="drift" src="/img/lens.webp" alt="The result screen, with a lens over a chips pack" loading="lazy" /></div><div className="marks"><svg viewBox="0 0 230 110" aria-hidden><g fill="#fff" strokeWidth="8"><rect x="6" y="6" width="96" height="96" rx="10" stroke="#0a7a2f" /><rect x="126" y="6" width="96" height="96" rx="10" stroke="#7a3b12" /></g><circle cx="54" cy="54" r="26" fill="#0a7a2f" /><path d="M174 29 202 78H146Z" fill="#7a3b12" /></svg><h3>Veg or non-veg?</h3><p>The mark from the front of the pack, right beside the answer.</p></div><div className="soon"><img src="/img/f-bread.webp" alt="" loading="lazy" /><div><h3>Use this first</h3><p>Your packs, sorted by their printed date.</p></div></div></div></section>
      <Play />
      <OnPhone />
      <Star />
      <section className="problem" id="story"><div className="wrap"><div className="split"><Title lines={['81 in 100', 'read only the date']} script="in one 2014 study" /><p className="lead">Researchers asked 1,832 supermarket shoppers in New Delhi and Hyderabad. Most of them, 81%, looked only for the manufacturing or expiry date.</p></div><div className="crowd" role="img" aria-label="100 packs. 81 are green, 19 are lime.">{Array.from({ length: 100 }, (_, i) => <Mini key={i} />)}</div><div className="facts"><p><b>1 in 3</b>label readers checked nutrition and ingredients. Most shoppers lacked nutrition knowledge or found it too technical.</p><p><b>26 Nov 2026</b>The Supreme Court told FSSAI to require High Sugar, High Salt and High Fat signs on packs. No limits are set yet. <a href="#sources">2026 INSC 1275</a></p><p><b>1,832</b>shoppers answered at supermarkets in two cities. <a href="https://doi.org/10.1017/s1368980013002231">Read the study: Public Health Nutrition, 2014</a></p></div></div></section>
      <section className="rules"><div className="wrap"><Title lines={['602 reviews', 'wrote the rules']} script="what annoyed people" /><ul tabIndex={0} aria-label="What the reviews taught us">{RULES.map(([n, a, b]) => <li key={n}><div><b>{n}</b><p>{a}</p><strong>{b}</strong></div></li>)}</ul><p className="src">302 App Store reviews of 8 similar apps and 300 Google Play reviews from India, read with Claude, an AI assistant. Themes were counted by keyword, so treat the numbers as a guide.</p></div></section>
      <Versions />
      <section className="never"><div className="wrap panel"><Title lines={['What it will', 'never say']} script="honestly" /><ul>{NEVER.map(([a, b]) => <li key={a}><p><b>{a}</b></p><span>{b}</span></li>)}</ul></div></section>
      <TypeIt />
      <section className="status"><div className="wrap"><Title lines={['Works now.', 'And not yet.']} script="no secrets" /><div className="cols"><div><h3>The app does now</h3><ul><li>Reading photos of the back, front and date, on your device</li><li>Finding the veg or non-veg mark in a photo</li><li>Checking it for each person, including “may contain”</li><li>Pointing out a * and the note it leads to</li><li>Dates, portions, comparing and a weekly view</li><li>Barcode lookup in a free public list</li><li>Dark mode and three text sizes</li></ul></div><div><h3>Not yet</h3><ul><li>It is an early version. Nobody outside the project has tested it</li><li>It was tried on one Android phone, not yet on an iPhone</li><li>Curved, shiny or handwritten print often misreads. In our first kitchen test, 2 of 6 photos with an allergy warning missed nuts. It reads better now, but it can still miss a word</li><li>It reads English only</li><li>Reading hard packs with AI is designed, not built</li><li>No recall list, and no messages when a date is near</li></ul></div></div></div></section>
      <section className="sources" id="sources"><div className="wrap split"><Title lines={['Check us', 'too']} script="every source" /><ul>{SOURCES.map(([a, b, c, u]) => <li key={a}><h3>{a}</h3><p>{b}</p>{u && <a href={u} target="_blank" rel="noreferrer">{c}<span className="sr"> (new tab)</span></a>}</li>)}</ul></div></section>
      <section className="faq" id="faq"><div className="wrap split"><Title lines={['Good', 'questions']} script="ask away" /><div>{FAQ.map(([q, a]) => <details key={q} name="faq"><summary>{q}<span><Plus /></span></summary><p>{a}</p></details>)}</div></div></section>
      <section className="last"><div className="photo"><img src="/img/aisle.webp" alt="" loading="lazy" /></div><Title lines={['Ready for your', 'next pack?']} script="look inside" /><Pill href={APP} kind="lime">Open the app</Pill></section></main>
    <footer><div className="wrap"><p className="lead">It only tells you what the pack prints. It is not a doctor, a nutritionist or a food expert.</p><nav aria-label="Footer"><a href="#how">How it works</a><a href={APP}>Open the app</a><a href="/app/">Try the demo</a><a href="#versions">Versions</a><a href="#story">Case study</a><a href="#sources">Sources</a><a href="#faq">Questions</a></nav><p className="src">UI/UX design, an interactive demo and an early web app, 16 November to 27 December 2026. Designed in Figma and built with React, with Claude as an assistant. The packs, and the people called Asha and Kabir, are made up. The people in the photos have no link to this project. Bread photo: Nick Saltmarsh, CC BY, changed. Not an FSSAI service. Always check the pack yourself.</p></div><div className="word" aria-hidden>{[...'What’s inside?'].map((c, i) => <span key={i}>{c === ' ' ? '\u00a0' : c}</span>)}</div></footer></div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user"><Site /></MotionConfig></StrictMode>)
