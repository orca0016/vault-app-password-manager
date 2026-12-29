import { beforeAll, describe, expect, it } from "vitest";

// Minimal localStorage so @capacitor/preferences' web implementation works under Node.
const mem = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() {
      return mem.size;
    },
  },
  configurable: true,
});

Object.defineProperty(globalThis, "window", { value: globalThis, configurable: true });

const PLATFORM = { name: "GitHub", icon: "🐙", color: "#24292e", url: "github.com", notes: "" };
const CRED = { label: "اصلی", email: "me@example.com", username: "me", password: "S3cure!Pass-xyz", totp: "", notes: "" };

describe("vault store", () => {
  let useVault: typeof import("./vault-store").useVault;

  beforeAll(async () => {
    ({ useVault } = await import("./vault-store"));
  });

  it("creates, encrypts at rest, locks, rejects bad password and unlocks again", async () => {
    await useVault.getState().init();
    expect(useVault.getState().status).toBe("uninitialized");

    await useVault.getState().setup("master-password-1");
    expect(useVault.getState().status).toBe("unlocked");

    const p = await useVault.getState().savePlatform(PLATFORM);
    expect(p.url).toBe("https://github.com");
    await useVault.getState().saveCredential(p.id, CRED);

    // nothing readable at rest
    const raw = Array.from(mem.values()).join("\n");
    expect(raw).not.toContain("S3cure!Pass-xyz");
    expect(raw).not.toContain("GitHub");
    expect(raw).not.toContain("master-password-1");

    useVault.getState().lock();
    expect(useVault.getState().status).toBe("locked");
    expect(useVault.getState().platforms).toHaveLength(0);

    expect(await useVault.getState().unlock("wrong-password")).toBe(false);
    expect(useVault.getState().failedAttempts).toBe(1);
    expect(await useVault.getState().unlock("master-password-1")).toBe(true);
    expect(useVault.getState().platforms[0].credentials[0].password).toBe("S3cure!Pass-xyz");
  });

  it("changes the master password and re-encrypts", async () => {
    expect(await useVault.getState().changeMasterPassword("nope", "new-password-22")).toBe(false);
    expect(await useVault.getState().changeMasterPassword("master-password-1", "new-password-22")).toBe(true);
    useVault.getState().lock();
    expect(await useVault.getState().unlock("master-password-1")).toBe(false);
    expect(await useVault.getState().unlock("new-password-22")).toBe(true);
    expect(useVault.getState().platforms).toHaveLength(1);
  });

  it("merges imports and deletes", async () => {
    const [existing] = useVault.getState().platforms;
    const res = await useVault.getState().importPlatforms(
      [existing, { ...existing, id: "other", name: "Other", credentials: [] }],
      "merge"
    );
    expect(res).toEqual({ added: 1, updated: 0 });
    await useVault.getState().deleteCredential(existing.id, existing.credentials[0].id);
    await useVault.getState().deletePlatform("other");
    expect(useVault.getState().platforms).toHaveLength(1);
    expect(useVault.getState().platforms[0].credentials).toHaveLength(0);
  });
  it("keeps credential defaults encrypted and restores them after locking", async () => {
    await useVault.getState().wipe();
    await useVault.getState().setup("default-test-password");
    const defaults = { email: "private@example.com", username: "private-user", password: "Private-Secret-123!" };
    await useVault.getState().setCredentialDefaults(defaults);
    const stored = Array.from(mem.values()).join("\n");
    expect(stored).not.toContain(defaults.password);
    expect(stored).not.toContain(defaults.email);

    useVault.getState().lock();
    expect(useVault.getState().credentialDefaults).toBeNull();
    useVault.setState({ status: "loading" });
    await useVault.getState().init();
    expect(await useVault.getState().unlock("default-test-password")).toBe(true);
    expect(useVault.getState().credentialDefaults).toEqual(defaults);
    await useVault.getState().wipe();
  });
});
