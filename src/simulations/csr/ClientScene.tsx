import type { Frame } from "../../engine/simulationEngine";
import { PRODUCT } from "../../data/document";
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
} from "../../components/illustrations/primitives";
import { BrowserWindow } from "../../components/illustrations/infrastructure";
import { ProductPage } from "../../components/illustrations/page";
import { ConnectionPath } from "../../components/simulation/Packet";

const NODES = [
  { n: "App", x: 250, y: 130 },
  { n: "Header", x: 120, y: 240, p: 0 },
  { n: "ProductPage", x: 270, y: 240, p: 0 },
  { n: "Footer", x: 420, y: 240, p: 0 },
  { n: "ProductInfo", x: 200, y: 350, p: 2 },
  { n: "BuyButton", x: 340, y: 350, p: 2 },
];

/** Client-side rendering: React creates DOM itself, first with no data, then with it. */
export default function ClientScene({ f, t }: { f: Frame; t: number }) {
  const mount = f.stage.id === "mount";
  const count = Math.ceil((mount ? f.p("tree") : 1) * NODES.length);
  const hasData = !mount && f.done("state");
  const filled = !mount && f.done("commit");
  const live = !mount && f.done("live");
  const rerender = mount ? 0 : f.p("rerender");
  return (
    <g>
      <Plate
        x={16}
        y={30}
        w={520}
        h={600}
        title={
          mount
            ? "React in the browser (first run)"
            : "React in the browser (after the data arrives)"
        }
        color={C.js}
        active
      />
      <Hot id="react" label="React component tree">
        {NODES.map((n, i) => {
          const parent = n.p === undefined ? null : NODES[n.p];
          const lit = !mount && i >= 4 ? rerender * 2 > i - 3 : true;
          return (
            <g key={n.n}>
              {parent && (
                <Edge
                  a={[parent.x, parent.y + 14]}
                  b={[n.x, n.y - 14]}
                  on={i < count}
                  color={C.js}
                />
              )}
              <g style={{ opacity: i < count ? (lit ? 1 : 0.3) : 0 }}>
                <IsoBox
                  cx={n.x}
                  cy={n.y + 28}
                  w={28}
                  d={28}
                  h={12}
                  color={C.js}
                  active={!mount && f.active("rerender") && i >= 4}
                />
                <Chip x={n.x} y={n.y} label={n.n} color={C.js} />
              </g>
            </g>
          );
        })}
      </Hot>
      <T x={276} y={470} size={14}>
        {mount
          ? "No data yet: render with an empty state"
          : hasData
            ? `state.product = ${PRODUCT.name}`
            : "waiting for state update"}
      </T>
      {!mount && (
        <Fade show={f.on("diff")}>
          <Chip
            x={276}
            y={510}
            w={360}
            label="diff: skeleton → product card"
            color={C.accent}
            size={13}
          />
          <T x={276} y={548} size={12} color={C.muted}>
            only differing DOM nodes are created or changed
          </T>
        </Fade>
      )}
      {mount && (
        <T x={276} y={520} size={13} color={C.muted}>
          createRoot() builds new DOM. There is no server markup to hydrate.
        </T>
      )}

      <ConnectionPath
        path={[
          [540, 330],
          [650, 330],
        ]}
        color={C.accent}
        flow={f.stage.ops.some((o) => f.active(o.id)) ? t : undefined}
      />
      <Plate x={560} y={30} w={624} h={600} title="Browser DOM and screen" color={C.html} />
      <g transform="translate(700 90)">
        <Hot id="browser" label="Browser page">
          <rect x={-10} y={-10} width={320} height={50} fill="transparent" />
        </Hot>
        <BrowserWindow x={0} y={0} w={300} h={380} url="shop.example.com/products">
          <g transform="translate(10 64)">
            {!filled ? (
              <g>
                {[0, 1, 2].map((i) => (
                  <rect
                    key={i}
                    className={f.on("spinner") || hasData ? "shimmer" : undefined}
                    x={0}
                    y={i * 56}
                    width={280}
                    height={44}
                    rx={6}
                    style={{
                      fill: mix(C.muted, f.on("spinner") || hasData ? 22 : 0),
                      stroke: C.line,
                    }}
                    strokeDasharray={f.on("spinner") || hasData ? undefined : "5 5"}
                  />
                ))}
                <T x={140} y={190} size={13} color={C.muted}>
                  {f.on("spinner") || hasData ? "loading skeleton" : "empty div#root: blank page"}
                </T>
              </g>
            ) : (
              <ProductPage w={280} live={live} />
            )}
          </g>
        </BrowserWindow>
      </g>
      <T x={850} y={530} size={13} color={live ? C.accent : C.muted}>
        {live
          ? "Usable the moment the nodes exist. No hydration step."
          : mount
            ? "The user still sees almost nothing."
            : "Content is on its way"}
      </T>
    </g>
  );
}
