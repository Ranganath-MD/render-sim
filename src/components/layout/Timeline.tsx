import { useEffect, useRef } from "react";
import { useSim, useStageIndex } from "../../store/simulationStore";

function Scrubber() {
  const t = useSim((s) => s.t);
  const SSR_TOTAL = useSim((s) => s.total);
  return (
    <input
      id="scrub"
      className="scrub"
      type="range"
      min={0}
      max={SSR_TOTAL}
      value={t}
      aria-label="Simulation progress"
      aria-valuetext={`${Math.round((t / SSR_TOTAL) * 100)}%`}
      onChange={(e) => {
        useSim.getState().set({ playing: false });
        useSim.getState().seek(+e.target.value);
      }}
      style={{ "--fill": `${(t / SSR_TOTAL) * 100}%` } as React.CSSProperties}
    />
  );
}

export function Timeline() {
  const index = useStageIndex();
  const SSR_STAGES = useSim((s) => s.stages);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = list.current!,
      item = el.children[index] as HTMLElement;
    el.scrollTo({
      left: item.offsetLeft - el.clientWidth / 2 + item.clientWidth / 2,
      behavior: "smooth",
    });
  }, [index, SSR_STAGES]);
  return (
    <footer className="timeline">
      <Scrubber />
      <ol ref={list}>
        {SSR_STAGES.map((s, i) => (
          <li
            key={s.id}
            data-phase={s.phase}
            data-state={i < index ? "done" : i === index ? "current" : "next"}
          >
            <button
              onClick={() => useSim.getState().playStage(i)}
              aria-current={i === index ? "step" : undefined}
              title={s.title}
            >
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              {s.short}
            </button>
          </li>
        ))}
      </ol>
    </footer>
  );
}
