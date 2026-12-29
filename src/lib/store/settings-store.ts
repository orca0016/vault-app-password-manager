import { create } from "zustand";
import { KEYS, readJson, writeJson } from "@/lib/storage";
import { settingsSchema, type Settings, type ThemeMode } from "@/lib/schemas";

const DEFAULTS: Settings = { theme: "system", autoLockSec: 60, biometricEnabled: false };

interface SettingsState extends Settings {
  loaded: boolean;
  load: () => Promise<void>;
  update: (patch: Partial<Settings>) => Promise<void>;
}

export function applyTheme(theme: ThemeMode): void {
  if (typeof document === "undefined") return;
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0b0b10" : "#f6f6f8");
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...DEFAULTS,
  loaded: false,
  load: async () => {
    const raw = await readJson(KEYS.settings);
    const parsed = settingsSchema.safeParse(raw ?? DEFAULTS);
    const settings = parsed.success ? parsed.data : DEFAULTS;
    set({ ...settings, loaded: true });
    applyTheme(settings.theme);
  },
  update: async (patch) => {
    const { theme, autoLockSec, biometricEnabled } = { ...get(), ...patch };
    const next: Settings = { theme, autoLockSec, biometricEnabled };
    set(next);
    if (patch.theme) {
      applyTheme(next.theme);
      try {
        localStorage.setItem("vault-theme", next.theme); // read by the inline no-flash script
      } catch {
        /* storage disabled */
      }
    }
    await writeJson(KEYS.settings, next);
  },
}));
