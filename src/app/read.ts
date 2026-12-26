// Turns a photo into text on this device. Nothing is uploaded.
import type { Close } from './data.ts'
import { middle, trouble, type Why } from './clear.ts'
import { hasStar } from './star.ts'
import { ALLERGENS, CHOICES, check, type Nutrition } from './engine.ts'

type Box = { x: number; y: number; w: number; h: number }
/** The photo as pixels: turned by quarter turns, then cut to a part of itself. */
async function toCanvas(src: Blob | string, max: number, turn = 0, part: Box = { x: 0, y: 0, w: 1, h: 1 }, most = 2) {
  const img = new Image()
  // onload, not decode(): browsers may pause decode() while the page is in the background
  await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error('photo did not open')); img.src = typeof src === 'string' ? src : URL.createObjectURL(src) })
  const side = turn % 2 === 1, W = side ? img.naturalHeight : img.naturalWidth, H = side ? img.naturalWidth : img.naturalHeight, k = Math.min(max / Math.max(W * part.w, H * part.h), most)
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!
  c.width = Math.max(1, Math.round(W * part.w * k)); c.height = Math.max(1, Math.round(H * part.h * k))
  x.translate((W / 2 - part.x * W) * k, (H / 2 - part.y * H) * k); x.rotate((turn * Math.PI) / 2); x.scale(k, k); x.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2); x.resetTransform()
  if (typeof src !== 'string') URL.revokeObjectURL(img.src)
  return c
}
export const thumb = async (src: Blob | string) => (await toCanvas(src, 360)).toDataURL('image/webp', 0.72)

