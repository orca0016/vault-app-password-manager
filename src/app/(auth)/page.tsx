"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Fingerprint, Lock, ShieldCheck, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Logo } from "@/components/logo";
import { StrengthMeter } from "@/components/strength-meter";
import { Button } from "@/components/ui/button";
import { Field, PasswordInput } from "@/components/ui/input";
import { getBiometricStatus } from "@/lib/biometric";
import { masterPasswordSchema } from "@/lib/schemas";
import { CRYPTO_UNAVAILABLE_MESSAGE } from "@/lib/crypto";
import { useSettings } from "@/lib/store/settings-store";
import { useVault } from "@/lib/store/vault-store";

type SetupValues = { password: string; confirm: string };

function SetupForm() {
  const setup = useVault((s) => s.setup);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SetupValues>({ resolver: zodResolver(masterPasswordSchema), defaultValues: { password: "", confirm: "" } });
  const password = watch("password");

  return (
    <form onSubmit={handleSubmit(async (v) => {
      try {
        await setup(v.password);
      } catch (error) {
        setError("root", { message: error instanceof Error && error.message === CRYPTO_UNAVAILABLE_MESSAGE
          ? CRYPTO_UNAVAILABLE_MESSAGE : "ساخت گاوصندوق ناموفق بود. دوباره تلاش کنید." });
      }
    })} className="space-y-4">
      <Field label="رمز اصلی" error={errors.password?.message}>
        <PasswordInput {...register("password")} className="h-14 text-base"
          invalid={!!errors.password} autoComplete="new-password" autoFocus />
      </Field>
      <StrengthMeter password={password} />
      <Field label="تکرار رمز اصلی" error={errors.confirm?.message}>
        <PasswordInput {...register("confirm")} className="h-14 text-base"
          invalid={!!errors.confirm} autoComplete="new-password" />
      </Field>
      <p className="flex gap-2 rounded-2xl bg-warning/10 px-4 py-3 text-[13px] leading-6 text-warning">
        <TriangleAlert className="mt-1 size-4 shrink-0" />
        این رمز هیچ‌جا ذخیره نمی‌شود و قابل بازیابی نیست. اگر فراموشش کنید، اطلاعات از دست می‌رود.
      </p>
      {errors.root?.message && <p role="alert" className="text-sm text-danger">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting} icon={<ShieldCheck className="size-5" />}>
        ساخت گاوصندوق
      </Button>
    </form>
  );
}

function UnlockForm() {
  const unlock = useVault((s) => s.unlock);
  const unlockBio = useVault((s) => s.unlockWithBiometric);
  const lockedUntil = useVault((s) => s.lockedUntil);
  const failed = useVault((s) => s.failedAttempts);
  const bioEnabled = useSettings((s) => s.biometricEnabled);
  const loaded = useSettings((s) => s.loaded);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [bioAvailable, setBioAvailable] = useState(false);
  const autoTried = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const tryBio = async () => {
    setBusy(true);
    await unlockBio();
    setBusy(false);
  };

  useEffect(() => {
    if (!loaded || !bioEnabled) return;
    void getBiometricStatus().then((s) => setBioAvailable(s.available));
  }, [loaded, bioEnabled]);

  useEffect(() => {
    if (bioAvailable && !autoTried.current) {
      autoTried.current = true;
      void tryBio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bioAvailable]);

  const waitSec = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  const submit = async () => {
    if (!password || waitSec > 0) return;
    setBusy(true);
    setError(null);
    try {
      const ok = await unlock(password);
      if (!ok) {
        setWrong((n) => n + 1);
        setPassword("");
      }
    } catch (error) {
      setError(error instanceof Error && error.message === CRYPTO_UNAVAILABLE_MESSAGE
        ? CRYPTO_UNAVAILABLE_MESSAGE : "باز کردن گاوصندوق ناموفق بود. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="space-y-4"
    >
      <motion.div
        key={wrong}
        animate={wrong ? { x: [0, -12, 12, -9, 9, -4, 4, 0] } : undefined}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="رمز اصلی"
          aria-label="رمز اصلی" autoComplete="current-password" className="h-14 text-base" invalid={wrong > 0 && !password} autoFocus />
      </motion.div>
      {error && <p role="alert" className="text-center text-sm text-danger">{error}</p>}
      {!error && wrong > 0 && failed > 0 && (
        <p role="alert" className="text-center text-sm text-danger">
          {waitSec > 0 ? `تلاش‌های ناموفق زیاد؛ ${waitSec.toLocaleString("fa-IR")} ثانیه صبر کنید` : "رمز اصلی نادرست است"}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!password || waitSec > 0} icon={<Lock className="size-5" />}>
        باز کردن قفل
      </Button>
      {bioEnabled && bioAvailable && (
        <Button variant="outline" size="lg" className="w-full" onClick={() => void tryBio()} icon={<Fingerprint className="size-5" />}>
          ورود با اثر انگشت / چهره
        </Button>
      )}
    </form>
  );
}

export default function LockPage() {
  const router = useRouter();
  const status = useVault((s) => s.status);

  useEffect(() => {
    if (status === "unlocked") router.replace("/vault");
  }, [status, router]);

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center overflow-hidden px-6 pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-accent/20 blur-3xl" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="relative space-y-8 py-10"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
            <Logo size={84} />
          </motion.div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">VaultApp</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {status === "uninitialized" ? "یک رمز اصلی بسازید تا گاوصندوق شما ساخته شود" : "گاوصندوق شخصی، آفلاین و رمزنگاری‌شده"}
            </p>
          </div>
        </div>

        {status === "loading" && (
          <div className="flex justify-center py-8" aria-busy>
            <span className="size-7 animate-spin rounded-full border-2 border-border border-t-accent" />
          </div>
        )}
        {status === "uninitialized" && <SetupForm />}
        {(status === "locked" || status === "unlocked") && <UnlockForm />}

        <p className="text-center text-xs text-muted-foreground">
          AES-256-GCM · PBKDF2 · بدون اینترنت و بدون ردیابی
        </p>
      </motion.div>
    </main>
  );
}
