import type { Frame } from "../../../engine/simulationEngine";
import { clamp } from "../../../engine/simulationEngine";
import { HTML_BYTES, HTML_LINES, PRODUCT } from "../../../data/document";
import {
  C,
  Chip,
  Edge,
  Fade,
  Hot,
  IsoBox,
  mix,
  Plate,
  T,
} from "../../../components/illustrations/primitives";
import {
  Cloud,
  Database,
  HtmlLayers,
  MemoryCache,
  ServerRack,
} from "../../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";
import type { Point } from "../../../engine/packetEngine";

export default function ServerScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  if (f.stage.id === "receive") return <Receive f={f} />;
  if (f.stage.id === "data") return <Data f={f} t={t} />;
  if (f.stage.id === "render") return <Render f={f} />;
  return <Respond f={f} />;
}

const STATIONS = [
  { k: "parse", name: "HTTP parser", out: ["method: GET", "path: /products", "headers: 6"] },
  { k: "route", name: "Router", out: ["/cart", "▶ /products", "/about"] },
  { k: "mw", name: "Middleware", out: ["log ✓", "rate limit ✓", "headers ✓"] },
  { k: "auth", name: "Authentication", out: ["verify token", "signature ✓", "user: 42"] },
  { k: "session", name: "Session", out: ["cookie 8f3a…", "locale: en-IN", "cart: 0"] },
  { k: "ctx", name: "Request context", out: ["params", "user", "headers"] },
];

