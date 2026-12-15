import { buildTimeline } from "../engine/timelineEngine";
import { factors, metrics, type Params } from "../engine/metrics";
import type { StageDef, StrategyId } from "../types/simulation";
import type { Ctx } from "./common/stages";
import ssr from "./ssr/stages";
import csr from "./csr/stages";
import ssg from "./ssg/stages";
import isr from "./isr/stages";
import streaming from "./streaming/stages";
import rsc from "./rsc/stages";
import hybrid from "./hybrid/stages";

const BUILDERS: Record<StrategyId, (c: Ctx) => StageDef[]> = {
  ssr,
  csr,
  ssg,
  isr,
  stream: streaming,
  rsc,
  hybrid,
};

export function simulate(strategy: StrategyId, params: Params) {
  const m = metrics(strategy, params);
  const stages = buildTimeline(BUILDERS[strategy]({ p: params, m, f: factors(params) }));
  const total = stages.reduce((a, s) => a + s.duration, 0);
  return { stages, total, m };
}
