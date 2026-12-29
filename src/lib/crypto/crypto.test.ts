import { describe, expect, it } from "vitest";
import {
  decryptString,
  decryptWithPassword,
  deriveMaster,
  encryptString,
  encryptWithPassword,
  fromBase64,
  importEncryptionKey,
  newSalt,
  toBase64,
} from "./index";
import { generateTotp } from "../totp";
import { DEFAULT_GENERATOR, estimateStrength, generatePassword } from "../password";

describe("crypto", () => {
  it("round-trips base64", () => {
    const bytes = Uint8Array.from({ length: 70_000 }, (_, i) => (i * 7) % 256);
    expect(Array.from(fromBase64(toBase64(bytes)))).toEqual(Array.from(bytes));
  });

  it("encrypts and decrypts with a derived key", async () => {
    const master = await deriveMaster("correct horse battery", newSalt(), 1000);
    const key = await importEncryptionKey(master);
    const sealed = await encryptString(key, '{"secret":"سلام"}');
    expect(sealed.data).not.toContain("secret");
    expect(await decryptString(key, sealed)).toBe('{"secret":"سلام"}');
  });

  it("uses a fresh IV for every encryption", async () => {
    const key = await importEncryptionKey(await deriveMaster("pw-12345678", newSalt(), 1000));
    const a = await encryptString(key, "same");
    const b = await encryptString(key, "same");
    expect(a.iv).not.toBe(b.iv);
    expect(a.data).not.toBe(b.data);
  });

  it("rejects a wrong password", async () => {
    const env = await encryptWithPassword("right-password", "payload");
    await expect(decryptWithPassword("wrong-password", env)).rejects.toThrow();
    expect(await decryptWithPassword("right-password", env)).toBe("payload");
  });

  it("detects tampering", async () => {
    const key = await importEncryptionKey(await deriveMaster("pw-12345678", newSalt(), 1000));
    const sealed = await encryptString(key, "hello");
    const bytes = fromBase64(sealed.data);
    bytes[0] ^= 1;
    await expect(decryptString(key, { iv: sealed.iv, data: toBase64(bytes) })).rejects.toThrow();
  });
});

describe("totp", () => {
  it("matches the RFC 6238 SHA-1 test vector", async () => {
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    expect(await generateTotp(secret, 59_000, { digits: 8 })).toBe("94287082");
    expect(await generateTotp(secret, 1_111_111_109_000, { digits: 8 })).toBe("07081804");
  });
});

describe("password tools", () => {
  it("generates passwords honoring options", () => {
    const pw = generatePassword({ ...DEFAULT_GENERATOR, length: 32, symbols: false });
    expect(pw).toHaveLength(32);
    expect(pw).toMatch(/[A-Z]/);
    expect(pw).toMatch(/[a-z]/);
    expect(pw).toMatch(/[2-9]/);
    expect(pw).not.toMatch(/[^A-Za-z0-9]/);
  });

  it("scores strength sensibly", () => {
    expect(estimateStrength("password").score).toBe(0);
    expect(estimateStrength("aaaaaaaa").score).toBeLessThan(2);
    expect(estimateStrength(generatePassword(DEFAULT_GENERATOR)).score).toBe(4);
  });
});
