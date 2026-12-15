import type { StrategyId } from '../types/simulation'
import { clamp } from './simulationEngine'

export interface Params { rtt: number; serverMs: number; dbMs: number; jsKb: number; cssKb: number; components: number; cache: 'auto' | 'hit' | 'miss' }
export const DEFAULTS: Params = { rtt: 30, serverMs: 8, dbMs: 45, jsKb: 180, cssKb: 24, components: 8, cache: 'auto' }
export const API_MS = 60

/** ISR's story is about its cache, so the hit/miss switch does not apply to it. */
export const isHit = (s: StrategyId, p: Params) => s === 'isr' ? true : p.cache === 'auto' ? s === 'csr' || s === 'ssg' : p.cache === 'hit'

export interface Metrics {
  hit: boolean; dns: number; connected: number; atOrigin: number; dataMs: number; renderMs: number
  ttfb: number; htmlDone: number; cssDone: number; jsKb: number; jsDone: number; jsExec: number
  fcp: number; lcp: number; interactive: number
}

/** A deliberately simple, deterministic model. It shows which delays stack and which overlap;
 *  it does not predict real page speed. */
export function metrics(s: StrategyId, p: Params): Metrics {
  const hit = isHit(s, p)
  const dns = 0.8 * p.rtt
  const connected = dns + 2 * p.rtt
  const atOrigin = connected + p.rtt / 2 + 5
  const fromEdge = connected + p.rtt
  const back = p.rtt / 2 + 5
  const dataMs = s === 'hybrid' && hit ? 3 : Math.max(p.dbMs, API_MS)
  const renderMs = 2 + 2 * p.components
  const jsKb = Math.round(p.jsKb * (s === 'rsc' ? 0.45 : s === 'hybrid' ? 0.55 : 1))
  const clientShare = s === 'rsc' ? 0.35 : s === 'hybrid' ? 0.45 : 1
  const hydrate = 6 + p.components * 5.5 * clientShare
  const dynamic = atOrigin + p.serverMs + dataMs + renderMs + 2 + back

  let ttfb: number
  if (s === 'csr' || s === 'ssg') ttfb = hit ? fromEdge : fromEdge + 10 + p.serverMs
  else if (s === 'isr') ttfb = fromEdge
  else if (hit && s !== 'hybrid') ttfb = fromEdge
  else if (s === 'stream') ttfb = atOrigin + p.serverMs + 2 + p.components + back
  else if (s === 'hybrid') ttfb = atOrigin + p.serverMs + dataMs + p.components + back
  else ttfb = dynamic

  // Streaming and hybrid send the slow parts after the shell.
  const late = (s === 'stream' && !hit) ? dataMs + renderMs : s === 'hybrid' ? API_MS + p.components : 0
  const htmlDone = ttfb + Math.max(late, s === 'csr' ? 5 : p.rtt)
  const cssDone = ttfb + 10 + p.rtt + p.cssKb / 1.2
  const jsDone = ttfb + 10 + p.rtt + jsKb / 1.2
  const jsExec = Math.max(jsDone + jsKb * 0.22, s === 'csr' ? htmlDone : ttfb + p.rtt)
  const image = p.rtt + 90

  if (s === 'csr') {
    const content = jsExec + p.rtt + 10 + p.serverMs + Math.max(p.dbMs, API_MS) + p.components * 5
    return { hit, dns, connected, atOrigin, dataMs, renderMs, ttfb, htmlDone, cssDone, jsKb, jsDone, jsExec, fcp: Math.max(jsExec + 8, cssDone), lcp: content + image, interactive: content }
  }
  const fcp = Math.max(ttfb + (late ? p.rtt / 2 : p.rtt) + 8, cssDone) + 28
  const lcp = Math.max(fcp, htmlDone + 8) + image
  const interactive = Math.max(jsExec, htmlDone) + hydrate
  return { hit, dns, connected, atOrigin, dataMs, renderMs, ttfb, htmlDone, cssDone, jsKb, jsDone, jsExec, fcp, lcp, interactive }
}

/** How much to stretch animations so a slower setting is visibly slower. */
export function factors(p: Params) {
  return {
    net: clamp(p.rtt / 30, 0.5, 3), server: clamp(p.serverMs / 8, 0.6, 3.5), db: clamp(p.dbMs / 45, 0.4, 3.5),
    js: clamp(p.jsKb / 180, 0.4, 3.5), css: clamp(p.cssKb / 24, 0.4, 3.5), comp: clamp(p.components / 8, 0.7, 2.5),
  }
}
export type Factors = ReturnType<typeof factors>
