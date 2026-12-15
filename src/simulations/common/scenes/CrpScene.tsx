import { lerp, clamp, type Frame } from "../../../engine/simulationEngine";
import { C, Fade, Hot, mix, Plate, T } from "../../../components/illustrations/primitives";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";
import { useSim } from "../../../store/simulationStore";
import type { Point } from "../../../engine/packetEngine";
import { Overlap } from "./shared";

const LINKS: [string, Point[]][] = [
  [
    "rtree",
    [
      [236, 110],
      [300, 210],
    ],
  ],
  [
    "rtree",
    [
      [236, 320],
      [300, 230],
    ],
  ],
  [
    "layout",
    [
      [580, 200],
      [620, 200],
    ],
  ],
  [
    "paint",
    [
      [890, 180],
      [930, 180],
    ],
  ],
  [
    "raster",
    [
      [1055, 310],
      [1055, 340],
    ],
  ],
  [
    "composite",
    [
      [930, 470],
      [890, 470],
    ],
  ],
  [
    "screen",
    [
      [620, 470],
      [580, 470],
    ],
  ],
];

/** A miniature of the page: used by layout, raster and the final screen. */
function Mini({ fill = 1 }: Readonly<{ fill?: number }>) {
  const parts: [number, number, number, number, string][] = [
    [0, 0, 160, 22, C.net],
    [10, 30, 90, 16, C.text],
    [10, 52, 140, 62, C.html],
    [10, 120, 52, 12, C.muted],
    [10, 138, 140, 22, C.accent],
  ];
  return (
    <g>
      {parts.map(([x, y, w, h, c], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={w}
          height={h}
          rx={2}
          style={{ fill: c }}
          opacity={fill * parts.length > i ? 0.8 : 0}
        />
      ))}
    </g>
  );
}

