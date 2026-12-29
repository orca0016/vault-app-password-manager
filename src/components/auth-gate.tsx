"use client";

import { Fingerprint, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { biometricPrompt } from "@/lib/biometric";
import { useAuthPrompt } from "@/lib/store/auth-prompt";
import { useSettings } from "@/lib/store/settings-store";
import { useVault } from "@/lib/store/vault-store";

/** Master-password fallback dialog for sensitive actions. */
export function AuthGate() {
  const { open, reason, close } = useAuthPrompt();
  const bio = useSettings((s) => s.biometricEnabled);
  const verify = useVault((s) => s.verifyPassword);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword("");
      setError(false);
    }
  }, [open]);

  const submit = async () => {
    setBusy(true);
    const ok = await verify(password);
    setBusy(false);
    if (ok) close(true);
    else setError(true);
  };

  return (
    <Sheet
      open={open}
      onClose={() => close(false)}
      title="تأیید هویت"
      description={reason}
      footer={
        <Button size="lg" className="w-full" loading={busy} disabled={!password} onClick={() => void submit()}>
          تأیید
        </Button>
      }
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Input
          type="password"
          autoFocus
          value={password}
          invalid={error}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(false);
          }}
          placeholder="رمز اصلی"
          className="ltr"
          autoComplete="off"
          aria-label="رمز اصلی"
        />
        {error && (
          <p role="alert" className="flex items-center gap-1.5 text-sm text-danger">
            <ShieldAlert className="size-4" /> رمز اصلی نادرست است
          </p>
        )}
        {bio && (
          <Button
            variant="outline"
            className="w-full"
            icon={<Fingerprint className="size-5" />}
            onClick={async () => {
              if (await biometricPrompt(reason)) close(true);
            }}
          >
            تلاش مجدد با بیومتریک
          </Button>
        )}
      </form>
    </Sheet>
  );
}
