import { useEffect } from "react";
import { useSim } from "../store/simulationStore";

/** One animation-frame loop for the whole app, cancelled on unmount. */
export function usePlayback() {
  const playing = useSim((s) => s.playing);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      useSim.getState().tick(Math.min(64, now - last));
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
}

export function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest("input,select,textarea")) return;
      const s = useSim.getState();
      if (e.key === " " && !el.closest("button,[role=button]")) {
        e.preventDefault();
        s.toggle();
      } else if (e.key === "ArrowRight") s.next();
      else if (e.key === "ArrowLeft") s.prev();
      else if (e.key === "r") s.restart();
      else if (e.key === "Escape") s.set({ selected: null, node: null, showHtml: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export const useReducedMotionPref = () =>
  typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
