import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import { addDays, daysLeft, eatRow, logFrom, newRow, stamp, todayIso, trim, type Did } from './engine.ts'
import { samples, type Eaten, type Log, type Pack, type Person } from './data.ts'

export type State = { packs: Pack[]; people: Person[]; eaten: Eaten[]; /** what happened, newest first */ log: Log[]; theme: 'light' | 'dark'; size: 1 | 1.15 | 1.3; started: boolean; /** packs past their date that are still here, and the day someone said so */ kept?: Record<string, string>; undo?: { label: string; state: State } }
export type Action =
  | { t: 'pack'; pack: Pack } | { t: 'gone'; id: string; label: string; why: Did } | { t: 'back'; id: string } | { t: 'person'; person: Person } | { t: 'unperson'; id: string }
  | { t: 'eat'; entry: Eaten } | { t: 'uneat'; id: string } | { t: 'set'; patch: Partial<State> } | { t: 'samples' } | { t: 'undo' } | { t: 'wipe' }

// the copy shown inside the home page keeps its own data, so playing there never touches a real kitchen
export const DEMO = new URLSearchParams(location.search).has('demo')
const KEY = DEMO ? 'whats-inside-demo' : 'whats-inside-v1', box = DEMO ? sessionStorage : localStorage
const empty: State = { packs: [], people: [], eaten: [], log: [], theme: 'light', size: 1, started: false }
const put = <T extends { id: string }>(l: T[], x: T) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [x, ...l])
const drop = <T extends { id: string }>(l: T[], id: string) => l.filter((x) => x.id !== id)
const event = (did: Did, p: Pack, was?: Pack): Log => ({ ...newRow(p, stamp()), id: `${did}-${p.id}-${Date.now()}`, did, was })

function reduce(s: State, a: Action): State {
  const base = { ...s, undo: undefined }
  switch (a.t) {
    case 'pack': return { ...base, packs: put(s.packs, a.pack), log: s.packs.some((p) => p.id === a.pack.id) ? s.log : trim([newRow(a.pack, stamp()), ...s.log]), started: true }
    case 'gone': { const was = s.packs.find((p) => p.id === a.id); if (!was) return s; return { ...base, packs: drop(s.packs, a.id), log: trim([event(a.why, was, was), ...s.log]), undo: { label: a.label, state: base } } }
    case 'back': { const was = s.log.find((l) => l.pack === a.id && l.was)?.was; if (!was || s.packs.some((p) => p.id === a.id)) return s; return { ...base, packs: [was, ...s.packs], log: trim([event('back', was), ...s.log.map((l) => (l.pack === a.id ? { ...l, was: undefined } : l))]) } }
    case 'person': return { ...base, people: s.people.some((p) => p.id === a.person.id) ? put(s.people, a.person) : [...s.people, a.person] }
    case 'unperson': return { ...base, people: drop(s.people, a.id), undo: { label: `${s.people.find((p) => p.id === a.id)?.name} removed`, state: base } }
    case 'eat': return { ...base, eaten: put(s.eaten, a.entry), log: trim([eatRow(a.entry, stamp()), ...s.log]) }
    case 'uneat': return { ...base, eaten: drop(s.eaten, a.id), log: s.log.filter((l) => l.eat !== a.id), undo: { label: 'Removed from that day', state: base } }
    case 'set': return { ...s, ...a.patch }
    case 'samples': {
      const x = samples(), all = x.packs.every((p) => s.packs.some((q) => q.id === p.id))
      // the made-up past is only for a kitchen that has none of its own
      const log = !s.started ? x.log : trim([...(all ? [] : [{ id: `s-${Date.now()}`, did: 'sample' as const, at: stamp(), name: 'Ten sample packs', img: '/img/f-chips.webp' }]), ...s.log, ...(s.eaten.length ? [] : x.log.filter((l) => l.eat))])
      return { ...base, started: true, packs: [...x.packs, ...s.packs.filter((p) => p.source !== 'sample')], people: s.people.length ? s.people : x.people, eaten: s.eaten.length ? s.eaten : x.eaten, log }
    }
    case 'undo': return s.undo ? s.undo.state : s
    case 'wipe': return { ...empty, theme: s.theme, size: s.size }
  }
}
const BROKEN = `${KEY}-damaged`
/** Saved data that could not be opened. It is kept as it was, never written over with an empty kitchen. */
let held: string | null = null, hold = false
export const damaged = () => held
/** Called once the old data is in a file: from here on new things are saved again. */
export const release = () => { hold = false }
export const forget = () => { box.removeItem(BROKEN); held = null; hold = false }
function load(): State {
  const raw = box.getItem(KEY)
  held = box.getItem(BROKEN)
  try {
    const was = JSON.parse(raw ?? '{}')
    if (!was || (['packs', 'people', 'eaten'] as const).some((k) => was[k] !== undefined && !(Array.isArray(was[k]) && was[k].every((x: unknown) => x && typeof x === 'object')))) throw 0
    const s = { ...empty, ...was } as State
    if (!Array.isArray(was.log)) s.log = logFrom(s.packs, s.eaten)
    if (DEMO && !s.started) return { ...empty, ...samples(), started: true }
    // samples saved earlier get today's dates, the new pictures and the mark. Anything the person changed stays
    if (s.packs.some((p) => p.source === 'sample')) { const f = samples().packs; s.packs = s.packs.map((p) => { const x = p.source === 'sample' && f.find((y) => y.id === p.id); return x ? { ...p, useBy: p.dateBy === 'print' ? x.useBy ?? p.useBy : p.useBy, img: x.img, back: x.back, loose: x.loose, says: x.says, zoom: x.zoom, ...(p.mark || p.noMark ? {} : { mark: x.mark, noMark: x.noMark }) } : p }) }
    return s
  } catch {
    // no room for a second copy: leave the old one alone and save nothing over it
    if (raw) { held = raw; try { box.setItem(BROKEN, raw) } catch { hold = true } }
    return empty
  }
}
const Ctx = createContext<{ s: State; d: Dispatch<Action>; full: boolean }>(null!)
export const useStore = () => useContext(Ctx)
let full = false
const look = (s: State) => { document.documentElement.dataset.theme = s.theme; document.documentElement.style.setProperty('--k', String(s.size)) }
export function Store({ children }: { children: ReactNode }) {
  const [s, d] = useReducer(reduce, undefined, load)
  useEffect(() => {
    const { undo: _, ...keep } = s
    // shortcut: localStorage holds about 5 MB, roughly 100 packs with thumbnails; move to IndexedDB if people keep more
    if (hold) { full = true; return void look(s) }
    try { box.setItem(KEY, JSON.stringify(keep)); full = false } catch { full = true }
    look(s)
  }, [s])
  return <Ctx.Provider value={{ s, d, full }}>{children}</Ctx.Provider>
}

/** The day a pack should be used by: its printed date, or sooner once opened. */
export function endDay(p: Pack): string | undefined {
  const open = p.openedOn && p.openDays ? addDays(p.openedOn, p.openDays) : undefined
  return open && p.useBy ? (open < p.useBy ? open : p.useBy) : open ?? p.useBy
}
export const left = (p: Pack) => { const e = endDay(p); return e === undefined ? undefined : daysLeft(e) }
export const byDate = (a: Pack, b: Pack) => (left(a) ?? 9e9) - (left(b) ?? 9e9)
export const day = (iso: string, long = false) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: long ? 'long' : 'short', ...(long ? { weekday: 'long' } : {}), ...(iso.slice(0, 4) !== todayIso().slice(0, 4) ? { year: 'numeric' } : {}) } as Intl.DateTimeFormatOptions)