function Glyph({ k, p }: Readonly<{ k: string; p: number }>) {
  const s = { stroke: p > 0 ? C.accent : C.muted, fill: "none" };
  if (k === "parse")
    return (
      <g style={s} strokeWidth={4}>
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M${-28 - (p > 0.5 ? i * 6 : 0)} ${-22 + i * 14}h${24}M4 ${-22 + i * 14}h${24 - i * 5}`}
          />
        ))}
      </g>
    );
  if (k === "route")
    return (
      <g style={s} strokeWidth={3}>
        <path d="M-28 -6h18l18 -20h18M-10 -6h36M-10 -6l18 20h18" />
        <circle cx={28} cy={-6} r={5} />
      </g>
    );
  if (k === "mw")
    return (
      <g style={s} strokeWidth={4}>
        {[-20, 0, 20].map((x, i) => (
          <path key={x} d={`M${x - 6} 10V-28h12V10`} opacity={p * 3 > i ? 1 : 0.35} />
        ))}
      </g>
    );
  if (k === "auth")
    return (
      <g style={s} strokeWidth={3}>
        <path d="M0 -32l26 10v16c0 16-12 24-26 30c-14-6-26-14-26-30v-16z" />
        <path d="M-10 -6l8 8 14-16" opacity={p > 0.6 ? 1 : 0.2} />
      </g>
    );
  if (k === "session")
    return (
      <g style={s} strokeWidth={3}>
        <path d="M26 -8a26 26 0 1 1-24-22c0 8 6 12 12 10c0 8 6 12 12 12z" />
        <path d="M-12 -12v.1M-4 6v.1M10 0v.1M-14 4v.1" strokeWidth={6} strokeLinecap="round" />
      </g>
    );
  return (
    <g style={s} strokeWidth={3}>
      <path d="M-28 -24l28-12 28 12-28 12zM-28 -24v26l28 12 28-12v-26M0 -12v26" />
    </g>
  );
}

function Receive({ f }: { f: Frame }) {
  const x = (i: number) => 120 + i * 192;
  const current = STATIONS.reduce((n, s, i) => (f.on(s.k) ? i : n), -1);
  return (
    <g>
      <Plate
        x={20}
        y={50}
        w={1160}
        h={580}
        title="Inside application server 2 · request pipeline"
        color={C.net}
      />
      <ConnectionPath
        path={[
          [30, 405],
          [1170, 405],
        ]}
        color={C.net}
      />
      {STATIONS.map((s, i) => (
        <Hot key={s.k} id="server" label={s.name}>
          <IsoBox
            cx={x(i)}
            cy={430}
            w={92}
            d={92}
            h={46}
            color={f.on(s.k) ? C.accent : C.net}
            active={f.active(s.k)}
          />
          <g transform={`translate(${x(i)} 270)`}>
            <Glyph k={s.k} p={f.p(s.k)} />
          </g>
          <T x={x(i)} y={470} weight={600}>
            {s.name}
          </T>
          {s.out.map((o, j) => (
            <Chip
              key={o}
              x={x(i)}
              y={510 + j * 32}
              label={o}
              w={160}
              color={o.startsWith("▶") ? C.accent : C.net}
              on={f.p(s.k) * 3.2 > j + 0.4}
            />
          ))}
        </Hot>
      ))}
      <g
        style={{
          transform: `translate(${current < 0 ? 40 : x(current)}px, 365px)`,
          transition: "transform .4s",
        }}
      >
        <path d="M-16 0L0 -10L16 0L0 10Z" style={{ fill: C.net }} />
        <T x={0} y={-18} mono size={12}>
          {current >= 5 ? "ctx" : "req"}
        </T>
      </g>
      <T x={600} y={130} size={16} color={C.muted}>
        The request is transformed step by step. React has not run yet.
      </T>
    </g>
  );
}

function Data({ f, t }: { f: Frame; t: number }) {
  const app: Point = [220, 380];
  const cachePath: Point[] = [app, [440, 180]],
    dbPath: Point[] = [app, [650, 335]],
    apiPath: Point[] = [app, [560, 565]];
  const fields = [
    ["product: {", "db"],
    [`  id: 42, name: "${PRODUCT.name}",`, "db"],
    [`  price: "${PRODUCT.price}" },`, "db"],
    [`stock: ${PRODUCT.stock},`, "db"],
    ["rating: 4.6,", "api"],
    ["reviews: 213", "api"],
  ];
  return (
    <g>
      <Plate x={20} y={50} w={1160} h={600} title="Server data layer" color={C.net} />
      <ConnectionPath path={cachePath} color={C.accent} flow={f.active("cache") ? t : undefined} />
      <ConnectionPath
        path={dbPath}
        color={C.accent}
        flow={f.on("query") && !f.done("rows") ? t : undefined}
      />
      <ConnectionPath
        path={apiPath}
        color={C.accent}
        flow={f.on("api") && !f.done("apiback") ? t : undefined}
      />

      <Hot id="server" label="Application server">
        <ServerRack x={180} y={440} active load={f.p("merge") || 0.5} scale={1.3} />
        <T x={180} y={495} weight={600}>
          Route handler
        </T>
      </Hot>
      <Hot id="cache" label="Data cache">
        <MemoryCache x={480} y={200} active={f.active("cache")} />
        <T x={480} y={240}>
          Data cache
        </T>
        <T x={480} y={260} mono size={13} color={C.error} opacity={f.done("cache") ? 1 : 0}>
          product:42 → miss
        </T>
      </Hot>
      <Hot id="database" label="Database">
        <Database x={700} y={370} active={f.active("db")} />
        <T x={700} y={415}>
          Database
        </T>
        <Chip
          x={660}
          y={220}
          label="SELECT * FROM products WHERE id=42"
          color={C.accent}
          on={f.on("query")}
          size={12}
        />
        {f.active("db") &&
          Array.from({ length: 6 }, (_, i) => (
            <circle
              key={i}
              cx={700 + Math.cos(f.p("db") * 12 + i) * 64}
              cy={320 + Math.sin(f.p("db") * 12 + i) * 30}
              r={3.5}
              style={{ fill: C.accent }}
            />
          ))}
      </Hot>
      <Hot id="api" label="External API">
        <Cloud x={620} y={590} active={f.on("api") && !f.done("apiback")} />
        <T x={620} y={620}>
          Reviews API
        </T>
      </Hot>

      <Packet path={cachePath} f={f.p("cache")} type="sql" label="get product:42" />
      <Packet path={dbPath} f={f.p("query")} type="sql" label="SQL" />
      <Packet path={[...dbPath].reverse()} f={f.p("rows")} type="json" label="rows" />
      <Packet path={apiPath} f={f.p("api")} type="sql" label="GET /reviews" />
      <Packet path={[...apiPath].reverse()} f={f.p("apiback")} type="json" label="JSON" />

      <g transform="translate(830 120)">
        <path
          d="M0 0h300l30 30v330H0z"
          style={{ fill: mix(C.accent, 6), stroke: f.on("merge") ? C.accent : C.line }}
        />
        <T x={20} y={36} anchor="start" weight={600}>
          Combined JSON (props)
        </T>
        <T x={20} y={76} anchor="start" mono>
          {"{"}
        </T>
        {fields.map(([line, src], i) => {
          const on = f.done(src === "db" ? "rows" : "apiback");
          return (
            <g key={line} style={{ opacity: on ? 1 : 0.12, transition: "opacity .3s" }}>
              <T x={34} y={108 + i * 34} anchor="start" mono size={13}>
                {line}
              </T>
              <circle
                cx={20}
                cy={103 + i * 34}
                r={3}
                style={{ fill: src === "db" ? C.accent : C.net }}
              />
            </g>
          );
        })}
        <T x={20} y={318} anchor="start" mono>
          {"}"}
        </T>
        <T
          x={20}
          y={348}
          anchor="start"
          size={12}
          color={C.accent}
          opacity={f.done("merge") ? 1 : 0}
        >
          ready for React
        </T>
      </g>
    </g>
  );
}

const TREE = [
  { n: "App", x: 270, y: 110, el: ["div", "children: [Header, ProductPage, Footer]"] },
  {
    n: "Header",
    x: 100,
    y: 220,
    p: 0,
    el: ["header", "children: [Logo, Navigation]"],
    props: "title",
  },
  { n: "Logo", x: 62, y: 340, p: 1, el: ["b", "children: 'Shop'"] },
  { n: "Navigation", x: 162, y: 420, p: 1, el: ["nav", "children: 'Shoes'"] },
  {
    n: "ProductPage",
    x: 300,
    y: 220,
    p: 0,
    el: ["main", "children: [ProductInfo, BuyBox]"],
    props: "product",
  },
  {
    n: "ProductInfo",
    x: 275,
    y: 340,
    p: 4,
    el: ["h1", `children: '${PRODUCT.name}'`],
    props: "name, price",
  },
  {
    n: "BuyBox",
    x: 390,
    y: 420,
    p: 4,
    el: ["button", "onClick: fn, children: 'Add to cart'"],
    props: "stock",
  },
  { n: "Footer", x: 468, y: 220, p: 0, el: ["footer", "children: '© Shop'"] },
];
/** HTML lines inside #root are produced by the walk; the rest is the surrounding document. */
const ROOT_FIRST = 8,
  ROOT_LAST = 18;

function Render({ f }: { f: Frame }) {
  const count = Math.ceil(f.p("tree") * TREE.length);
  const cur = TREE[Math.max(0, count - 1)];
  const serialised = Math.round(f.p("serialize") * (ROOT_LAST - ROOT_FIRST + 1));
  const shell = f.p("assemble");
  return (
    <g>
      <Plate
        x={16}
        y={40}
        w={520}
        h={460}
        title="1 · Component tree (functions run)"
        color={C.js}
        active={f.active("tree") || f.active("entry")}
      />
      <Plate
        x={548}
        y={40}
        w={240}
        h={460}
        title="2 · React elements"
        color={C.accent}
        active={f.active("elements") || f.active("walk")}
      />
      <Plate
        x={800}
        y={40}
        w={388}
        h={610}
        title="3 · HTML string"
        color={C.html}
        active={f.active("serialize") || f.active("assemble")}
      />
      <Hot id="react" label="React component tree">
        <Chip x={270} y={82} label="renderToString(<App />)" color={C.accent} on={f.on("entry")} />
        {TREE.map((n, i) => {
          const on = i < count;
          const parent = n.p === undefined ? null : TREE[n.p];
          return (
            <g key={n.n}>
              {parent && (
                <Edge a={[parent.x, parent.y + 16]} b={[n.x, n.y - 16]} on={on} color={C.js} />
              )}
              {parent && n.props && (
                <T
                  x={(parent.x + n.x) / 2}
                  y={(parent.y + n.y) / 2 + 2}
                  size={11}
                  mono
                  color={C.accent}
                  opacity={on ? 1 : 0}
                >{`{${n.props}}`}</T>
              )}
              <g style={{ opacity: on ? 1 : 0.18 }}>
                <IsoBox
                  cx={n.x}
                  cy={n.y + 30}
                  w={30}
                  d={30}
                  h={14}
                  color={C.js}
                  active={f.active("tree") && i === count - 1}
                />
                <Chip x={n.x} y={n.y} label={n.n} color={C.js} />
              </g>
            </g>
          );
        })}
      </Hot>
      <Hot id="react" label="React elements">
        {f.on("elements") && (
          <g transform="translate(564 90)">
            <T x={0} y={8} anchor="start" mono size={13} color={C.js}>{`<${cur.n}/> returned`}</T>
            <T x={0} y={40} anchor="start" mono size={13}>
              {"{"}
            </T>
            <T x={14} y={64} anchor="start" mono size={13}>{`type: '${cur.el[0]}',`}</T>
            <T x={14} y={88} anchor="start" mono size={13}>
              {"props: {"}
            </T>
            {cur.el[1].match(/.{1,24}(\s|$)|\S+/g)!.map((s, i) => (
              <T key={i} x={28} y={112 + i * 22} anchor="start" mono size={12} color={C.accent}>
                {s}
              </T>
            ))}
            <T x={14} y={190} anchor="start" mono size={13}>
              {"}"}
            </T>
            <T x={0} y={214} anchor="start" mono size={13}>
              {"}"}
            </T>
          </g>
        )}
        {Array.from({ length: count }, (_, i) => (
          <IsoBox
            key={i}
            cx={600 + (i % 4) * 45}
            cy={400 + Math.floor(i / 4) * 48}
            w={20}
            d={20}
            h={20}
            color={C.accent}
            tint={26}
          />
        ))}
        <T x={668} y={486} size={12} color={C.muted}>
          plain objects, not DOM nodes
        </T>
      </Hot>
      <Hot id="html" label="HTML document">
        <rect x={808} y={70} width={372} height={572} fill="transparent" />
        {HTML_LINES.map((line, i) => {
          const inRoot = i >= ROOT_FIRST && i <= ROOT_LAST;
          const on = inRoot ? i - ROOT_FIRST < serialised : shell * 6 > Math.min(i, 5);
          const s = line.length > 46 ? line.slice(0, 45) + "…" : line;
          return (
            <g key={i} style={{ opacity: on ? 1 : 0, transition: "opacity .2s" }}>
              {inRoot && (
                <rect x={806} y={72 + i * 24} width={3} height={20} style={{ fill: C.html }} />
              )}
              <T
                x={814}
                y={87 + i * 24}
                anchor="start"
                mono
                size={12}
                color={inRoot ? C.html : C.text}
              >
                {s}
              </T>
            </g>
          );
        })}
      </Hot>
      <ConnectionPath
        path={[
          [490, 540],
          [620, 540],
          [800, 540],
        ]}
        color={C.html}
      />
      {(f.active("walk") || f.active("serialize")) &&
        [0, 0.33, 0.66].map((o) => (
          <Packet
            key={o}
            path={[
              [668, 440],
              [700, 540],
              [800, 540],
            ]}
            f={(f.p("serialize") * 5 + o) % 1}
            type="html"
          />
        ))}
      <T x={24} y={542} anchor="start" size={15}>
        {f.on("assemble")
          ? "Document assembled around the rendered markup"
          : f.on("serialize")
            ? "Serialising: <, > and & in text are escaped"
            : f.on("walk")
              ? "Renderer walks the element tree"
              : "Calling components, parents before children"}
      </T>
      <T x={24} y={574} anchor="start" size={13} color={C.muted}>
        The server creates text. The browser will create the DOM later.
      </T>
      <T x={24} y={598} anchor="start" size={13} color={C.muted}>
        In the real renderer, calling and writing are interleaved.
      </T>
    </g>
  );
}

function Respond({ f }: { f: Frame }) {
  const headers = [
    "content-type: text/html; charset=utf-8",
    `content-length: ${HTML_BYTES}`,
    "cache-control: private, no-store",
    "vary: cookie",
    "date: Tue, 15 Dec 2026 05:18:00 GMT",
  ];
  return (
    <g>
      <Plate x={20} y={50} w={1160} h={600} title="Response assembly" color={C.net} />
      <ServerRack x={130} y={450} active load={1} scale={1.2} />
      <HtmlLayers x={300} y={430} label={false} />
      <T x={300} y={465} size={13}>
        HTML string
      </T>
      <ConnectionPath
        path={[
          [350, 390],
          [430, 390],
        ]}
        color={C.html}
      />
      <Packet
        path={[
          [330, 390],
          [480, 440],
        ]}
        f={f.p("body")}
        type="html"
        label="body"
      />
      <Hot id="html" label="HTTP response">
        <path
          d="M440 110h620v470H440z"
          style={{ fill: mix(C.net, 5), stroke: f.done("seal") ? C.accent : C.line }}
          strokeWidth={f.done("seal") ? 3 : 1.5}
        />
        <Fade show={f.on("status")}>
          <rect x={460} y={130} width={580} height={40} style={{ fill: mix(C.accent, 20) }} />
          <T x={476} y={156} anchor="start" mono size={16} weight={600}>
            HTTP/2 200 OK
          </T>
        </Fade>
        {headers.map((h, i) => (
          <g
            key={h}
            style={{
              opacity: f.p("headers") * headers.length > i ? 1 : 0,
              transition: "opacity .2s",
            }}
          >
            <T x={476} y={204 + i * 30} anchor="start" mono size={14}>
              {h}
            </T>
            <path d={`M460 ${213 + i * 30}h580`} style={{ stroke: C.line }} />
          </g>
        ))}
        <g transform="translate(480 370)" opacity={f.p("body")}>
          {[
            "<!doctype html>",
            '<html lang="en">',
            "  <head>…</head>",
            '  <body><div id="root">…</div></body>',
            "</html>",
          ].map((l, i) => (
            <T key={l} x={0} y={10 + i * 30} anchor="start" mono size={14} color={C.html}>
              {l}
            </T>
          ))}
        </g>
        <g opacity={clamp(f.p("seal") * 2)}>
          <circle cx={1000} cy={520} r={38} style={{ fill: mix(C.accent, 25), stroke: C.accent }} />
          <path d="M982 520l12 12 24-26" fill="none" style={{ stroke: C.accent }} strokeWidth={5} />
        </g>
      </Hot>
    </g>
  );
}
