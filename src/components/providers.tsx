"use client";

import { useEffect, type ReactNode } from "react";
import { AuthGate } from "@/components/auth-gate";
import { Toaster } from "@/components/ui/toaster";
import { isNative } from "@/lib/native";
import { applyTheme, useSettings } from "@/lib/store/settings-store";
import { useVault } from "@/lib/store/vault-store";

/** Idle + background auto-lock. Checks run on a 1s heartbeat so timers throttled in the background can't skip a lock. */
function useAutoLock() {
  const status = useVault((s) => s.status);
  const lock = useVault((s) => s.lock);
  const autoLockSec = useSettings((s) => s.autoLockSec);

  useEffect(() => {
    if (status !== "unlocked") return;
    let last = Date.now();
    const bump = () => {
      last = Date.now();
    };
    const check = () => {
      if (Date.now() - last >= autoLockSec * 1000) lock();
    };
    const events = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { capture: true, passive: true }));
    const onVisibility = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const id = setInterval(check, 1000);

    let removeNative: (() => void) | undefined;
    if (isNative()) {
      void import("@capacitor/app").then(async ({ App }) => {
        const handle = await App.addListener("appStateChange", ({ isActive }) => {
          if (isActive) check();
        });
        removeNative = () => void handle.remove();
      });
    }

    return () => {
      events.forEach((e) => window.removeEventListener(e, bump, { capture: true }));
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(id);
      removeNative?.();
    };
  }, [status, autoLockSec, lock]);
}

export function Providers({ children }: { children: ReactNode }) {
  const loadSettings = useSettings((s) => s.load);
  const theme = useSettings((s) => s.theme);
  const init = useVault((s) => s.init);

  useEffect(() => {
    void loadSettings();
    void init();
  }, [loadSettings, init]);

  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  // Offline cache for the browser (PWA) build only
  useEffect(() => {
    if (isNative() || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useAutoLock();

  return (
    <>
      {children}
      <AuthGate />
      <Toaster />
    </>
  );
}
