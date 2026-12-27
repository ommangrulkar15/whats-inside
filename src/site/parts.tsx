import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'

/** Round arrow. The arrow leaves on one side and comes back on the other when its button is pointed at, focused or pressed. */
export const Orb = () => <span className="orb" aria-hidden><i><ArrowRight /><ArrowRight /></i></span>
/** The real app lives in its own project and at its own address. */
export const APP = 'https://ommangrulkar15.github.io/whats-inside-app/'
export const Pill = ({ href, children, kind = '' }: { href: string; children: ReactNode; kind?: string }) => <a className={`pill ${kind}`} href={href}><span>{children}</span><Orb /></a>

/** Tall headline: each line rises out of its own mask, then the handwriting is drawn across. */
export function Title({ lines, script, as: H = 'h2' }: { lines: string[]; script?: string; as?: 'h1' | 'h2' }) {
  return <div className="title"><H>{lines.map((l) => <span className="ln" key={l}><span>{l} </span></span>)}</H>{script && <p className="script">{script}</p>}</div>
}
