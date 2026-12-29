"use client";

import { motion } from "framer-motion";
import { HeartPulse, KeyRound, Settings, Vault } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/vault", label: "گاوصندوق", icon: Vault },
  { href: "/generator", label: "مولد رمز", icon: KeyRound },
  { href: "/health", label: "سلامت", icon: HeartPulse },
  { href: "/settings", label: "تنظیمات", icon: Settings },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="ناوبری اصلی"
      className="fixed inset-x-0 bottom-0 pb-[var(--safe-bottom)] z-40 border-t border-border bg-background/85 backdrop-blur-xl"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4 px-2 py-1.5">
        {TABS.map((t) => {
          const active = pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] transition-colors",
                  active ? "font-semibold text-accent" : "text-muted-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-x-3 inset-y-1 rounded-2xl bg-accent-soft"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <t.icon className="relative size-[22px]" />
                <span className="relative">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
