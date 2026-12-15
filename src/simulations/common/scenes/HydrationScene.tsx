import { useSim } from "../../../store/simulationStore";
import type { Frame } from "../../../engine/simulationEngine";
import { PRODUCT } from "../../../data/document";
import { C, Chip, Fade, Hot, mix, Plate, T } from "../../../components/illustrations/primitives";
import { BrowserWindow } from "../../../components/illustrations/infrastructure";
import { ProductPage } from "../../../components/illustrations/page";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";

const DOM = [
  { id: "root", tag: "div#root", x: 520, y: 130 },
  { id: "header", tag: "header", x: 545, y: 200, p: "root" },
  { id: "main", tag: "main", x: 545, y: 270, p: "root" },
  { id: "h1", tag: "h1", x: 575, y: 340, p: "main" },
  { id: "p", tag: "p", x: 575, y: 410, p: "main" },
  { id: "button", tag: "button", x: 575, y: 480, p: "main" },
  { id: "footer", tag: "footer", x: 545, y: 550, p: "root" },
];
const FIBERS = [
  { n: "App", x: 950, y: 130, host: "root" },
  { n: "Header", x: 925, y: 200, host: "header" },
  { n: "ProductPage", x: 925, y: 270, host: "main" },
  { n: "ProductInfo", x: 895, y: 340, host: "h1" },
  { n: "Price", x: 895, y: 410, host: "p" },
  { n: "BuyButton", x: 895, y: 480, host: "button" },
  { n: "Footer", x: 925, y: 550, host: "footer" },
];

