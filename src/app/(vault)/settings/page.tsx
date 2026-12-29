"use client";

import {
  Clock, Download, Fingerprint, KeyRound, Lock, Monitor, Moon, Sun, Trash2, Upload, WifiOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ChangePasswordSheet, ExportSheet, ImportSheet } from "@/components/backup-sheets";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { getBiometricStatus, type BiometricStatus } from "@/lib/biometric";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import type { CredentialDefaults, ThemeMode } from "@/lib/schemas";
import { requireAuth } from "@/lib/store/auth-prompt";
import { useSettings } from "@/lib/store/settings-store";
import { toast } from "@/lib/store/toast-store";
import { useVault } from "@/lib/store/vault-store";
import { cn } from "@/lib/utils";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-xs font-semibold text-muted-foreground">{title}</h2>
      <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-card">{children}</div>
    </section>
  );
}

function Row({ icon, title, subtitle, onClick, trailing, danger }: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  onClick?: () => void;
  trailing?: ReactNode;
  danger?: boolean;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn("flex min-h-16 w-full items-center gap-3 px-4 py-3 text-start", onClick && "transition hover:bg-muted/60 active:bg-muted", danger && "text-danger")}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted", danger ? "text-danger" : "text-foreground")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{title}</span>
        {subtitle && <span className="block text-xs leading-5 text-muted-foreground">{subtitle}</span>}
      </span>
      {trailing}
    </Tag>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200", on ? "bg-accent" : "bg-border")}
    >
      <span
        className={cn("absolute top-1 size-6 rounded-full bg-white shadow transition-all duration-200", on ? "start-7" : "start-1")}
      />
    </button>
  );
}

const EMPTY_DEFAULTS: CredentialDefaults = { email: "", username: "", password: "" };

function CredentialDefaultsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const defaults = useVault((s) => s.credentialDefaults);
  const save = useVault((s) => s.setCredentialDefaults);
  const [values, setValues] = useState<CredentialDefaults>(EMPTY_DEFAULTS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setValues(open ? defaults ?? EMPTY_DEFAULTS : EMPTY_DEFAULTS);
  }, [open, defaults]);

  const submit = async () => {
    setBusy(true);
    try {
      const next = { ...values, email: values.email.trim(), username: values.username.trim() };
      await save(next.email || next.username || next.password ? next : null);
      toast.success("پیش‌فرض‌ها ذخیره شدند");
      onClose();
    } catch {
      toast.error("ذخیره پیش‌فرض‌ها ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="پیش‌فرض شناسه‌ها"
      description="این مقادیر برای شناسه‌های جدید استفاده و در گاوصندوق رمزنگاری می‌شوند."
      footer={<Button size="lg" className="w-full" loading={busy} onClick={() => void submit()}>ذخیره پیش‌فرض‌ها</Button>}>
      <div className="space-y-4">
        <Field label="ایمیل پیش‌فرض">
          <Input type="email" className="ltr text-left" value={values.email} autoComplete="off"
            onChange={(e) => setValues({ ...values, email: e.target.value })} />
        </Field>
        <Field label="نام کاربری پیش‌فرض">
          <Input className="ltr text-left" value={values.username} autoComplete="off"
            onChange={(e) => setValues({ ...values, username: e.target.value })} />
        </Field>
        <Field label="رمز عبور پیش‌فرض">
          <PasswordInput value={values.password} autoComplete="new-password"
            onChange={(e) => setValues({ ...values, password: e.target.value })} />
        </Field>
        <Button variant="ghost" onClick={() => setValues(EMPTY_DEFAULTS)}>پاک کردن مقادیر</Button>
      </div>
    </Sheet>
  );
}

const THEMES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "روشن", icon: Sun },
  { id: "dark", label: "تاریک", icon: Moon },
  { id: "system", label: "سیستم", icon: Monitor },
];

const LOCK_OPTIONS = [
  { sec: 30, label: "۳۰ ثانیه" },
  { sec: 60, label: "۱ دقیقه" },
  { sec: 120, label: "۲ دقیقه" },
  { sec: 300, label: "۵ دقیقه" },
];

