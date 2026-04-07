/**
 * Global app store (Zustand) -- eliminates prop drilling.
 *
 * Three slices:
 *   keys:   API key management + persistence
 *   ui:     dark mode, settings panel, theme
 *   stats:  visual count, turn count (for settings panel)
 */

import { create } from "zustand";

// Migrate old "se_" keys to "velo_" (one-time)
for (const key of ["gemini", "openrouter", "dark"]) {
  const old = localStorage.getItem(`se_${key}`);
  if (old && !localStorage.getItem(`velo_${key}`)) {
    localStorage.setItem(`velo_${key}`, old);
    localStorage.removeItem(`se_${key}`);
  }
}

interface AppState {
  // ── Keys ──
  geminiKey: string;
  openrouterKey: string;
  keysReady: boolean;
  setKeys: (gemini: string, openrouter: string) => void;
  clearKeys: () => void;

  // ── UI ──
  dark: boolean;
  toggleDark: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  businessTheme: string | null; // "hotel" | "saas" | "restaurant" | null
  setBusinessTheme: (theme: string | null) => void;

  // ── Stats ──
  visualCount: number;
  turnCount: number;
  incrementVisuals: () => void;
  incrementTurns: () => void;
  resetStats: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Keys: load from localStorage on init
  geminiKey: localStorage.getItem("velo_gemini") || "",
  openrouterKey: localStorage.getItem("velo_openrouter") || "",
  keysReady: !!localStorage.getItem("velo_gemini"),

  setKeys: (gemini, openrouter) => {
    localStorage.setItem("velo_gemini", gemini);
    localStorage.setItem("velo_openrouter", openrouter);
    set({ geminiKey: gemini, openrouterKey: openrouter, keysReady: true });
  },

  clearKeys: () => {
    localStorage.removeItem("velo_gemini");
    localStorage.removeItem("velo_openrouter");
    set({ geminiKey: "", openrouterKey: "", keysReady: false });
  },

  // UI
  dark: localStorage.getItem("velo_dark") === "1",
  toggleDark: () => set((s) => {
    const next = !s.dark;
    localStorage.setItem("velo_dark", next ? "1" : "0");
    if (next) document.documentElement.setAttribute("data-mode", "dark");
    else document.documentElement.removeAttribute("data-mode");
    return { dark: next };
  }),

  settingsOpen: false,
  setSettingsOpen: (open) => set({ settingsOpen: open }),

  businessTheme: null,
  setBusinessTheme: (theme) => {
    if (theme) document.documentElement.setAttribute("data-theme", theme);
    else document.documentElement.removeAttribute("data-theme");
    set({ businessTheme: theme });
  },

  // Stats
  visualCount: 0,
  turnCount: 0,
  incrementVisuals: () => set((s) => ({ visualCount: s.visualCount + 1 })),
  incrementTurns: () => set((s) => ({ turnCount: s.turnCount + 1 })),
  resetStats: () => set({ visualCount: 0, turnCount: 0 }),
}));

// Init dark mode on load
if (localStorage.getItem("velo_dark") === "1") {
  document.documentElement.setAttribute("data-mode", "dark");
}
