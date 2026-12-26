import { useEffect, useMemo, useRef, useState, useDeferredValue } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Camera, Globe, Pencil, Scale, ScanBarcode, ChevronRight, CircleAlert, Clock, Ellipsis, History, Undo2, Minus, Package, FlaskConical, Image as Pic, Keyboard, Plus, Search as Mag, TriangleAlert, Users, Wheat, X, Download, Upload, Trash2, ShieldCheck, Sparkles, ScanLine } from 'lucide-react'
import { ALLERGENS, CHOICES, EATS, HEAD, checkAll, firstIngredient, flatLabel, foundWords, search, readDate, readNutrition, salt, saltShare, tidy, todayIso, addDays, byDay, dayName, logFrom, trim, GROUPS } from './engine.ts'
import { KINDS, kindOf, type Log, type Close, type Pack, type Person } from './data.ts'
import { Choose, phone } from './camera.tsx'
import { stars } from './claims.ts'
import { FrontBack, InYourDay } from './front.tsx'
import { DEMO, byDate, day, left, useStore, damaged, forget, release } from './store.tsx'
import { Btn, Chip, Img, Lens, MarkIcon, Round, Seg, allergyLine, judge, markSays, uid, useNav, type Tone } from './ui.tsx'
import { Correct, DateSheet, EatSheet, IngredientsSheet, Line, MarkSheet, MoreSheet, NutritionSheet, SampleSheet } from './sheets.tsx'
import { canReadBarcode, lookUp, listBox, readBarcode, readPhotos, thumb, type Reading, type Spot } from './read.ts'

/** The way out on a phone. Hidden in the copy that already sits inside the website. */
const Out = () => DEMO ? null : <a className="out" href="/"><Globe />Demo. Back to website</a>
const spring = { type: 'spring', stiffness: 300, damping: 26 } as const
const when = (p: Pack) => { const n = left(p); if (!p.text.trim()) return 'Not read yet'; return n === undefined ? 'No date yet' : n < 0 ? `${-n} days past` : n === 0 ? 'Today' : n === 1 ? '1 day left' : `${n} days left` }
const short = (p: Pack, people: Person[]) => { const v = judge(p, people), r = v.rows.find((x) => x.flag); return r?.text ?? firstIngredient(p.text)?.replace(/^/, 'First: ') ?? 'Open to see more' }

const bits = (a: string[]) => [...new Set(a.map((x) => x.toLowerCase()))].slice(0, 3).join(', ')
/** The one label fact that matters most for these people. */
const fact = (p: Pack, people: Person[]): [string, Tone] => {
  const rows = judge(p, people).rows, all = rows.flatMap((r) => r.finds), of = (k: string) => all.filter((f) => f.kind === k), diet = rows.map((r) => r.diet).find((x) => x && x.tone !== 'plain')
  const has = [...of('contains').map((f) => f.avoid), ...(diet?.kind === 'no' && diet.word ? [diet.word] : [])]
  if (has.length) return [`Contains ${bits(has)}`, 'bad']
  if (of('may').length) return [`May contain ${bits(of('may').map((f) => f.word))}`, 'warn']
  if (of('unsure').length) return [`Look again at “${of('unsure')[0].word}”`, 'warn']
  if (diet) return [diet.text, diet.tone]
  if (!p.text.trim()) return ['No ingredients yet', 'warn']
  if (rows.some((r) => r.tone === 'warn')) return ['Please check the pack', 'warn']
  if (rows.some((r) => r.diet?.kind === 'unmarked')) return [p.noMark ? 'No veg mark found' : 'Veg mark not checked', 'plain']
  // for one person, a food they do not avoid would only look like a warning
  if (people.length === 1 && people[0].avoids.length) return ['Nothing on the list', 'plain']
  const any = checkAll(p.text, ALLERGENS), yes = any.filter((f) => f.kind === 'contains')
  return [yes.length ? `Contains ${bits(yes.map((f) => f.avoid))}` : any.length ? `May contain ${bits(any.map((f) => f.word))}` : `First: ${firstIngredient(p.text) ?? 'not read'}`, 'plain']
}
/** A pack on the shelf: soft colour for its kind of food, weight, one fact, days left. */
function Card({ p, people, tag, onClick }: { p: Pack; people: Person[]; tag?: string; onClick: () => void }) {
  const [say, tone] = fact(p, people), n = left(p), chip = tag ?? (p.grams ? `${p.grams} ${p.unit ?? 'g'}` : '')
  return <motion.button type="button" layout className="card" data-kind={kindOf(p)} onClick={onClick} whileTap={{ scale: 0.97 }}><i><Img p={p} />{chip && <em>{chip}</em>}</i><b>{p.name}</b><small className={tone}>{say}</small><small className={n !== undefined && n < 0 ? 'warn' : ''}>{when(p)}</small></motion.button>
}

const avoidsOf = (people: Person[]) => people.flatMap((p) => p.avoids)
/** A shelf the packs stand on. */
function Shelf({ packs, under, onPick }: { packs: Pack[]; under: (p: Pack) => [string, Tone | '']; onPick: (p: Pack) => void }) {
  return <div className="shelf">{packs.map((p) => { const [t, tone] = under(p); return <motion.button type="button" layout key={p.id} whileTap={{ scale: 0.95 }} onClick={() => onPick(p)}><i data-kind={kindOf(p)}><Img p={p} /></i><b>{p.name}</b><small className={tone}>{t}</small></motion.button> })}</div>
}
/** The word of the day changes with the date and with every new pack. */
const wordNow = (n: number, packs: number) => n && (Math.floor(Date.parse(todayIso()) / 864e5) + packs) % n

export function Home() {
  const { s, d } = useStore(), { go, say } = useNav(), [who, set] = useState('')
  const people = who ? s.people.filter((p) => p.id === who) : s.people, packs = [...s.packs].sort(byDate).sort((a, b) => +!!a.text.trim() - +!!b.text.trim()), one = people.length === 1 && who ? people[0] : null, t = todayIso()
  const old = packs.find((p) => (left(p) ?? 0) < 0 && s.kept?.[p.id] !== t), soon = packs.find((p) => { const n = left(p); return n !== undefined && n >= 0 && n < 8 }), n = old && -left(old)!
  const words = foundWords(s.packs, avoidsOf(s.people)), w = words[wordNow(words.length, s.packs.length)]
  return <div className="home"><header className="top hold"><div className="htop"><h1>What are you holding?</h1><Round label="History" onClick={() => go('history')}><History /></Round><Out /></div>
      <div className="holding"><motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => go('scan')}><motion.img src="/img/f-back.webp" alt="" initial={{ rotateY: 80 }} animate={{ rotateY: 0 }} transition={{ ...spring, delay: 0.15 }} /><span><Camera /><b>Scan</b>the back</span></motion.button>
        <button type="button" onClick={() => go('scan', { ask: 'barcode' })}><ScanBarcode />Barcode</button><button type="button" onClick={() => go('scan', { ask: 'type' })}><Keyboard />Type it</button></div>
      <nav className="for" aria-label="Who is it for?">{s.people.map((p) => <button type="button" key={p.id} aria-pressed={who === p.id} onClick={() => set(who === p.id ? '' : p.id)}><em>{p.name[0]}</em>For {p.name}</button>)}{!s.people.length && <button type="button" onClick={() => go('person')}><Plus />Add a person</button>}{s.packs.length > 0 && <button type="button" onClick={() => go('guest')}><Plus />A guest</button>}</nav></header>
    {!packs.length ? <>
      <h2>Where small print hides</h2><ul className="pad hides">{[['Back panel', 'Ingredients'], ['Last line', '“May contain”'], ['Seam or top', 'The date']].map(([a, b]) => <li key={a}><small>{a}</small><b>{b}</b></li>)}</ul>
      <div className="pad stack"><Line icon={<Sparkles />} title="No pack near you?" note="Choose one of ours to read" onClick={() => go('scan', { ask: 'sample' })} /><Line icon={<Package />} title="See a full kitchen" note="Ten sample packs, two people" onClick={() => d({ t: 'samples' })} /><p className="fine">This is a demo, not the real app. No account. Your photos are read on this phone. This app only shows what the pack prints. It is not a doctor or a nutritionist. It can make mistakes, so always check the pack.</p></div></> : <>
      <div className="pad"><AnimatePresence mode="popLayout" initial={false}>{old ? <motion.section key={old.id} className="ask" exit={{ x: 160, opacity: 0 }}><Img p={old} /><div><small className="warn">{n === 1 ? '1 day' : `${n} days`} past its date</small><h2>Is this {old.name.toLowerCase()} still here?</h2><div className="two"><Btn onClick={() => d({ t: 'gone', id: old.id, label: `${old.name} taken off your shelf`, why: 'gone' })}>It is gone</Btn><Btn kind="edge" onClick={() => { d({ t: 'set', patch: { kept: { ...s.kept, [old.id]: t } } }); say('We will ask again tomorrow') }}>Still here</Btn></div></div></motion.section>
        : soon ? <motion.button type="button" key={soon.id} className="ask" whileTap={{ scale: 0.98 }} onClick={() => go('result', { id: soon.id })} exit={{ opacity: 0 }}><Img p={soon} /><div><small>{when(soon)}</small><h2>Use the {soon.name.toLowerCase()} first</h2></div><ChevronRight /></motion.button> : null}</AnimatePresence></div>
      {w && <motion.button type="button" className="found" whileTap={{ scale: 0.98 }} onClick={() => go('word', { w: w.word })}><div><small>Found in your small print</small><b>{w.word}</b><p>{w.says} Printed on {w.on.length === 1 ? 'one of your packs' : `${w.on.length} of your packs`}.</p></div><span>{w.on.slice(0, 3).map((o) => <Img key={o.id} p={s.packs.find((p) => p.id === o.id)!} />)}</span></motion.button>}
      <div className="shead"><h2>{one ? `On your shelf, for ${one.name}` : 'On your shelf'}</h2><button type="button" onClick={() => go('food', { tab: 'all' })}>See all {packs.length}</button></div>
      <Shelf packs={packs} under={(p) => one ? fact(p, people) : [when(p), !p.text.trim() || (left(p) ?? 1) < 0 ? 'warn' : '']} onPick={(p) => go('result', { id: p.id })} />
      <div className="pad"><Line icon={<Mag />} title="Find a pack on your shelf" note="By name or by ingredient" onClick={() => go('search')} /></div></>}</div>
}

