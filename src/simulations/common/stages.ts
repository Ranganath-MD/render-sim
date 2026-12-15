import type { Factors, Metrics, Params } from "../../engine/metrics";
import { API_MS } from "../../engine/metrics";
import { HTML_BYTES } from "../../data/document";
import type { FlowSpec, StageDef } from "../../types/simulation";

export interface Ctx {
  p: Params;
  m: Metrics;
  f: Factors;
}
export const op = (id: string, label: string, ms: number, after?: string[], delay?: number) => ({
  id,
  label,
  ms: Math.round(ms),
  after,
  delay,
});
export const span = (a: number, b: number): [number, number] => [
  Math.round(a),
  Math.round(Math.max(a, b)),
];

export const request = (): StageDef => ({
  id: "request",
  title: "Browser initiates the request",
  short: "Request",
  world: "infra",
  scene: "infra",
  clock: [0, 1],
  ops: [
    op("type", "URL typed", 1500),
    op("enter", "Enter pressed", 400),
    op("build", "Request headers assembled", 1300),
    op("emit", "Request queued for the network", 1200),
  ],
  activeComponents: ["browser"],
  summary:
    "A navigation starts. The browser builds a GET request and then finds out where to send it.",
  input: "https://shop.example.com/products",
  output: "HTTP GET request (waiting for a connection)",
  facts: [
    "A request is a method, a target, headers and sometimes a body.",
    "Cookies for this origin are attached automatically.",
    "Nothing can leave until DNS, TCP and TLS are done, unless a connection is already open.",
  ],
});

export const dns = ({ m, f }: Ctx): StageDef => ({
  id: "dns",
  title: "DNS lookup",
  short: "DNS",
  world: "infra",
  scene: "infra",
  clock: span(1, m.dns + 1),
  ops: [
    op("cache", "Browser and OS DNS cache: miss", 900),
    op("ask", "Query to recursive resolver", 900 * f.net),
    op("root", "Resolver asks root server", 900 * f.net),
    op("tld", "Resolver asks .com server", 900 * f.net),
    op("auth", "Resolver asks authoritative server", 900 * f.net),
    op("reply", "IP address returned", 1000 * f.net),
  ],
  activeComponents: ["browser", "dns"],
  summary: "The hostname is translated into an IP address. This example misses every cache.",
  input: "shop.example.com",
  output: "203.0.113.10 (the CDN edge)",
  facts: [
    "Browser, OS and resolver each cache answers for their TTL.",
    "Root and TLD servers return referrals; the authoritative server returns the record.",
    "With a CDN, the returned address is an edge near the user.",
  ],
});

export const connect = ({ m, f }: Ctx): StageDef => ({
  id: "connect",
  title: "TCP and TLS handshake",
  short: "Connect",
  world: "infra",
  scene: "infra",
  clock: span(m.dns, m.connected),
  ops: [
    op("syn", "SYN", 800 * f.net),
    op("synack", "SYN-ACK", 800 * f.net),
    op("ack", "ACK", 600 * f.net),
    op("hello", "TLS ClientHello", 900 * f.net),
    op("server", "ServerHello, certificate, Finished", 900 * f.net),
    op("finished", "Client Finished", 700 * f.net),
    op("secure", "Encrypted channel ready", 800),
  ],
  activeComponents: ["browser", "cdn"],
  summary:
    "The browser opens a TCP connection to the CDN edge, then negotiates encryption with TLS 1.3.",
  input: "203.0.113.10:443",
  output: "Encrypted HTTP/2 connection",
  facts: [
    "TCP takes one round trip before data can flow.",
    "A full TLS 1.3 handshake adds one more round trip.",
    "TLS ends at the CDN edge, not at your application server.",
    "HTTP/3 uses QUIC, which combines both handshakes.",
  ],
});

