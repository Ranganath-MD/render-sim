export type World = "infra" | "server" | "browser";
export type SceneId =
  | "infra"
  | "server"
  | "parse"
  | "cssom"
  | "js"
  | "crp"
  | "hydration"
  | "final"
  | "flow"
  | "build"
  | "client"
  | "isr"
  | "stream"
  | "rsc"
  | "hybrid";
export type StrategyId = "ssr" | "csr" | "ssg" | "isr" | "stream" | "rsc" | "hybrid";
export type DataType = "http" | "dns" | "tcp" | "tls" | "sql" | "json" | "html" | "css" | "js";

/** One visible operation inside a stage. Scheduling is declarative:
 *  by default an op starts when the previous one ends; `after` names explicit
 *  dependencies (two ops with the same `after` run in parallel). */
export interface OperationDef {
  id: string;
  label: string;
  ms: number;
  after?: string[];
  delay?: number;
}

export interface ScheduledOp extends OperationDef {
  start: number;
  end: number;
}

export interface StageDef {
  id: string;
  title: string;
  short: string;
  world: World;
  scene: SceneId;
  ops: OperationDef[];
  activeComponents: string[];
  summary: string;
  input: string;
  output: string;
  facts: string[];
  /** Illustrative wall-clock cost on the simulated page load, in ms since navigation. */
  clock: [number, number];
  /** Work done before any user request exists, or behind a response already sent. */
  phase?: "build" | "background";
  react?: boolean;
  flow?: FlowSpec;
}

export type Actor = "browser" | "cdn" | "server" | "storage" | "database";
export interface FlowSpec {
  packets: { op: string; from: Actor; to: Actor; type: DataType; label: string }[];
  /** Short verdicts that appear beside an actor once an operation has started. */
  notes?: { op: string; at: Actor; text: string; tone?: "good" | "bad" }[];
}

export interface Stage extends Omit<StageDef, "ops"> {
  index: number;
  ops: ScheduledOp[];
  duration: number;
  offset: number;
}
