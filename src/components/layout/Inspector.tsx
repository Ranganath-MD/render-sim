import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { COMPONENTS } from "../../data/components";
import { DOM_NODES, HTML_TEXT } from "../../data/document";
import { Experiment } from "./Experiment";
import { useSim, useStageIndex } from "../../store/simulationStore";
import { frameOf } from "../../engine/simulationEngine";
import type { Stage } from "../../types/simulation";

const IO = ({ input, output }: { input: string; output: string }) => (
  <dl className="io">
    <div>
      <dt>Input</dt>
      <dd>{input}</dd>
    </div>
    <div>
      <dt>Output</dt>
      <dd>{output}</dd>
    </div>
  </dl>
);

/** Re-renders only when an operation changes state, not on every frame. */
function Operations({ stage }: { stage: Stage }) {
  const key = useSim((s) => {
    const f = frameOf(stage, s.t);
    return stage.ops.map((o) => (f.done(o.id) ? 2 : f.on(o.id) ? 1 : 0)).join("");
  });
  return (
    <ol className="ops">
      {stage.ops.map((o, i) => (
        <li key={o.id} data-state={["waiting", "running", "done"][+key[i]]}>
          <button
            onClick={() => useSim.getState().seek(stage.offset + o.end - 1)}
            title="Jump to the end of this operation"
          >
            <i aria-hidden />
            <span>{o.label}</span>
            <small>{["waiting", "running", "done"][+key[i]]}</small>
          </button>
        </li>
      ))}
    </ol>
  );
}

export function Inspector({ open, close }: { open: boolean; close: () => void }) {
  const index = useStageIndex();
  const selected = useSim((s) => s.selected);
  const node = useSim((s) => s.node);
  const showHtml = useSim((s) => s.showHtml);
  const stages = useSim((s) => s.stages);
  const tab = useSim((s) => s.tab);
  const stage = stages[index];
  const info = selected ? COMPONENTS[selected] : null;
  const domNode = node ? DOM_NODES.find((n) => n.id === node) : null;
  const state = info
    ? stage.activeComponents.includes(selected!)
      ? "Working in this step"
      : info.stages.some((id) => (stages.find((s) => s.id === id)?.index ?? 99) < index)
        ? "Finished its part"
        : "Idle"
    : "";
  const set = useSim.getState().set;

  return (
    <aside className={`inspector${open ? " open" : ""}`} aria-label="Inspector">
      <button className="drawer-btn close" onClick={close} aria-label="Close inspector">
        <X size={16} />
      </button>
      <div className="tabs" role="tablist">
        {(["step", "experiment"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => set({ tab: k })}>
            {k === "step" ? "Step" : "Experiment"}
          </button>
        ))}
      </div>
      {tab === "experiment" ? (
        <Experiment />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={showHtml ? "html" : selected ? selected + node : stage.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            {showHtml ? (
              <>
                <button className="back" onClick={() => set({ showHtml: false })}>
                  ← Back to step
                </button>
                <h2>Response body</h2>
                <pre tabIndex={0}>{HTML_TEXT}</pre>
              </>
            ) : info ? (
              <>
                <button className="back" onClick={() => set({ selected: null, node: null })}>
                  ← Back to step
                </button>
                <h2>{domNode ? domNode.tag : info.name}</h2>
                <p className="lead">{domNode ? domNode.note : info.role}</p>
                <p className="state" data-on={state.startsWith("Working")}>
                  {state}
                </p>
                <IO input={info.input} output={info.output} />
                <h3>Inside</h3>
                <ol className="inside">
                  {info.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <h3>Appears in</h3>
                <div className="jumps">
                  {info.stages
                    .map((id) => stages.find((x) => x.id === id))
                    .filter((s) => !!s)
                    .map((s) => {
                      return (
                        <button key={s!.id} onClick={() => useSim.getState().playStage(s!.index)}>
                          {s!.short}
                        </button>
                      );
                    })}
                </div>
              </>
            ) : (
              <>
                <p className="eyebrow mono">
                  Step {index + 1} of {stages.length}
                  {stage.phase === "build"
                    ? " · build time"
                    : stage.phase === "background"
                      ? " · background"
                      : ""}
                </p>
                <h2>{stage.title}</h2>
                <p className="lead">{stage.summary}</p>
                <IO input={stage.input} output={stage.output} />
                <h3>Operations</h3>
                <Operations stage={stage} />
                <h3>Timing</h3>
                <p className="timing mono">
                  {stage.phase === "build"
                    ? "Before any request"
                    : stage.id === "expire"
                      ? "60 s pass"
                      : stage.id === "final"
                        ? `0 → ${stage.clock[1]} ms overall`
                        : `${stage.clock[0]} → ${stage.clock[1]} ms since navigation`}
                  <small>illustrative</small>
                </p>
                <h3>Worth knowing</h3>
                <ul className="facts">
                  {stage.facts.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className="hint">Click any component on the canvas to open it up.</p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </aside>
  );
}