/** Grey, with contrast stretched, so small print stands out from shiny foil. */
function grey(from: HTMLCanvasElement) {
  const c = document.createElement('canvas'); c.width = from.width; c.height = from.height
  const x = c.getContext('2d')!, d = from.getContext('2d')!.getImageData(0, 0, c.width, c.height), p = d.data
  const hist = new Uint32Array(256)
  for (let i = 0; i < p.length; i += 4) { const a = p[i + 3] / 255, g = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) * a + 255 * (1 - a); p[i] = g; hist[g | 0]++ }
  const n = p.length / 4; let lo = 0, hi = 255
  for (let s = 0; lo < 255 && (s += hist[lo]) < n * 0.02; lo++); for (let s = 0; hi > 0 && (s += hist[hi]) < n * 0.05; hi--);
  for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, Math.min(255, ((p[i] - lo) / Math.max(1, hi - lo)) * 255)); p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255 }
  x.putImageData(d, 0, 0)
  return c
}
/** Where a word is on the page we show, in parts of its width and height. */
export type Spot = Box & { text: string }
/** `page` is the photo the right way up and close to the print. `sure` is 0 to 100. */
/** Patches inside the print where the reader found only guesses, or shine. At most three, largest first. */
function unread(c: HTMLCanvasElement, all: Word[]): Box[] {
  const good = all.filter(clear); if (good.length < 8) return []
  const nx = 12, ny = 16, W = c.width / nx, H = c.height / ny, cell = (w: Word) => Math.min(ny - 1, Math.floor((w.bbox.y0 + w.bbox.y1) / 2 / H)) * nx + Math.min(nx - 1, Math.floor((w.bbox.x0 + w.bbox.x1) / 2 / W))
  const fine = new Set(good.map(cell)), bad = new Set(all.filter((w) => w.confidence < 45 && w.text.length > 1).map(cell).filter((k) => !fine.has(k)))
  // only where there is readable print around: a hand or a table is not a missing word
  const near = (k: number) => [-1, 1, -nx, nx].filter((d) => fine.has(k + d) && (Math.abs(d) > 1 || Math.floor((k + d) / nx) === Math.floor(k / nx))).length > 0
  const left = new Set([...bad].filter(near)), out: (Box & { n: number })[] = []
  for (const k of left) {
    const part = [k]; left.delete(k)
    for (let i = 0; i < part.length; i++) for (const d of [-1, 1, -nx, nx]) { const q = part[i] + d; if (left.has(q) && (Math.abs(d) > 1 || Math.floor(q / nx) === Math.floor(part[i] / nx))) { left.delete(q); part.push(q) } }
    const xs = part.map((q) => q % nx), ys = part.map((q) => Math.floor(q / nx)), x = Math.min(...xs), y = Math.min(...ys)
    out.push({ x: x / nx, y: y / ny, w: (Math.max(...xs) - x + 1) / nx, h: (Math.max(...ys) - y + 1) / ny, n: part.length })
  }
  return out.filter((b) => b.n > 1 && b.w * b.h < 0.3).sort((a, b) => b.n - a.n).slice(0, 3).map(({ n: _, ...b }) => b)
}
export type Reading = { text: string; sure: number; words: Spot[]; page: string; zoom: { star?: Close; note?: Close }; /** patches with print that we could not read */ dim: Box[]; /** what is wrong with the photo itself */ why: Why | null }
/** Letters in words the reader is confident about. Sideways or upside-down print gives almost none. */
const clear = (w: Word) => w.confidence > 65 && /^\W*[a-z]{3,}\W*$/i.test(w.text)
type Word = { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }
const ENOUGH = 180
/** A box around the words that look like the ingredients and their warning, or null. */
export function listBox(words: Spot[]): Box | null {
  const l = words.filter((x) => /ingred|edients|contain|flour|sugar|solids|powder|\boil\b/i.test(x.text))
  if (l.length < 3) return null
  const x = Math.max(0, Math.min(...l.map((o) => o.x)) - 0.1), y = Math.max(0, Math.min(...l.map((o) => o.y)) - 0.06)
  return { x, y, w: Math.min(1 - x, Math.max(...l.map((o) => o.x + o.w)) - x + 0.06), h: Math.min(1 - y, Math.max(...l.map((o) => o.y + o.h)) - y + 0.06) }
}
/** Words with a star just after them, at the top. */
function starred(c: HTMLCanvasElement, words: Word[]): Word[] {
  const x = c.getContext('2d')!
  return words.filter((w) => w.confidence > 50 && /^\W*[a-z]{4,}\W{0,2}$/i.test(w.text)).filter(({ bbox: b }) => {
    const h = b.y1 - b.y0, l = Math.max(0, Math.round(b.x1 - h * 0.7)), t = Math.max(0, Math.round(b.y0 - h * 0.3)), W = Math.min(c.width - l, Math.round(h * 1.6)), H = Math.min(c.height - t, Math.round(h * 0.95))
    if (h < 22 || W < 12 || H < 12) return false
    const p = x.getImageData(l, t, W, H).data
    return hasStar(Float32Array.from({ length: W * H }, (_, i) => 0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2]), W, H, h * 0.7)
  })
}
/** A square of the photo around a point, small enough to keep with the pack. */
function close(c: HTMLCanvasElement, x: number, y: number, size: number): Close {
  const o = document.createElement('canvas'); o.width = o.height = 260
  o.getContext('2d')!.drawImage(c, x - size / 2, y - size / 2, size, size, 0, 0, 260, 260)
  return { src: o.toDataURL('image/webp', 0.8), x: x / c.width, y: y / c.height }
}
/** `first`, and those lines of `rest` that name a food `first` lost. */
const merge = (first: string, rest: string) => [first, ...rest.split('\n').filter((l) => [...ALLERGENS, ...CHOICES].some((a) => check(l, a) && !check(first, a)))].join('\n')
export async function readPhotos(photos: (Blob | string)[], onStep: (done: number) => void, stop: AbortSignal): Promise<Reading> {
  const { createWorker } = await import('tesseract.js')
  let pass = 0, last = Date.now()
  // stop when asked, or when nothing has moved for 40 seconds
  let tick: ReturnType<typeof setInterval> | undefined
  const ended = new Promise<never>((_, no) => { stop.addEventListener('abort', () => no(new DOMException('stopped', 'AbortError'))); tick = setInterval(() => Date.now() - last > 40000 && no(new Error('reading stalled')), 1000) })
  // we do not know how many looks a photo needs, so each one fills half of what is left
  const making = createWorker('eng', 1, { workerPath: '/ocr/worker.min.js', corePath: '/ocr', langPath: '/ocr', logger: (m) => { last = Date.now(); if (m.status === 'recognizing text') onStep(1 - 0.5 ** (pass + m.progress)) } })
  const work = async (): Promise<Reading> => {
    const w = await making, out: string[] = []; let sure = 100, words: Spot[] = [], page = '', zoom: Reading['zoom'] = {}, dim: Box[] = [], why: Why | null = null
    const look = async (f: Blob | string, max: number, turn: number, part?: Box) => {
      const c = await toCanvas(f, max, turn, part), { data } = await w.recognize(grey(c), {}, { text: true, blocks: true }), all: Word[] = data.blocks?.flatMap((b) => b.paragraphs.flatMap((g) => g.lines.flatMap((l) => l.words))) ?? []
      pass++
      return { c, turn, all, text: data.text, sure: data.confidence, good: all.filter(clear).reduce((n, x) => n + x.text.length, 0) }
    }
    const spots = ({ c, all }: { c: HTMLCanvasElement; all: Word[] }): Spot[] => all.map(({ text, bbox: o }) => ({ text, x: o.x0 / c.width, y: o.y0 / c.height, w: (o.x1 - o.x0) / c.width, h: (o.y1 - o.y0) / c.height }))
    for (const f of photos) {
      let best = await look(f, 2000, 0)
      // little to read: the pack may be lying on its side, or upside down
      for (const turn of [1, 3, 2]) { if (best.good >= ENOUGH) break; const t = await look(f, 2000, turn); if (t.good > best.good * 1.3) best = t }
      // then go closer: cut away the table and read the printed part again, larger
      const seen = best.all.filter(clear), at = (k: 'x0' | 'x1' | 'y0' | 'y1', q: number) => { const l = seen.map((x) => x.bbox[k]).sort((a, b) => a - b); return l[Math.round((l.length - 1) * q)] }
      let text = best.text, part: Box = { x: 0, y: 0, w: 1, h: 1 }
      if (seen.length > 7) {
        const { width: W, height: H } = best.c, x0 = Math.max(0, at('x0', 0.03) / W - 0.12), y0 = Math.max(0, at('y0', 0.03) / H - 0.04), x1 = Math.min(1, at('x1', 0.97) / W + 0.12), y1 = Math.min(1, at('y1', 0.97) / H + 0.04)
        // a line of the first look stays when it names a food the closer look lost
        if ((x1 - x0) * (y1 - y0) < 0.75) { const box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, near = await look(f, 2400, best.turn, box); if (near.good >= best.good * 0.8) { text = merge(near.text, best.text); part = box; best = near } }
      }
      const at01 = spots(best), list = best.sure < 85 ? listBox(at01) : null
      // packs print in columns, and reading straight across mixes them: look at the ingredients alone.
      // `sure` stays that of the wider look, because a warning may be printed outside this box
      if (list && list.w * list.h < 0.7) text = merge((await look(f, 2400, best.turn, { x: part.x + list.x * part.w, y: part.y + list.y * part.h, w: list.w * part.w, h: list.h * part.h })).text, text)
      // a star seen by its shape replaces whatever the reader made of it
      const found = starred(best.c, best.all)
      for (const { text: w } of found) text = text.replace(w, w.replace(/\W+$/, '') + '*')
      out.push(text); sure = Math.min(sure, best.sure)
      if (!page) { 
        page = best.c.toDataURL('image/webp', 0.85); words = at01; dim = unread(best.c, best.all)
        // measured on the photo as it was taken, not on our enlarged copy
        const o = await toCanvas(f, Infinity, 0, undefined, 1); why = trouble(middle(o, o.width, o.height))
        const s = found[0]?.bbox, n = best.all.find((w) => /^[*^†‡][A-Za-z]{2,}/.test(w.text))?.bbox
        if (s) zoom.star = close(best.c, s.x1, s.y0 + (s.y1 - s.y0) * 0.3, Math.max(60, (s.y1 - s.y0) * 2.4))
        if (n) zoom.note = close(best.c, n.x0 + (n.y1 - n.y0) * 4, (n.y0 + n.y1) / 2, Math.max(80, (n.y1 - n.y0) * 10))
      }
    }
    return { text: out.join('\n'), sure, words, page, zoom, dim, why }
  }
  try { return await Promise.race([work(), ended]) } finally { clearInterval(tick); void making.then((w) => w.terminate(), () => {}) }
}

