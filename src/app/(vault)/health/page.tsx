"use client";

import { motion } from "framer-motion";
import { CalendarClock, Copy, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { PlatformIcon } from "@/components/platform-icon";
import { estimateStrength } from "@/lib/password";
import type { Platform } from "@/lib/schemas";
import { useVault } from "@/lib/store/vault-store";
import { cn, formatNumber } from "@/lib/utils";

interface Finding {
  platform: Platform;
  credentialLabel: string;
  detail?: string;
}

const OLD_MS = 1000 * 60 * 60 * 24 * 180;

function analyze(platforms: Platform[]) {
  const weak: Finding[] = [];
  const reused: Finding[] = [];
  const old: Finding[] = [];
  const groups = new Map<string, Finding[]>();
  let total = 0;
  const now = Date.now();

  for (const platform of platforms) {
    for (const c of platform.credentials) {
      total++;
      if (estimateStrength(c.password).score < 2) weak.push({ platform, credentialLabel: c.label });
      if (now - c.updatedAt > OLD_MS) {
        old.push({ platform, credentialLabel: c.label, detail: `${formatNumber(Math.floor((now - c.updatedAt) / 86_400_000))} روز پیش` });
      }
      const list = groups.get(c.password) ?? [];
      list.push({ platform, credentialLabel: c.label });
      groups.set(c.password, list);
    }
  }
  groups.forEach((list) => {
    if (list.length > 1) reused.push(...list);
  });

  const penalty = total ? ((weak.length * 1.0 + reused.length * 0.8 + old.length * 0.3) / total) * 60 : 0;
  const score = total === 0 ? 100 : Math.max(0, Math.round(100 - penalty));
  return { weak, reused, old, total, score };
}

function Section({ title, icon, items, tone }: { title: string; icon: React.ReactNode; items: Finding[]; tone: string }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className={cn("flex items-center gap-2 text-sm font-semibold", tone)}>
        {icon}
        {title} ({formatNumber(items.length)})
      </h2>
      <ul className="space-y-2">
        {items.map((f, i) => (
          <li key={`${f.platform.id}-${f.credentialLabel}-${i}`}>
            <Link
              href={`/vault/platform?id=${f.platform.id}`}
              className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card px-3 transition active:scale-[0.99]"
            >
              <PlatformIcon icon={f.platform.icon} name={f.platform.name} size={36} className="border border-border" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{f.platform.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{f.credentialLabel}</span>
              </span>
              {f.detail && <span className="text-xs text-muted-foreground">{f.detail}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function HealthPage() {
  const platforms = useVault((s) => s.platforms);
  const report = useMemo(() => analyze(platforms), [platforms]);
  const good = report.weak.length + report.reused.length === 0;
  const color = report.score >= 80 ? "var(--success)" : report.score >= 50 ? "var(--warning)" : "var(--danger)";
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="px-5 pt-[calc(var(--safe-top)+2rem)]">
      <h1 className="text-2xl font-bold tracking-tight">سلامت رمزها</h1>
      <p className="mb-6 mt-1 text-[13px] text-muted-foreground">بررسی کاملاً آفلاین روی همین دستگاه انجام می‌شود.</p>

      <div className="mb-8 flex items-center gap-6 rounded-3xl border border-border bg-card p-5 shadow-card">
        <div className="relative size-32 shrink-0">
          <svg viewBox="0 0 128 128" className="-rotate-90">
            <circle cx="64" cy="64" r={R} fill="none" stroke="var(--muted)" strokeWidth="11" />
            <motion.circle
              cx="64"
              cy="64"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C }}
              animate={{ strokeDashoffset: C * (1 - report.score / 100) }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tabular-nums">{formatNumber(report.score)}</span>
            <span className="text-[11px] text-muted-foreground">از ۱۰۰</span>
          </div>
        </div>
        <div className="space-y-1 text-sm">
          <p className="font-semibold">{report.total === 0 ? "هنوز حسابی ثبت نشده" : good ? "عالی! مشکل جدی پیدا نشد" : "چند مورد نیاز به توجه دارد"}</p>
          <p className="text-muted-foreground">ضعیف: {formatNumber(report.weak.length)}</p>
          <p className="text-muted-foreground">تکراری: {formatNumber(report.reused.length)}</p>
          <p className="text-muted-foreground">قدیمی: {formatNumber(report.old.length)}</p>
        </div>
      </div>

      <div className="space-y-6">
        {report.total > 0 && report.weak.length + report.reused.length + report.old.length === 0 && (
          <p className="flex items-center justify-center gap-2 rounded-2xl bg-success/10 py-4 text-sm text-success">
            <ShieldCheck className="size-5" /> همه‌چیز مرتب است
          </p>
        )}
        <Section title="رمزهای ضعیف" icon={<ShieldAlert className="size-4" />} items={report.weak} tone="text-danger" />
        <Section title="رمزهای تکراری" icon={<Copy className="size-4" />} items={report.reused} tone="text-warning" />
        <Section title="بیش از ۶ ماه بدون تغییر" icon={<CalendarClock className="size-4" />} items={report.old} tone="text-muted-foreground" />
      </div>
    </div>
  );
}