export const route = ({ m, f }: Ctx): StageDef => ({
  id: "route",
  title: "Through the server infrastructure",
  short: "Infra",
  world: "infra",
  scene: "infra",
  clock: span(m.connected, m.atOrigin),
  ops: [
    op("toCdn", "Request reaches CDN edge", 1200 * f.net),
    op("lookup", "CDN cache lookup", 900),
    op("miss", "Cache miss: go to origin", 700),
    op("toLb", "Forwarded to load balancer", 900 * f.net),
    op("pick", "Server 2 selected", 900),
    op("toProxy", "Reverse proxy", 800),
    op("toApp", "Application server", 900),
  ],
  activeComponents: ["browser", "cdn", "lb", "proxy", "server"],
  summary: "The request crosses each layer in front of your application.",
  input: "Encrypted GET /products",
  output: "Request at application server 2",
  facts: [
    "A CDN can answer from cache. Personalised pages usually miss.",
    "The load balancer spreads requests across healthy servers.",
    "A reverse proxy can terminate TLS, compress and route. Many stacks merge it with the balancer.",
  ],
});

export const receive = ({ m, p, f }: Ctx): StageDef => ({
  id: "receive",
  title: "Server receives the request",
  short: "Receive",
  world: "server",
  scene: "server",
  clock: span(m.atOrigin, m.atOrigin + p.serverMs),
  ops: [
    op("parse", "HTTP message parsed", 1100),
    op("route", "Route matched", 1000),
    op("mw", "Middleware chain", 1200 * f.server),
    op("auth", "Authentication", 900 * f.server),
    op("session", "Session loaded from cookie", 900 * f.server),
    op("ctx", "Request context created", 1000),
  ],
  activeComponents: ["server"],
  summary: "Before React runs, the framework turns bytes into a request object your code can use.",
  input: "GET /products + cookie",
  output: "Context { params, user, headers }",
  facts: [
    "None of these steps are part of React.",
    "Order and names differ between frameworks.",
    "The context is private to this one request.",
  ],
});

export const data = ({ m, p, f }: Ctx): StageDef => ({
  id: "data",
  title: "Data fetching",
  short: "Data",
  world: "server",
  scene: "server",
  clock: span(m.atOrigin + p.serverMs, m.atOrigin + p.serverMs + m.dataMs),
  ops: [
    op("cache", "Cache lookup", 900),
    op("query", "SQL query sent", 1000, ["cache"]),
    op("api", "External API called", 1000, ["cache"]),
    op("db", "Database executes query", 1300 * f.db, ["query"]),
    op("rows", "Rows returned", 900, ["db"]),
    op("apiback", "API response arrives", 2600, ["api"]),
    op("merge", "Results combined into props", 1200, ["rows", "apiback"]),
  ],
  activeComponents: ["server", "database", "cache", "api"],
  summary: `The database query (${p.dbMs} ms) and the API call (${API_MS} ms) run in parallel, so the wait equals the slower one.`,
  input: "Context { user }",
  output: "Props { product, stock }",
  facts: [
    "Sequential awaits would add the delays together (a waterfall).",
    `Here the slower one is the ${p.dbMs > API_MS ? "database" : "API"}. Try the database delay in Experiment.`,
    "Where this code lives is framework-specific (loader, getServerSideProps, Server Component).",
  ],
});

