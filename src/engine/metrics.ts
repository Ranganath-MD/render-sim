import type { StrategyId } from "../types/simulation";
import { clamp } from "./simulationEngine";

export interface Params {
  rtt: number;
  serverMs: number;
  dbMs: number;
  jsKb: number;
  cssKb: number;
  components: number;
  cache: "auto" | "hit" | "miss";
}
export const DEFAULTS: Params = {
  rtt: 30,
  serverMs: 8,
  dbMs: 45,
  jsKb: 180,
  cssKb: 24,
  components: 8,
  cache: "auto",
};
export const API_MS = 60;

/** ISR's story is about its cache, so the hit/miss switch does not apply to it. */
export function isHit(s: StrategyId, p: Params): boolean {
  if (s === "isr") return true;
  if (p.cache === "hit") return true;
  if (p.cache === "miss") return false;
  return s === "csr" || s === "ssg";
}

export interface Metrics {
  hit: boolean;
  dns: number;
  connected: number;
  atOrigin: number;
  dataMs: number;
  renderMs: number;
  ttfb: number;
  htmlDone: number;
  cssDone: number;
  jsKb: number;
  jsDone: number;
  jsExec: number;
  fcp: number;
  lcp: number;
  interactive: number;
}

/** A deliberately simple, deterministic model. It shows which delays stack and which overlap;
 *  it does not predict real page speed. */
export function metrics(s: StrategyId, p: Params): Metrics {
  const hit = isHit(s, p);
  const dns = 0.8 * p.rtt;
  const connected = dns + 2 * p.rtt;
  const atOrigin = connected + p.rtt / 2 + 5;
  const fromEdge = connected + p.rtt;
  const back = p.rtt / 2 + 5;
  const dataMs = dataTime(s, hit, p);
  const renderMs = 2 + 2 * p.components;
  const jsKb = bundleSize(s, p);
  const clientShare = clientShareFor(s);
  const hydrate = 6 + p.components * 5.5 * clientShare;
  const dynamic = atOrigin + p.serverMs + dataMs + renderMs + 2 + back;
  const ttfb = ttfbTime(s, hit, p, fromEdge, atOrigin, back, dataMs, dynamic);
  const late = lateTime(s, hit, dataMs, renderMs, p);
  const htmlDone = ttfb + Math.max(late, s === "csr" ? 5 : p.rtt);
  const cssDone = ttfb + 10 + p.rtt + p.cssKb / 1.2;
  const jsDone = ttfb + 10 + p.rtt + jsKb / 1.2;
  const jsExec = Math.max(jsDone + jsKb * 0.22, s === "csr" ? htmlDone : ttfb + p.rtt);
  const image = p.rtt + 90;

  if (s === "csr") {
    return csrMetrics({
      hit,
      dns,
      connected,
      atOrigin,
      dataMs,
      renderMs,
      ttfb,
      htmlDone,
      cssDone,
      jsKb,
      jsDone,
      jsExec,
      p,
      image,
    });
  }
  const fcp = Math.max(ttfb + (late ? p.rtt / 2 : p.rtt) + 8, cssDone) + 28;
  const lcp = Math.max(fcp, htmlDone + 8) + image;
  const interactive = Math.max(jsExec, htmlDone) + hydrate;
  return {
    hit,
    dns,
    connected,
    atOrigin,
    dataMs,
    renderMs,
    ttfb,
    htmlDone,
    cssDone,
    jsKb,
    jsDone,
    jsExec,
    fcp,
    lcp,
    interactive,
  };
}

function dataTime(s: StrategyId, hit: boolean, p: Params): number {
  if (s === "hybrid" && hit) return 3;
  return Math.max(p.dbMs, API_MS);
}

function ttfbTime(
  s: StrategyId,
  hit: boolean,
  p: Params,
  fromEdge: number,
  atOrigin: number,
  back: number,
  dataMs: number,
  dynamic: number,
): number {
  if (s === "csr" || s === "ssg") {
    return hit ? fromEdge : fromEdge + 10 + p.serverMs;
  }
  if (s === "isr") return fromEdge;
  if (hit && s !== "hybrid") return fromEdge;
  if (s === "stream") return atOrigin + p.serverMs + 2 + p.components + back;
  if (s === "hybrid") return atOrigin + p.serverMs + dataMs + p.components + back;
  return dynamic;
}

// Streaming and hybrid send the slow parts after the shell.
function lateTime(
  s: StrategyId,
  hit: boolean,
  dataMs: number,
  renderMs: number,
  p: Params,
): number {
  if (s === "stream" && !hit) return dataMs + renderMs;
  if (s === "hybrid") return API_MS + p.components;
  return 0;
}

function csrMetrics(
  values: Omit<Metrics, "fcp" | "lcp" | "interactive"> & {
    p: Params;
    image: number;
  },
): Metrics {
  const { p, image, jsExec, ...base } = values;
  const content = jsExec + p.rtt + 10 + p.serverMs + Math.max(p.dbMs, API_MS) + p.components * 5;
  return {
    ...base,
    jsExec,
    fcp: Math.max(jsExec + 8, values.cssDone),
    lcp: content + image,
    interactive: content,
  };
}

function bundleSize(s: StrategyId, p: Params): number {
  if (s === "rsc") return Math.round(p.jsKb * 0.45);
  if (s === "hybrid") return Math.round(p.jsKb * 0.55);
  return Math.round(p.jsKb);
}

function clientShareFor(s: StrategyId): number {
  if (s === "rsc") return 0.35;
  if (s === "hybrid") return 0.45;
  return 1;
}

/** How much to stretch animations so a slower setting is visibly slower. */
export function factors(p: Params) {
  return {
    net: clamp(p.rtt / 30, 0.5, 3),
    server: clamp(p.serverMs / 8, 0.6, 3.5),
    db: clamp(p.dbMs / 45, 0.4, 3.5),
    js: clamp(p.jsKb / 180, 0.4, 3.5),
    css: clamp(p.cssKb / 24, 0.4, 3.5),
    comp: clamp(p.components / 8, 0.7, 2.5),
  };
}
export type Factors = ReturnType<typeof factors>;
