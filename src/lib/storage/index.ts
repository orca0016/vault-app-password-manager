import { Preferences } from "@capacitor/preferences";
import { isNative } from "@/lib/native";

/**
 * Persistence layer.
 *  - Preferences: encrypted vault blob + non-sensitive settings (localStorage on web, SharedPreferences / UserDefaults on native)
 *  - SecureStorage: Android Keystore / iOS Keychain, used only for the biometric-unlock key (native only)
 */

export const KEYS = {
  meta: "vault.meta",
  settings: "vault.settings",
  bioKey: "vault.bio.master",
} as const;

export async function readJson(key: string): Promise<unknown> {
  const { value } = await Preferences.get({ key });
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  await Preferences.set({ key, value: JSON.stringify(value) });
}

export async function removeKey(key: string): Promise<void> {
  await Preferences.remove({ key });
}

/* ---------------- secure (keystore / keychain) ---------------- */

let secureReady: Promise<typeof import("@aparajita/capacitor-secure-storage")["SecureStorage"]> | null = null;

function secureStorage() {
  if (!secureReady) {
    secureReady = import("@aparajita/capacitor-secure-storage").then(async (mod) => {
      await mod.SecureStorage.setKeyPrefix("vaultapp_");
      await mod.SecureStorage.setSynchronize(false); // never sync to iCloud Keychain
      await mod.SecureStorage.setDefaultKeychainAccess(mod.KeychainAccess.whenUnlockedThisDeviceOnly);
      return mod.SecureStorage;
    });
  }
  return secureReady;
}

export async function secureSet(key: string, value: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const store = await secureStorage();
    await store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export async function secureGet(key: string): Promise<string | null> {
  if (!isNative()) return null;
  try {
    const store = await secureStorage();
    return await store.getItem(key);
  } catch {
    return null;
  }
}

export async function secureRemove(key: string): Promise<void> {
  if (!isNative()) return;
  try {
    const store = await secureStorage();
    await store.removeItem(key);
  } catch {
    /* nothing stored */
  }
}