export const render = ({ m, p, f }: Ctx): StageDef => ({
  id: "render",
  title: "React renders on the server",
  short: "Render",
  world: "server",
  scene: "server",
  clock: span(m.ttfb - m.renderMs - p.rtt / 2 - 7, m.ttfb - p.rtt / 2 - 7),
  ops: [
    op("entry", "renderToString(<App />)", 900),
    op("tree", "Component functions execute, parents first", 4200 * f.comp),
    op("elements", "Each returns React elements", 1500, ["tree"], -2600),
    op("walk", "Server renderer walks the elements", 1200, ["tree"]),
    op("serialize", "Elements serialised to HTML text", 3200 * f.comp, ["walk"], -400),
    op("assemble", "Final document assembled", 1200),
  ],
  activeComponents: ["server", "react", "html"],
  summary: `React calls your components (${p.components} instances) and writes the result as a string of HTML. No DOM exists on the server.`,
  input: "<App product={…} />",
  output: "HTML string",
  facts: [
    "JSX creates React elements: plain JavaScript objects that describe UI.",
    "react-dom/server walks them and serialises tags, attributes and escaped text.",
    "Effects (useEffect) and event handlers do not run or appear in the HTML.",
    "The props are also embedded as data so the client can render the same tree.",
  ],
});

export const respond = ({ m, p }: Ctx): StageDef => ({
  id: "respond",
  title: "Server prepares the response",
  short: "Respond",
  world: "server",
  scene: "server",
  clock: span(m.ttfb - p.rtt / 2 - 7, m.ttfb - p.rtt / 2 - 5),
  ops: [
    op("status", "Status line", 700),
    op("headers", "Headers added", 1600),
    op("body", "HTML placed in body", 1200),
    op("seal", "Response ready to send", 900),
  ],
  activeComponents: ["server", "html"],
  summary: "The finished HTML is wrapped in an HTTP response.",
  input: "HTML string",
  output: `200 OK, ${HTML_BYTES} bytes`,
  facts: [
    "Content-Length is known because the whole body exists.",
    "A streaming response omits it and sends chunks as they are ready.",
    "Cache-Control: private, no-store keeps a personalised page out of shared caches.",
  ],
});

export const transfer = ({ m, p, f }: Ctx): StageDef => ({
  id: "transfer",
  title: "HTML travels to the browser",
  short: "Transfer",
  world: "infra",
  scene: "infra",
  clock: span(m.ttfb - p.rtt / 2 - 5, m.htmlDone),
  ops: [
    op("hold", "Complete body buffered on server", 900),
    op("proxy", "Back through proxy and balancer", 1200 * f.net),
    op("cdn", "CDN passes it on without storing", 900 * f.net),
    op("send", "Packets arrive at the browser", 3200 * f.net),
    op("received", "Response complete", 700),
  ],
  activeComponents: ["server", "cdn", "browser", "html"],
  summary: "The complete body is sent. The network still delivers it as a series of packets.",
  input: "HTTP response",
  output: "HTML bytes in the browser",
  facts: [
    "Without streaming, the server finishes all HTML before sending the first byte.",
    "The browser may start parsing before the last packet lands.",
    "Server time therefore delays time to first byte.",
  ],
});

/** A request answered by the CDN: used whenever the HTML already exists. */
export function edge(
  c: Ctx,
  o: { what: string; facts: string[]; title?: string; summary?: string },
): StageDef {
  const { m, f } = c;
  const miss = !m.hit;
  const flow: FlowSpec = {
    packets: [
      { op: "get", from: "browser", to: "cdn", type: "http", label: "GET" },
      ...(miss
        ? [
            { op: "origin", from: "cdn", to: "storage", type: "http", label: "fetch" } as const,
            { op: "back", from: "storage", to: "cdn", type: "html", label: o.what } as const,
          ]
        : []),
      { op: "send", from: "cdn", to: "browser", type: "html", label: o.what },
    ],
    notes: [
      { op: "lookup", at: "cdn", text: miss ? "MISS" : "HIT", tone: miss ? "bad" : "good" },
      { op: "send", at: "server", text: "not involved", tone: "good" },
    ],
  };
  return {
    id: "edge",
    title: o.title ?? "CDN answers the request",
    short: "CDN",
    world: "infra",
    scene: "flow",
    clock: span(m.connected, m.htmlDone),
    flow,
    ops: [
      op("get", "Request reaches the edge", 1300 * f.net),
      op("lookup", miss ? "Cache lookup: miss" : "Cache lookup: hit", 900),
      ...(miss
        ? [
            op("origin", "Edge asks origin storage", 900 * f.net),
            op("back", "File returned and cached", 900 * f.net),
          ]
        : []),
      op("send", "HTML sent to the browser", 1800 * f.net),
    ],
    activeComponents: ["browser", "cdn", "html"],
    summary:
      o.summary ??
      (miss
        ? "This edge has no copy yet, so it fetches the file once and keeps it for the next visitor."
        : "The edge already holds the file, so no application code runs for this request."),
    input: "GET /products",
    output: `${o.what}, ${miss ? "fetched from origin" : "from edge cache"}`,
    facts: o.facts,
  };
}

