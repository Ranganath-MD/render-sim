import { describe, expect, it } from "vite-plus/test";
import App from "../App";
import { DEFAULTS } from "../engine/metrics";
import { useSim } from "../store/simulationStore";
import { click, render } from "../test/test-utils";

describe("application components", () => {
  it("renders the application shell and its primary regions", () => {
    const { container } = render(<App />);

    expect(container.querySelector("header h1")?.textContent).toBe("React rendering simulator");
    expect(container.querySelector('nav[aria-label="Strategies and stages"]')).not.toBeNull();
    expect(container.querySelector('main[aria-label="Simulation canvas"]')).not.toBeNull();
    expect(container.querySelector('aside[aria-label="Inspector"]')).not.toBeNull();
    expect(container.querySelector("footer.timeline")).not.toBeNull();
  });

  it("connects toolbar playback, strategy, speed, view, theme, and panel controls", () => {
    const { container } = render(<App />);

    const play = container.querySelector(".play");
    click(play);
    expect(useSim.getState().playing).toBe(true);
    click(play);
    expect(useSim.getState().playing).toBe(false);

    const speed = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === "2×",
    );
    click(speed ?? null);
    expect(useSim.getState().speed).toBe(2);

    const view = [...container.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("Flat"),
    );
    click(view ?? null);
    expect(useSim.getState().view).toBe("flat");

    const strategy = container.querySelector<HTMLSelectElement>("#strategy");
    if (!strategy) throw new Error("Rendering strategy selector was not rendered");
    strategy.value = "rsc";
    strategy.dispatchEvent(new Event("change", { bubbles: true }));
    expect(useSim.getState().strategy).toBe("rsc");

    click(container.querySelector('[aria-label="Stages panel"]'));
    expect(container.querySelector(".sidebar")?.classList.contains("open")).toBe(true);
    click(container.querySelector('[aria-label="Inspector panel"]'));
    expect(container.querySelector(".inspector")?.classList.contains("open")).toBe(true);
  });

  it("lets the sidebar start a stage and the timeline expose progress", () => {
    const { container } = render(<App />);
    click(container.querySelector('[aria-label="Stages panel"]'));
    const firstStage = container.querySelector("nav section button");
    click(firstStage);

    expect(useSim.getState().playing).toBe(true);
    expect(container.querySelector(".sidebar")?.classList.contains("open")).toBe(false);
    expect(container.querySelector('input[aria-label="Simulation progress"]')).not.toBeNull();
  });

  it("opens the experiment tab and resets changed parameters", () => {
    const { container } = render(<App />);
    click(container.querySelector('[aria-label="Inspector panel"]'));
    const experimentTab = [...container.querySelectorAll('[role="tab"]')].find(
      (tab) => tab.textContent === "Experiment",
    );
    click(experimentTab ?? null);

    expect(container.querySelector("#p-rtt")).not.toBeNull();
    useSim.getState().setParams({ rtt: 150 });
    expect(useSim.getState().params.rtt).toBe(150);
    click(container.querySelector("button.reset"));
    expect(useSim.getState().params).toEqual(DEFAULTS);
  });
});
