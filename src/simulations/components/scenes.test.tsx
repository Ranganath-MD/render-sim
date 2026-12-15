import { describe, expect, it } from "vite-plus/test";
import { SimulationCanvas } from "./SimulationCanvas";
import { STRATEGIES } from "../../data/renderingStrategies";
import { useSim } from "../../store/simulationStore";
import type { StrategyId } from "../../types/simulation";
import { act } from "react";
import { render } from "../../test/test-utils";

const STRATEGY_IDS: StrategyId[] = ["ssr", "csr", "ssg", "isr", "stream", "rsc", "hybrid"];

describe("simulation scene components", () => {
  it("renders every stage for every rendering strategy", () => {
    const { container } = render(<SimulationCanvas />);

    expect(STRATEGY_IDS).toEqual(STRATEGIES.map(({ id }) => id));

    for (const strategy of STRATEGY_IDS) {
      act(() => useSim.getState().setStrategy(strategy));
      for (const stage of useSim.getState().stages) {
        act(() => useSim.getState().seek(stage.offset));
        expect(container.querySelector(".caption b")?.textContent).toBe(stage.title);
        expect(
          container.querySelector(".scene-in")?.firstElementChild?.children.length,
        ).toBeGreaterThan(0);
      }
    }
  });
});
