import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, vi } from "vite-plus/test";
import { useSim } from "../store/simulationStore";
import { useTheme } from "../store/themeStore";

const roots: Root[] = [];

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

export function render(ui: ReactNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => root.render(ui));

  return {
    container,
    rerender: (next: ReactNode) => {
      act(() => root.render(next));
    },
  };
}

export function click(element: Element | null) {
  if (!element) throw new Error("Cannot click a missing element");
  act(() => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()));
  document.body.replaceChildren();
  document.documentElement.dataset.theme = "dark";
  localStorage.clear();
  useSim.getState().setStrategy("ssr");
  useSim.getState().set({
    t: 0,
    playing: false,
    stopAt: null,
    selected: null,
    node: null,
    view: "iso",
    tab: "step",
    cart: 0,
    ignored: 0,
    mismatch: false,
    showHtml: false,
    speed: 1,
  });
  useTheme.setState({ theme: "dark" });
  vi.restoreAllMocks();
});
