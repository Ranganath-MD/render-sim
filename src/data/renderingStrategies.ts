export const STRATEGIES = [
  { id: "ssr", name: "Server-side rendering", code: "SSR", ready: true },
  { id: "csr", name: "Client-side rendering", code: "CSR", ready: true },
  { id: "ssg", name: "Static generation", code: "SSG", ready: true },
  { id: "isr", name: "Incremental regeneration", code: "ISR", ready: true },
  { id: "stream", name: "Streaming SSR", code: "Stream", ready: true },
  { id: "rsc", name: "React Server Components", code: "RSC", ready: true },
  { id: "hybrid", name: "Hybrid rendering", code: "Hybrid", ready: true },
];

export const STAGE_GROUPS = [
  { name: "Network internals", stages: ["request", "dns", "connect", "route", "transfer"] },
  { name: "Server internals", stages: ["receive", "data", "render", "respond"] },
  { name: "Browser internals", stages: ["parse", "cssom", "js", "crp"] },
  { name: "React internals", stages: ["hydrate", "final"] },
];