/** One printed word, made big. */
export function WordView({ at }: { at: string }) {
  const { s } = useStore(), { go, back } = useNav(), words = foundWords(s.packs, avoidsOf(s.people)), [i, set] = useState(() => Math.max(0, words.findIndex((w) => w.word === at))), w = words[i % Math.max(1, words.length)]
  useEffect(() => { if (!w) back() }, [!w])
  if (!w) return null
  return <article className="wordv" style={{ '--n': w.word.length } as React.CSSProperties}><header className="top"><div className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><b>Found in your small print</b></div>
      <AnimatePresence mode="wait" initial={false}><motion.div key={w.word} initial={{ rotateX: -70, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 60, opacity: 0 }} transition={{ duration: 0.22 }} aria-live="polite"><h1>{w.word}</h1><h2>{w.says}</h2><p>{w.more}</p></motion.div></AnimatePresence></header>
    <div className="pad stack"><h2>Printed on {w.on.length === 1 ? 'one of your packs' : `${w.on.length} of your packs`}</h2>{w.on.map((o) => { const p = s.packs.find((x) => x.id === o.id)!; return <motion.button type="button" key={p.id} className="hit" whileTap={{ scale: 0.98 }} onClick={() => go('result', { id: p.id })}><Img p={p} /><span><b>{p.name}</b><mark>{o.printed}</mark></span><ChevronRight /></motion.button> })}
      {w.word === 'Palmolein' && <p className="note"><b>A word that hides it</b><br />Some packs print only “vegetable oil”. Then nobody can tell from the pack which oil it is.</p>}</div>
    {words.length > 1 && <footer className="action"><Btn onClick={() => set(i + 1)}>Next word</Btn></footer>}</article>
}

/** A quick look for a visitor. Nothing about them is saved. */
export function Guest() {
  const { s } = useStore(), { go, back } = useNav(), [av, set] = useState<string[]>([]), [own, setOwn] = useState(''), all = own.trim() ? [...av, own.trim()] : av
  const tog = (a: string) => set((v) => v.includes(a) ? v.filter((x) => x !== a) : [...v, a]), hit = (p: Pack) => checkAll(p.text, all), open = (p: Pack) => go('result', { id: p.id })
  const blank = s.packs.filter((p) => !p.text.trim()), read = s.packs.filter((p) => p.text.trim()), yes = read.filter((p) => hit(p).length), no = read.filter((p) => !hit(p).length)
  return <div className="guestv"><header className="top"><div className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><b>A guest is visiting</b></div><h1>What do they avoid?</h1><div className="chips">{ALLERGENS.map((a) => <Chip key={a} on={av.includes(a)} set={() => tog(a)}>{a}</Chip>)}</div><label className="field"><span>Something else</span><input value={own} placeholder="For example, jaggery" onChange={(e) => setOwn(e.target.value)} /></label></header>
    {!all.length ? <p className="pad">Choose one or more. We look through the {s.packs.length} packs on your shelf.</p> : <>
      <h2 aria-live="polite">{yes.length ? `Printed on ${yes.length} ${yes.length === 1 ? 'pack' : 'packs'}` : 'Not printed on any pack here'}</h2>{yes.length > 0 && <div className="tray"><Shelf packs={yes} under={(p) => { const f = hit(p)[0]; return [`${f.kind === 'contains' ? 'Contains' : f.kind === 'may' ? 'May contain' : 'Look at'} ${f.word.toLowerCase()}`, f.kind === 'contains' ? 'bad' : 'warn'] }} onPick={open} /></div>}
      {no.length > 0 && <><h2>Not printed on {yes.length ? 'the other ' : ''}{no.length}</h2><Shelf packs={no} under={() => ['Not printed', '']} onPick={open} /></>}
      {blank.length > 0 && <p className="pad fine">No ingredients saved yet for {blank.map((p) => p.name).join(', ')}.</p>}
      <p className="note">Not printed does not mean not there. Read the pack together.</p></>}
    <div className="pad"><Btn onClick={back}>Done, forget this guest</Btn></div></div>
}

export function People() {
  const { s } = useStore(), { go } = useNav()
  return <div className="people"><header className="top"><h1>People</h1><p>We check every pack for each of them.</p></header><div className="pad stack">{!s.people.length && <div className="none"><Users /><h2>Nobody here yet</h2><p>Add yourself first. Then every pack is checked for what you avoid.</p></div>}
    {s.people.map((p) => { const n = s.packs.filter((x) => judge(x, [p]).rows[0].flag).length; return <motion.button type="button" key={p.id} className="line who" whileTap={{ scale: 0.98 }} onClick={() => go('person', { id: p.id })}><em>{p.name[0]}</em><span><b>{p.name}</b><small>{p.avoids.length ? `Avoids ${p.avoids.join(', ').toLowerCase()}` : 'Avoids nothing yet'}. Eats {(EATS.find(([k]) => k === p.eats) ?? EATS[0])[1].toLowerCase()}</small>{s.packs.length > 0 && <small className={n ? 'warn' : ''}>{n === 1 ? '1 pack needs a look' : `${n || 'No'} packs need a look`}</small>}</span><ChevronRight className="go" /></motion.button> })}
    <Line icon={<Plus />} title="Add a person" note="And what they avoid" onClick={() => go('person')} />{s.packs.length > 0 && <Line icon={<Users />} title="A guest is visiting" note="Check your shelf for them. Nothing is saved" onClick={() => go('guest')} />}</div></div>
}

type Shot = { file?: Blob; url: string }
/** Below this the reader is guessing at some words, so the answer says that we could not read all of it.
 *  shortcut: set from 26 photos of 6 real packs, raise or lower it after about 50. */
