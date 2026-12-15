import { STRATEGIES } from '../../data/renderingStrategies'
import { useSim, useStageIndex } from '../../store/simulationStore'

const GROUPS = [['infra', 'Network and infrastructure'], ['server', 'Server internals'], ['browser', 'Browser and React internals']] as const

export function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  const index = useStageIndex()
  const stages = useSim((s) => s.stages)
  const strategy = useSim((s) => s.strategy)
  return <nav className={`sidebar${open ? ' open' : ''}`} aria-label="Strategies and stages">
    <h2>Rendering strategies</h2>
    <ul>
      {STRATEGIES.map((s) => <li key={s.id}>
        <button aria-current={s.id === strategy} onClick={() => useSim.getState().setStrategy(s.id as never)}><span>{s.name}</span></button>
      </li>)}
    </ul>
    {GROUPS.map(([world, name]) => {
      const list = stages.filter((s) => s.world === world)
      return list.length ? <section key={world}>
        <h2>{name}</h2>
        <ul>
          {list.map((stage) => <li key={stage.id}>
            <button aria-current={stage.index === index} onClick={() => { useSim.getState().playStage(stage.index); close() }}>
              <span className="mono num">{String(stage.index + 1).padStart(2, '0')}</span><span>{stage.title}</span>
            </button>
          </li>)}
        </ul>
      </section> : null
    })}
  </nav>
}
