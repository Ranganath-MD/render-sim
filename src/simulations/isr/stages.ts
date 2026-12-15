import type { StageDef } from "../../types/simulation";
import * as s from "../common/stages";
import { buildStages } from "../ssg/stages";

export default function isr(c: s.Ctx): StageDef[] {
  const { m, p, f } = c;
  const { op, span } = s;
  const regen = p.serverMs + m.dataMs + m.renderMs;
  const stage = (
    id: string,
    title: string,
    short: string,
    ops: StageDef["ops"],
    summary: string,
    output: string,
    facts: string[],
    extra: Partial<StageDef> = {},
  ): StageDef => ({
    id,
    title,
    short,
    world: "infra",
    scene: "isr",
    ops,
    summary,
    output,
    facts,
    input: "GET /products",
    clock: span(m.connected, m.ttfb),
    activeComponents: ["cdn", "isrcache"],
    ...extra,
  });
  return [
    ...buildStages(c, true),
    stage(
      "fresh",
      "A visitor gets the cached page",
      "Fresh",
      [
        op("get", "Request arrives (t = 10 s)", 1200 * f.net),
        op("check", "Entry is younger than 60 s", 1100),
        op("serve", "Version 1 served", 1400 * f.net),
      ],
      "Within the revalidation window the cache simply answers.",
      "Version 1, fresh",
      [
        "This example uses a 60 second window, like revalidate = 60 in Next.js.",
        "No rendering happens for this request.",
      ],
    ),
    stage(
      "expire",
      "The revalidation window passes",
      "Expire",
      [op("clock", "Time passes: 60 s", 3200), op("stale", "Entry marked stale", 900)],
      "Nothing runs when the timer expires. The entry is only now allowed to be refreshed.",
      "Version 1, stale",
      [
        "Time-based revalidation is triggered by a request, not by the clock.",
        "Some frameworks also offer on-demand revalidation by path or tag.",
      ],
      { input: "Time", clock: [60000, 60000] },
    ),
    stage(
      "trigger",
      "The next visitor still gets the old page",
      "Stale",
      [
        op("get", "Request arrives (t = 75 s)", 1200 * f.net),
        op("check", "Entry is stale", 900),
        op("serve", "Stale version 1 served immediately", 1400 * f.net),
        op("kick", "Background regeneration queued", 900, ["check"]),
      ],
      "Stale-while-revalidate: this visitor does not wait for the new page.",
      "Version 1 now, regeneration started",
      [
        "The visitor who triggers revalidation sees old content.",
        "Other frameworks or caches may block and wait instead.",
      ],
      { clock: span(m.ttfb, m.ttfb) },
    ),
    stage(
      "regen",
      "The page is regenerated in the background",
      "Regen",
      [
        op("fetch", "Fresh data fetched", 1800 * f.db),
        op("render", "Components render new HTML", 1800 * f.comp),
        op("swap", "Cache entry replaced", 1400),
      ],
      `About ${Math.round(regen)} ms of server work that no visitor waits for.`,
      "Version 2 in cache",
      [
        "If regeneration fails, the old page usually stays in place.",
        "With several edges or servers, the new version may not appear everywhere at once.",
      ],
      {
        phase: "background",
        world: "server",
        activeComponents: ["server", "database", "isrcache"],
        input: "Revalidation job",
        clock: span(m.ttfb, m.ttfb + regen),
      },
    ),
    stage(
      "updated",
      "Later visitors get the new page",
      "Updated",
      [
        op("get", "Request arrives (t = 80 s)", 1200 * f.net),
        op("check", "Entry is fresh again", 900),
        op("serve", "Version 2 served", 1400 * f.net),
      ],
      "The cycle starts again with a new 60 second window.",
      "Version 2",
      ["Invalidation rules are framework and host specific. Check yours."],
      { clock: span(m.connected, m.htmlDone) },
    ),
    s.parse(c),
    s.cssom(c),
    s.js(c),
    s.crp(c),
    s.hydrate(c),
    s.final(c, {
      summary: "For the visitor it loads like a static page. Freshness is the trade-off.",
    }),
  ];
}
