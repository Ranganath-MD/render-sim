import type { StageDef } from "../../types/simulation";
import * as s from "../common/stages";

export default function rsc(c: s.Ctx): StageDef[] {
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
    scene: "rsc",
    clock,
    ops,
    summary,
    input,
    output,
    facts,
    react: true,
    activeComponents: ["server", "react"],
    ...extra,
  });
  const start = m.atOrigin + p.serverMs,
    out = m.ttfb - p.rtt / 2 - 5;
  const server = m.hit
    ? [
        s.edge(c, {
          what: "HTML + payload",
          facts: ["Server Component output can be cached like other HTML when it is not personal."],
        }),
      ]
    : [
        s.route(c),
        s.receive(c),
        st(
          "components",
          "Server Components execute",
          "Server",
          span(start, start + m.dataMs),
          [
            op("start", "Server component tree starts", 900),
            op("data", "Components await their data", 2600 * f.db),
            op("run", "Server Components render", 2200 * f.comp),
            op("boundary", "'use client' boundary found", 1200),
          ],
          "These components run only on the server. They can read the database directly.",
          "Request context",
          "Server-rendered elements + client references",
          [
            "'use client' marks where client code begins. Its imports ship to the browser.",
            "Server Components have no state, effects or event handlers.",
            "Props crossing the boundary must be serialisable.",
          ],
        ),
        st(
          "payload",
          "The RSC payload is generated",
          "Payload",
          span(start + m.dataMs, out - 4),
          [
            op("serialize", "Element tree serialised", 2600),
            op("refs", "Client components become references", 1600),
            op("props", "Their props are included", 1200),
          ],
          "The payload describes a UI tree. It is not HTML.",
          "Rendered tree",
          "RSC payload",
          [
            "It contains elements, text, props and references to client files.",
            "The exact wire format is internal to React and the framework.",
          ],
          { activeComponents: ["react", "payload"] },
        ),
        st(
          "ssr",
          "HTML is rendered from the payload",
          "HTML",
          span(out - 4, out),
          [
            op("read", "SSR pass reads the payload", 1200),
            op("client", "Client Components pre-render too", 1600),
            op("html", "HTML written, payload embedded", 2000),
          ],
          "On the first load, a second step turns the tree into HTML so the page can paint early.",
          "RSC payload",
          "HTML + embedded payload",
          [
            "Server Components and SSR are separate steps. Either can exist without the other.",
            "Client Components also render on the server for this HTML.",
          ],
          { activeComponents: ["react", "html"] },
        ),
        s.transfer(c),
      ];
  return [
    s.request(),
    s.dns(c),
    s.connect(c),
    ...server,
    s.parse(c),
    s.cssom(c),
    s.crp(c),
    st(
      "bundle",
      "Only Client Component JavaScript loads",
      "Bundle",
      span(m.ttfb, m.jsExec),
      [
        op("manifest", "References name the files needed", 1200),
        op("download", `${m.jsKb} KB downloaded`, 2400 * f.js),
        op("skip", "Server Component code never sent", 1600),
      ],
      `The bundle is ${m.jsKb} KB instead of ${p.jsKb} KB in this example.`,
      "Client references",
      "BuyButton, CartBadge and React",
      ["The saving depends entirely on how much of your app can stay on the server."],
      { world: "browser", activeComponents: ["jsengine", "payload"] },
    ),
    st(
      "reconcile",
      "Client rendering and hydration",
      "Hydrate",
      span(m.jsExec, m.interactive),
      [
        op("read", "React reads the payload", 1400),
        op("tree", "Client tree rebuilt", 1800),
        op("hydrate", "Client Components hydrate", 2200 * f.comp),
        op("live", "Interactive", 1800),
      ],
      "Server output is already plain elements. Only Client Components have logic to attach.",
      "Payload + client JS + DOM",
      "Interactive page",
      ["Try the button once it is live."],
      { world: "browser", activeComponents: ["react", "dom"] },
    ),
    st(
      "navigate",
      "A later navigation fetches only a payload",
      "Navigate",
      span(m.interactive, m.interactive + p.rtt + m.dataMs),
      [
        op("click", "User opens another product", 1200),
        op("request", "Payload requested", 1400 * f.net),
        op("server", "Server Components run again", 1800 * f.db),
        op("stream", "New payload arrives", 1600 * f.net),
        op("merge", "React reconciles it into the live tree", 1800),
      ],
      "No new document. React merges the new tree and keeps client state such as the cart.",
      "Route change",
      "Updated page, cart preserved",
      [
        "This is the clearest difference from SSR: the server sends UI again without a full page load.",
        "A framework router normally handles this.",
      ],
      { world: "infra" },
    ),
    s.final(c, {
      summary:
        "Less JavaScript to download and hydrate, while components still fetch on the server.",
      facts: [
        "RSC is a component model and a payload format, not another name for SSR.",
        "Interactivity still needs Client Components.",
      ],
    }),
  ];
}
