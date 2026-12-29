import { Capacitor } from "@capacitor/core";

export function isNative(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

export function platformName(): string {
  return Capacitor.getPlatform();
}
