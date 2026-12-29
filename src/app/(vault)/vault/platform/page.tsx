"use client";

import { motion } from "framer-motion";
import { ChevronRight, ExternalLink, KeyRound, Pencil, Plus, Star, StickyNote, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { CredentialCard } from "@/components/credential-card";
import { CredentialFormSheet } from "@/components/credential-form";
import { PlatformFormSheet } from "@/components/platform-form";
import { PlatformIcon } from "@/components/platform-icon";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import type { Credential } from "@/lib/schemas";
import { requireAuth } from "@/lib/store/auth-prompt";
import { toast } from "@/lib/store/toast-store";
import { useVault } from "@/lib/store/vault-store";
import { hostOf, readableText } from "@/lib/utils";

function PlatformDetail() {
  const router = useRouter();
  const id = useSearchParams().get("id") ?? "";
  const platform = useVault((s) => s.platforms.find((p) => p.id === id));
  const toggleFavorite = useVault((s) => s.toggleFavorite);
  const deletePlatform = useVault((s) => s.deletePlatform);
  const deleteCredential = useVault((s) => s.deleteCredential);

  const [editPlatform, setEditPlatform] = useState(false);
  const [credOpen, setCredOpen] = useState(false);
  const [editingCred, setEditingCred] = useState<Credential | undefined>();
  const [delPlatform, setDelPlatform] = useState(false);
  const [delCred, setDelCred] = useState<Credential | null>(null);

  // platform removed (or bad link) -> go back
  useEffect(() => {
    if (!platform && useVault.getState().status === "unlocked") router.replace("/vault");
  }, [platform, router]);

  if (!platform) return null;
  const fg = readableText(platform.color);

  return (
    <div>
      <header
        className="relative overflow-hidden pt-[var(--safe-top)] rounded-b-[36px] px-5 pb-8 shadow-card"
        style={{
          color: fg,
          background: `linear-gradient(150deg, ${platform.color}, color-mix(in srgb, ${platform.color} 70%, #000))`,
        }}
      >
        <div aria-hidden className="absolute -top-16 -end-10 size-56 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between pt-3">
          <Link
            href="/vault"
            aria-label="بازگشت"
            className="flex size-11 items-center justify-center rounded-full transition hover:bg-white/15"
          >
            <ChevronRight className="size-6" />
          </Link>
          <Menu
            tone="onColor"
            items={[
              { label: "ویرایش پلتفرم", icon: <Pencil className="size-4" />, onSelect: () => setEditPlatform(true) },
              {
                label: platform.favorite ? "برداشتن پین" : "پین کردن",
                icon: <Star className="size-4" />,
                onSelect: () => void toggleFavorite(platform.id),
              },
              { label: "حذف پلتفرم", icon: <Trash2 className="size-4" />, danger: true, onSelect: () => setDelPlatform(true) },
            ]}
          />
        </div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-3 flex items-center gap-4">
          <PlatformIcon icon={platform.icon} name={platform.name} size={68} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">{platform.name}</h1>
            {platform.url && (
              <a
                href={platform.url}
                target="_blank"
                rel="noreferrer noopener"
                className="mono mt-1 inline-flex min-h-8 items-center gap-1 text-sm opacity-85"
              >
                {hostOf(platform.url)}
                <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        </motion.div>
        {platform.notes && (
          <p className="relative mt-5 flex gap-2 rounded-2xl bg-black/15 px-4 py-3 text-sm leading-6">
            <StickyNote className="mt-1 size-4 shrink-0" />
            <span className="whitespace-pre-wrap break-words">{platform.notes}</span>
          </p>
        )}
      </header>

      <main className="space-y-3 px-5 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">حساب‌ها</h2>
          <Button
            size="sm"
            icon={<Plus className="size-4" />}
            onClick={() => {
              setEditingCred(undefined);
              setCredOpen(true);
            }}
          >
            افزودن اعتبارنامه
          </Button>
        </div>

        {platform.credentials.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-border py-12 text-center">
            <KeyRound className="mb-3 size-9 text-muted-foreground" strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground">هنوز حسابی برای این پلتفرم ثبت نشده</p>
          </div>
        ) : (
          platform.credentials.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.22 }}>
              <CredentialCard
                credential={c}
                onEdit={() => {
                  setEditingCred(c);
                  setCredOpen(true);
                }}
                onDelete={() => setDelCred(c)}
              />
            </motion.div>
          ))
        )}
      </main>

      <PlatformFormSheet open={editPlatform} onClose={() => setEditPlatform(false)} platform={platform} />
      <CredentialFormSheet open={credOpen} onClose={() => setCredOpen(false)} platformId={platform.id} credential={editingCred} />

      <ConfirmSheet
        open={delPlatform}
        title={`حذف «${platform.name}»؟`}
        message="این پلتفرم و همهٔ حساب‌های داخل آن برای همیشه پاک می‌شود."
        onClose={() => setDelPlatform(false)}
        onConfirm={async () => {
          if (await requireAuth(`حذف ${platform.name}`)) {
            router.replace("/vault");
            await deletePlatform(platform.id);
            toast.success("پلتفرم حذف شد");
          }
        }}
      />
      <ConfirmSheet
        open={!!delCred}
        title={`حذف «${delCred?.label ?? ""}»؟`}
        message="این اعتبارنامه برای همیشه پاک می‌شود."
        onClose={() => setDelCred(null)}
        onConfirm={async () => {
          if (!delCred) return;
          if (await requireAuth(`حذف ${delCred.label}`)) {
            await deleteCredential(platform.id, delCred.id);
            toast.success("اعتبارنامه حذف شد");
          }
        }}
      />
    </div>
  );
}

export default function PlatformPage() {
  return (
    <Suspense fallback={null}>
      <PlatformDetail />
    </Suspense>
  );
}
