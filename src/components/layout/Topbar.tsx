import {
  Box,
  Moon,
  PanelLeft,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Sun,
} from "lucide-react";
import { useSim } from "../../store/simulationStore";
import { useTheme } from "../../store/themeStore";
import { STRATEGIES } from "../../data/renderingStrategies";

export function Topbar({ onPanel }: { onPanel: (p: "left" | "right") => void }) {
  const playing = useSim((s) => s.playing);
  const speed = useSim((s) => s.speed);
  const view = useSim((s) => s.view);
  const strategy = useSim((s) => s.strategy);
  const { theme, flip } = useTheme();
  const s = useSim.getState;
  return (
    <header className="topbar">
      <button className="drawer-btn" onClick={() => onPanel("left")} aria-label="Stages panel">
        <PanelLeft size={17} />
      </button>
      <h1>React rendering simulator</h1>
      <select
        aria-label="Rendering strategy"
        id="strategy"
        value={strategy}
        onChange={(e) => s().setStrategy(e.target.value as never)}
      >
        {STRATEGIES.map((x) => (
          <option key={x.id} value={x.id} disabled={!x.ready}>
            {x.name}
          </option>
        ))}
      </select>
      <div className="group" role="group" aria-label="Playback">
        <button onClick={() => s().restart()} aria-label="Restart" title="Restart (R)">
          <RotateCcw size={16} />
        </button>
        <button onClick={() => s().prev()} aria-label="Previous step" title="Previous step (←)">
          <SkipBack size={16} />
        </button>
        <button className="play" onClick={() => s().toggle()} title="Play or pause (Space)">
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing ? "Pause" : "Play"}
        </button>
        <button onClick={() => s().next()} aria-label="Next step" title="Next step (→)">
          <SkipForward size={16} />
        </button>
      </div>
      <div className="group" role="group" aria-label="Animation speed">
        {[0.5, 1, 2, 4].map((v) => (
          <button
            key={v}
            className="mono"
            aria-pressed={speed === v}
            onClick={() => s().set({ speed: v })}
          >
            {v}×
          </button>
        ))}
      </div>
      <div className="group" role="group" aria-label="View">
        <button aria-pressed={view === "iso"} onClick={() => s().set({ view: "iso" })}>
          <Box size={15} />
          Isometric
        </button>
        <button aria-pressed={view === "flat"} onClick={() => s().set({ view: "flat" })}>
          <Square size={15} />
          Flat
        </button>
      </div>
      <button
        className="theme"
        onClick={flip}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      >
        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      </button>
      <button className="drawer-btn" onClick={() => onPanel("right")} aria-label="Inspector panel">
        <PanelRight size={17} />
      </button>
    </header>
  );
}
