import type { Bytes } from "@/lib/crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Decode(input: string): Bytes {
  const clean = input.replace(/[\s=-]/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32 secret");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/** Accepts either a raw base32 secret or an otpauth:// URI. */
export function extractTotpSecret(input: string): string {
  const trimmed = input.trim();
  if (trimmed.toLowerCase().startsWith("otpauth://")) {
    try {
      const secret = new URL(trimmed).searchParams.get("secret");
      return secret ?? "";
    } catch {
      return "";
    }
  }
  return trimmed.replace(/\s/g, "");
}

export function isValidTotpSecret(input: string): boolean {
  const secret = extractTotpSecret(input);
  if (secret.length < 8) return false;
  try {
    return base32Decode(secret).length >= 5;
  } catch {
    return false;
  }
}

export interface TotpOptions {
  digits?: number;
  period?: number;
}

/** RFC 6238 (HMAC-SHA1). */
export async function generateTotp(
  secretInput: string,
  nowMs: number = Date.now(),
  { digits = 6, period = 30 }: TotpOptions = {}
): Promise<string> {
  const keyBytes = base32Decode(extractTotpSecret(secretInput));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const counter = Math.floor(nowMs / 1000 / period);
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setUint32(0, Math.floor(counter / 0x100000000));
  view.setUint32(4, counter >>> 0);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buffer));
  const offset = sig[sig.length - 1] & 0x0f;
  const bin =
    ((sig[offset] & 0x7f) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
  return String(bin % 10 ** digits).padStart(digits, "0");
}

export function totpSecondsLeft(nowMs: number = Date.now(), period = 30): number {
  return period - (Math.floor(nowMs / 1000) % period);
}
