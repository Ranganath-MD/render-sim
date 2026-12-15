import { create } from "zustand";

type Theme = "dark" | "light";
function initial(): Theme {
  const forced = document.documentElement.dataset.theme;
  if (forced === "light" || forced === "dark") return forced;
  try {
    const saved = localStorage.getItem("rsim-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage unavailable */
  }
  return "light";
}

export const useTheme = create<{ theme: Theme; flip: () => void }>((set, get) => ({
  theme: initial(),
  flip: () => {
    const theme = get().theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("rsim-theme", theme);
    } catch {
      /* ignore */
    }
    set({ theme });
  },
}));
