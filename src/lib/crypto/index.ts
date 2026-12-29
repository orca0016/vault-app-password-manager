/**
 * Crypto primitives for VaultApp (Web Crypto API only, zero dependencies).
 *
 *   master password --PBKDF2-SHA256 (100k, random salt)--> 32-byte master secret
 *   master secret   --HKDF-SHA256("vaultapp/enc/v1")-----> AES-GCM-256 key (non-extractable)
 *
 * The master password itself is never stored. Wrong passwords are detected through the
 * AES-GCM authentication tag, so there is no separate "password hash" an attacker could use as an oracle.
 */

export type Bytes = Uint8Array<ArrayBuffer>;

export const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const CRYPTO_UNAVAILABLE_MESSAGE = "رمزنگاری مرورگر در دسترس نیست. برنامه را با HTTPS یا روی localhost باز کنید.";

export function isCryptoAvailable(): boolean {
  return typeof globalThis.crypto?.subtle !== "undefined";
}

export function randomBytes(length: number): Bytes {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function fromBase64(value: string): Bytes {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function newSalt(): Bytes {
  return randomBytes(SALT_BYTES);
}

/** Slow, memory-light KDF step: password -> 32-byte master secret. */
export async function deriveMaster(
  password: string,
  salt: Bytes,
  iterations: number = PBKDF2_ITERATIONS
): Promise<Bytes> {
  if (!isCryptoAvailable()) throw new Error(CRYPTO_UNAVAILABLE_MESSAGE);
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    256
  );
  return new Uint8Array(bits);
}

/** Fast step: master secret -> AES-GCM key. */
export async function importEncryptionKey(master: Bytes): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", master, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: encoder.encode("vaultapp/enc/v1") },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export interface Sealed {
  iv: string;
  data: string;
}

export async function encryptString(key: CryptoKey, plaintext: string): Promise<Sealed> {
  const iv = randomBytes(IV_BYTES);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(plaintext));
  return { iv: toBase64(iv), data: toBase64(new Uint8Array(cipher)) };
}

export async function decryptString(key: CryptoKey, sealed: Sealed): Promise<string> {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(sealed.iv) },
    key,
    fromBase64(sealed.data)
  );
  return decoder.decode(plain);
}

export interface PasswordEnvelope extends Sealed {
  salt: string;
  iterations: number;
}

/** Self-contained password-based encryption (used for encrypted exports). */
export async function encryptWithPassword(password: string, plaintext: string): Promise<PasswordEnvelope> {
  const salt = newSalt();
  const master = await deriveMaster(password, salt);
  const key = await importEncryptionKey(master);
  const sealed = await encryptString(key, plaintext);
  return { ...sealed, salt: toBase64(salt), iterations: PBKDF2_ITERATIONS };
}

export async function decryptWithPassword(password: string, envelope: PasswordEnvelope): Promise<string> {
  const master = await deriveMaster(password, fromBase64(envelope.salt), envelope.iterations);
  const key = await importEncryptionKey(master);
  return decryptString(key, envelope);
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
