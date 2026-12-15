import { useSim } from "../../store/simulationStore";
import { DEFAULTS, metrics, isHit, type Params } from "../../engine/metrics";
import { STRATEGIES } from "../../data/renderingStrategies";
import type { StrategyId } from "../../types/simulation";

const SLIDERS: {
  k: keyof Params;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}[] = [
  { k: "rtt", label: "Network latency (round trip)", min: 5, max: 300, step: 5, unit: "ms" },
  { k: "serverMs", label: "Server response delay", min: 1, max: 300, step: 1, unit: "ms" },
  { k: "dbMs", label: "Database delay", min: 5, max: 500, step: 5, unit: "ms" },
  { k: "jsKb", label: "JavaScript bundle", min: 20, max: 1500, step: 10, unit: "KB" },
  { k: "cssKb", label: "CSS file", min: 2, max: 300, step: 2, unit: "KB" },
  { k: "components", label: "Number of components", min: 3, max: 30, step: 1, unit: "" },
];

export function Experiment() {
  const params = useSim((s) => s.params);
  const m = useSim((s) => s.m);
  const strategy = useSim((s) => s.strategy);
  const setParams = useSim((s) => s.setParams);
  const rows: [string, number, string][] = [
    ["First byte", m.ttfb, "var(--net)"],
    ["FCP", m.fcp, "var(--accent)"],
    ["LCP", m.lcp, "var(--html)"],
    ["JS executed", m.jsExec, "var(--js)"],
    [strategy === "csr" ? "Usable" : "Interactive", m.interactive, "var(--css)"],
  ];
  const max = Math.max(...rows.map((r) => r[1]), 1);
  const all = STRATEGIES.map((x) => ({ ...x, m: metrics(x.id as StrategyId, params) }));
  const top = Math.max(...all.map((x) => x.m.interactive), 1);
  return (
    <div>
      <h2>Experiment</h2>
      <p className="lead">Change a setting. The animation and the numbers both follow.</p>
      {SLIDERS.map((x) => (
        <div className="field" key={x.k}>
          <label htmlFor={`p-${x.k}`}>{x.label}</label>
          <output htmlFor={`p-${x.k}`} className="mono">
            {params[x.k] as number} {x.unit}
          </output>
          <input
            id={`p-${x.k}`}
            type="range"
            min={x.min}
            max={x.max}
            step={x.step}
            value={params[x.k] as number}
            onChange={(e) => setParams({ [x.k]: +e.target.value })}
          />
        </div>
      ))}
      <div className="field">
        <label htmlFor="p-cache">CDN cache</label>
        <select
          id="p-cache"
          value={params.cache}
          onChange={(e) => setParams({ cache: e.target.value as Params["cache"] })}
          disabled={strategy === "isr"}
        >
          <option value="auto">
            Natural for this strategy (
            {isHit(strategy, { ...params, cache: "auto" }) ? "hit" : "miss"})
          </option>
          <option value="hit">Force hit</option>
          <option value="miss">Force miss</option>
        </select>
      </div>
      {strategy === "isr" && (
        <p className="note">ISR is defined by its cache, so this switch does not apply.</p>
      )}
      <button className="reset" onClick={() => setParams(DEFAULTS)}>
        Reset to defaults
      </button>

      <h3>This strategy</h3>
      {rows.map(([n, v, c]) => (
        <div className="metric" key={n}>
          <span>{n}</span>
          <i style={{ width: `${(v / max) * 100}%`, background: c }} />
          <span className="mono">{Math.round(v)}</span>
        </div>
      ))}

      <h3>All strategies, same settings</h3>
      <svg
        viewBox="0 0 280 196"
        role="img"
        aria-label="First paint and interactive time per strategy"
        style={{ width: "100%" }}
      >
        {all.map((x, i) => {
          const y = i * 27 + 4;
          return (
            <g key={x.id} opacity={x.id === strategy ? 1 : 0.8}>
              <text
                x={0}
                y={y + 14}
                fontSize={11}
                style={{ fill: x.id === strategy ? "var(--text)" : "var(--muted)" }}
              >
                {x.code}
              </text>
              <rect
                x={50}
                y={y}
                width={Math.max(2, (x.m.interactive / top) * 190)}
                height={9}
                rx={2}
                style={{ fill: "var(--css)" }}
              />
              <rect
                x={50}
                y={y + 11}
                width={Math.max(2, (x.m.fcp / top) * 190)}
                height={9}
                rx={2}
                style={{ fill: "var(--accent)" }}
              />
              <text
                x={246}
                y={y + 9}
                fontSize={10}
                className="mono"
                style={{ fill: "var(--muted)" }}
              >
                {Math.round(x.m.interactive)}
              </text>
              <text
                x={246}
                y={y + 20}
                fontSize={10}
                className="mono"
                style={{ fill: "var(--muted)" }}
              >
                {Math.round(x.m.fcp)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="note">
        <b style={{ color: "var(--accent)" }}>■</b> first contentful paint &nbsp;{" "}
        <b style={{ color: "var(--css)" }}>■</b> interactive, in ms.
      </p>
      <p className="note">
        A simple deterministic model shared by every strategy. It shows which delays stack and which
        overlap, not real page speed. CSR and SSG default to a cache hit; the others to a miss.
      </p>
    </div>
  );
}
