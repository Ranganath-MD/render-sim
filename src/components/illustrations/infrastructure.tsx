import { useSim } from "../../store/simulationStore";
import { C, mix, IsoBox, T } from "./primitives";

export function ServerRack({
  x,
  y,
  active = false,
  load = 0,
  scale = 1,
}: Readonly<{ x: number; y: number; active?: boolean; load?: number; scale?: number }>) {
  const color = active ? C.accent : C.net;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <IsoBox cx={0} cy={0} w={62} d={50} h={8} color={C.line} />
      {[0, 1, 2, 3, 4].map((i) => {
        const busy = active && load * 6 > i;
        return (
          <g key={i}>
            <IsoBox
              cx={0}
              cy={-10 - i * 19}
              w={54}
              d={44}
              h={15}
              color={color}
              tint={busy ? 34 : 13}
              active={busy}
            />
            <circle
              cx={-28}
              cy={-17 - i * 19}
              r={2.6}
              style={{ fill: busy ? C.accent : C.muted }}
            />
            <path
              d={`M-18 ${-14 - i * 19}l14 8`}
              style={{ stroke: C.muted }}
              strokeWidth={2}
              strokeDasharray="3 3"
            />
          </g>
        );
      })}
    </g>
  );
}

export function Database({
  x,
  y,
  active = false,
}: Readonly<{ x: number; y: number; active?: boolean }>) {
  const iso = useSim((s) => s.view === "iso");
  const color = active ? C.accent : C.net;
  const ry = iso ? 18 : 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${-i * 34})`}>
          <path
            d={`M-46 -28V0A46 ${ry} 0 0 0 46 0V-28`}
            style={{ fill: mix(color, 16), stroke: active ? color : C.line }}
          />
          <ellipse
            cy={-28}
            rx={46}
            ry={ry}
            style={{ fill: mix(color, 30), stroke: active ? color : C.line }}
          />
          <circle cx={-30} cy={-6} r={3} style={{ fill: active ? C.accent : C.muted }} />
        </g>
      ))}
    </g>
  );
}

export function CDN({
  x,
  y,
  active = false,
}: Readonly<{ x: number; y: number; active?: boolean }>) {
  const color = active ? C.accent : C.net;
  return (
    <g transform={`translate(${x} ${y})`}>
      <IsoBox cx={0} cy={0} w={70} d={70} h={14} color={color} active={active} />
      <circle cy={-66} r={36} style={{ fill: mix(color, 12), stroke: color }} strokeWidth={1.4} />
      <g fill="none" style={{ stroke: color }} opacity={0.7}>
        <ellipse cy={-66} rx={15} ry={36} />
        <ellipse cy={-66} rx={36} ry={13} />
      </g>
      {[
        [-44, -44],
        [42, -90],
        [46, -36],
      ].map(([a, b], i) => (
        <g key={i}>
          <path d={`M0 -66L${a} ${b}`} style={{ stroke: C.line }} />
          <IsoBox cx={a} cy={b + 6} w={12} d={12} h={9} color={color} tint={40} />
        </g>
      ))}
    </g>
  );
}

export function LoadBalancer({
  x,
  y,
  active = false,
  pick = 0,
}: Readonly<{ x: number; y: number; active?: boolean; pick?: number }>) {
  const color = active ? C.accent : C.net;
  return (
    <g transform={`translate(${x} ${y})`}>
      <IsoBox cx={0} cy={0} w={66} d={66} h={30} color={color} active={active} />
      <g fill="none" strokeWidth={4} strokeLinecap="round">
        {[-22, 0, 22].map((dy, i) => (
          <path
            key={i}
            d={`M-26 -52C-6 -52 0 ${-52 + dy} 24 ${-52 + dy}`}
            style={{ stroke: pick === i + 1 ? C.accent : C.muted }}
          />
        ))}
      </g>
      <circle cx={-27} cy={-52} r={7} style={{ fill: color }} />
    </g>
  );
}

export function ReverseProxy({
  x,
  y,
  active = false,
}: Readonly<{ x: number; y: number; active?: boolean }>) {
  const color = active ? C.accent : C.net;
  return (
    <g transform={`translate(${x} ${y})`}>
      <IsoBox cx={0} cy={0} w={52} d={52} h={14} color={color} active={active} />
      <path
        d="M-28 -18V-78L0 -92L28 -78V-18L16 -12V-62L0 -70L-16 -62V-12Z"
        style={{ fill: mix(color, 24), stroke: color }}
        strokeLinejoin="round"
      />
      <path
        d="M-8 -40H9M3 -47L10 -40L3 -33"
        fill="none"
        style={{ stroke: C.text }}
        strokeWidth={2.5}
      />
    </g>
  );
}

export function Cloud({
  x,
  y,
  active = false,
}: Readonly<{ x: number; y: number; active?: boolean }>) {
  const color = active ? C.accent : C.net;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M-58 0a26 26 0 0 1 4-52a38 38 0 0 1 72-10a31 31 0 0 1 38 62z"
        style={{ fill: mix(color, 16), stroke: color }}
        strokeWidth={1.5}
      />
      <path
        d="M-20 -30l-12 10 12 10M20 -30l12 10-12 10M6 -36l-12 34"
        fill="none"
        style={{ stroke: C.text }}
        strokeWidth={2.5}
      />
    </g>
  );
}

export function MemoryCache({
  x,
  y,
  active = false,
}: Readonly<{ x: number; y: number; active?: boolean }>) {
  const color = active ? C.accent : C.net;
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1, 2].map((i) => (
        <IsoBox
          key={i}
          cx={0}
          cy={-i * 15}
          w={56}
          d={56}
          h={8}
          color={color}
          tint={22}
          active={active}
        />
      ))}
      <path d="M4 -70L-12 -46H0L-4 -28L14 -54H2Z" style={{ fill: C.js, stroke: C.canvas }} />
    </g>
  );
}

/** An HTML document as a stack of layers, one per part of the page. */
export function HtmlLayers({
  x,
  y,
  built = 1,
  label = true,
}: Readonly<{ x: number; y: number; built?: number; label?: boolean }>) {
  const parts = ["head", "header", "main", "footer"];
  return (
    <g transform={`translate(${x} ${y})`}>
      {parts.map((p, i) => (
        <g
          key={p}
          style={{ opacity: built * parts.length > i ? 1 : 0.12, transition: "opacity .2s" }}
        >
          <IsoBox cx={0} cy={-i * 17} w={58} d={58} h={7} color={C.html} tint={30} />
          {label && (
            <T x={62} y={-i * 17 - 4} size={12} anchor="start" mono color={C.muted}>
              {p}
            </T>
          )}
        </g>
      ))}
    </g>
  );
}

export function BrowserWindow({
  x,
  y,
  w,
  h,
  url,
  title = "shop.example.com",
  children,
  progress,
}: Readonly<{
  x: number;
  y: number;
  w: number;
  h: number;
  url: string;
  title?: string;
  children?: React.ReactNode;
  progress?: number;
}>) {
  const iso = useSim((s) => s.view === "iso");
  return (
    <g transform={`translate(${x} ${y})`}>
      {iso && (
        <path
          d={`M0 ${h}l16 10H${w + 16}V10L${w} 0V${h}Z`}
          style={{ fill: mix(C.net, 14, C.canvas), stroke: C.line }}
        />
      )}
      <rect
        width={w}
        height={h}
        rx={8}
        style={{ fill: C.surface, stroke: C.net }}
        strokeWidth={1.3}
      />
      <path
        d={`M10 26V10a6 6 0 0 1 6-6H${Math.min(150, w * 0.5)}a6 6 0 0 1 6 6V26Z`}
        style={{ fill: mix(C.net, 20) }}
      />
      <T x={20} y={20} size={11} anchor="start">
        {title}
      </T>
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={w - 16 - i * 14}
          cy={15}
          r={4}
          style={{ fill: [C.error, C.js, C.accent][i] }}
          opacity={0.8}
        />
      ))}
      <rect
        x={10}
        y={30}
        width={w - 20}
        height={24}
        rx={12}
        style={{ fill: C.canvas, stroke: C.line }}
      />
      <path
        d="M21 41v-3a4 4 0 0 1 8 0v3M19 41h12v8H19z"
        fill="none"
        style={{ stroke: C.muted }}
        strokeWidth={1.3}
      />
      <T x={38} y={46} size={12} mono anchor="start">
        {url}
      </T>
      {progress !== undefined && progress > 0 && progress < 1 && (
        <rect x={12} y={57} width={(w - 24) * progress} height={2.5} style={{ fill: C.net }} />
      )}
      {children}
    </g>
  );
}