export default function CrpScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const iso = useSim((s) => s.view === "iso");
  const boxes: [number, number, number, number, string][] = [
    [0, 0, 160, 22, "header"],
    [10, 30, 90, 16, "h1"],
    [10, 52, 140, 62, "img"],
    [10, 120, 52, 12, "p"],
    [10, 138, 140, 22, "button"],
  ];
  const node = (x: number, y: number, label: string, color: string, on: boolean) => (
    <g key={label} opacity={on ? 1 : 0.15}>
      <circle cx={x} cy={y} r={7} style={{ fill: mix(color, 45), stroke: color }} />
      <T x={x + 12} y={y + 4} anchor="start" mono size={11}>
        {label}
      </T>
    </g>
  );
  const panel = (
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    k: string,
    color: string,
    id: string,
    children: React.ReactNode,
  ) => (
    <Hot id={id} label={title}>
      <Plate x={x} y={y} w={w} h={h} title={title} color={color} active={f.active(k)} />
      <g transform={`translate(${x} ${y})`}>{children}</g>
    </Hot>
  );

  return (
    <g>
      {LINKS.map(([k, path], i) => (
        <g key={i}>
          <ConnectionPath path={path} color={C.accent} flow={f.on(k) ? t : undefined} />
          <Packet path={path} f={f.p(k) * 3} type="json" />
        </g>
      ))}

      {panel(
        16,
        16,
        220,
        184,
        "HTML → DOM",
        "dom",
        C.html,
        "dom",
        <Fade show={f.on("dom")} dim={0.15}>
          <path
            d="M50 56L40 92M50 56L120 92M120 92L60 128M120 92L60 156"
            style={{ stroke: C.line }}
            fill="none"
          />
          {[
            node(50, 56, "html", C.html, true),
            node(40, 92, "head", C.html, true),
            node(120, 92, "body", C.html, true),
            node(60, 128, "h1", C.html, true),
            node(60, 156, "div.promo", C.html, true),
          ]}
        </Fade>,
      )}
      {panel(
        16,
        216,
        220,
        184,
        "CSS → CSSOM",
        "cssom",
        C.css,
        "cssom",
        <Fade show={f.on("cssom")} dim={0.15}>
          <path d="M40 56L60 92M40 56L60 124M40 56L60 156" style={{ stroke: C.line }} fill="none" />
          {[
            node(40, 56, "sheet", C.css, true),
            node(60, 92, "body{}", C.css, true),
            node(60, 124, "h1{}", C.css, true),
            node(60, 156, ".promo{none}", C.css, true),
          ]}
        </Fade>,
      )}
      {panel(
        300,
        90,
        280,
        240,
        "Render tree",
        "rtree",
        C.accent,
        "rendertree",
        <>
          {[
            ["body", 40, 60],
            ["header", 40, 100],
            ["main", 160, 100],
            ["h1", 130, 140],
            ["img", 200, 140],
            ["p", 130, 178],
            ["button", 200, 178],
          ].map(([l, x, y], i) =>
            node(x as number, y as number, l as string, C.accent, f.p("rtree") * 7 > i),
          )}
          <g
            opacity={f.p("rtree") > 0.5 ? 1 : 0}
            transform={`translate(0 ${iso ? clamp((f.p("rtree") - 0.5) * 2) * 10 : 8})`}
          >
            <circle
              cx={40}
              cy={208}
              r={7}
              fill="none"
              style={{ stroke: C.error }}
              strokeDasharray="3 2"
            />
            <path d="M33 201l14 14M47 201l-14 14" style={{ stroke: C.error }} />
            <T x={54} y={212} anchor="start" mono size={11} color={C.error}>
              .promo display:none, left out
            </T>
          </g>
        </>,
      )}
      {panel(
        620,
        90,
        270,
        250,
        "Layout",
        "layout",
        C.net,
        "layout",
        <g transform="translate(62 50)" opacity={f.on("layout") ? 1 : 0.15}>
          <rect width={160} height={170} fill="none" style={{ stroke: C.muted }} />
          {boxes.map(([x, y, w, h, n], i) => {
            const k = clamp(f.p("layout") * 6 - i);
            return (
              <g key={n} opacity={k > 0 ? 1 : 0}>
                <rect
                  x={lerp(0, x, k)}
                  y={lerp(0, y, k)}
                  width={w}
                  height={h}
                  style={{ fill: mix(C.net, 12), stroke: C.net }}
                />
                <T x={lerp(0, x, k) + w - 3} y={lerp(0, y, k) + h - 3} anchor="end" mono size={9}>
                  {k >= 1 ? `${w * 2}×${h * 2}` : n}
                </T>
              </g>
            );
          })}
          <path
            d="M0 -8H160M0 -12v8M160 -12v8M-10 0V170M-14 0h8M-14 170h8"
            style={{ stroke: C.js }}
          />
          <T x={80} y={-12} mono size={10} color={C.js}>
            width 320px
          </T>
          <T x={-14} y={88} mono size={10} anchor="end" color={C.js}>
            y
          </T>
          <T x={80} y={188} mono size={10} color={C.muted}>
            x, y, margin, padding
          </T>
        </g>,
      )}
      {panel(
        930,
        40,
        254,
        270,
        "Paint (display list)",
        "paint",
        C.js,
        "paint",
        <>
          {[
            "drawRect background",
            "drawRect header",
            'drawText "Shop"',
            "drawText h1",
            "drawImage shoe",
            "drawText price",
            "drawShadow button",
            "drawRRect button",
            "drawBorder image",
          ].map((o, i) => (
            <g key={o} opacity={f.p("paint") * 9 > i ? 1 : 0.1}>
              <rect x={16} y={38 + i * 25} width={6} height={17} style={{ fill: C.js }} />
              <T x={32} y={51 + i * 25} anchor="start" mono size={12}>
                {o}
              </T>
            </g>
          ))}
        </>,
      )}
      {panel(
        930,
        340,
        254,
        260,
        "Rasterization (tiles)",
        "raster",
        C.css,
        "raster",
        <g transform="translate(47 44)">
          <clipPath id="tiles">
            {Array.from(
              { length: 20 },
              (_, i) =>
                f.p("raster") * 20 > i && (
                  <rect
                    key={i}
                    x={(i % 4) * 40}
                    y={Math.floor(i / 4) * 40}
                    width={39}
                    height={39}
                  />
                ),
            )}
          </clipPath>
          {Array.from({ length: 20 }, (_, i) => (
            <rect
              key={i}
              x={(i % 4) * 40}
              y={Math.floor(i / 4) * 40}
              width={39}
              height={39}
              fill="none"
              style={{ stroke: C.line }}
            />
          ))}
          <g clipPath="url(#tiles)">
            <g transform="scale(1 1.2)">
              <Mini />
            </g>
          </g>
        </g>,
      )}
      {panel(
        620,
        360,
        270,
        240,
        "Compositing (layers)",
        "composite",
        C.accent,
        "compositor",
        <g opacity={f.on("composite") ? 1 : 0.15}>
          {[
            { n: "page", c: C.net },
            { n: "sticky header", c: C.css },
            { n: "animated button", c: C.accent },
          ].map((l, i) => {
            const gap = iso ? (1 - f.p("composite")) * 42 + 14 : 46;
            const y = iso ? 190 - i * gap : 190 - i * gap;
            return (
              <g key={l.n}>
                {iso ? (
                  <path
                    d={`M24 ${y}l70 -28 70 28-70 28z`}
                    style={{ fill: mix(l.c, 30), stroke: l.c }}
                    opacity={0.9}
                  />
                ) : (
                  <rect
                    x={50}
                    y={y - 18}
                    width={140}
                    height={34}
                    style={{ fill: mix(l.c, 30), stroke: l.c }}
                  />
                )}
                <T x={iso ? 262 : 196} y={y + 4} anchor="end" size={11} color={C.muted}>
                  {iso ? l.n : ""}
                </T>
                {!iso && (
                  <T x={120} y={y + 3} size={11}>
                    {l.n}
                  </T>
                )}
              </g>
            );
          })}
        </g>,
      )}
      {panel(
        300,
        360,
        280,
        240,
        "Screen: first contentful paint",
        "screen",
        C.accent,
        "browser",
        <g>
          <rect
            x={56}
            y={36}
            width={176}
            height={188}
            rx={8}
            style={{ fill: C.canvas, stroke: f.on("screen") ? C.accent : C.line }}
            strokeWidth={3}
          />
          <g transform="translate(64 46)" opacity={f.p("screen")}>
            <Mini />
          </g>
        </g>,
      )}
      <Overlap f={f} />
    </g>
  );
}
