import type { Frame } from "../../engine/simulationEngine";
import { clamp } from "../../engine/simulationEngine";
import { useSim } from "../../store/simulationStore";
import { HTML_LINES } from "../../data/document";
import {
  C,
  Chip,
  Edge,
  Hot,
  IsoBox,
  mix,
  Plate,
  T,
} from "../../components/illustrations/primitives";
import { BrowserWindow, Database, ServerRack } from "../../components/illustrations/infrastructure";
import { ProductPage } from "../../components/illustrations/page";
import { ConnectionPath, Packet } from "../../components/simulation/Packet";

const NODES = [
  { n: "App", x: 270, y: 90, c: false },
  { n: "Header", x: 110, y: 200, c: false, p: 0 },
  { n: "ProductPage", x: 270, y: 200, c: false, p: 0 },
  { n: "Footer", x: 440, y: 200, c: false, p: 0 },
  { n: "CartBadge", x: 110, y: 320, c: true, p: 1 },
  { n: "ProductInfo", x: 210, y: 320, c: false, p: 2 },
  { n: "BuyButton", x: 350, y: 320, c: true, p: 2 },
];
const PAYLOAD = [
  ['1:I["BuyButton.js",["chunk-17.js"],"default"]', "ref"],
  ['2:I["CartBadge.js",["chunk-18.js"],"default"]', "ref"],
  ['0:["$","div",null,{"children":[', ""],
  ['  ["$","header",null,{"children":["$L2"]}],', "ref"],
  ['  ["$","main",null,{"children":[', ""],
  ['    ["$","h1",null,{"children":"Trail Runner"}],', ""],
  ['    ["$","p",null,{"children":"₹4,999"}],', ""],
  ['    ["$L1",null,{"stock":12}]', "ref"],
  ["  ]}],", ""],
  ['  ["$","footer",null,{"children":"© Shop"}]', ""],
  ["]}]", ""],
];

function Tree({ count, glow }: { count: number; glow: boolean }) {
  return (
    <g>
      {NODES.map((n, i) => {
        const parent = n.p === undefined ? null : NODES[n.p];
        const color = n.c ? C.js : C.accent;
        return (
          <g key={n.n} opacity={i < count ? 1 : 0.12}>
            {parent && <Edge a={[parent.x, parent.y + 14]} b={[n.x, n.y - 14]} color={C.line} />}
            <IsoBox
              cx={n.x}
              cy={n.y + 28}
              w={28}
              d={28}
              h={12}
              color={color}
              active={glow && n.c}
            />
            <Chip x={n.x} y={n.y} w={110} label={n.n} color={color} />
            <T x={n.x + 66} y={n.y + 4} anchor="start" size={11} mono color={color}>
              {n.c ? "client" : "server"}
            </T>
          </g>
        );
      })}
      <g transform="translate(40 440)">
        <rect width={12} height={12} style={{ fill: mix(C.accent, 30), stroke: C.accent }} />
        <T x={20} y={11} anchor="start" size={12}>
          Server Component: runs only on the server
        </T>
        <g transform="translate(0 24)">
          <rect width={12} height={12} style={{ fill: mix(C.js, 30), stroke: C.js }} />
          <T x={20} y={11} anchor="start" size={12}>
            Client Component: also ships to the browser
          </T>
        </g>
      </g>
    </g>
  );
}