export default function SettingsPage() {
  const router = useRouter();
  const { theme, autoLockSec, biometricEnabled, update } = useSettings();
  const { lock, wipe, enableBiometric, disableBiometric } = useVault();
  const [bio, setBio] = useState<BiometricStatus>({ available: false, label: "" });
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [defaultsOpen, setDefaultsOpen] = useState(false);

  useEffect(() => {
    void getBiometricStatus().then(setBio);
  }, []);

  return (
    <div className="space-y-6 px-5 pt-[calc(var(--safe-top)+2rem)]">
      <h1 className="text-2xl font-bold tracking-tight">تنظیمات</h1>

      <Section title="ظاهر">
        <div className="grid grid-cols-3 gap-1.5 p-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={theme === t.id}
              onClick={() => void update({ theme: t.id })}
              className={cn(
                "flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl text-sm transition",
                theme === t.id ? "bg-accent-soft font-medium text-accent" : "text-muted-foreground hover:bg-muted"
              )}
            >
              <t.icon className="size-5" />
              {t.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="شناسه‌ها">
        <Row icon={<KeyRound className="size-5" />} title="پیش‌فرض شناسه‌ها"
          subtitle="ایمیل، نام کاربری و رمز عبور برای شناسه‌های جدید"
          onClick={async () => {
            if (await requireAuth("ویرایش پیش‌فرض شناسه‌ها")) setDefaultsOpen(true);
          }} />
      </Section>

      <Section title="امنیت">
        <Row
          icon={<Fingerprint className="size-5" />}
          title={bio.available ? `ورود با ${bio.label}` : "ورود بیومتریک"}
          subtitle={bio.available ? "رمز اصلی در Keystore / Keychain دستگاه نگه‌داری می‌شود" : "فقط در اپ موبایل و روی دستگاه دارای حسگر فعال می‌شود"}
          trailing={
            <Switch
              label="ورود بیومتریک"
              on={biometricEnabled && bio.available}
              onChange={async (v) => {
                if (!bio.available) return toast.info("بیومتریک روی این دستگاه در دسترس نیست");
                if (v) {
                  if (await enableBiometric()) toast.success("ورود بیومتریک فعال شد");
                } else {
                  await disableBiometric();
                }
              }}
            />
          }
        />
        <div className="space-y-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-muted">
              <Clock className="size-5" />
            </span>
            <div>
              <p className="text-[15px] font-medium">قفل خودکار</p>
              <p className="text-xs text-muted-foreground">بعد از بی‌کاری یا رفتن به پس‌زمینه</p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {LOCK_OPTIONS.map((o) => (
              <button
                key={o.sec}
                type="button"
                aria-pressed={autoLockSec === o.sec}
                onClick={() => void update({ autoLockSec: o.sec })}
                className={cn(
                  "min-h-11 rounded-xl text-xs transition",
                  autoLockSec === o.sec ? "bg-accent text-accent-foreground font-medium" : "bg-muted text-muted-foreground"
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <Row icon={<KeyRound className="size-5" />} title="تغییر رمز اصلی" onClick={() => setPassOpen(true)} />
        <Row
          icon={<Lock className="size-5" />}
          title="قفل کردن همین حالا"
          onClick={() => {
            lock();
            router.replace("/");
          }}
        />
      </Section>

      <Section title="پشتیبان‌گیری">
        <Row icon={<Download className="size-5" />} title="خروجی JSON" subtitle="رمزنگاری‌شده (پیشنهادی) یا متن ساده" onClick={() => setExportOpen(true)} />
        <Row icon={<Upload className="size-5" />} title="ورود از فایل JSON" subtitle="بازیابی یا ادغام با اطلاعات فعلی" onClick={() => setImportOpen(true)} />
      </Section>

      <Section title="منطقه خطر">
        <Row
          icon={<Trash2 className="size-5" />}
          title="پاک کردن کل گاوصندوق"
          subtitle="همه‌چیز و رمز اصلی برای همیشه حذف می‌شود"
          danger
          onClick={() => setWipeOpen(true)}
        />
      </Section>

      <div className="flex items-start gap-3 rounded-3xl bg-accent-soft p-4 text-sm leading-7 text-accent">
        <WifiOff className="mt-1 size-5 shrink-0" />
        <p>
          VaultApp هیچ اتصال شبکه‌ای، آنالیتیکس یا ردیابی ندارد. داده‌ها با AES-256-GCM رمزنگاری و فقط روی همین دستگاه
          نگه‌داری می‌شوند. کلیپ‌بورد پس از ۳۰ ثانیه خودکار پاک می‌شود.
        </p>
      </div>

      <CredentialDefaultsSheet open={defaultsOpen} onClose={() => setDefaultsOpen(false)} />
      <ExportSheet open={exportOpen} onClose={() => setExportOpen(false)} />
      <ImportSheet open={importOpen} onClose={() => setImportOpen(false)} />
      <ChangePasswordSheet open={passOpen} onClose={() => setPassOpen(false)} />
      <ConfirmSheet
        open={wipeOpen}
        title="پاک کردن کل گاوصندوق؟"
        message="این کار برگشت‌پذیر نیست. بهتر است قبلاً یک فایل پشتیبان بگیرید."
        confirmLabel="پاک کردن همه‌چیز"
        onClose={() => setWipeOpen(false)}
        onConfirm={async () => {
          if (await requireAuth("پاک کردن کل گاوصندوق")) {
            await wipe();
            router.replace("/");
          }
        }}
      />
    </div>
  );
}
