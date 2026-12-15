import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Topbar } from "./components/layout/Topbar";
import { Sidebar } from "./components/layout/Sidebar";
import { Inspector } from "./components/layout/Inspector";
import { Timeline } from "./components/layout/Timeline";
import { SimulationCanvas } from "./simulations/components/SimulationCanvas";
import { useKeyboard, usePlayback } from "./hooks/useSimulation";
import { useTheme } from "./store/themeStore";
import { useSim } from "./store/simulationStore";

export default function App() {
  usePlayback();
  useKeyboard();
  const theme = useTheme((s) => s.theme);
  const selected = useSim((s) => s.selected);
  const showHtml = useSim((s) => s.showHtml);
  const [panel, setPanel] = useState<"left" | "right" | null>(null);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  // On narrow screens, choosing a component reveals the inspector.
  useEffect(() => {
    if (selected || showHtml) setPanel("right");
  }, [selected, showHtml]);
  const toggle = (p: "left" | "right") => setPanel((c) => (c === p ? null : p));
  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <Topbar onPanel={toggle} />
        <Sidebar open={panel === "left"} close={() => setPanel(null)} />
        <SimulationCanvas />
        <Inspector open={panel === "right"} close={() => setPanel(null)} />
        <Timeline />
      </div>
    </MotionConfig>
  );
}
