import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  return n.toLocaleString("fa-IR");
}

/** Picks white or near-black text for a given hex background. */
export function readableText(hex: string): "#ffffff" | "#111114" {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? "#111114" : "#ffffff";
}

export function hostOf(url?: string): string {
  if (!url) return "";
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const PALETTE = [
  "#4f46e5", "#7c3aed", "#db2777", "#e11d48", "#ea580c", "#d97706",
  "#16a34a", "#0d9488", "#0284c7", "#2563eb", "#475569", "#24292e",
] as const;
