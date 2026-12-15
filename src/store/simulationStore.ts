import { create } from "zustand";
import { simulate } from "../simulations";
import { DEFAULTS, type Params } from "../engine/metrics";
import { stageIndexAt, clamp } from "../engine/simulationEngine";
import type { StrategyId } from "../types/simulation";

type Sim = ReturnType<typeof simulate>;
interface State extends Sim {
  strategy: StrategyId;
  params: Params;
  t: number;
  playing: boolean;
  speed: number;
  /** When set, playback pauses on reaching this time (used to play a single step). */
  stopAt: number | null;
  selected: string | null;
  node: string | null;
  view: "iso" | "flat";
  tab: "step" | "experiment";
  cart: number;
  ignored: number;
  mismatch: boolean;
  showHtml: boolean;
  toggle: () => void;
  restart: () => void;
  seek: (t: number) => void;
  playStage: (index: number) => void;
  next: () => void;
  prev: () => void;
  tick: (dt: number) => void;
  setStrategy: (s: StrategyId) => void;
  setParams: (patch: Partial<Params>) => void;
  set: (patch: Partial<State>) => void;
}

const fresh = {
  t: 0,
  playing: false,
  stopAt: null,
  cart: 0,
  ignored: 0,
  selected: null,
  node: null,
  mismatch: false,
  showHtml: false,
};

/** The first moment React handlers exist; clicks counted before it are discarded on rewind. */
function liveAt(stages: Sim["stages"]) {
  for (const s of stages) {
    const op =
      s.id === "hydrate"
        ? "attach"
        : s.id === "update"
          ? "commit"
          : s.id === "reconcile"
            ? "hydrate"
            : s.id === "cart"
              ? "cart"
              : s.id === "selective"
                ? "header"
                : null;
    if (op) return s.offset + s.ops.find((o) => o.id === op)!.end;
  }
  return 0;
}

export const useSim = create<State>((set, get) => ({
  strategy: "ssr",
  params: DEFAULTS,
  ...simulate("ssr", DEFAULTS),
  ...fresh,
  speed: 1,
  view: "iso",
  tab: "step",
  toggle: () => {
    const { playing, t, total } = get();
    set({ playing: !playing, stopAt: null, t: !playing && t >= total ? 0 : t });
  },
  restart: () => set(fresh),
  seek: (t) => {
    const { total, stages } = get();
    set({ t: clamp(t, 0, total), stopAt: null, ...(t < liveAt(stages) ? { cart: 0 } : {}) });
  },
  playStage: (index) => {
    const { stages } = get();
    const s = stages[clamp(index, 0, stages.length - 1)];
    set({
      t: s.offset,
      stopAt: s.offset + s.duration - 1,
      playing: true,
      selected: null,
      node: null,
      showHtml: false,
      cart: 0,
      ignored: 0,
    });
  },
  next: () => {
    const { stages, t } = get();
    const i = stageIndexAt(stages, t);
    if (i < stages.length - 1) get().playStage(i + 1);
  },
  prev: () => {
    const { stages, t } = get();
    const i = stageIndexAt(stages, t);
    get().playStage(t - stages[i].offset > 1200 ? i : i - 1);
  },
  tick: (dt) => {
    const { playing, t, speed, stopAt, total } = get();
    if (!playing) return;
    const limit = stopAt ?? total;
    const next = Math.min(limit, t + dt * speed);
    set(next >= limit ? { t: next, playing: false, stopAt: null } : { t: next });
  },
  setStrategy: (strategy) => set({ strategy, ...simulate(strategy, get().params), ...fresh }),
  setParams: (patch) => {
    const { stages, t, params, strategy } = get();
    const current = stages[stageIndexAt(stages, t)];
    const fraction = (t - current.offset) / current.duration;
    const next = { ...params, ...patch };
    const sim = simulate(strategy, next);
    // Stay on the same step at the same relative position, even if steps changed length.
    const same =
      sim.stages.find((s) => s.id === current.id) ??
      sim.stages[Math.min(current.index, sim.stages.length - 1)];
    set({
      params: next,
      ...sim,
      t: same.offset + fraction * same.duration,
      stopAt: null,
      playing: false,
    });
  },
  set: (patch) => set(patch),
}));

export const useStageIndex = () => useSim((s) => stageIndexAt(s.stages, s.t));
