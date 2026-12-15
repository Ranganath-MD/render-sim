import { useSim, useStageIndex } from "../../store/simulationStore";

const GROUPS = [
  ["infra", "Network and infrastructure"],
  ["server", "Server internals"],
  ["browser", "Browser and React internals"],
] as const;

export function Sidebar({ open, close }: Readonly<{ open: boolean; close: () => void }>) {
  const index = useStageIndex();
  const stages = useSim((s) => s.stages);
  return (
    <nav className={`sidebar${open ? " open" : ""}`} aria-label="Strategies and stages">
      {GROUPS.map(([world, name]) => {
        const list = stages.filter((s) => s.world === world);
        return list.length ? (
          <section key={world}>
            <h2>{name}</h2>
            <ul>
              {list.map((stage) => (
                <li key={stage.id}>
                  <button
                    aria-current={stage.index === index}
                    onClick={() => {
                      useSim.getState().playStage(stage.index);
                      close();
                    }}
                  >
                    <span className="mono num">{String(stage.index + 1).padStart(2, "0")}</span>
                    <span>{stage.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </nav>
  );
}
