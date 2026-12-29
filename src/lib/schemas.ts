import { z } from "zod";

export const credentialSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  email: z.string().optional(),
  username: z.string().optional(),
  password: z.string(),
  totp: z.string().optional(),
  notes: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const platformSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  icon: z.string(),
  color: z.string(),
  url: z.string().optional(),
  notes: z.string().optional(),
  favorite: z.boolean().optional(),
  credentials: z.array(credentialSchema),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const credentialDefaultsSchema = z.object({
  email: z.string(),
  username: z.string(),
  password: z.string(),
});

export const vaultDataSchema = z.object({
  platforms: z.array(platformSchema),
  credentialDefaults: credentialDefaultsSchema.optional(),
});

export const plainExportSchema = z.object({
  version: z.literal(1),
  exportedAt: z.number(),
  encrypted: z.literal(false),
  platforms: z.array(platformSchema),
  credentialDefaults: credentialDefaultsSchema.optional(),
});

export const encryptedExportSchema = z.object({
  version: z.literal(1),
  exportedAt: z.number(),
  encrypted: z.literal(true),
  kdf: z.literal("PBKDF2-SHA256"),
  iterations: z.number().int().positive(),
  salt: z.string(),
  iv: z.string(),
  data: z.string(),
});

export const vaultMetaSchema = z.object({
  version: z.literal(1),
  salt: z.string(),
  iterations: z.number().int().positive(),
  iv: z.string(),
  encryptedVault: z.string(),
});

export const settingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).catch("system"),
  autoLockSec: z.number().catch(60),
  biometricEnabled: z.boolean().catch(false),
});

export type CredentialDefaults = z.infer<typeof credentialDefaultsSchema>;
export type Credential = z.infer<typeof credentialSchema>;
export type Platform = z.infer<typeof platformSchema>;
export type VaultMeta = z.infer<typeof vaultMetaSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type ThemeMode = Settings["theme"];
export type PlainExport = z.infer<typeof plainExportSchema>;
export type EncryptedExport = z.infer<typeof encryptedExportSchema>;

/* ---------- form schemas ---------- */

export const masterPasswordSchema = z
  .object({
    password: z.string().min(8, "رمز اصلی باید حداقل ۸ نویسه باشد"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "تکرار رمز یکسان نیست", path: ["confirm"] });

export const platformFormSchema = z.object({
  name: z.string().trim().min(1, "نام پلتفرم را وارد کنید").max(60, "حداکثر ۶۰ نویسه"),
  icon: z.string(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "رنگ نامعتبر است"),
  url: z.string().trim(),
  notes: z.string(),
});

export const credentialFormSchema = z.object({
  label: z.string().trim().min(1, "یک عنوان برای این حساب بنویسید").max(60),
  email: z.string().trim(),
  username: z.string().trim(),
  password: z.string().min(1, "رمز عبور را وارد کنید"),
  totp: z.string().trim(),
  notes: z.string(),
});

export type PlatformFormValues = z.infer<typeof platformFormSchema>;
export type CredentialFormValues = z.infer<typeof credentialFormSchema>;
