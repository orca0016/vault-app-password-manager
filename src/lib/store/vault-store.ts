import { create } from "zustand";
import {
  PBKDF2_ITERATIONS,
  CRYPTO_UNAVAILABLE_MESSAGE,
  isCryptoAvailable,
  bytesEqual,
  decryptString,
  deriveMaster,
  encryptString,
  fromBase64,
  importEncryptionKey,
  newSalt,
  toBase64,
  type Bytes,
} from "@/lib/crypto";
import { biometricPrompt } from "@/lib/biometric";
import { clearClipboardNow } from "@/lib/clipboard";
import { KEYS, readJson, removeKey, secureGet, secureRemove, secureSet, writeJson } from "@/lib/storage";
import {
  vaultDataSchema,
  vaultMetaSchema,
  type Credential,
  type CredentialDefaults,
  type CredentialFormValues,
  type Platform,
  type PlatformFormValues,
  type VaultMeta,
} from "@/lib/schemas";
import { useSettings } from "@/lib/store/settings-store";

export type VaultStatus = "loading" | "uninitialized" | "locked" | "unlocked";
export type ImportMode = "merge" | "replace";

interface Session {
  master: Bytes;
  key: CryptoKey;
}

/** Key material lives only in this closure while the vault is unlocked. */
let session: Session | null = null;
let meta: VaultMeta | null = null;
let saveQueue: Promise<void> = Promise.resolve();

const uid = (): string => crypto.randomUUID();

function optional(value: string): string | undefined {
  const v = value.trim();
  return v ? v : undefined;
}

async function openVault(master: Bytes, m: VaultMeta): Promise<{ platforms: Platform[]; credentialDefaults?: CredentialDefaults }> {
  const key = await importEncryptionKey(master);
  const json = await decryptString(key, { iv: m.iv, data: m.encryptedVault });
  const parsed = vaultDataSchema.parse(JSON.parse(json));
  session = { master, key };
  return parsed;
}

function persist(platforms: Platform[], credentialDefaults: CredentialDefaults | null): Promise<void> {
  const run = async () => {
    if (!session || !meta) return;
    const sealed = await encryptString(session.key, JSON.stringify({ platforms, credentialDefaults: credentialDefaults ?? undefined }));
    meta = { ...meta, iv: sealed.iv, encryptedVault: sealed.data };
    await writeJson(KEYS.meta, meta);
  };
  saveQueue = saveQueue.then(run, run);
  return saveQueue;
}

