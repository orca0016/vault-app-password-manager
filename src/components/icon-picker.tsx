"use client";

import { Globe, ImagePlus, Smile } from "lucide-react";
import { useRef, useState } from "react";
import { PlatformIcon } from "@/components/platform-icon";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/store/toast-store";
import { cn } from "@/lib/utils";

const EMOJIS = [
  "🔐", "🔑", "🐙", "📧", "💳", "🏦", "🛒", "🎮", "🎬", "🎵", "📱", "💬",
  "✈️", "🚗", "🏠", "🎓", "💼", "☁️", "🧾", "📷", "📰", "🍔", "🏋️", "🩺",
  "🛡️", "🌐", "📦", "🧠", "🕹️", "📺", "🪙", "⭐",
];

type Tab = "emoji" | "upload" | "favicon";

const TABS: { id: Tab; label: string; icon: typeof Smile }[] = [
  { id: "emoji", label: "ایموجی", icon: Smile },
  { id: "upload", label: "تصویر", icon: ImagePlus },
  { id: "favicon", label: "فاوآیکون", icon: Globe },
];

function resizeToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type === "image/svg+xml") {
      if (file.size > 60_000) return reject(new Error("big"));
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error("read"));
      r.readAsDataURL(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 128;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      const scale = Math.min(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("img"));
    };
    img.src = url;
  });
}

function faviconFor(url: string): string | null {
  const v = url.trim();
  if (!v) return null;
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(v) ? v : `https://${v}`);
    return `${u.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

export function IconPicker({ value, onChange, name, url }: {
  value: string;
  onChange: (v: string) => void;
  name: string;
  url: string;
}) {
  const [tab, setTab] = useState<Tab>("emoji");
  const fileRef = useRef<HTMLInputElement>(null);
  const favicon = faviconFor(url);

  const onFile = async (file?: File) => {
    if (!file) return;
    try {
      onChange(await resizeToDataUrl(file));
    } catch {
      toast.error("این تصویر پشتیبانی نمی‌شود");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <PlatformIcon icon={value} name={name || "؟"} size={56} className="border border-border" />
        <div className="grid flex-1 grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[13px] transition",
                tab === t.id ? "bg-card font-medium shadow-sm" : "text-muted-foreground"
              )}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "emoji" && (
        <div className="space-y-2">
          <div className="grid grid-cols-8 gap-1">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                aria-label={e}
                onClick={() => onChange(e)}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-xl text-xl transition hover:bg-muted",
                  value === e && "bg-accent-soft ring-2 ring-accent"
                )}
              >
                {e}
              </button>
            ))}
          </div>
          <Input
            placeholder="یا هر ایموجی / حرفی را تایپ کنید"
            maxLength={4}
            value={EMOJIS.includes(value) || value.startsWith("data:") || value.startsWith("http") ? "" : value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      )}

      {tab === "upload" && (
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border text-sm text-muted-foreground transition hover:bg-muted"
          >
            <ImagePlus className="size-6" />
            انتخاب تصویر یا SVG
          </button>
        </div>
      )}

      {tab === "favicon" && (
        <div className="space-y-2 rounded-2xl bg-muted p-3 text-sm leading-6">
          <p className="text-muted-foreground">
            آیکون مستقیماً از خود سایت (بدون هیچ سرویس واسطه) بارگذاری می‌شود و <b>به اینترنت نیاز دارد</b>. برای حفظ
            حریم خصوصی این گزینه پیش‌فرض نیست.
          </p>
          <button
            type="button"
            disabled={!favicon}
            onClick={() => favicon && onChange(favicon)}
            className="min-h-11 w-full rounded-xl bg-card px-3 text-sm font-medium transition disabled:opacity-50"
          >
            {favicon ? `استفاده از ${new URL(favicon).host}` : "ابتدا آدرس سایت را وارد کنید"}
          </button>
        </div>
      )}
    </div>
  );
}
