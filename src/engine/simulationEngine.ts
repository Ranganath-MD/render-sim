import type { Stage } from "../types/simulation";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function stageIndexAt(stages: Stage[], t: number): number {
  for (let i = stages.length - 1; i >= 0; i--) if (t >= stages[i].offset) return i;
  return 0;
}

/** Progress helpers for one stage at global time t. Everything on screen is a pure
 *  function of these, which is what makes pause, seek, reverse and speed exact. */
export function frameOf(stage: Stage, t: number, reducedMotion = false) {
  const local = clamp(t - stage.offset, 0, stage.duration);
  const p = (id: string) => {
    const op = stage.ops.find((o) => o.id === id);
    if (!op) return 0;
    const v = clamp((local - op.start) / op.ms);
    // Reduced motion: each operation appears finished as soon as it starts.
    return reducedMotion ? (local > op.start ? 1 : 0) : v;
  };
  return {
    stage,
    local,
    p,
    on: (id: string) => p(id) > 0,
    done: (id: string) => p(id) >= 1,
    active: (id: string) => p(id) > 0 && p(id) < 1,
  };
}
export type Frame = ReturnType<typeof frameOf>;
