import { clamp, type Frame } from "../../../engine/simulationEngine";
import { useSim } from "../../../store/simulationStore";
import { C, Hot, mix, Plate, T } from "../../../components/illustrations/primitives";
import { BrowserWindow } from "../../../components/illustrations/infrastructure";
import { ProductPage } from "../../../components/illustrations/page";

export default function FinalScene({ f }: Readonly<{ f: Frame }>) {
  const m = useSim((s) => s.m);
  const strategy = useSim((s) => s.strategy);
  const csr = strategy === "csr";
  const MARKS = [
    { ms: m.htmlDone, name: csr ? "Shell received" : "HTML received", c: C.html },
    {
      ms: m.fcp,
      name: csr ? "FCP · loading skeleton" : "FCP · first content painted",
      c: C.accent,
    },
    { ms: m.jsExec, name: "JavaScript executed", c: C.js },
    { ms: m.lcp, name: "LCP · product image painted", c: C.accent },
    {
      ms: m.interactive,
      name: csr ? "Content rendered and usable" : "Hydration completed",
      c: C.net,
    },
    { ms: m.interactive + 15, name: "TTI · historical lab metric", c: C.muted, soft: true },
  ].sort((a, b) => a.ms - b.ms);
  const lo = 0,
    hi = Math.max(...MARKS.map((x) => x.ms)) * 1.08;
  const sx = (ms: number) => 470 + ((ms - lo) / (hi - lo)) * 660;
  const now = lo + f.p("marks") * (hi - lo);
  const gap = (hi - lo) / 4;
  const ticks = [1, 2, 3, 4].map((i) => Math.round((lo + gap * i) / 10) * 10);
  const gapStart = m.fcp,
    gapEnd = m.interactive;
  return (
    <g>
      <g transform="translate(60 110)">
        <Hot id="compositor" label="Compositor output">
          <rect x={-10} y={-10} width={320} height={50} fill="transparent" />
        </Hot>
        <BrowserWindow x={0} y={0} w={300} h={380} url="shop.example.com/products">
          <g transform="translate(10 64)">
            <ProductPage w={280} live={now >= m.interactive} image={now >= m.lcp} />
          </g>
        </BrowserWindow>
      </g>
      <Plate
        x={420}
        y={50}
        w={764}
        h={600}
        title="Milestones since navigation (simulated ms)"
        color={C.net}
      />
      {!csr && (
        <>
          <rect
            x={sx(gapStart)}
            y={100}
            width={Math.max(0, sx(clamp(now, gapStart, gapEnd)) - sx(gapStart))}
            height={430}
            style={{ fill: mix(C.js, 9, C.canvas) }}
          />
          <T
            x={sx((gapStart + gapEnd) / 2)}
            y={118}
            size={13}
            color={C.js}
            opacity={now > gapStart + 5 && gapEnd - gapStart > 60 ? 1 : 0}
          >
            visible, but not yet interactive
          </T>
        </>
      )}
      {ticks.map((ms) => (
        <g key={ms}>
          <path d={`M${sx(ms)} 96V540`} style={{ stroke: C.line }} />
          <T x={sx(ms)} y={562} mono size={12} color={C.muted}>
            {ms} ms
          </T>
        </g>
      ))}
      {MARKS.map((mk, i) => {
        const y = 160 + i * 66;
        const on = now >= mk.ms;
        const left = mk.ms > lo + (hi - lo) * 0.62;
        return (
          <g key={mk.name} opacity={on ? 1 : 0.12}>
            <path
              d={`M${sx(lo)} ${y}H${sx(mk.ms)}`}
              style={{ stroke: mk.c }}
              strokeWidth={2}
              strokeDasharray={mk.soft ? "3 5" : undefined}
            />
            <path
              d={`M${sx(mk.ms) - 9} ${y}l9 -9 9 9-9 9z`}
              style={{ fill: mk.soft ? C.surface : mk.c, stroke: mk.c }}
            />
            <T
              x={sx(mk.ms) + (left ? -14 : 14)}
              y={y - 10}
              anchor={left ? "end" : "start"}
              size={14}
            >{`${mk.name}  ${Math.round(mk.ms)}`}</T>
          </g>
        );
      })}
      <T x={802} y={606} size={14}>
        {csr
          ? "The first paint is only a skeleton; the real content waits for JavaScript and data."
          : "Painting happens before hydration finishes. They are separate events."}
      </T>
      <T x={802} y={630} size={12} color={C.muted}>
        Simulated from the Experiment settings. Real numbers depend on network, device and page.
      </T>
    </g>
  );
}
