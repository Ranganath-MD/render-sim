import type { StageDef } from "../../types/simulation";
import * as s from "../common/stages";
import { API_MS } from "../../engine/metrics";

export default function hybrid(c: s.Ctx): StageDef[] {
  const { m, p, f } = c;
  const { op, span } = s;
  const st = (
    id: string,
    title: string,
    short: string,
    clock: [number, number],
    ops: StageDef["ops"],
    summary: string,
    input: string,
    output: string,
    facts: string[],
    extra: Partial<StageDef> = {},
  ): StageDef => ({
    id,
    title,
    short,
    world: "server",
    scene: "hybrid",
    clock,
    ops,
    summary,
    input,
    output,
    facts,
    activeComponents: ["server", "cdn"],
    ...extra,
  });
  return [
    st(
      "plan",
      "One page, several strategies",
      "Plan",
      [0, 0],
      [
        op("split", "Page divided into regions", 2000),
        op("assign", "A strategy chosen for each", 3000),
      ],
      "Each part of the page is rendered in the way that suits how often it changes and who it is for.",
      "Product page",
      "Five rendering paths",
      ["Mixing per region needs framework support; details differ a lot between them."],
      { phase: "build" },
    ),
    st(
      "prerender",
      "Navigation is prerendered at build",
      "Static",
      [0, 0],
      [op("render", "Navigation rendered once", 2000), op("store", "Stored at the CDN", 1600)],
      "The same for everyone, so it is made ahead of time.",
      "Nav component",
      "Static HTML fragment",
      ["Nothing here costs server time per request."],
      { phase: "build" },
    ),
    s.request(),
    s.dns(c),
    s.connect(c),
    st(
      "cached",
      "Product data comes from a cache",
      "Cache",
      span(m.atOrigin, m.atOrigin + p.serverMs + m.dataMs),
      [
        op("arrive", "Request reaches the server", 1200 * f.net),
        op("lookup", m.hit ? "Data cache: hit" : "Data cache: miss", 1200),
        ...(m.hit
          ? []
          : [op("db", "Database queried", 2200 * f.db), op("fill", "Cache filled", 900)]),
        op("ready", "Product data ready", 800),
      ],
      m.hit
        ? "The cache answers in a few milliseconds."
        : "A miss costs a database query. Set CDN cache to Hit in Experiment to compare.",
      "key product:42",
      "Product data",
      ["Caching data and caching HTML are different decisions."],
      { activeComponents: ["server", "cache", "database"] },
    ),
    st(
      "ssr",
      "Product details are server rendered",
      "SSR",
      span(m.ttfb - p.components - p.rtt / 2 - 5, m.ttfb - p.rtt / 2 - 5),
      [
        op("render", "Product info rendered", 2200 * f.comp),
        op("join", "Joined with the static navigation", 1600),
        op("defer", "Recommendations left as a fallback", 1400),
      ],
      "The request-specific part is rendered now. The slow part is deferred.",
      "Product data",
      "Shell + product HTML",
      ["The cart is a client component: the server sends only its empty slot."],
      { react: true },
    ),
    st(
      "send",
      "The first HTML is sent",
      "Send",
      span(m.ttfb - p.rtt / 2 - 5, m.ttfb + p.rtt),
      [
        op("send", "HTML travels", 2000 * f.net),
        op("paint", "Navigation and product painted", 1600),
      ],
      "The user sees the product before recommendations exist.",
      "Shell HTML",
      "First paint",
      ["The connection stays open for the deferred part."],
      { world: "infra" },
    ),
    s.parse(c),
    s.cssom(c),
    s.js(c),
    st(
      "cart",
      "The cart renders on the client",
      "Cart",
      span(m.jsExec, m.interactive),
      [
        op("js", "Cart code runs", 1200),
        op("hydrate", "Product button hydrates", 1600 * f.comp),
        op("cart", "Cart renders from browser data", 1600),
      ],
      "Cart contents belong to this user and change often, so the browser owns them.",
      "Client JS + local state",
      "Working cart",
      ["Only the cart and the buy button need client code on this page."],
      { react: true, world: "browser", activeComponents: ["react", "jsengine"] },
    ),
    st(
      "recs",
      "Deferred recommendations arrive",
      "Deferred",
      span(m.ttfb, m.htmlDone),
      [
        op("api", `Recommendation API answers (${API_MS} ms)`, 2600),
        op("send", "HTML chunk travels", 1600 * f.net),
        op("show", "Fallback replaced", 1400),
      ],
      "The slowest, least important content lands last without holding anything else.",
      "API response",
      "Recommendations",
      ["If this call failed, the rest of the page would still work."],
    ),
    s.final(c, { summary: "Each region paid only for what it needed." }),
  ];
}
