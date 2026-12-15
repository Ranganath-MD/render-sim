import { useEffect, useRef, useState, type ComponentType, type PointerEvent } from "react";
import { Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import { useSim, useStageIndex } from "../../store/simulationStore";
import { clamp, frameOf, type Frame } from "../../engine/simulationEngine";
import { useReducedMotionPref } from "../../hooks/useSimulation";
import type { SceneId } from "../../types/simulation";
import InfraScene from "../../simulations/common/scenes/InfraScene";
import ServerScene from "../../simulations/common/scenes/ServerScene";
import ParseScene from "../../simulations/common/scenes/ParseScene";
import CssomScene from "../../simulations/common/scenes/CssomScene";
import JsScene from "../../simulations/common/scenes/JsScene";
import CrpScene from "../../simulations/common/scenes/CrpScene";
import HydrationScene from "../../simulations/common/scenes/HydrationScene";
import FinalScene from "../../simulations/common/scenes/FinalScene";
import FlowScene from "../../simulations/common/scenes/FlowScene";
import BuildScene from "../../simulations/common/scenes/BuildScene";
import ClientScene from "../../simulations/csr/ClientScene";
import IsrScene from "../../simulations/isr/IsrScene";
import StreamScene from "../../simulations/streaming/StreamScene";
import RscScene from "../../simulations/rsc/RscScene";
import HybridScene from "../../simulations/hybrid/HybridScene";

const SCENES: Record<SceneId, ComponentType<{ f: Frame; t: number }>> = {
  infra: InfraScene,
  server: ServerScene,
  parse: ParseScene,
  cssom: CssomScene,
  js: JsScene,
  crp: CrpScene,
  hydration: HydrationScene,
  final: FinalScene,
  flow: FlowScene,
  build: BuildScene,
  client: ClientScene,
  isr: IsrScene,
  stream: StreamScene,
  rsc: RscScene,
  hybrid: HybridScene,
};
const W = 1200,
  H = 700;
const HOME = { z: 1, x: 0, y: 0 };
const WORLDS = [
  ["infra", "Infrastructure"],
  ["server", "Server internals"],
  ["browser", "Browser internals"],
] as const;

export function SimulationCanvas() {
  const index = useStageIndex();
  const t = useSim((s) => s.t);
  const SSR_STAGES = useSim((s) => s.stages);
  const stage = SSR_STAGES[index];
  const reduced = useReducedMotionPref();
  const frame = frameOf(stage, t, reduced);
  const Scene = SCENES[stage.scene];

  const [cam, setCam] = useState(HOME);
  const svg = useRef<SVGSVGElement>(null);
  const content = useRef<SVGGElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const suppress = useRef(false);
  useEffect(() => setCam(HOME), [stage.scene]);

  const toView = (clientX: number, clientY: number) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    return new DOMPoint(clientX, clientY).matrixTransform(m);
  };
  const zoomAt = (factor: number, cx = W / 2, cy = H / 2) =>
    setCam((c) => {
      const z = clamp(c.z * factor, 0.5, 4);
      return { z, x: cx - ((cx - c.x) / c.z) * z, y: cy - ((cy - c.y) / c.z) * z };
    });
  const fit = () => {
    const b = content.current!.getBBox();
    const z = clamp(Math.min(W / (b.width + 30), H / (b.height + 30)), 0.5, 2.5);
    setCam({ z, x: W / 2 - (b.x + b.width / 2) * z, y: H / 2 - (b.y + b.height / 2) * z });
  };

  // React's wheel listener is passive, so attach directly to be able to stop page scroll.
  useEffect(() => {
    const el = svg.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = toView(e.clientX, e.clientY);
      zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const down = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
    suppress.current = false;
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
    if (!d.moved) {
      d.moved = true;
      suppress.current = true;
      svg.current!.setPointerCapture(e.pointerId);
    }
    const a = toView(d.x, d.y),
      b = toView(e.clientX, e.clientY);
    d.x = e.clientX;
    d.y = e.clientY;
    setCam((c) => ({ ...c, x: c.x + b.x - a.x, y: c.y + b.y - a.y }));
  };
  const up = () => {
    drag.current = null;
  };

  const running = stage.ops.filter((o) => frame.local >= o.start && frame.local < o.end);
  const lastDone = [...stage.ops]
    .filter((o) => frame.local >= o.end)
    .sort((a, b) => b.end - a.end)[0];
  const badge =
    stage.phase === "build"
      ? "Build time · no visitor yet"
      : stage.phase === "background"
        ? "Background · nobody waits"
        : "";
  const caption = running.length
    ? running.map((o) => o.label).join("  ∥  ")
    : (lastDone?.label ?? "Ready");

  return (
    <main className="canvas-wrap" aria-label="Simulation canvas">
      <div className="worlds">
        {WORLDS.map(([w, name]) => (
          <button
            key={w}
            aria-current={stage.world === w}
            onClick={() => useSim.getState().playStage(SSR_STAGES.findIndex((s) => s.world === w))}
          >
            {name}
          </button>
        ))}
      </div>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className="canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (suppress.current) {
            e.stopPropagation();
            suppress.current = false;
          }
        }}
      >
        <g transform={`translate(${cam.x} ${cam.y}) scale(${cam.z})`}>
          <g key={stage.scene} className="scene-in">
            <g ref={content}>
              <Scene f={frame} t={reduced ? 0 : t} />
            </g>
          </g>
        </g>
      </svg>
      {badge && (
        <div className="phase" data-phase={stage.phase}>
          {badge}
        </div>
      )}
      <div className="caption" role="status">
        <span className="mono">{String(index + 1).padStart(2, "0")}</span>
        <b>{stage.title}</b>
        <span className="now">{caption}</span>
      </div>
      <div className="camera" aria-label="Camera">
        <button onClick={() => zoomAt(1.25)} aria-label="Zoom in" title="Zoom in">
          <Plus size={16} />
        </button>
        <button onClick={() => zoomAt(0.8)} aria-label="Zoom out" title="Zoom out">
          <Minus size={16} />
        </button>
        <button onClick={fit} aria-label="Fit to screen" title="Fit to screen">
          <Maximize2 size={15} />
        </button>
        <button onClick={() => setCam(HOME)} aria-label="Reset camera" title="Reset camera">
          <RotateCcw size={15} />
        </button>
      </div>
    </main>
  );
}
