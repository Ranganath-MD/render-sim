import type { StageDef } from "../../types/simulation";
import * as s from "../common/stages";

export const buildStages = (c: s.Ctx, isr = false): StageDef[] => {
  const { m, p, f } = c;
  const { op } = s;
  return [
    {
      id: "build",
      title: isr ? "Initial generation" : "The build runs your components",
      short: "Build",
      world: "server",
      scene: "build",
      phase: "build",
      clock: [0, 0],
      ops: [
        op("start", "npm run build", 1200),
        op("data", "Data fetched at build time", 2000 * f.db),
        op("exec", "Components execute", 2800 * f.comp),
        op("html", "HTML generated", 2000),
      ],
      activeComponents: ["builder", "database", "react"],
      summary:
        "No user has asked for anything yet. The build machine fetches data and renders pages ahead of time.",
      input: "Source code + data",
      output: "HTML for each route",
      facts: [
        "Every visitor will get this same HTML.",
        `Data is as fresh as this build (database ${p.dbMs} ms, paid once, not per request).`,
        "No cookies or per-user data exist at build time.",
      ],
    },
    {
      id: "deploy",
      title: isr ? "Page stored in the cache" : "Static files are deployed to the CDN",
      short: "Deploy",
      world: "server",
      scene: "build",
      phase: "build",
      clock: [0, 0],
      ops: [
        op("files", "Static files written", 1500),
        op("upload", "Files uploaded", 1800),
        op("edges", "Copies available at edge locations", 1800),
      ],
      activeComponents: ["builder", "cdn", "html"],
      summary: "The output is plain files. They can be copied close to users.",
      input: "Rendered pages",
      output: "products.html, data, JS, CSS",
      facts: [
        "Some CDNs copy files to edges in advance; others fill each edge on its first miss.",
        `Request time will be about ${Math.round(m.ttfb)} ms to first byte.`,
      ],
    },
  ];
};

export default function ssg(c: s.Ctx): StageDef[] {
  return [
    ...buildStages(c),
    s.request(),
    s.dns(c),
    s.connect(c),
    s.edge(c, {
      what: "static HTML",
      facts: [
        "The server rendering work was done at build time.",
        "To change content you rebuild or redeploy (or use revalidation, which is ISR).",
      ],
    }),
    s.parse(c),
    s.cssom(c),
    s.js(c),
    s.crp(c),
    s.hydrate(c),
    s.final(c, {
      summary: "Fast first byte because the HTML already existed. Hydration still has to happen.",
    }),
  ];
}
