# React rendering simulator

An interactive, deterministic simulation of how a server-rendered React page travels from URL to interactive.

```
pnpm install
pnpm dev      # local development
pnpm build    # type-check and produce a single self-contained dist/index.html
pnpm test     # component and simulation-scene tests
```

## Status

All seven strategies are built on one engine: SSR (the most detailed), CSR, SSG, ISR, Streaming SSR,
React Server Components and Hybrid. The Experiment tab changes latency, server and database delay,
JavaScript and CSS size, component count and CDN cache behaviour; both the animation and the metrics follow.

Timings come from a small deterministic model (`src/engine/metrics.ts`). They show which delays stack and which
overlap, not real page speed. ISR, streaming and RSC details are framework dependent.

## How it works

Every frame is a pure function of one number, the simulation time. That is why pause, seek, reverse and
speed are exact. A stage is a list of operations in `src/simulations/*/stages.ts` (shared steps in `common/stages.ts`); `engine/timelineEngine.ts`
schedules them (sequential by default, parallel through shared `after` dependencies, offset with `delay`).
Scenes in `src/simulations/*/` and `common/scenes` read each operation's progress (`f.p('id')`) and draw it.

To add a strategy: write a stage list that returns `StageDef[]`, register it in `src/simulations/index.ts`, add scenes to `SimulationCanvas`.

All timings are illustrative, not measured.
