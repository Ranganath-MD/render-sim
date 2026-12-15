import type { OperationDef, ScheduledOp, Stage, StageDef } from "../types/simulation";

/** Resolves dependencies and delays into absolute start/end times within a stage. */
export function scheduleOps(defs: OperationDef[]): ScheduledOp[] {
  const done = new Map<string, ScheduledOp>();
  let previous: ScheduledOp | undefined;
  return defs.map((def) => {
    const deps = def.after?.map((id) => {
      const dep = done.get(id);
      if (!dep) throw new Error(`Operation "${def.id}" depends on unknown "${id}"`);
      return dep.end;
    });
    const start = (deps ? Math.max(0, ...deps) : (previous?.end ?? 0)) + (def.delay ?? 0);
    const op = { ...def, start, end: start + def.ms };
    done.set(def.id, op);
    previous = op;
    return op;
  });
}

/** Lays stages end to end. A short hold at the end of each stage lets the result be read. */
export function buildTimeline(defs: StageDef[], hold = 700): Stage[] {
  let offset = 0;
  return defs.map((def, index) => {
    const ops = scheduleOps(def.ops);
    const duration = Math.max(...ops.map((o) => o.end)) + hold;
    const stage: Stage = { ...def, index, ops, duration, offset };
    offset += duration;
    return stage;
  });
}
