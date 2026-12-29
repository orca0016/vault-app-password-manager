import { isNative } from "@/lib/native";

export interface BiometricStatus {
  available: boolean;
  /** Human readable type in Persian. */
  label: string;
}

const NONE: BiometricStatus = { available: false, label: "" };

export async function getBiometricStatus(): Promise<BiometricStatus> {
  if (!isNative()) return NONE;
  try {
    const { BiometricAuth, BiometryType } = await import("@aparajita/capacitor-biometric-auth");
    const info = await BiometricAuth.checkBiometry();
    if (!info.isAvailable) return NONE;
    const types = info.biometryTypes?.length ? info.biometryTypes : [info.biometryType];
    const hasFace = types.includes(BiometryType.faceAuthentication) || types.includes(BiometryType.faceId);
    const hasFinger = types.includes(BiometryType.fingerprintAuthentication) || types.includes(BiometryType.touchId);
    const label = hasFace && hasFinger ? "اثر انگشت / چهره" : hasFace ? "تشخیص چهره" : "اثر انگشت";
    return { available: true, label };
  } catch {
    return NONE;
  }
}

/** Resolves true only if the OS confirmed the user's identity. Never throws. */
export async function biometricPrompt(reason: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { BiometricAuth } = await import("@aparajita/capacitor-biometric-auth");
    await BiometricAuth.authenticate({
      reason,
      cancelTitle: "انصراف",
      allowDeviceCredential: false,
      iosFallbackTitle: "",
      androidTitle: "VaultApp",
      androidSubtitle: reason,
      androidConfirmationRequired: false,
    });
    return true;
  } catch {
    return false;
  }
}