export default function RscScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const id = f.stage.id;
  const { params, m } = useSim.getState();
  const cart = useSim((s) => s.cart);
  const count = id === "components" ? Math.ceil(f.p("run") * NODES.length) : NODES.length;
  if (id === "components")
    return (
      <g>
        <Plate
          x={16}
          y={16}
          w={540}
          h={640}
          title="Server Component tree (runs on the server)"
          color={C.accent}
          active
        />
        <Hot id="react" label="Server Components">
          <Tree count={count} glow={f.on("boundary")} />
        </Hot>
        <Hot id="database" label="Database">
          <Database x={820} y={300} active={f.active("data")} />
          <T x={820} y={345}>
            Database
          </T>
        </Hot>
        <ConnectionPath
          path={[
            [330, 240],
            [780, 240],
            [800, 270],
          ]}
          color={C.accent}
          flow={f.active("data") ? t : undefined}
        />
        <Packet
          path={[
            [330, 240],
            [780, 240],
            [800, 270],
          ]}
          f={f.p("data")}
          type="sql"
          label="await db.product()"
        />
        <Chip
          x={820}
          y={110}
          w={300}
          label="ProductPage reads the database directly"
          color={C.accent}
          on={f.on("data")}
        />
        <Chip
          x={820}
          y={450}
          w={330}
          label="'use client' → BuyButton, CartBadge"
          color={C.js}
          on={f.on("boundary")}
        />
        <T x={820} y={500} size={13} color={C.muted} opacity={f.on("boundary") ? 1 : 0}>
          Everything below this line is shipped to the browser.
        </T>
        <T x={820} y={560} size={13} color={C.muted}>
          Server Components send no JavaScript of their own.
        </T>
      </g>
    );
  if (id === "payload")
    return (
      <g>
        <Plate x={16} y={16} w={440} h={640} title="Tree after the server run" color={C.accent} />
        <Tree count={NODES.length} glow={f.active("refs")} />
        <Plate
          x={480}
          y={16}
          w={704}
          h={640}
          title="RSC payload (illustrative format)"
          color={C.css}
          active
        />
        <Hot id="payload" label="RSC payload">
          {PAYLOAD.map(([l, k], i) => {
            const on = f.p("serialize") * PAYLOAD.length > i;
            const ref = k === "ref";
            return (
              <g key={i} opacity={on ? 1 : 0}>
                <rect
                  x={496}
                  y={64 + i * 34}
                  width={672}
                  height={26}
                  style={{ fill: ref && f.on("refs") ? mix(C.js, 22) : "transparent" }}
                />
                <T
                  x={506}
                  y={82 + i * 34}
                  anchor="start"
                  mono
                  size={14}
                  color={ref && f.on("refs") ? C.js : C.text}
                >
                  {l}
                </T>
              </g>
            );
          })}
        </Hot>
        <T x={832} y={470} size={14} color={C.js} opacity={f.on("refs") ? 1 : 0}>
          Lines starting with I and the $L markers name Client Component files.
        </T>
        <T x={832} y={500} size={14} color={C.muted} opacity={f.on("props") ? 1 : 0}>
          Their props are serialised in place, e.g. stock: 12.
        </T>
        <T x={832} y={560} size={14}>
          This is a description of UI, not HTML. The browser cannot paint it directly.
        </T>
        <T x={832} y={586} size={12} color={C.muted}>
          The real wire format is internal to React and changes between versions.
        </T>
      </g>
    );
  if (id === "ssr")
    return (
      <g>
        <Plate x={16} y={16} w={540} h={640} title="Input: RSC payload" color={C.css} />
        {PAYLOAD.map(([l], i) => (
          <T
            key={i}
            x={30}
            y={64 + i * 30}
            anchor="start"
            mono
            size={13}
            color={f.on("read") ? C.text : C.muted}
          >
            {l}
          </T>
        ))}
        <ConnectionPath
          path={[
            [556, 330],
            [640, 330],
          ]}
          color={C.html}
          flow={f.active("html") ? t : undefined}
        />
        <Packet
          path={[
            [540, 330],
            [650, 330],
          ]}
          f={(f.p("read") * 2) % 1}
          type="json"
        />
        <Plate
          x={640}
          y={16}
          w={544}
          h={640}
          title="Output: HTML + embedded payload"
          color={C.html}
          active={f.active("html")}
        />
        <Hot id="html" label="HTML document">
          {HTML_LINES.slice(8, 19).map((l, i) => (
            <T
              key={i}
              x={654}
              y={64 + i * 30}
              anchor="start"
              mono
              size={12}
              color={C.html}
              opacity={f.p("html") * 11 > i ? 1 : 0}
            >
              {l.length > 56 ? l.slice(0, 55) + "…" : l}
            </T>
          ))}
        </Hot>
        <Chip
          x={912}
          y={420}
          w={420}
          label="Client Components pre-render here as well"
          color={C.js}
          on={f.on("client")}
        />
        <Chip
          x={912}
          y={470}
          w={420}
          label={"<script>…the same payload, for React to read…</script>"}
          color={C.css}
          on={f.p("html") > 0.7}
          size={11}
        />
        <T x={600} y={620} size={13} color={C.muted}>
          Server Components and SSR are separate steps. SSR here is only the payload-to-HTML pass.
        </T>
      </g>
    );
  if (id === "bundle") {
    const w = 560,
      full = params.jsKb,
      mine = m.jsKb;
    const bar = (y: number, label: string, kb: number, color: string, p: number) => (
      <g>
        <T x={80} y={y - 14} anchor="start" size={14}>
          {label}
        </T>
        <rect
          x={80}
          y={y}
          width={w}
          height={34}
          rx={4}
          style={{ fill: C.canvas, stroke: C.line }}
        />
        <rect
          x={80}
          y={y}
          width={Math.max(4, (kb / full) * w * clamp(p))}
          height={34}
          rx={4}
          style={{ fill: color }}
        />
        <T
          x={80 + Math.max(4, (kb / full) * w * clamp(p)) + 10}
          y={y + 23}
          anchor="start"
          mono
          size={14}
        >{`${Math.round(kb * clamp(p))} KB`}</T>
      </g>
    );
    return (
      <g>
        <Plate
          x={16}
          y={16}
          w={760}
          h={400}
          title="What the browser downloads"
          color={C.js}
          active
        />
        <Hot id="jsengine" label="JavaScript bundle">
          {bar(
            110,
            "If every component shipped to the browser",
            full,
            mix(C.error, 60),
            f.p("manifest") * 3,
          )}
          {bar(220, "Only Client Components and React", mine, C.js, f.p("download"))}
        </Hot>
        <T
          x={396}
          y={330}
          size={14}
          opacity={f.on("skip") ? 1 : 0}
        >{`Saved here: ${Math.max(0, full - mine)} KB`}</T>
        <Plate x={800} y={16} w={384} h={400} title="In the bundle" color={C.js} />
        {["React runtime", "BuyButton", "CartBadge"].map((n, i) => (
          <Chip
            key={n}
            x={992}
            y={76 + i * 40}
            w={220}
            label={n}
            color={C.js}
            on={f.p("manifest") * 3 > i}
          />
        ))}
        <T x={992} y={210} size={12} color={C.muted}>
          never sent
        </T>
        {["Header", "ProductPage", "Footer", "database client", "markdown parser"].map((n, i) => (
          <g key={n} opacity={f.p("skip") * 5 > i ? 0.9 : 0}>
            <Chip x={992} y={240 + i * 32} w={220} size={12} label={n} color={C.accent} />
            <path d={`M884 ${240 + i * 32}h216`} style={{ stroke: C.accent }} />
          </g>
        ))}
        <T x={400} y={470} size={14}>
          The saving depends on how much of the app can stay on the server.
        </T>
      </g>
    );
  }
  const nav = id === "navigate";
  const live = nav || f.done("hydrate");
  return (
    <g>
      <Plate
        x={16}
        y={16}
        w={540}
        h={640}
        title={
          nav ? "Navigation: only a payload moves" : "Which components need code in the browser"
        }
        color={nav ? C.net : C.js}
        active
      />
      {nav ? (
        <>
          <ServerRack x={290} y={320} active={f.active("server")} load={1} scale={1.2} />
          <T x={290} y={380}>
            Server Components run again
          </T>
          <ConnectionPath
            path={[
              [290, 420],
              [290, 560],
              [700, 560],
            ]}
            color={C.css}
            flow={f.active("stream") || f.active("request") ? t : undefined}
          />
          <Packet
            path={[
              [700, 560],
              [290, 560],
              [290, 440],
            ]}
            f={f.p("stream")}
            type="json"
            label="payload"
          />
          <Packet
            path={[
              [290, 440],
              [290, 560],
              [700, 560],
            ]}
            f={f.p("request")}
            type="http"
            label="GET ?rsc"
          />
          <Chip
            x={290}
            y={120}
            w={420}
            label="No new document. No page reload."
            color={C.net}
            on={f.on("click")}
          />
          <Chip
            x={290}
            y={170}
            w={420}
            label="Cart state survives the update"
            color={C.accent}
            on={f.on("merge")}
          />
        </>
      ) : (
        <Hot id="react" label="Component tree">
          <Tree count={NODES.length} glow={f.active("hydrate")} />
        </Hot>
      )}
      <Plate x={580} y={16} w={604} h={640} title="Browser" color={C.html} />
      <g transform="translate(730 80)">
        <Hot id="browser" label="Browser page">
          <rect x={-10} y={-10} width={320} height={50} fill="transparent" />
        </Hot>
        <BrowserWindow x={0} y={0} w={300} h={380} url="shop.example.com/products">
          <g transform="translate(10 64)">
            <ProductPage w={280} live={live} />
          </g>
        </BrowserWindow>
      </g>
      <T x={880} y={520} size={13} color={live ? C.accent : C.muted}>
        {live
          ? `Client Components are live${cart ? `: cart ${cart}` : ""}`
          : "Server output is plain elements: nothing to attach"}
      </T>
      {!nav && (
        <T x={880} y={546} size={12} color={C.muted}>
          Only BuyButton and CartBadge need handlers, so only they hydrate.
        </T>
      )}
    </g>
  );
}
