"use client";

import { motion } from "framer-motion";
import { Copy, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { PlatformIcon } from "@/components/platform-icon";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { copySecret } from "@/lib/clipboard";
import type { Platform } from "@/lib/schemas";
import { formatNumber, readableText } from "@/lib/utils";

export function PlatformCard({ platform, onEdit, onDelete, onFavorite }: {
  platform: Platform;
  onEdit: () => void;
  onDelete: () => void;
  onFavorite: () => void;
}) {
  const fg = readableText(platform.color);
  const items: MenuItem[] = [
    { label: "ویرایش", icon: <Pencil className="size-4" />, onSelect: onEdit },
    {
      label: platform.favorite ? "برداشتن پین" : "پین کردن",
      icon: <Star className="size-4" />,
      onSelect: onFavorite,
    },
    ...platform.credentials.slice(0, 3).map<MenuItem>((c) => ({
      label: `کپی رمز «${c.label}»`,
      icon: <Copy className="size-4" />,
      onSelect: () => void copySecret(c.password, "رمز عبور"),
    })),
    { label: "حذف", icon: <Trash2 className="size-4" />, danger: true, onSelect: onDelete },
  ];

  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease: "easeOut" }} className="relative">
      <Link
        href={`/vault/platform?id=${platform.id}`}
        className="relative block min-h-36 overflow-hidden rounded-[26px] p-4 shadow-card transition-transform duration-200 active:scale-[0.97]"
        style={{
          color: fg,
          background: `linear-gradient(145deg, ${platform.color}, color-mix(in srgb, ${platform.color} 72%, #000))`,
        }}
      >
        <div aria-hidden className="absolute -bottom-8 -start-8 size-28 rounded-full bg-white/10" />
        <PlatformIcon icon={platform.icon} name={platform.name} size={46} />
        <div className="relative mt-6">
          <h3 className="truncate text-base font-bold">{platform.name}</h3>
          <p className="mt-0.5 text-xs opacity-80">
            {platform.credentials.length === 0 ? "بدون حساب" : `${formatNumber(platform.credentials.length)} حساب`}
          </p>
        </div>
        {platform.favorite && <Star className="absolute bottom-4 end-4 size-4 fill-current opacity-90" aria-label="پین‌شده" />}
      </Link>
      <Menu items={items} label={`گزینه‌های ${platform.name}`} tone="onColor" className="absolute end-1 top-1 z-10 text-current" />
    </motion.div>
  );
}
