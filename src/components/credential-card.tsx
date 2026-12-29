"use client";

import { Copy, Eye, EyeOff, Mail, Pencil, StickyNote, Trash2, User } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { TotpCode } from "@/components/totp-code";
import { copySecret, copyText } from "@/lib/clipboard";
import type { Credential } from "@/lib/schemas";

function Row({ icon, label, value, onCopy, children }: {
  icon: ReactNode;
  label: string;
  value: string;
  onCopy: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-14 items-center gap-3 rounded-2xl bg-muted/60 ps-4 pe-1.5">
      <span className="text-muted-foreground">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="mono truncate text-[15px]" dir="ltr">
          {value}
        </p>
      </div>
      {children}
      <button
        type="button"
        onClick={onCopy}
        aria-label={`کپی ${label}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-card active:scale-90"
      >
        <Copy className="size-[18px]" />
      </button>
    </div>
  );
}

export function CredentialCard({ credential, onEdit, onDelete }: {
  credential: Credential;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setShow(false), 10_000); // auto-hide
    return () => clearTimeout(id);
  }, [show]);

  return (
    <article className="space-y-2.5 rounded-3xl border border-border bg-card p-4 shadow-card">
      <header className="flex items-center justify-between gap-2 pb-1">
        <h3 className="truncate ps-1 text-base font-semibold">{credential.label}</h3>
        <div className="flex shrink-0">
          <button
            type="button"
            onClick={onEdit}
            aria-label="ویرایش"
            className="flex size-11 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted"
          >
            <Pencil className="size-[18px]" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="حذف"
            className="flex size-11 items-center justify-center rounded-xl text-danger transition hover:bg-danger/10"
          >
            <Trash2 className="size-[18px]" />
          </button>
        </div>
      </header>

      {credential.email && (
        <Row icon={<Mail className="size-[18px]" />} label="ایمیل" value={credential.email} onCopy={() => void copyText(credential.email!, "ایمیل")} />
      )}
      {credential.username && (
        <Row icon={<User className="size-[18px]" />} label="نام کاربری" value={credential.username} onCopy={() => void copyText(credential.username!, "نام کاربری")} />
      )}

      <Row
        icon={<span className="block size-[18px] text-center text-base leading-[18px]">•</span>}
        label="رمز عبور"
        value={show ? credential.password : "•".repeat(Math.min(14, Math.max(8, credential.password.length)))}
        onCopy={() => void copySecret(credential.password, "رمز عبور")}
      >
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-card"
        >
          {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </Row>

      {credential.totp && <TotpCode secret={credential.totp} />}

      {credential.notes && (
        <p className="flex gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm leading-6 text-muted-foreground">
          <StickyNote className="mt-1 size-4 shrink-0" />
          <span className="whitespace-pre-wrap break-words">{credential.notes}</span>
        </p>
      )}
    </article>
  );
}
