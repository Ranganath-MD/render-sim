import type { StageDef } from "../../types/simulation";
import * as s from "../common/stages";
import { API_MS } from "../../engine/metrics";

export default function csr(c: s.Ctx): StageDef[] {
  const { m, p, f } = c;
  const { op, span } = s;
  const dataStart = m.jsExec,
    dataEnd = m.interactive - p.components * 5;
  return [
    s.request(),
    s.dns(c),
    s.connect(c),
    s.edge(c, {
      what: "HTML shell",
      title: "Server returns a minimal HTML shell",
      summary:
        "The response has no product content: only a root element and links to the CSS and JavaScript.",
      facts: [
        "A static shell is easy to cache.",
        "The same file serves every route and every user.",
      ],
    }),
    s.parse(c, true),
    s.cssom(c),
    s.js(c),
    {
      id: "mount",
      title: "React starts and renders a loading state",
      short: "Mount",
      world: "browser",
      scene: "client",
      react: true,
      clock: span(m.jsExec, m.jsExec + 8),
      ops: [
        op("init", "createRoot(container).render(<App />)", 1300),
        op("tree", "Component tree created", 2400 * f.comp),
        op("spinner", "Loading DOM inserted", 1400),
      ],
      activeComponents: ["react", "dom", "jsengine"],
      summary:
        "Now React runs for the first time, in the browser. It has no data yet, so it shows a placeholder.",
      input: "Empty div#root",
      output: "Loading skeleton in the DOM",
      facts: [
        "createRoot is used, not hydrateRoot: there is no server markup to adopt.",
        "React creates the DOM nodes itself.",
        `Until this moment the user saw a blank page (about ${Math.round(m.jsExec)} ms).`,
      ],
    },
    {
      id: "fetch",
      title: "The browser fetches the data",
      short: "Fetch",
      world: "infra",
      scene: "flow",
      clock: span(dataStart, dataEnd),
      flow: {
        packets: [
          { op: "req", from: "browser", to: "cdn", type: "http", label: "GET /api" },
          { op: "fwd", from: "cdn", to: "server", type: "http", label: "GET /api" },
          { op: "query", from: "server", to: "database", type: "sql", label: "SQL" },
          { op: "rows", from: "database", to: "server", type: "json", label: "rows" },
          { op: "res", from: "server", to: "browser", type: "json", label: "JSON" },
        ],
        notes: [{ op: "req", at: "browser", text: "user sees a skeleton" }],
      },
      ops: [
        op("req", 'fetch("/api/product") from an effect or data library', 1200 * f.net),
        op("fwd", "API request reaches the server", 1000 * f.net),
        op("query", "Query sent", 700),
        op("rows", "Database answers", 1500 * f.db),
        op("res", "JSON returns to the browser", 1800 * f.net),
      ],
      activeComponents: ["browser", "server", "database"],
      summary:
        "This request could not start until the JavaScript had downloaded and run. That chain is the client-side waterfall.",
      input: "Component mounted",
      output: `JSON after ${Math.max(p.dbMs, API_MS)} ms of data work`,
      facts: [
        "HTML → JavaScript → data happens in sequence.",
        "Preloading data or caching it can shorten the chain.",
        "The server returns data, not HTML.",
      ],
    },
    {
      id: "update",
      title: "React renders the content",
      short: "Update",
      world: "browser",
      scene: "client",
      react: true,
      clock: span(dataEnd, m.interactive),
      ops: [
        op("state", "State updated with the data", 1100),
        op("rerender", "Components render again", 2400 * f.comp),
        op("diff", "React works out what changed", 1400),
        op("commit", "DOM nodes created and updated", 2200 * f.comp),
        op("live", "Page is usable", 1800),
      ],
      activeComponents: ["react", "dom"],
      summary: "A state update re-renders the tree. React then changes only the DOM that differs.",
      input: "JSON",
      output: "Real content and working handlers",
      facts: [
        "Handlers work as soon as the nodes are committed.",
        "There is no hydration step in pure client rendering.",
      ],
    },
    s.crp(c, "Styles, layout and paint for the new content"),
    s.final(c, {
      summary:
        "Content appears only after JavaScript and data, so the first meaningful paint is later.",
      facts: [
        "FCP here is the loading skeleton, not the product.",
        "LCP waits for the product content.",
        "Later navigations can be very fast because the app is already running.",
        "Crawlers that do not run JavaScript see only the shell.",
      ],
    }),
  ];
}