type Detector = { detect(x: ImageBitmapSource): Promise<{ rawValue: string }[]> }
export const canReadBarcode = () => 'BarcodeDetector' in window
export async function readBarcode(f: Blob): Promise<string | null> {
  const D = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector
  const r = await new D({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(await toCanvas(f, 1600))
  return r[0]?.rawValue ?? null
}
export type WebPack = { name: string; text: string; nut: Nutrition; grams?: number; img?: string; updated?: string }
/** Open Food Facts, a free public list. Only the barcode number is sent. */
export async function lookUp(code: string): Promise<WebPack | null> {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,product_quantity,ingredients_text_en,ingredients_text,allergens_tags,traces_tags,nutriments,image_front_small_url,last_modified_t`)
  if (r.status === 404) return null
  if (!r.ok) throw new Error('lookup ' + r.status)
  const j = await r.json(), p = j.product
  if (!p || !(p.product_name || p.ingredients_text)) return null
  const tags = (a?: string[]) => (a ?? []).map((x) => x.replace(/^\w\w:/, '').replace(/-/g, ' ')).join(', ')
  const n = p.nutriments ?? {}, v = (k: string) => (typeof n[k + '_100g'] === 'number' ? n[k + '_100g'] as number : undefined)
  const nut: Nutrition = { kcal: v('energy-kcal'), sugar: v('sugars'), added: v('added-sugars'), fat: v('fat'), satfat: v('saturated-fat'), carbs: v('carbohydrates'), protein: v('proteins'), fibre: v('fiber'), sodium: v('sodium') === undefined ? undefined : v('sodium')! * 1000 }
  for (const k in nut) if (nut[k as keyof Nutrition] === undefined) delete nut[k as keyof Nutrition]
  const ing = p.ingredients_text_en || p.ingredients_text || ''
  return {
    name: [p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(', ') || 'Unnamed pack', nut, grams: +p.product_quantity || undefined, img: p.image_front_small_url, updated: p.last_modified_t ? new Date(p.last_modified_t * 1000).toISOString().slice(0, 10) : undefined,
    text: [ing && `Ingredients: ${ing}.`, p.allergens_tags?.length && `Contains ${tags(p.allergens_tags)}.`, p.traces_tags?.length && `May contain ${tags(p.traces_tags)}.`].filter(Boolean).join(' '),
  }
}
