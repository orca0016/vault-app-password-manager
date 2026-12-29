"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Lock, Plus, Search, ShieldPlus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { PlatformCard } from "@/components/platform-card";
import { PlatformFormSheet } from "@/components/platform-form";
import { Button } from "@/components/ui/button";
import type { Platform } from "@/lib/schemas";
import { requireAuth } from "@/lib/store/auth-prompt";
import { toast } from "@/lib/store/toast-store";
import { sortPlatforms, useVault } from "@/lib/store/vault-store";
import { formatNumber } from "@/lib/utils";

function matches(p: Platform, q: string): boolean {
  if (p.name.toLowerCase().includes(q) || p.url?.toLowerCase().includes(q)) return true;
  return p.credentials.some(
    (c) =>
      c.label.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.username?.toLowerCase().includes(q)
  );
}

export default function VaultPage() {
  const platforms = useVault((s) => s.platforms);
  const lock = useVault((s) => s.lock);
  const toggleFavorite = useVault((s) => s.toggleFavorite);
  const deletePlatform = useVault((s) => s.deletePlatform);

  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Platform | undefined>();
  const [deleting, setDeleting] = useState<Platform | null>(null);

  const q = query.trim().toLowerCase();
  const sorted = useMemo(() => sortPlatforms(platforms), [platforms]);
  const visible = useMemo(() => (q ? sorted.filter((p) => matches(p, q)) : sorted), [sorted, q]);

  const openNew = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  return (
    <div>
      <header className="sticky top-0 pt-[var(--safe-top)] z-30 bg-background/85 backdrop-blur-xl">
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">گاوصندوق</h1>
            <p className="text-[13px] text-muted-foreground">
              {platforms.length ? `${formatNumber(platforms.length)} پلتفرم` : "هنوز چیزی ذخیره نشده"}
            </p>
          </div>
          <button
            type="button"
            onClick={lock}
            aria-label="قفل کردن"
            className="flex size-12 items-center justify-center rounded-2xl border border-border bg-card text-foreground shadow-sm transition active:scale-90"
          >
            <Lock className="size-5" />
          </button>
        </div>
        <div className="px-5 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو در پلتفرم‌ها و حساب‌ها…"
              aria-label="جست‌وجو"
              className="h-12 w-full rounded-2xl border border-border bg-card ps-12 pe-12 text-[15px] focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="پاک کردن جست‌وجو"
                className="absolute end-1 top-1 flex size-10 items-center justify-center text-muted-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="px-5 pt-2">
        {platforms.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-16 flex flex-col items-center text-center"
          >
            <div className="relative mb-6 flex size-28 items-center justify-center rounded-[36px] bg-accent-soft text-accent">
              <ShieldPlus className="size-14" strokeWidth={1.5} />
              <span aria-hidden className="absolute -inset-3 -z-10 rounded-[44px] bg-accent/10 blur-xl" />
            </div>
            <h2 className="text-xl font-bold">گاوصندوق شما خالی است</h2>
            <p className="mt-2 max-w-xs text-sm leading-7 text-muted-foreground">
              اولین پلتفرم را اضافه کنید؛ همه‌چیز فقط روی همین دستگاه و به‌صورت رمزنگاری‌شده نگه‌داری می‌شود.
            </p>
            <Button size="lg" className="mt-7" onClick={openNew} icon={<Plus className="size-5" />}>
              افزودن اولین پلتفرم
            </Button>
          </motion.div>
        ) : visible.length === 0 ? (
          <p className="mt-16 text-center text-sm text-muted-foreground">نتیجه‌ای برای «{query}» پیدا نشد</p>
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {visible.map((p) => (
                <PlatformCard
                  key={p.id}
                  platform={p}
                  onEdit={() => {
                    setEditing(p);
                    setFormOpen(true);
                  }}
                  onDelete={() => setDeleting(p)}
                  onFavorite={() => void toggleFavorite(p.id)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {platforms.length > 0 && (
        <motion.button
          type="button"
          onClick={openNew}
          aria-label="افزودن پلتفرم"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileTap={{ scale: 0.9 }}
          className="fixed bottom-[calc(6rem+var(--safe-bottom))] end-5 z-30 flex size-14 items-center justify-center rounded-[22px] bg-accent text-accent-foreground shadow-lg shadow-accent/30"
        >
          <Plus className="size-7" />
        </motion.button>
      )}

      <PlatformFormSheet open={formOpen} onClose={() => setFormOpen(false)} platform={editing} />

      <ConfirmSheet
        open={!!deleting}
        title={`حذف «${deleting?.name ?? ""}»؟`}
        message="این پلتفرم و همهٔ حساب‌های داخل آن برای همیشه پاک می‌شود."
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          if (await requireAuth(`حذف ${deleting.name}`)) {
            await deletePlatform(deleting.id);
            toast.success("پلتفرم حذف شد");
          }
        }}
      />
    </div>
  );
}
