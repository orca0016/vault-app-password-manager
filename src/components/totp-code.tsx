"use client";

import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { copySecret } from "@/lib/clipboard";
import { generateTotp, totpSecondsLeft } from "@/lib/totp";

export function TotpCode({ secret }: { secret: string }) {
  const [code, setCode] = useState("------");
  const [left, setLeft] = useState(30);

  useEffect(() => {
    let alive = true;
    let lastWindow = -1;
    const tick = async () => {
      const now = Date.now();
      const win = Math.floor(now / 30_000);
      setLeft(totpSecondsLeft(now));
      if (win !== lastWindow) {
        lastWindow = win;
        try {
          const c = await generateTotp(secret, now);
          if (alive) setCode(c);
        } catch {
          if (alive) setCode("خطا");
        }
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [secret]);

  const R = 14;
  const C = 2 * Math.PI * R;
  const spaced = code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;

  return (
    <button
      type="button"
      onClick={() => void copySecret(code, "کد یک‌بارمصرف")}
      aria-label="کپی کد یک‌بارمصرف"
      className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-accent-soft px-4 text-start transition active:scale-[0.99]"
    >
      <svg width="34" height="34" viewBox="0 0 34 34" className="-rotate-90 shrink-0" aria-hidden>
        <circle cx="17" cy="17" r={R} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" className="text-accent" />
        <circle
          cx="17"
          cy="17"
          r={R}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - left / 30)}
          className={left <= 5 ? "text-danger" : "text-accent"}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <span className="mono flex-1 text-2xl font-semibold tracking-widest text-accent">{spaced}</span>
      <Copy className="size-4 text-accent" />
    </button>
  );
}
