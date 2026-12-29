"use client";

import { FileUp, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { PBKDF2_ITERATIONS, decryptWithPassword, encryptWithPassword } from "@/lib/crypto";
import { saveTextFile } from "@/lib/files";
import {
  encryptedExportSchema,
  plainExportSchema,
  type CredentialDefaults,
  type EncryptedExport,
  type Platform,
  type PlainExport,
} from "@/lib/schemas";
import { requireAuth } from "@/lib/store/auth-prompt";
import { toast } from "@/lib/store/toast-store";
import { useVault, type ImportMode } from "@/lib/store/vault-store";
import { cn, formatNumber } from "@/lib/utils";

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ------------------------------ export ------------------------------ */

export function ExportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const platforms = useVault((s) => s.platforms);
  const credentialDefaults = useVault((s) => s.credentialDefaults);
  const [mode, setMode] = useState<"encrypted" | "plain">("encrypted");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setMode("encrypted");
      setPassword("");
      setConfirm("");
      setError("");
    }
  }, [open]);

  const run = async () => {
    setError("");
    if (mode === "encrypted") {
      if (password.length < 8) return setError("رمز فایل باید حداقل ۸ نویسه باشد");
      if (password !== confirm) return setError("تکرار رمز یکسان نیست");
    } else if (!(await requireAuth("خروجی بدون رمزنگاری"))) {
      return;
    }
    setBusy(true);
    try {
      const plain: PlainExport = { version: 1, exportedAt: Date.now(), encrypted: false, platforms, credentialDefaults: credentialDefaults ?? undefined };
      let output: PlainExport | EncryptedExport = plain;
      if (mode === "encrypted") {
        const env = await encryptWithPassword(password, JSON.stringify(plain));
        output = {
          version: 1,
          exportedAt: plain.exportedAt,
          encrypted: true,
          kdf: "PBKDF2-SHA256",
          iterations: env.iterations,
          salt: env.salt,
          iv: env.iv,
          data: env.data,
        };
      }
      const name = `vaultapp-${mode === "encrypted" ? "encrypted" : "plain"}-${stamp()}.json`;
      await saveTextFile(name, JSON.stringify(output, null, 2));
      toast.success("فایل پشتیبان آماده شد");
      onClose();
    } catch {
      toast.error("ساخت فایل ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="خروجی گرفتن"
      description={`${formatNumber(platforms.length)} پلتفرم در فایل JSON ذخیره می‌شود.`}
      footer={
        <Button size="lg" className="w-full" loading={busy} variant={mode === "plain" ? "danger" : "primary"} onClick={() => void run()}>
          {mode === "plain" ? "خروجی بدون رمزنگاری" : "خروجی رمزنگاری‌شده"}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["encrypted", "رمزنگاری‌شده", ShieldCheck],
              ["plain", "متن ساده", ShieldAlert],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={cn(
                "flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border text-sm transition",
                mode === id ? "border-accent bg-accent-soft font-medium text-accent" : "border-border bg-card text-muted-foreground"
              )}
            >
              <Icon className="size-5" />
              {label}
            </button>
          ))}
        </div>

        {mode === "encrypted" ? (
          <>
            <Field label="رمز فایل پشتیبان" hint="برای بازکردن فایل لازم است. می‌توانید همان رمز اصلی را بگذارید.">
              <Input type="password" className="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </Field>
            <Field label="تکرار رمز">
              <Input type="password" className="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </Field>
          </>
        ) : (
          <p className="flex gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-[13px] leading-6 text-danger">
            <TriangleAlert className="mt-1 size-4 shrink-0" />
            در این حالت همهٔ رمزها، از جمله پیش‌فرض‌ها، به‌صورت خوانا در فایل ذخیره می‌شوند. هر کسی به فایل دسترسی پیدا کند همه‌چیز را می‌بیند.
            فایل را فقط در جای امن نگه دارید و بعد از استفاده پاک کنید.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

/* ------------------------------ import ------------------------------ */

type Step = "pick" | "password" | "confirm";

export function ImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const importPlatforms = useVault((s) => s.importPlatforms);
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("pick");
  const [encrypted, setEncrypted] = useState<EncryptedExport | null>(null);
  const [incoming, setIncoming] = useState<Platform[]>([]);
  const [incomingDefaults, setIncomingDefaults] = useState<CredentialDefaults | undefined>();
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<ImportMode>("merge");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStep("pick");
      setEncrypted(null);
      setIncoming([]);
      setIncomingDefaults(undefined);
      setPassword("");
      setMode("merge");
      setError("");
    }
  }, [open]);

  const onFile = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const json: unknown = JSON.parse(await file.text());
      const enc = encryptedExportSchema.safeParse(json);
      if (enc.success) {
        setEncrypted(enc.data);
        setStep("password");
        return;
      }
      const plain = plainExportSchema.safeParse(json);
      if (!plain.success) throw new Error("invalid");
      setIncoming(plain.data.platforms);
      setIncomingDefaults(plain.data.credentialDefaults);
      setStep("confirm");
    } catch {
      setError("فایل نامعتبر است یا ساختار آن شناخته نشد");
    }
  };

  const decrypt = async () => {
    if (!encrypted) return;
    setBusy(true);
    setError("");
    try {
      const text = await decryptWithPassword(password, {
        salt: encrypted.salt,
        iv: encrypted.iv,
        data: encrypted.data,
        iterations: encrypted.iterations || PBKDF2_ITERATIONS,
      });
      const plain = plainExportSchema.parse(JSON.parse(text));
      setIncoming(plain.platforms);
      setIncomingDefaults(plain.credentialDefaults);
      setStep("confirm");
    } catch {
      setError("رمز نادرست است یا فایل آسیب دیده");
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    if (mode === "replace" && !(await requireAuth("جایگزینی کل اطلاعات"))) return;
    setBusy(true);
    const res = await importPlatforms(incoming, mode, incomingDefaults);
    setBusy(false);
    toast.success(`${formatNumber(res.added)} مورد اضافه و ${formatNumber(res.updated)} مورد به‌روز شد`);
    onClose();
  };

  const credCount = incoming.reduce((n, p) => n + p.credentials.length, 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="ورود اطلاعات"
      description="فایل JSON که از همین برنامه گرفته‌اید را انتخاب کنید."
      footer={
        step === "password" ? (
          <Button size="lg" className="w-full" loading={busy} disabled={!password} onClick={() => void decrypt()}>
            بازکردن فایل
          </Button>
        ) : step === "confirm" ? (
          <Button size="lg" className="w-full" loading={busy} onClick={() => void apply()}>
            ورود اطلاعات
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {step === "pick" && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-border text-sm text-muted-foreground transition hover:bg-muted"
          >
            <FileUp className="size-7" />
            انتخاب فایل پشتیبان
          </button>
        )}
        {step === "password" && (
          <Field label="رمز فایل پشتیبان">
            <Input
              type="password"
              className="ltr"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void decrypt()}
            />
          </Field>
        )}
        {step === "confirm" && (
          <>
            <p className="rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent">
              {formatNumber(incoming.length)} پلتفرم و {formatNumber(credCount)} اعتبارنامه پیدا شد.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["merge", "ادغام", "موارد جدید اضافه می‌شود"],
                  ["replace", "جایگزینی", "همه‌چیز پاک و عوض می‌شود"],
                ] as const
              ).map(([id, label, desc]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mode === id}
                  onClick={() => setMode(id)}
                  className={cn(
                    "min-h-16 rounded-2xl border p-3 text-start text-sm transition",
                    mode === id ? "border-accent bg-accent-soft" : "border-border bg-card"
                  )}
                >
                  <span className="block font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{desc}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

/* ------------------------- change master password ------------------------- */

export function ChangePasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const change = useVault((s) => s.changeMasterPassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrent("");
      setNext("");
      setConfirm("");
      setError("");
    }
  }, [open]);

  const run = async () => {
    setError("");
    if (next.length < 8) return setError("رمز جدید باید حداقل ۸ نویسه باشد");
    if (next !== confirm) return setError("تکرار رمز جدید یکسان نیست");
    setBusy(true);
    const ok = await change(current, next);
    setBusy(false);
    if (!ok) return setError("رمز فعلی نادرست است");
    toast.success("رمز اصلی تغییر کرد");
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="تغییر رمز اصلی"
      footer={
        <Button size="lg" className="w-full" loading={busy} onClick={() => void run()}>
          تغییر رمز
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="رمز فعلی">
          <Input type="password" className="ltr" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="off" />
        </Field>
        <Field label="رمز جدید">
          <Input type="password" className="ltr" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
        </Field>
        <Field label="تکرار رمز جدید">
          <Input type="password" className="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}