export const parse = ({ m }: Ctx, shell = false): StageDef => ({
  id: "parse",
  title: shell ? "Browser parses the empty shell" : "HTML parsing builds the DOM",
  short: "DOM",
  world: "browser",
  scene: "parse",
  clock: span(m.ttfb, m.htmlDone + 8),
  ops: [
    op("bytes", "Bytes received", 1000),
    op("decode", "Bytes decoded to characters", 1100),
    op("tokens", "Characters tokenised", 1600),
    op("scan", "Preload scanner finds CSS and JS", 1200, ["decode"]),
    op("dom", "Nodes added to the DOM", shell ? 2600 : 5200, ["tokens"], -700),
  ],
  activeComponents: ["parser", "dom", "html"],
  summary: shell
    ? "The DOM holds almost nothing: an empty div#root waiting for JavaScript."
    : "The parser turns bytes into characters, tokens, then a tree of nodes.",
  input: "HTML bytes",
  output: "DOM tree",
  facts: [
    "Parsing is incremental: nodes exist before the whole file arrives.",
    "A preload scanner looks ahead and starts fetching resources early.",
    "Images do not need to load for their DOM nodes to be created.",
    "Click any node to inspect it.",
  ],
});

export const cssom = ({ m, p, f }: Ctx): StageDef => ({
  id: "cssom",
  title: "CSS parsing builds the CSSOM",
  short: "CSSOM",
  world: "browser",
  scene: "cssom",
  clock: span(m.ttfb + 6, m.cssDone),
  ops: [
    op("discover", "<link> discovered", 900),
    op("request", "CSS requested", 1100 * f.net),
    op("bytes", `${p.cssKb} KB of CSS arrives`, 1400 * f.css),
    op("parse", "Rules parsed", 1200 * f.css),
    op("tree", "CSSOM built", 2600),
    op("match", "Selectors matched to DOM", 2200),
  ],
  activeComponents: ["cssom", "dom"],
  summary: "Stylesheets become their own object model, which is then matched against the DOM.",
  input: `/app.css (${p.cssKb} KB)`,
  output: "CSSOM",
  facts: [
    "Stylesheets in the head block rendering until they are ready.",
    "They do not stop the HTML parser from building the DOM.",
    "A classic script waits for earlier stylesheets before it runs.",
  ],
});

export const js = ({ m, f }: Ctx): StageDef => ({
  id: "js",
  title: "JavaScript loads and executes",
  short: "JS",
  world: "browser",
  scene: "js",
  clock: span(m.ttfb + 6, m.jsExec),
  ops: [
    op("modes", "Four ways to load a script", 6000),
    op("download", `${m.jsKb} KB downloaded`, 1500 * f.js, ["modes"]),
    op("parse", "Parsed", 900 * f.js),
    op("compile", "Compiled", 900 * f.js),
    op("execute", "Executed after parsing ends", 1400 * f.js),
  ],
  activeComponents: ["jsengine"],
  summary:
    "When a script runs depends on how it was loaded. This page uses a module script, which is deferred.",
  input: `client.js (${m.jsKb} KB)`,
  output: "React, ReactDOM and app code in memory",
  facts: [
    "Classic script: stops the parser to download and run.",
    "async: downloads in parallel, runs as soon as ready, in no fixed order.",
    "defer: downloads in parallel, runs after parsing, in document order.",
    "module: deferred by default, with its imports fetched first.",
  ],
});

