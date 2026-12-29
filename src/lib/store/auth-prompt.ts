import { create } from "zustand";
import { biometricPrompt } from "@/lib/biometric";
import { useSettings } from "@/lib/store/settings-store";

interface PromptState {
  open: boolean;
  reason: string;
  resolve: ((ok: boolean) => void) | null;
  close: (ok: boolean) => void;
}

export const useAuthPrompt = create<PromptState>((set, get) => ({
  open: false,
  reason: "",
  resolve: null,
  close: (ok) => {
    get().resolve?.(ok);
    set({ open: false, resolve: null });
  },
}));

/**
 * Sensitive-action gate: biometric first (if enabled), otherwise the master password dialog.
 * Resolves true only when the user proved who they are.
 */
export async function requireAuth(reason: string): Promise<boolean> {
  if (useSettings.getState().biometricEnabled) {
    const ok = await biometricPrompt(reason);
    if (ok) return true;
  }
  return new Promise<boolean>((resolve) => {
    useAuthPrompt.setState({ open: true, reason, resolve });
  });
}