const CLEAR = 75
/** Everything we take from the words themselves. */
const printed = (text: string) => { const date = readDate(text), g = text.match(/(?:net|wt|weight|quantity|qty)[^0-9]{0,12}(\d{2,4}) ?(g|ml)\b/i); return { text, useBy: date?.iso, dateBy: date ? 'print' as const : undefined, nut: readNutrition(text), grams: g ? +g[1] : undefined, unit: g?.[2].toLowerCase() === 'ml' ? 'ml' as const : 'g' as const } }
const BAD = { dark: 'This photo is too dark to read. Find more light, and take it again.', shine: 'Shine covers the words. Tilt the pack, and take it again.', blur: 'This photo is too blurry to read. Hold still, and take it again.', far: 'The print is too small in this photo. Move closer, and take it again.' }
type Lit = { pack: Pack; urls: string[]; words: Spot[]; sure: boolean; dim: Reading['dim']; why: Reading['why'] }
const NAMES = ['Front', 'Back', 'Date']
const LATER = 'Pack to read later'
export function Scan({ ask, over }: { ask?: string; over?: string }) {
  const { s, d } = useStore(), again = s.packs.find((p) => p.id === over), { go, back, sheet, close, say } = useNav(), [mark, setMark] = useState(false), [shots, set] = useState<(Shot | undefined)[]>([]), [busy, setBusy] = useState<number | null>(null), [err, setErr] = useState(''), input = useRef<HTMLInputElement>(null), slot = useRef(1), [draft, setDraft] = useState<Pack | null>(null), [lit, setLit] = useState<Lit | null>(null), stop = useRef<AbortController>(null)
  const open = (cam: boolean) => { const x = input.current; if (!x) return void setTimeout(open, 50, cam); x.value = ''; if (cam) x.setAttribute('capture', 'environment'); else x.removeAttribute('capture'); x.click() }
  const pick = (i: number) => { slot.current = i; sheet(`${NAMES[i]} of the pack`, <Choose take={() => { close(); open(true) }} files={() => { close(); open(false) }} done={(f) => { close(); add(f) }} />) }
  const add = (f?: File) => { if (!f) return; setErr(''); const y = shots.map((x) => (x?.url.startsWith('/img/') ? undefined : x)); y[slot.current] = { file: f, url: URL.createObjectURL(f) }; set(y); if (slot.current === 1) void read(y) }
  const finish = (p: Pack, urls?: string[]) => { setBusy(null); setDraft(p); sheet(p.source === 'typed' ? 'Type what is printed' : 'Check what we read', <Correct p={p} photos={urls} first={(id) => go('result', { id, fresh: '1' })} />) }
  const read = async (from: (Shot | undefined)[], ours?: Pack) => {
    const photos = [from[1], from[2]].filter((x): x is Shot => !!x)
    setBusy(0); setErr('')
    try {
      const r = await readPhotos(photos.map((x) => x.file ?? x.url), setBusy, (stop.current = new AbortController()).signal), text = tidy(r.text), front = from[0]
      if (text.replace(/[^a-z]/gi, '').length < 15) { setBusy(null); return setErr(r.why ? BAD[r.why] : 'We could not read this photo. Lay the pack flat, use more light, and move closer to the print.') }
      const page = await thumb(r.page), pack: Pack = { id: again?.id ?? uid(), name: ours?.name ?? (again && again.name !== LATER ? again.name : ''), food: ours?.food, mark: ours?.mark, back: ours?.back ?? (front?.file ? page : undefined), says: ours?.says, ...(!front?.file && { zoom: ours?.zoom ?? r.zoom }), img: ours?.img ?? (front ? await thumb(front.file ?? front.url) : page), source: 'photo', added: todayIso(), checked: false, ...printed(text), partly: r.sure < CLEAR, ...(front?.file && await frontOf(front.file, r.zoom.note)) }
      setBusy(null); setDraft(pack); setLit({ pack, urls: [r.page], words: r.words, sure: r.sure >= CLEAR, dim: r.dim, why: r.why })
    } catch (e) { setBusy(null); if ((e as Error).name === 'AbortError') return; console.error(e); setErr('Reading did not start. Check your connection the first time, or type the words instead.') }
  }
  // the front is an extra: if it cannot be read, the answer from the back still comes
  const frontOf = (f: Blob, note?: Close): Promise<Partial<Pack>> => readPhotos([f], () => {}, stop.current!.signal).then(async (r) => ({ front: tidy(r.text) || undefined, img: await thumb(r.page), zoom: { star: r.zoom.star, note } }), () => ({}))
  /** The person marks the ingredients on their photo, and we read only that part, larger. */
  const closer = async (part: Blob) => {
    const p = lit!.pack; setBusy(0)
    try {
      const r = await readPhotos([part], setBusy, (stop.current = new AbortController()).signal), near = tidy(r.text)
      if (near.replace(/[^a-z]/gi, '').length < 15) return say('We could not read that part either. Take it again, closer')
      const now = printed(`${near}\n${p.text}`), pack: Pack = { ...p, ...now, nut: { ...p.nut, ...readNutrition(near) }, useBy: now.useBy ?? p.useBy, partly: r.sure < CLEAR }
      setDraft(pack); setLit({ pack, urls: [r.page], words: r.words, sure: r.sure >= CLEAR, dim: r.dim, why: r.why })
    } catch (e) { if ((e as Error).name !== 'AbortError') say('Reading did not start. You can type the words instead') } finally { setBusy(null) }
  }
  /** Keep the photo and the place on the shelf, and say plainly that nobody was checked. */
  const later = async () => { const x = shots[1]!, pack: Pack = { id: again?.id ?? uid(), name: again?.name ?? LATER, text: '', nut: {}, img: await thumb(x.file ?? x.url), source: 'photo', added: todayIso(), checked: false }; d({ t: 'pack', pack }); say('Saved as not read'); go('home') }
  const type = () => finish({ id: again?.id ?? uid(), name: '', text: '', nut: {}, source: 'typed', added: todayIso() }), barcode = () => sheet('Find it by barcode', <Barcode done={finish} />)
  const sample = (p: Pack) => { close(); const x = [{ url: p.img! }, { url: p.back! }]; set(x); void read(x, p) }, choose = () => sheet('Choose a pack to read', <SampleSheet pick={sample} />)
  // what was asked for on Home starts by itself, once
  useEffect(() => {
    const t = setTimeout(() => { if (ask === 'type') type(); else if (ask === 'barcode') barcode(); else if (ask === 'sample') choose() }, 30)
    return () => { clearTimeout(t); stop.current?.abort() }
  }, [])
  // the answer's own layout, empty: nothing jumps when the words arrive, and nobody looks checked before they are
  if (busy !== null) return <section className="reading"><div className="hero"><i className="burst" /><div className="pkwrap page">{shots[1] && <img src={shots[1].url} alt="" />}<motion.i animate={{ top: ['4%', '92%', '4%'] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} /></div></div>
    <div className="answer"><header><div><h1 role="status">Reading, on this phone</h1><p><b>{s.people.length ? `${s.people.map((x) => x.name).join(', ')}: not checked yet` : 'Not checked yet'}</b></p></div><i className="sk tile" /></header><progress max={1} value={busy} aria-label="Reading" /><p>{busy === 0 ? 'Getting ready. The first time takes a little longer.' : `${Math.round(busy * 100)}% done`}</p>{(s.people.length ? s.people.slice(0, 3) : [0]).map((_, k) => <i key={k} className="sk person" />)}</div>
    <i className="sk wide" /><div className="tools">{[0, 1, 2].map((k) => <i key={k} className="sk" />)}</div><Btn kind="edge" onClick={() => stop.current?.abort()}>Cancel</Btn></section>
  if (lit) {
    const p = lit.pack, found = checkAll(p.text, ALLERGENS), warns = allergyLine(p.text), list = flatLabel(p.text).items.length, headed = list > 0 || HEAD.test(p.text), nums = Object.keys(p.nut).length
    const star = stars(p.text)[0]
    // a photo of the front: keep it, and ask for the other side
    const flip = () => { set([shots[1], undefined, shots[2]]); setLit(null); pick(1) }
    const hot = (t: string) => /^(may|contains?|traces)\b/i.test(t) || checkAll(t, ALLERGENS).length > 0
    if (mark) return <Marker src={lit.urls[0]} words={lit.words} done={(b) => { setMark(false); if (b) void closer(b) }} />
    return <section className="litv"><header className="bar"><Round label="Back" onClick={() => setLit(null)}><ArrowLeft /></Round><b>What we read</b></header>
      <div className="litpage"><img src={lit.urls[0]} alt="Your photo, with the warning words lit up" />{lit.words.filter((x) => hot(x.text.replace(/[^\w]/g, ''))).slice(0, 40).map((x, i) => <motion.i key={i} style={{ left: `${x.x * 100}%`, top: `${x.y * 100}%`, width: `${x.w * 100}%`, height: `${x.h * 100}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.15 + Math.min(i, 8) * 0.07, duration: 0.25 }} />)}{!lit.sure && lit.dim.map((b, i) => <s key={i} style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />)}</div>
      {!lit.sure && lit.dim.length > 0 && <p className="dimnote"><i aria-hidden />We could not read the striped {lit.dim.length === 1 ? 'part' : 'parts'}, and maybe more.{lit.why ? ` ${{ dark: 'It is dark there.', shine: 'Shine covers it.', blur: 'It is blurry.', far: 'The print is very small.' }[lit.why]}` : ''}</p>}
      <dl>{([['Allergy words', warns || 'Not found'], ['Ingredients', list ? String(list) : headed ? 'Read as one text' : 'Not found'], ['Numbers', nums ? String(nums) : 'Not found'], ['Date', p.useBy ? day(p.useBy) : 'Not found']] as const).map(([a, b]) => <div key={a}><dt>{a}</dt><dd className={b === 'Not found' ? 'warn' : ''}>{b}</dd></div>)}</dl>
      {star && <p className="note"><b>There {star.sure ? `is a ${star.sign}` : 'may be a small star'} after “{star.claim}”.</b> {star.note ? 'We found its note too.' : 'A star leads to a small note, often on the back. The note can change what these words mean.'}</p>}
      {star && !headed && <Btn onClick={flip}><Camera /> Now show us the back</Btn>}
      {(!lit.sure || !headed) && !(star && !headed) && <p className="note warn">{headed ? 'We could not read all of this photo. Mark the ingredients and we read that part again, larger.' : 'We did not find an ingredients list. Mark it on the photo, or take it again, closer.'}</p>}
      {lit.sure && headed ? <><Btn onClick={() => { const pack = { ...p, name: p.name || 'My pack' }; d({ t: 'pack', pack }); go('result', { id: pack.id, fresh: '1' }) }}>Show me the answer</Btn><Btn kind="edge" onClick={() => finish(p, lit.urls)}>Check the words first</Btn></>
        : <><Btn kind={star && !headed ? 'edge' : 'main'} onClick={() => setMark(true)}><ScanLine /> Mark the ingredients</Btn><div className="two"><Btn kind="edge" onClick={() => { setLit(null); pick(1) }}>Take it again</Btn><Btn kind="edge" onClick={() => finish(p, lit.urls)}>Type or fix it</Btn></div>{(headed || found.length > 0) && <Btn kind="quiet" onClick={() => { const pack = { ...p, name: p.name || 'My pack' }; d({ t: 'pack', pack }); go('result', { id: pack.id, fresh: '1' }) }}>Show what we could read</Btn>}</>}</section>
  }
  return <section className="scan"><header className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><b>Scan a pack</b></header><h1>Show us the back</h1><p>One photo is enough. Take it when you can read the words yourself.</p>
    <input ref={input} type="file" accept="image/*" hidden onChange={(e) => add(e.target.files?.[0])} />
    <motion.button type="button" className="shoot" whileTap={{ scale: 0.97 }} onClick={() => { if (phone()) { slot.current = 1; open(true) } else pick(1) }}><u /><img src={shots[1]?.url ?? '/img/f-back.webp'} alt="" data-own={!!shots[1] || undefined} /><span><Camera />{err ? 'Take it again' : 'Photograph the back'}</span></motion.button>
    {err && <p className="note warn" role="alert">{err}{s.people.length > 0 && <><br /><b>Nothing is checked for {s.people.map((x) => x.name).join(' and ')} yet.</b></>}</p>}
    {err && shots[1] && <Btn kind="edge" onClick={() => void later()}>Save it as not read</Btn>}
    <Btn kind="edge" onClick={() => { slot.current = 1; open(false) }}><Pic /> Upload a photo</Btn>
    <div className="more" role="group" aria-label="Only if you want to, before the back">{([[2, 'Date is elsewhere?'], [0, 'Add the front']] as const).map(([i, l]) => <button type="button" key={i} onClick={() => pick(i)}>{shots[i] ? <img src={shots[i]!.url} alt="" /> : <Plus />}{shots[i] ? `${NAMES[i]} added` : l}</button>)}</div>
    <div className="stack on">{draft && <Line icon={<Keyboard />} title="Go back to what we read" note={draft.name || 'Not saved yet'} onClick={() => finish(draft, shots.slice(1).flatMap((x) => x?.url ?? []))} />}<Line icon={<ScanBarcode />} title="Use the barcode" note="Looks it up on the web" onClick={barcode} /><Line icon={<Keyboard />} title="Type or paste the words" note="Works without a photo" onClick={type} /><Line icon={<Sparkles />} title="No pack near you?" note="Choose one of ours to read" onClick={choose} /></div></section>
}
/** Drag a box around the ingredients. Typing the words stays the way for people who cannot drag. */
function Marker({ src, words, done }: { src: string; words: Spot[]; done: (part?: Blob) => void }) {
  const from0 = listBox(words)
  const img = useRef<HTMLImageElement>(null), from = useRef<[number, number] | null>(null), [b, set] = useState(from0 ?? { x: 0.05, y: 0.2, w: 0.9, h: 0.4 })
  const at = (e: React.PointerEvent): [number, number] => { const r = img.current!.getBoundingClientRect(), c = (v: number) => Math.min(1, Math.max(0, v)); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)] }
  const cut = () => { const i = img.current!, c = document.createElement('canvas'), W = i.naturalWidth, H = i.naturalHeight; c.width = Math.round(b.w * W); c.height = Math.round(b.h * H); c.getContext('2d')!.drawImage(i, -b.x * W, -b.y * H); c.toBlob((x) => done(x ?? undefined), 'image/png') }
  return <section className="litv"><header className="bar"><Round label="Back" onClick={() => done()}><ArrowLeft /></Round><b>Mark the ingredients</b></header><p>Drag a box around the ingredients and the warning under them.</p>
    <div className="litpage marker" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = at(e) }} onPointerMove={(e) => { if (!from.current) return; const [x, y] = at(e), [u, v] = from.current; if (Math.abs(x - u) > 0.02 && Math.abs(y - v) > 0.02) set({ x: Math.min(x, u), y: Math.min(y, v), w: Math.abs(x - u), h: Math.abs(y - v) }) }} onPointerUp={() => { from.current = null }} onPointerCancel={() => { from.current = null }}>
      <img ref={img} src={src} alt="Your photo" draggable={false} /><u style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} /></div>
    <Btn onClick={cut}>Read this part</Btn></section>
}
function Barcode({ done }: { done: (p: Pack) => void }) {
  const [v, set] = useState(''), [st, setSt] = useState<'' | 'busy' | 'none' | 'off'>(''), input = useRef<HTMLInputElement>(null)
  const find = async (code: string) => {
    setSt('busy')
    try { const w = await lookUp(code); if (!w) return setSt('none'); done({ id: uid(), name: w.name, text: w.text, img: w.img, grams: w.grams, nut: w.nut, source: 'web', added: todayIso() }) } catch { setSt('off') }
  }
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); if (v.length >= 8) void find(v) }}><label className="field"><span>Number under the barcode</span><input inputMode="numeric" value={v} placeholder="8 to 13 digits" onChange={(e) => { setSt(''); set(e.target.value.replace(/\D/g, '').slice(0, 14)) }} /></label>
    {canReadBarcode() && <><input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const c = await readBarcode(f).catch(() => null); if (c) { set(c); void find(c) } else setSt('none') }} /><Btn kind="edge" onClick={() => input.current!.click()}><Pic /> Photograph the barcode</Btn></>}
    {st === 'none' && <p className="note warn" role="alert">No match found. We will not guess. New and local packs are often missing, so photograph the print instead.</p>}{st === 'off' && <p className="note warn" role="alert">We could not reach the list. Check your internet, or photograph the print.</p>}
    <Btn type="submit" disabled={v.length < 8 || st === 'busy'}>{st === 'busy' ? 'Looking it up…' : 'Look it up'}</Btn><p className="fine">Only the number is sent, to Open Food Facts, a free public list. It can add a warning but never clear one.</p></form>
}

export function Result({ id }: { id: string }) {
  const { s } = useStore(), { go, back, sheet } = useNav(), p = s.packs.find((x) => x.id === id)
  useEffect(() => { if (!p) back() }, [!p])
  if (!p) return null
  const v = judge(p, s.people), n = left(p), k = p.grams ? p.grams / 100 : 1, kind = kindOf(p), other = s.packs.filter((x) => x.id !== id && kindOf(p) !== 'Other' && kindOf(x) === kindOf(p)), past = n !== undefined && n < 0, bad = v.tone === 'bad', mark = markSays(p), first = v.rows.filter((r) => r.finds.length), rest = v.rows.filter((r) => !r.finds.length)
  const row = (r: (typeof v.rows)[number], i: number) => <motion.button type="button" key={r.person.id} className={`person ${r.tone}`} onClick={() => go('person', { id: r.person.id })} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.07 }}><em>{r.person.name[0]}</em><span>{r.text}</span>{r.tone === 'bad' ? <CircleAlert /> : r.tone === 'warn' ? <TriangleAlert /> : <Minus />}</motion.button>
  return <article className="result"><div className="hero" data-kind={kindOf(p)} data-web={p.source === 'web' || undefined}><i className="burst" />{p.source === 'sample' && p.loose?.map((x) => <motion.img key={x} src={`/img/i-${x}.webp`} alt="" className={`bit ${x}`} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, delay: 0.1 }} />)}<header className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><i /><Round label="More" onClick={() => sheet(p.name, <MoreSheet p={p} leave={back} />)}><Ellipsis /></Round></header>
      <motion.div className="pkwrap" initial={{ y: 30, opacity: 0, rotate: -12 }} animate={{ y: 0, opacity: 1, rotate: -5 }} transition={spring}><Img p={p} /></motion.div><Lens {...v.lens} /></div>
    <motion.div className="answer" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, delay: 0.1 }}><header><div><h1>{v.title}</h1><p>{p.name}{p.grams ? `, ${p.grams} ${p.unit ?? 'g'}` : ''}</p>{p.source === 'web' && <em className="web">From the web</em>}</div><motion.button type="button" whileTap={{ scale: 0.94 }} className={`tile ${past ? 'past' : ''}`} onClick={() => sheet('Dates', <DateSheet p={p} />)}><b>{n === undefined ? '?' : Math.abs(n)}</b>{n === undefined ? 'add date' : past ? 'days past' : n === 1 ? 'day left' : 'days left'}</motion.button></header>
      {v.rows.length > 0 && v.tone === 'plain' && <p className="fine">Not printed does not mean not there.</p>}
      {!s.people.length && p.text.trim() && <div className="person warn all"><TriangleAlert /><span>{allergyLine(p.text) || 'We did not read an allergy word. It may still be there, so check the pack'}<small>Add people, and we check for each of them</small></span></div>}
      {first.map(row)}
      <motion.button type="button" whileTap={{ scale: 0.98 }} className={`person mark ${mark.odd ? 'warn' : ''}`} data-mark={p.mark} onClick={() => sheet('Veg or non-veg?', <MarkSheet p={p} />)}><MarkIcon mark={p.mark} sign={p.noMark === 'notneeded' ? '–' : '?'} /><span>{mark.title}<small>{mark.note}</small></span><ChevronRight /></motion.button>
      {rest.map((r, i) => row(r, i + first.length))}
      {!s.people.length && <Line icon={<Users />} title="Who should we check for?" note="Add people and what they avoid" onClick={() => go('person')} />}
      {p.checked === false && p.text.trim() && <Line icon={<Pencil />} title="Compare the words with your pack" note="The camera can miss a word, even an allergen" onClick={() => sheet('Check what we read', <Correct p={p} />)} />}</motion.div>
    <FrontBack p={p} />
    <h2>Read the label</h2><div className="tools"><button type="button" onClick={() => sheet('Ingredients', <IngredientsSheet p={p} />)}><Wheat />Ingredients</button><button type="button" onClick={() => sheet('Nutrition', <NutritionSheet p={p} />)}><FlaskConical />Nutrition</button><button type="button" onClick={() => sheet('Dates', <DateSheet p={p} />)}><Clock />Dates</button></div>
    <InYourDay p={p} />
    {kind !== 'Other' && <><h2>{other.length ? `Your other ${kind.toLowerCase()}` : 'Next to another pack'}</h2><div className="pad stack">{other.slice(0, 3).map((x) => { const r = judge(x, s.people).rows.find((q) => q.finds.length); return <motion.button type="button" key={x.id} className="sim" data-kind={kindOf(x)} whileTap={{ scale: 0.98 }} onClick={() => go('compare', { a: p.id, b: x.id })}><i><Img p={x} /></i><span><b>{x.name}</b><small>{x.grams ? `${x.grams} ${x.unit ?? 'g'}, ` : ''}{when(x).toLowerCase()}</small>{r && <small className={r.tone}>{r.text}</small>}</span>
        <table><thead><tr><th>Printed, per 100{(p.unit ?? 'g') === (x.unit ?? 'g') && ` ${p.unit ?? 'g'}`}</th><th>This pack{(p.unit ?? 'g') !== (x.unit ?? 'g') && `, ${p.unit ?? 'g'}`}</th><th>That one{(p.unit ?? 'g') !== (x.unit ?? 'g') && `, ${x.unit ?? 'g'}`}</th></tr></thead><tbody>{([['Salt', (q) => q.nut.sodium === undefined ? '–' : salt(q.nut.sodium).toFixed(1) + ' g'], ['Sugar', (q) => q.nut.sugar === undefined ? '–' : q.nut.sugar + ' g'], ['Saturated fat', (q) => q.nut.satfat === undefined ? '–' : q.nut.satfat + ' g']] as [string, (q: Pack) => string][]).map(([l, f]) => <tr key={l}><th>{l}</th><td>{f(p)}</td><td>{f(x)}</td></tr>)}</tbody></table><u>See all of it, side by side<ChevronRight /></u></motion.button> })}
      <Line icon={<Plus />} title={`Bought other ${kind.toLowerCase()}?`} note="Scan them and they line up here" onClick={() => go('scan')} /></div></>}
    <p className="fine only-print">This is only what the pack prints. The app is not a doctor or a nutritionist. Always check the pack.</p>
    <footer className="action">{!p.text.trim() && p.source === 'photo' ? <Btn onClick={() => go('scan', { over: p.id })}><Camera /> Photograph it again</Btn> : past ? <Btn onClick={() => sheet('Past its date', <><p>{p.dateBy === 'you' ? 'You typed this date.' : 'This is the date we read.'} After a use-by date, food can be unsafe even if it looks and smells fine. “Best before” is about taste.</p><Btn onClick={() => sheet(p.name, <MoreSheet p={p} leave={back} />)}>Remove it from my kitchen</Btn><Btn kind="edge" onClick={() => sheet('Dates', <DateSheet p={p} />)}>The date is wrong</Btn></>)}>What now?</Btn>
      : <><Btn kind={bad ? 'edge' : 'main'} onClick={() => sheet('How much did you have?', <EatSheet p={p} leave={back} />)}>I ate this</Btn><Btn kind={bad ? 'main' : 'edge'} onClick={() => (other.length ? go('compare', { a: p.id, b: other[0].id }) : go('scan'))}>{other.length ? `Compare ${kind.toLowerCase()}` : 'Scan the next one'}</Btn></>}</footer></article>
}

export function Food({ tab: at }: { tab?: string }) {
  const { s, d } = useStore(), { go, sheet } = useNav(), [tab, set] = useState<'use' | 'eaten' | 'all'>(at === 'all' ? 'all' : 'use'), [who, setWho] = useState(''), names = [...new Set([...s.people.map((p) => p.name), ...s.eaten.flatMap((e) => e.who ?? [])])], solo = names.length < 2 || !!who, log = who ? s.eaten.filter((e) => e.who === who) : s.eaten, [wk, setWk] = useState(0), packs = [...s.packs].sort(byDate), t = todayIso()
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6 - wk * 7)), eaten = log.filter((e) => days.includes(e.day)), gap = (k: 'sugar' | 'satfat') => eaten.filter((e) => e.nut[k] === undefined).length, sum = (k: 'sodium' | 'sugar' | 'satfat' | 'kcal') => eaten.reduce((a, e) => a + (e.nut[k] ?? 0), 0), g = salt(sum('sodium')), pc = Math.min(1, g / 35)
  const feels = useMemo(() => Object.entries(s.eaten.filter((e) => e.feel).reduce<Record<string, [number, number]>>((m, e) => { const x = (m[e.name] ??= [0, 0]); x[1]++; if (e.feel === 'bad') x[0]++; return m }, {})).filter(([, [b]]) => b > 0), [s.eaten])
  return <div className="food"><header className="top"><div className="htop"><h1>My food</h1><button type="button" className="out past" onClick={() => go('history')}><History />History</button></div><nav className="ptabs three" aria-label="Views">{([['use', 'Use first'], ['eaten', 'Eaten'], ['all', 'All packs']] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={tab === v} onClick={() => set(v)}>{tab === v && <motion.i layoutId="ftab" transition={{ type: 'spring', stiffness: 480, damping: 38 }} />}<span>{l}</span></button>)}</nav></header>
    {tab === 'use' && (packs.length ? <><p className="sum">{packs.length} {packs.length === 1 ? 'pack' : 'packs'} at home. {packs.filter((p) => (left(p) ?? 1) < 0).length || 'None'} past the date.</p><ul className="rows"><AnimatePresence initial={false}>{packs.map((p) => { const n = left(p); return <motion.li layout key={p.id} exit={{ opacity: 0, x: 120 }} transition={{ duration: 0.25 }}><button type="button" className="row" data-kind={kindOf(p)} onClick={() => go('result', { id: p.id })}><span><small className={n === undefined || n < 0 ? 'warn' : n < 8 ? 'ok' : ''}>{n === undefined ? 'No date yet' : n < 0 ? 'Past its date' : n < 8 ? 'Use this week' : 'Later'}</small><b>{p.name}</b><small>{n === undefined ? short(p, s.people) : `${when(p)}${p.openedOn ? ', opened' : ''}`}</small></span><Img p={p} /></button><Btn onClick={() => (n === undefined ? sheet('Dates', <DateSheet p={p} />) : n < 0 ? sheet(p.name, <MoreSheet p={p} />) : p.openedOn || !p.openDays ? sheet('How much did you have?', <EatSheet p={p} />) : sheet('Dates', <DateSheet p={p} />))}>{n === undefined ? 'Add date' : n < 0 ? 'What now?' : p.openedOn || !p.openDays ? 'I ate this' : 'I opened it'}</Btn></motion.li> })}</AnimatePresence></ul></> : <Empty title="Scan a pack to start" note="We will show what to use first, using the printed date." />)}
    {tab === 'eaten' && <div className="pad stack">{names.length > 1 && <div className="chips"><Chip on={!who} set={() => setWho('')}>Everyone</Chip>{names.map((n) => <Chip key={n} on={who === n} set={() => setWho(n)}>{n}</Chip>)}</div>}<div className="week">{days.map((x) => { const n = log.filter((e) => e.day === x).length; return <span key={x} data-on={n > 0 || undefined} data-today={x === t || undefined}><small>{new Date(x + 'T00:00').toLocaleDateString('en-IN', { weekday: 'narrow' })}</small><b>{n}</b></span> })}</div>
      {eaten.length > 0 && <><div className="ring"><svg viewBox="0 0 120 120" aria-hidden><circle cx="60" cy="60" r="50" /><motion.circle className="v" cx="60" cy="60" r="50" initial={{ pathLength: 0 }} animate={{ pathLength: solo ? pc : 0 }} transition={{ type: 'spring', stiffness: 60, damping: 18 }} /></svg><strong>{g.toFixed(1)} g</strong><p><b>Salt</b>{solo ? `About ${Math.round((g / 35) * 100)}% of 35 g, the WHO limit for a week. Scanned packs only.` : 'For everyone together. Choose one person to compare with the WHO limit.'}</p></div>
      <dl className="nums"><div><dt>Sugar{gap('sugar') > 0 && `, not printed on ${gap('sugar')}`}</dt><dd>{sum('sugar').toFixed(1)} g</dd></div><div><dt>Saturated fat{gap('satfat') > 0 && `, not printed on ${gap('satfat')}`}</dt><dd>{sum('satfat').toFixed(1)} g</dd></div></dl></>}
      {eaten.length ? <ul className="eaten"><AnimatePresence initial={false}>{[...eaten].sort((a, b) => b.day.localeCompare(a.day)).map((e) => <motion.li layout key={e.id} exit={{ opacity: 0, height: 0 }}><Img p={e} /><span><b>{e.name}</b><small>{e.who ? `${e.who}, ` : ''}{day(e.day)}, {e.amount}{e.nut.kcal ? `, ${Math.round(e.nut.kcal)} kcal` : ''}{e.feel === 'bad' ? '. Not great after' : ''}</small></span><Round label={`Remove ${e.name}`} onClick={() => d({ t: 'uneat', id: e.id })}><X /></Round></motion.li>)}</AnimatePresence></ul> : <p className="note">Nothing here for these days. Open a pack and tap “I ate this”.</p>}
      {feels.map(([n, [b, a]]) => <p className="note warn" key={n}><b>{n}:</b> “not great” {b} of {a} times. This does not show the cause. Talk to a doctor if it keeps happening.</p>)}
      <div className="two"><Btn kind="edge" onClick={() => setWk(wk + 1)}>Week before</Btn><Btn kind="edge" disabled={!wk} onClick={() => setWk(wk - 1)}>Week after</Btn></div><p className="fine">Home-cooked food is not counted here.</p></div>}
    {tab === 'all' && (packs.length ? <div className="grid">{packs.map((p) => <Card key={p.id} p={p} people={s.people} onClick={() => go('result', { id: p.id })} />)}{packs.length > 1 && <Line icon={<Scale />} title="Compare two packs" onClick={() => go('compare', {})} />}</div> : <Empty title="No packs yet" note="Every pack you scan is kept here." />)}</div>
}
function Empty({ title, note }: { title: string; note: string }) {
  const { go } = useNav()
  return <div className="empty"><Lens above="Your shelf is" word="empty" below="for now" printed={false} /><h2>{title}</h2><p>{note}</p><Btn onClick={() => go('scan')}><Camera /> Scan a pack</Btn><Btn kind="quiet" onClick={() => go('scan', { ask: 'sample' })}>No pack near you?</Btn></div>
}

const DID: Record<Log['did'], string> = { scanned: 'Scanned', web: 'Looked up', typed: 'Typed', sample: 'Added to try', ate: 'Ate', finished: 'Finished', threw: 'Threw away', deleted: 'Deleted', gone: 'Taken off the shelf', back: 'Put back' }
const did = (l: Log) => (l.did === 'ate' ? `${l.who ? `${l.who} ate` : 'Ate'} ${l.amount}` : DID[l.did])
const clock = (at: string) => at.length > 10 ? new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }) : ''
/** What happened, newest first. */
export function HistoryView() {
  const { s, d } = useStore(), { go, back, sheet, close, say } = useNav(), [show, set] = useState<keyof typeof GROUPS>('all'), days = byDay(s.log, show)
  const find = (l: Log) => ({ here: s.packs.find((p) => p.id === l.pack), was: l.pack ? s.log.find((x) => x.pack === l.pack && x.was)?.was : undefined })
  const ask = (l: Log, was: Pack) => { const last = s.log.find((x) => x.pack === l.pack && x.was)!, t = clock(last.at); sheet(was.name, <><div className="wasp"><Img p={was} /><p><b>{DID[last.did]}</b><br />{dayName(last.at.slice(0, 10))}{t && `, ${t}`}</p></div><p>It is not on your shelf now.</p><Btn onClick={() => { d({ t: 'back', id: was.id }); close(); say('Back on your shelf') }}><Undo2 /> Put it back</Btn></>) }
  return <div className="histv"><header className="top"><div className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><h1>History</h1></div></header>
    <div className="pad stack">{s.log.length > 0 && <div className="chips" role="group" aria-label="Show">{([['all', 'All'], ['scanned', 'Scanned'], ['eaten', 'Eaten'], ['removed', 'Removed']] as const).map(([k, l]) => <Chip key={k} on={show === k} set={() => set(k)}>{l}</Chip>)}</div>}
      {days.map(([name, rows], i) => <motion.section key={show + name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: Math.min(i, 5) * 0.04 }}><h2>{name}</h2><ul className="hist">{rows.map((l) => {
        const { here, was } = find(l), out = !here && !!was, p = { name: l.name, img: here?.img ?? was?.img ?? s.eaten.find((e) => e.id === l.eat)?.img ?? l.img }, all = <><Img p={p} /><span><b>{here?.name ?? l.name}</b><small>{did(l)}</small>{clock(l.at) && <small>{clock(l.at)}</small>}</span></>
        return <li key={l.id} data-kind={kindOf(here ?? was ?? l)} data-out={out || undefined}>{here || was ? <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => (here ? go('result', { id: here.id }) : ask(l, was!))}>{all}{out ? <><span className="sr">Not on your shelf. Put it back?</span><Undo2 /></> : <ChevronRight />}</motion.button> : <div>{all}</div>}</li> })}</ul></motion.section>)}
      {!days.length && <div className="none"><History /><h2>{s.log.length ? `Nothing ${show} yet` : 'Nothing has happened yet'}</h2><p>Packs you scan, eat or remove are listed here.</p>{!s.log.length && <Btn onClick={() => go('scan')}><Camera /> Scan a pack</Btn>}</div>}
      {s.log.length > 0 && <Btn kind="quiet" onClick={() => sheet('Clear history?', <><p>This removes every row here. Packs on your shelf and what you ate stay. Packs you removed can no longer be put back.</p><Btn kind="bad" onClick={() => { d({ t: 'set', patch: { log: [] } }); close(); say('History cleared') }}>Clear history now</Btn><Btn kind="edge" onClick={close}>Keep it</Btn></>)}><Trash2 /> Clear history</Btn>}</div></div>
}

export function Compare({ a, b }: { a?: string; b?: string }) {
  const { s } = useStore(), { go, back } = useNav(), pool = s.packs, first = pool.find((p) => p.id === a) ?? pool.find((p) => pool.some((q) => q !== p && kindOf(p) !== 'Other' && kindOf(q) === kindOf(p))) ?? pool[0]
  const [ids, set] = useState<string[]>(() => first ? [first.id, b ?? pool.find((p) => p !== first && kindOf(first) !== 'Other' && kindOf(p) === kindOf(first))?.id ?? ''].filter(Boolean) : [])
  const [x, y] = ids.map((i) => pool.find((p) => p.id === i)), [pick, setPick] = useState(ids.length < 2)
  if (pool.length < 2) return <div className="food"><header className="top"><div className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><h1>Compare</h1></div></header><Empty title="You need two packs to compare" note="Scan another pack of the same kind." /></div>
  const f = (p: Pack, k: 'sugar' | 'satfat' | 'fibre' | 'kcal') => (p.nut[k] === undefined ? 'Not printed' : k === 'kcal' ? String(Math.round(p.nut[k]!)) : `${p.nut[k]} g`)
  const per = x?.unit === 'ml' && y?.unit === 'ml' ? '100 ml' : x?.unit === 'ml' || y?.unit === 'ml' ? '100 g or ml' : '100 g'
  const tog = (id: string) => set((v) => v.includes(id) ? v.filter((i) => i !== id) : [...v.slice(-1), id])
  return <div className="compare"><header className="top"><div className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><h1>Compare</h1></div></header>
    {pick || !x || !y ? <div className="pad stack"><h2>Choose two packs</h2>{pool.map((p) => <motion.button type="button" key={p.id} className="pickrow" aria-pressed={ids.includes(p.id)} whileTap={{ scale: 0.98 }} onClick={() => tog(p.id)}><Img p={p} /><b>{p.name}</b><i /></motion.button>)}<Btn disabled={ids.length < 2} onClick={() => setPick(false)}>Compare 2 packs</Btn></div>
      : <><div className="pair">{[x, y].map((p, i) => <motion.button type="button" key={p.id} data-kind={kindOf(p)} onClick={() => go('result', { id: p.id })} initial={{ x: i ? 40 : -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={spring}><Img p={p} /><b>{p.name}</b><small>{when(p)}</small></motion.button>)}</div>
        <div className="pad stack">{([['Printed first', firstIngredient(x.text) ?? 'Not read', firstIngredient(y.text) ?? 'Not read'], [`Sugar per ${per}`, f(x, 'sugar'), f(y, 'sugar')], [`Salt per ${per}`, x.nut.sodium === undefined ? 'Not printed' : salt(x.nut.sodium).toFixed(1) + ' g', y.nut.sodium === undefined ? 'Not printed' : salt(y.nut.sodium).toFixed(1) + ' g'], [`Saturated fat per ${per}`, f(x, 'satfat'), f(y, 'satfat')], [`Fibre per ${per}`, f(x, 'fibre'), f(y, 'fibre')], [`Calories per ${per}`, f(x, 'kcal'), f(y, 'kcal')]] as const).map(([l, m, n]) => <div className="vs" key={l}><small>{l}</small><b data-t={m.length > 8 || undefined}>{m}</b><b data-t={n.length > 8 || undefined}>{n}</b></div>)}
          {s.people.map((h) => <div className="vs" key={h.id}><small>For {h.name}</small>{[x, y].map((p) => { const r = judge(p, [h]).rows[0]; return <b data-t key={p.id} className={r.tone}>{r.finds[0] ? (r.finds[0].kind === 'contains' ? `Contains ${r.finds[0].word}` : r.finds[0].kind === 'may' ? `May contain ${r.finds[0].word}` : `Look again at “${r.finds[0].word}”`) : r.diet && r.diet.kind !== 'ok' ? r.diet.text : r.tone === 'warn' ? 'Please check the pack' : h.avoids.length ? 'Nothing on the list' : 'Avoids nothing yet'}</b> })}</div>)}
          <div className="vs"><small>Mark on the front</small>{[x, y].map((p) => <b data-t key={p.id}><MarkIcon mark={p.mark} sign={p.noMark === 'notneeded' ? '–' : '?'} />{markSays(p).title}</b>)}</div>
          <p className="fine">Printed facts only. This does not say which is better for you.</p><Btn kind="edge" onClick={() => setPick(true)}>Choose other packs</Btn></div></>}</div>
}

export function PersonView({ id }: { id?: string }) {
  const { s, d } = useStore(), { back, say } = useNav(), old = s.people.find((p) => p.id === id), [name, setName] = useState(old?.name ?? ''), [av, set] = useState<string[]>(old?.avoids ?? []), [own, setOwn] = useState(''), [eats, setEats] = useState(old?.eats ?? 'all')
  const tog = (a: string) => set((v) => v.includes(a) ? v.filter((x) => x !== a) : [...v, a]), mine = av.filter((a) => !ALLERGENS.includes(a) && !CHOICES.includes(a)), hits = s.packs.filter((p) => judge(p, [{ id: '', name: '', avoids: av, eats }]).rows[0].flag).length
  return <form className="personv" onSubmit={(e) => { e.preventDefault(); d({ t: 'person', person: { id: old?.id ?? uid(), name: name.trim() || 'Me', avoids: av, eats } }); say(hits === 0 ? 'Saved' : hits === 1 ? 'Saved. 1 pack needs a look' : `Saved. ${hits} packs need a look`); back() }}>
    <header className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><h1 className="small">{old ? 'Edit person' : 'Add a person'}</h1></header><div className="who"><motion.em key={name[0] ?? '?'} initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={spring}>{(name[0] ?? '?').toUpperCase()}</motion.em><label><span className="sr">Name</span><input value={name} placeholder="Name" maxLength={20} onChange={(e) => setName(e.target.value)} /></label></div>
    <div className="panel"><h2>What do they avoid?</h2><p className="fine">Always shown first, including “may contain”.</p><div className="chips">{ALLERGENS.map((a) => <Chip key={a} on={av.includes(a)} set={() => tog(a)}>{a}</Chip>)}</div><h2>Food choices</h2><div className="chips">{[...CHOICES, ...mine].map((a) => <Chip key={a} on={av.includes(a)} set={() => tog(a)}>{a}</Chip>)}</div>
      <div className="own"><label className="field"><span>Something else</span><input value={own} placeholder="For example, jaggery" onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (own.trim()) { set([...new Set([...av, own.trim()])]); setOwn('') } } }} /></label><Btn kind="edge" disabled={!own.trim()} onClick={() => { set([...new Set([...av, own.trim()])]); setOwn('') }}>Add</Btn></div>
      <h2>What do they eat?</h2><p className="fine">We compare this with the veg or non-veg mark on the front of the pack.</p><div className="chips" role="group" aria-label="What do they eat?">{EATS.map(([k, l]) => <Chip key={k} on={eats === k} set={() => setEats(k)}>{l}</Chip>)}</div>
      <motion.p key={hits} className="note" initial={{ scale: 0.98 }} animate={{ scale: 1 }}>{s.packs.length ? <><b>{hits} of your {s.packs.length} {s.packs.length === 1 ? 'pack' : 'packs'}</b> {hits === 1 ? 'needs' : 'need'} a look.</> : 'We flag only what is printed. If it is not printed, the pack may still contain it.'}</motion.p>
      <Btn type="submit">Save</Btn>{old && <Btn kind="quiet" onClick={() => { d({ t: 'unperson', id: old.id }); back() }}>Remove {old.name}</Btn>}</div></form>
}

export function Search({ kinds, kind }: { kinds?: string; kind?: string }) {
  const { s } = useStore(), { go, back } = useNav(), [q, set] = useState(''), ref = useRef<HTMLInputElement>(null)
  // no keyboard over the tiles when someone came to browse
  useEffect(() => { if (!kinds) ref.current?.focus() }, [])
  // typing never waits for the list: with many packs the results catch up a moment later
  const w = useDeferredValue(q).trim(), packs = [...s.packs].sort(byDate), of = (k: string) => packs.filter((p) => kindOf(p) === k), mine = kind ? of(kind) : []
  const hits = useMemo(() => w ? s.packs.map((p) => ({ p, f: search(p.text, w), n: p.name.toLowerCase().includes(w.toLowerCase()) })).filter((x) => x.f || x.n) : [], [w, s.packs])
  return <div className="searchv"><header className="top"><h1 className={kinds && !w ? '' : 'sr'}>{kind ?? 'Find a pack'}</h1><div className="bar"><Round label="Back" onClick={back}><ArrowLeft /></Round><label className="searchbar"><Mag /><span className="sr">Search</span><input ref={ref} type="search" value={q} placeholder="Type a pack or ingredient" onChange={(e) => set(e.target.value)} /></label></div></header>
    <div className="pad stack">{!kind && <div className="chips">{['Maida', 'Palm oil', 'Milk', 'Onion and garlic', 'Nuts'].map((x) => <Chip key={x} on={w.toLowerCase() === x.toLowerCase()} set={() => set(w.toLowerCase() === x.toLowerCase() ? '' : x)}>{x}</Chip>)}</div>}
      <h2 aria-live="polite">{w ? (hits.length ? `${hits.length} ${hits.length === 1 ? 'pack' : 'packs'} found` : `No match for “${w}”`) : kind ? (mine.length ? `${mine.length} on your shelf` : `No ${kind.toLowerCase()} on your shelf yet`) : packs.length ? 'Your packs, by kind' : 'Nothing on your shelf yet'}</h2>
      {!w && !kind && !packs.length && <><p>Scan one and you can find it here, by name or by ingredient.</p><Btn onClick={() => go('scan')}><Camera /> Scan a pack</Btn></>}
      {!w && !kind && <div className="kinds">{KINDS.filter((k) => of(k).length).map((k) => { const l = of(k); return <motion.button type="button" key={k} data-kind={k} whileTap={{ scale: 0.97 }} onClick={() => go('search', { kinds: '1', kind: k })}><b>{k}</b><small>{l.length ? `${l.length} ${l.length === 1 ? 'pack' : 'packs'}` : 'None yet'}</small><span data-n={Math.min(2, l.length)}>{l.slice(0, 2).map((p) => <Img key={p.id} p={p} />)}</span></motion.button> })}</div>}
      {!w && kind && (mine.length ? <div className="grid">{mine.map((p) => <Card key={p.id} p={p} people={s.people} onClick={() => go('result', { id: p.id })} />)}</div> : <><p>Scan one and it will be kept here.</p><Btn onClick={() => go('scan')}><Camera /> Scan a pack</Btn></>)}
      {hits.map(({ p, f }) => <motion.button type="button" layout key={p.id} className="hit" onClick={() => go('result', { id: p.id })} whileTap={{ scale: 0.98 }}><Img p={p} /><span><b>{p.name}</b><small>{f ? (f.kind === 'may' ? `May contain “${f.word}”` : f.kind === 'unsure' ? `“${f.word}” may mean this` : `Prints “${f.word}”`) : when(p)}</small></span><ChevronRight /></motion.button>)}
      {w && !hits.length && <><p>We only search packs you have scanned. Some packs print only “vegetable oil”, which can hide which oil it is.</p><Btn onClick={() => go('scan')}>Scan a pack</Btn></>}</div></div>
}

export function Settings() {
  const { s, d, full } = useStore(), { go, sheet, say } = useNav(), broken = damaged(), btn = useRef<HTMLDivElement>(null)
  // circle reveal, after Magic UI's Animated Theme Toggler (MIT)
  const theme = (v: 'light' | 'dark') => {
    const run = () => { d({ t: 'set', patch: { theme: v } }); document.documentElement.dataset.theme = v }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return run()
    const r = btn.current!.getBoundingClientRect(), x = r.left + (v === 'dark' ? r.width * 0.75 : r.width * 0.25), y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document.startViewTransition(run).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 450, easing: 'ease-out', pseudoElement: '::view-transition-new(root)' }))
  }
  const download = (text: string, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); URL.revokeObjectURL(a.href) }
  const save = () => { download(JSON.stringify({ packs: s.packs, people: s.people, eaten: s.eaten, log: s.log }, null, 2), 'whats-inside-copy.json'); say('Copy saved') }
  const file = useRef<HTMLInputElement>(null)
  const restore = async (f?: File) => {
    try {
      const x = JSON.parse(await f!.text()), ok = (l: unknown, k: string) => Array.isArray(l) && l.every((i) => i && typeof i.id === 'string' && typeof i[k] === 'string')
      if (!ok(x.packs, 'text') || !ok(x.people, 'name') || !ok(x.eaten, 'day') || !x.people.every((p: Person) => Array.isArray(p.avoids)) || !x.packs.every((p: Pack) => typeof p.name === 'string' && p.nut && typeof p.nut === 'object') || (x.log && (!ok(x.log, 'at') || !ok(x.log, 'name') || !x.log.every((l: Log) => l.did in DID && (!l.was || (typeof l.was.name === 'string' && typeof l.was.text === 'string' && l.was.nut && typeof l.was.nut === 'object')))))) throw 0
      const join = <T extends { id: string }>(a: T[], b: T[]) => [...b, ...a.filter((i) => !b.some((j) => j.id === i.id))]
      d({ t: 'set', patch: { packs: join(s.packs, x.packs), people: join(s.people, x.people), eaten: join(s.eaten, x.eaten), log: trim(join(s.log, x.log ?? logFrom(x.packs, x.eaten))), started: true } }); say('Copy brought back')
    } catch { say('That file is not a copy from this app') }
  }
  return <div className="settings"><header className="top"><h1>Settings</h1></header><div className="pad stack">
    <div className="box leaf"><h2>Text size</h2><Seg label="Text size" on={s.size} set={(size) => d({ t: 'set', patch: { size } })} of={[[1, 'Standard'], [1.15, 'Large'], [1.3, 'Largest']]} /></div>
    <div className="box" ref={btn}><h2>Theme</h2><Seg label="Theme" on={s.theme} set={theme} of={[['light', 'Light'], ['dark', 'Dark']]} /></div>
    <h2>Your data</h2>{broken && <><p className="note bad" role="alert">We could not open what was saved here before, so the app started empty. {full ? 'Nothing new is saved until you save the old data to a file.' : 'The old data is still on this phone.'}</p><Line icon={<Download />} title="Save the old data" note="A file you can keep" onClick={() => { download(broken, 'whats-inside-old-data.txt'); release(); say('Old data saved') }} /></>}{full && !broken && <p className="note bad" role="alert">This phone’s space for the app is full. Remove a few packs or clear your history, so new ones are kept.</p>}<Line icon={<ShieldCheck />} title="What we keep" note="Only on this phone" onClick={() => sheet('What we keep', <><p>Packs, people, what you ate and your history are saved in this browser, on this phone. There is no account and no server of ours.</p><p>Photos are read here. We keep one small picture of each pack. History remembers packs you removed, so you can put them back, until you clear it. If you use a barcode, its number goes to Open Food Facts.</p><p>Clearing your browser data also clears this.</p></>)} />
    <Line icon={<Download />} title="Save a copy" note="A file with everything in it" onClick={save} /><input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = '' }} /><Line icon={<Upload />} title="Bring back a copy" note="Adds it to what is here" onClick={() => file.current!.click()} />
    <Line icon={<Trash2 />} title="Delete everything" onClick={() => sheet('Delete everything?', <><p>Your {s.packs.length} packs, {s.people.length} people and {s.eaten.length} notes and your history are removed from this phone. This cannot be undone.</p><Btn kind="bad" onClick={() => { forget(); d({ t: 'wipe' }); go('home') }}>Delete now</Btn></>)} />
    <h2>About</h2>{!DEMO && <Line icon={<Globe />} title="Back to the website" note="How this app was designed" onClick={() => location.assign('/')} />}<p className="note"><b>What this app cannot tell you</b> It only shows what the pack prints. It is not a doctor, a nutritionist or a food expert, and it gives no health advice. It does not test food, and it cannot say that a pack is safe. It can misread print, so always check the pack yourself.</p><p className="fine">This is a demo and an independent project. Not an FSSAI service. The sample packs are not real brands.</p></div></div>
}