export function normalizeUrl(input: string): string | undefined {
  const v = input.trim();
  if (!v) return undefined;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`;
}

interface VaultState {
  status: VaultStatus;
  platforms: Platform[];
  credentialDefaults: CredentialDefaults | null;
  failedAttempts: number;
  lockedUntil: number;

  init: () => Promise<void>;
  setup: (password: string) => Promise<void>;
  unlock: (password: string) => Promise<boolean>;
  unlockWithBiometric: () => Promise<boolean>;
  lock: () => void;
  verifyPassword: (password: string) => Promise<boolean>;
  changeMasterPassword: (current: string, next: string) => Promise<boolean>;

  savePlatform: (values: PlatformFormValues, id?: string) => Promise<Platform>;
  deletePlatform: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  saveCredential: (platformId: string, values: CredentialFormValues, credentialId?: string) => Promise<void>;
  deleteCredential: (platformId: string, credentialId: string) => Promise<void>;
  setCredentialDefaults: (value: CredentialDefaults | null) => Promise<void>;
  importPlatforms: (incoming: Platform[], mode: ImportMode, defaults?: CredentialDefaults) => Promise<{ added: number; updated: number }>;

  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  wipe: () => Promise<void>;
}

export const useVault = create<VaultState>((set, get) => {
  const commit = async (platforms: Platform[]) => {
    set({ platforms });
    await persist(platforms, get().credentialDefaults);
  };

  const registerFailure = () => {
    const failedAttempts = get().failedAttempts + 1;
    // 5 free tries, then 5s, 10s, 20s ... up to 5 min
    const delay = failedAttempts >= 5 ? Math.min(300, 5 * 2 ** (failedAttempts - 5)) * 1000 : 0;
    set({ failedAttempts, lockedUntil: delay ? Date.now() + delay : 0 });
  };

  const finishUnlock = (data: { platforms: Platform[]; credentialDefaults?: CredentialDefaults }) => {
    set({ status: "unlocked", platforms: data.platforms, credentialDefaults: data.credentialDefaults ?? null, failedAttempts: 0, lockedUntil: 0 });
  };

  return {
    status: "loading",
    platforms: [],
    credentialDefaults: null,
    failedAttempts: 0,
    lockedUntil: 0,

    init: async () => {
      const raw = await readJson(KEYS.meta);
      // Ignore a second initialization that finishes after the vault was opened.
      if (get().status !== "loading") return;
      const parsed = vaultMetaSchema.safeParse(raw);
      if (parsed.success) {
        meta = parsed.data;
        set({ status: get().status === "unlocked" ? "unlocked" : "locked" });
      } else {
        meta = null;
        set({ status: "uninitialized" });
      }
    },

    setup: async (password) => {
      const salt = newSalt();
      const master = await deriveMaster(password, salt);
      const key = await importEncryptionKey(master);
      const sealed = await encryptString(key, JSON.stringify({ platforms: [] }));
      meta = {
        version: 1,
        salt: toBase64(salt),
        iterations: PBKDF2_ITERATIONS,
        iv: sealed.iv,
        encryptedVault: sealed.data,
      };
      session = { master, key };
      await writeJson(KEYS.meta, meta);
      finishUnlock({ platforms: [] });
    },

    unlock: async (password) => {
      if (!meta || Date.now() < get().lockedUntil) return false;
      // An unavailable browser API is not a failed password attempt.
      if (!isCryptoAvailable()) throw new Error(CRYPTO_UNAVAILABLE_MESSAGE);
      try {
        const master = await deriveMaster(password, fromBase64(meta.salt), meta.iterations);
        finishUnlock(await openVault(master, meta));
        return true;
      } catch (error) {
        // Only an authentication-tag failure represents an incorrect password.
        if (error instanceof DOMException && error.name === "OperationError") {
          registerFailure();
          return false;
        }
        throw error;
      }
    },

    unlockWithBiometric: async () => {
      if (!meta || !useSettings.getState().biometricEnabled) return false;
      const ok = await biometricPrompt("برای باز کردن گاوصندوق هویت خود را تأیید کنید");
      if (!ok) return false;
      const stored = await secureGet(KEYS.bioKey);
      if (!stored) {
        await useSettings.getState().update({ biometricEnabled: false });
        return false;
      }
      try {
        finishUnlock(await openVault(fromBase64(stored), meta));
        return true;
      } catch {
        // key no longer matches (e.g. master password was changed elsewhere)
        await secureRemove(KEYS.bioKey);
        await useSettings.getState().update({ biometricEnabled: false });
        return false;
      }
    },

    lock: () => {
      if (get().status !== "unlocked") return;
      if (session) session.master.fill(0);
      session = null;
      void clearClipboardNow();
      set({ status: "locked", platforms: [], credentialDefaults: null });
    },

    verifyPassword: async (password) => {
      if (!meta || !session) return false;
      const candidate = await deriveMaster(password, fromBase64(meta.salt), meta.iterations);
      return bytesEqual(candidate, session.master);
    },

    changeMasterPassword: async (current, next) => {
      if (!(await get().verifyPassword(current)) || !meta) return false;
      const salt = newSalt();
      const master = await deriveMaster(next, salt);
      const key = await importEncryptionKey(master);
      session?.master.fill(0);
      session = { master, key };
      meta = { ...meta, salt: toBase64(salt), iterations: PBKDF2_ITERATIONS };
      await persist(get().platforms, get().credentialDefaults);
      if (useSettings.getState().biometricEnabled) await secureSet(KEYS.bioKey, toBase64(master));
      return true;
    },

    savePlatform: async (values, id) => {
      const now = Date.now();
      const existing = id ? get().platforms.find((p) => p.id === id) : undefined;
      const platform: Platform = {
        id: existing?.id ?? uid(),
        name: values.name.trim(),
        icon: values.icon,
        color: values.color,
        url: normalizeUrl(values.url),
        notes: optional(values.notes),
        favorite: existing?.favorite,
        credentials: existing?.credentials ?? [],
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      const platforms = existing
        ? get().platforms.map((p) => (p.id === platform.id ? platform : p))
        : [platform, ...get().platforms];
      await commit(platforms);
      return platform;
    },

    deletePlatform: async (id) => {
      await commit(get().platforms.filter((p) => p.id !== id));
    },

    toggleFavorite: async (id) => {
      await commit(
        get().platforms.map((p) => (p.id === id ? { ...p, favorite: !p.favorite, updatedAt: Date.now() } : p))
      );
    },

    saveCredential: async (platformId, values, credentialId) => {
      const now = Date.now();
      await commit(
        get().platforms.map((p) => {
          if (p.id !== platformId) return p;
          const existing = credentialId ? p.credentials.find((c) => c.id === credentialId) : undefined;
          const credential: Credential = {
            id: existing?.id ?? uid(),
            label: values.label.trim(),
            email: optional(values.email),
            username: optional(values.username),
            password: values.password,
            totp: optional(values.totp),
            notes: optional(values.notes),
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
          };
          const credentials = existing
            ? p.credentials.map((c) => (c.id === credential.id ? credential : c))
            : [...p.credentials, credential];
          return { ...p, credentials, updatedAt: now };
        })
      );
    },

    deleteCredential: async (platformId, credentialId) => {
      await commit(
        get().platforms.map((p) =>
          p.id === platformId
            ? { ...p, credentials: p.credentials.filter((c) => c.id !== credentialId), updatedAt: Date.now() }
            : p
        )
      );
    },

    setCredentialDefaults: async (value) => {
      if (!session || get().status !== "unlocked") throw new Error("Vault is locked");
      set({ credentialDefaults: value });
      await persist(get().platforms, value);
    },

    importPlatforms: async (incoming, mode, defaults) => {
      // Older backups have no defaults. Keep the current values when merging.
      if (defaults && (mode === "replace" || !get().credentialDefaults)) set({ credentialDefaults: defaults });
      if (mode === "replace") {
        await commit(incoming);
        return { added: incoming.length, updated: 0 };
      }
      const byId = new Map(get().platforms.map((p) => [p.id, p]));
      let added = 0;
      let updated = 0;
      for (const p of incoming) {
        const current = byId.get(p.id);
        if (!current) {
          byId.set(p.id, p);
          added++;
        } else if (p.updatedAt > current.updatedAt) {
          byId.set(p.id, p);
          updated++;
        }
      }
      await commit(Array.from(byId.values()));
      return { added, updated };
    },

    enableBiometric: async () => {
      if (!session) return false;
      const ok = await biometricPrompt("فعال‌سازی ورود بیومتریک");
      if (!ok) return false;
      const stored = await secureSet(KEYS.bioKey, toBase64(session.master));
      if (!stored) return false;
      await useSettings.getState().update({ biometricEnabled: true });
      return true;
    },

    disableBiometric: async () => {
      await secureRemove(KEYS.bioKey);
      await useSettings.getState().update({ biometricEnabled: false });
    },

    wipe: async () => {
      await removeKey(KEYS.meta);
      await secureRemove(KEYS.bioKey);
      await useSettings.getState().update({ biometricEnabled: false });
      if (session) session.master.fill(0);
      session = null;
      meta = null;
      void clearClipboardNow();
      set({ status: "uninitialized", platforms: [], credentialDefaults: null, failedAttempts: 0, lockedUntil: 0 });
    },
  };
});

/* ---------- derived helpers ---------- */

export function sortPlatforms(platforms: Platform[]): Platform[] {
  return [...platforms].sort(
    (a, b) => Number(!!b.favorite) - Number(!!a.favorite) || a.name.localeCompare(b.name, "fa")
  );
}
