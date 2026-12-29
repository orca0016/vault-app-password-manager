"use client";

import { Check, Copy, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { StrengthMeter } from "@/components/strength-meter";
import { copySecret } from "@/lib/clipboard";
import { DEFAULT_GENERATOR, generatePassword, type GeneratorOptions } from "@/lib/password";
import { cn, formatNumber } from "@/lib/utils";

const TOGGLES: { key: keyof Omit<GeneratorOptions, "length">; label: string }[] = [
  { key: "upper", label: "A-Z" },
  { key: "lower", label: "a-z" },
  { key: "digits", label: "0-9" },
  { key: "symbols", label: "!@#" },
  { key: "avoidAmbiguous", label: "بدون نویسه‌های مشابه (O/0 و l/1)" },
];

export function PasswordGeneratorPanel({ onUse }: { onUse?: (password: string) => void }) {
  const [options, setOptions] = useState<GeneratorOptions>(DEFAULT_GENERATOR);
  const [password, setPassword] = useState("");

  const regenerate = useCallback(() => setPassword(generatePassword(options)), [options]);
  useEffect(() => {
    regenerate();
  }, [regenerate]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="mono break-all text-lg leading-8" dir="ltr" data-testid="generated-password">
          {password}
        </p>
        <div className="mt-3">
          <StrengthMeter password={password} />
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" size="sm" onClick={regenerate} icon={<RefreshCw className="size-4" />}>
            ساخت مجدد
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void copySecret(password, "رمز")} icon={<Copy className="size-4" />}>
            کپی
          </Button>
          {onUse && (
            <Button size="sm" className="ms-auto" onClick={() => onUse(password)} icon={<Check className="size-4" />}>
              استفاده
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <label htmlFor="gen-length" className="font-medium">
            طول رمز
          </label>
          <span className="rounded-lg bg-muted px-2.5 py-1 text-sm font-semibold tabular-nums">{formatNumber(options.length)}</span>
        </div>
        <input
          id="gen-length"
          type="range"
          min={8}
          max={64}
          value={options.length}
          onChange={(e) => setOptions((o) => ({ ...o, length: Number(e.target.value) }))}
          className="h-11 w-full"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {TOGGLES.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={options[t.key]}
            onClick={() => setOptions((o) => ({ ...o, [t.key]: !o[t.key] }))}
            className={cn(
              "min-h-11 rounded-xl border px-4 text-sm transition",
              options[t.key]
                ? "border-accent bg-accent-soft font-medium text-accent"
                : "border-border bg-card text-muted-foreground"
            )}
          >
            <span className={t.label.length <= 4 ? "mono" : ""}>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