export const crp = ({ m }: Ctx, title = "Critical rendering path"): StageDef => ({
  id: "crp",
  title,
  short: "Paint",
  world: "browser",
  scene: "crp",
  clock: span(m.cssDone, m.cssDone + 28),
  ops: [
    op("dom", "DOM ready", 700),
    op("cssom", "CSSOM ready", 700, []),
    op("rtree", "Render tree: visible nodes + styles", 2200, ["dom", "cssom"]),
    op("layout", "Layout: geometry calculated", 2200),
    op("paint", "Paint: drawing commands recorded", 2000),
    op("raster", "Raster: commands become pixels", 2000),
    op("composite", "Compositing: layers combined", 1800),
    op("screen", "Frame on screen", 1200),
  ],
  activeComponents: ["rendertree", "layout", "paint", "raster", "compositor"],
  summary: "DOM and CSSOM are combined, measured, drawn and assembled into a frame.",
  input: "DOM + CSSOM",
  output: "Pixels on screen",
  facts: [
    "display:none nodes are left out of the render tree.",
    "visibility:hidden nodes stay in it and still take up space.",
    "Browsers repeat these steps incrementally and overlap them with loading.",
    "Raster and compositing details vary between browser engines.",
  ],
});

export const hydrate = ({ m, p, f }: Ctx): StageDef => ({
  id: "hydrate",
  title: "React hydration",
  short: "Hydrate",
  world: "browser",
  scene: "hydration",
  clock: span(m.interactive - 6 - p.components * 5.5, m.interactive),
  react: true,
  ops: [
    op("visible", "Server HTML already on screen", 2200),
    op("loaded", "React JavaScript available", 1200),
    op("init", "hydrateRoot() called", 1200),
    op("listen", "Event listeners added at the root", 1200),
    op("tree", "Components re-run on the client", 3600 * f.comp),
    op("match", "Existing DOM nodes matched", 3600 * f.comp, ["tree"], -2800 * f.comp),
    op("attach", "Handlers reachable, effects run", 1400),
    op("live", "Interactive", 2600),
  ],
  activeComponents: ["react", "dom", "jsengine"],
  summary:
    "React adopts the server-made DOM instead of creating it again, and connects your component logic to it.",
  input: "Server DOM + client.js + data",
  output: "Interactive React app",
  facts: [
    "Hydration does not repeat HTML parsing or create the page again.",
    "React listens at the root container, not on each button.",
    "Try the button before and after hydration.",
    "Server and client must produce the same first render.",
    "On a text mismatch React 18+ re-renders on the client up to the nearest Suspense boundary.",
    "Attribute differences may only warn in development and are not guaranteed to be patched.",
  ],
});

export const final = ({ m }: Ctx, o: { summary?: string; facts?: string[] } = {}): StageDef => ({
  id: "final",
  title: "Final result and milestones",
  short: "Result",
  world: "browser",
  scene: "final",
  clock: span(0, m.lcp > m.interactive ? m.lcp : m.interactive),
  ops: [op("page", "Complete page", 900), op("marks", "Milestones plotted", 4500)],
  activeComponents: ["browser", "compositor"],
  summary: o.summary ?? "Seeing the page and being able to use it happen at different times.",
  input: "The whole load",
  output: `FCP ${Math.round(m.fcp)} · LCP ${Math.round(m.lcp)} · interactive ${Math.round(m.interactive)} ms`,
  facts: o.facts ?? [
    "FCP: first text or image painted.",
    "LCP: the largest content element painted so far; here the product image.",
    "Hydration complete is a framework event, not a browser metric.",
    "Time to Interactive is a historical lab metric. INP is the current responsiveness metric.",
  ],
});