export default function HydrationScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const mismatch = useSim((s) => s.mismatch);
  const built = Math.ceil(f.p("tree") * FIBERS.length);
  const matched = Math.floor(f.p("match") * FIBERS.length);
  const live = f.done("attach");
  const detected = mismatch && matched > 4;
  const recovered = detected && f.done("match");
  return (
    <g>
      <Plate
        x={16}
        y={50}
        w={400}
        h={600}
        title="What the user sees"
        color={C.net}
        active={f.active("visible") || f.active("live")}
      />
      <g transform="translate(66 100)">
        <Hot id="browser" label="Browser page">
          <rect x={-10} y={-10} width={320} height={50} fill="transparent" />
        </Hot>
        <BrowserWindow x={0} y={0} w={300} h={380} url="shop.example.com/products">
          <g transform="translate(10 64)">
            <ProductPage
              w={280}
              live={live}
              price={recovered ? "$59.99" : PRODUCT.price}
              flagPrice={detected}
            />
          </g>
        </BrowserWindow>
      </g>
      <g transform="translate(36 516)">
        <path
          d="M0 0h360v46H0z"
          style={{ fill: mix(live ? C.accent : C.js, 14), stroke: live ? C.accent : C.js }}
        />
        <T x={180} y={28} weight={600}>
          {live ? "Hydrated and interactive" : "Visible, not yet hydrated"}
        </T>
      </g>

      <Plate
        x={430}
        y={50}
        w={300}
        h={600}
        title="Existing DOM (kept)"
        color={C.html}
        active={f.active("match")}
      />
      <Plate
        x={820}
        y={50}
        w={364}
        h={600}
        title="React tree on the client"
        color={C.js}
        active={f.active("tree")}
      />

      <Hot id="dom" label="Existing DOM">
        {DOM.map((d) => {
          const parent = DOM.find((x) => x.id === d.p);
          return (
            <g key={d.id}>
              {parent && (
                <path
                  d={`M${parent.x - 40} ${parent.y + 11}V${d.y}H${d.x - 48}`}
                  fill="none"
                  style={{ stroke: C.html }}
                  strokeWidth={1.2}
                />
              )}
              <Chip
                x={d.x}
                y={d.y}
                w={96}
                label={d.tag}
                color={detected && d.id === "p" ? C.error : C.html}
              />
            </g>
          );
        })}
      </Hot>
      <Hot id="react" label="React fiber tree">
        {FIBERS.map((n, i) => (
          <Chip key={n.n} x={n.x + 60} y={n.y} w={130} label={n.n} color={C.js} on={i < built} />
        ))}
      </Hot>
      {FIBERS.map((n, i) => {
        const d = DOM.find((x) => x.id === n.host)!;
        const bad = detected && n.host === "p";
        const from: [number, number] = [n.x - 5, n.y],
          to: [number, number] = [d.x + 48, d.y];
        return (
          <g key={n.n}>
            <g opacity={i < matched ? 1 : 0}>
              <path
                d={`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`}
                style={{ stroke: bad ? C.error : C.accent }}
                strokeWidth={live ? 2.5 : 1.5}
                strokeDasharray={live ? undefined : "6 6"}
                strokeDashoffset={-t / 40}
              />
              <circle
                cx={(from[0] + to[0]) / 2}
                cy={(from[1] + to[1]) / 2}
                r={9}
                style={{ fill: bad ? C.error : C.accent }}
              />
              <T
                x={(from[0] + to[0]) / 2}
                y={(from[1] + to[1]) / 2 + 4}
                size={11}
                color="#0c1a15"
                weight={600}
              >
                {bad ? "!" : "✓"}
              </T>
            </g>
            {i === matched && f.active("match") && (
              <Packet path={[from, to]} f={(f.p("match") * FIBERS.length) % 1} type="json" />
            )}
          </g>
        );
      })}

      <Hot id="jsengine" label="JavaScript bundle">
        <Fade show={f.on("loaded")}>
          <Chip x={1100} y={90} label="client.js ready" color={C.js} />
        </Fade>
      </Hot>
      <Packet
        path={[
          [1180, 20],
          [1100, 90],
        ]}
        f={f.p("loaded")}
        type="js"
        label="JS"
      />
      <Chip x={920} y={90} label="hydrateRoot()" color={C.js} on={f.on("init")} size={12} />

      <Fade show={f.on("listen")}>
        <path
          d="M452 130a20 20 0 0 1 0-32M444 138a32 32 0 0 1 0-48"
          fill="none"
          style={{ stroke: C.accent }}
          strokeWidth={2.5}
        />
        <Chip x={590} y={96} label="click, input… at root" color={C.accent} size={11} />
      </Fade>
      <Fade show={f.on("attach")}>
        <ConnectionPath
          path={[
            [640, 480],
            [700, 480],
            [700, 130],
            [568, 130],
          ]}
          color={C.accent}
          flow={t}
        />
        <T x={690} y={510} size={12} color={C.accent}>
          events bubble to root
        </T>
      </Fade>

      <Fade show={detected}>
        <path d="M440 578h734v64H440z" style={{ fill: mix(C.error, 15), stroke: C.error }} />
        <T x={456} y={604} anchor="start" size={14} weight={600} color={C.error}>
          Hydration mismatch in {"<p>"}
        </T>
        <T x={456} y={628} anchor="start" size={13}>
          {recovered
            ? "React reported it and client-rendered up to the nearest Suspense boundary."
            : `Server wrote ${PRODUCT.price}, client rendered $59.99.`}
        </T>
      </Fade>
      <g
        className="hot"
        role="button"
        tabIndex={0}
        aria-pressed={mismatch}
        onClick={() => useSim.getState().set({ mismatch: !mismatch })}
        onKeyDown={(e) => {
          if (e.key === "Enter") useSim.getState().set({ mismatch: !mismatch });
        }}
      >
        <rect
          x={66}
          y={580}
          width={300}
          height={40}
          rx={4}
          style={{
            fill: mismatch ? mix(C.error, 25) : C.surface,
            stroke: mismatch ? C.error : C.line,
          }}
        />
        <T x={216} y={605} size={13}>
          {mismatch ? "Mismatch on · click to turn off" : "Simulate a hydration mismatch"}
        </T>
      </g>
    </g>
  );
}
