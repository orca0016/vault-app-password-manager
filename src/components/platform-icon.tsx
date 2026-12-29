"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  icon: string;
  name: string;
  size?: number;
  className?: string;
}

function isImage(icon: string): boolean {
  return icon.startsWith("data:image/") || /^https?:\/\//i.test(icon);
}

/** Renders emoji, uploaded image (png/svg as data URL) or a site favicon, with a letter fallback. */
export function PlatformIcon({ icon, name, size = 44, className }: Props) {
  const [failed, setFailed] = useState(false);
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  const box = { width: size, height: size, fontSize: size * 0.5 };

  return (
    <span
      className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-[28%] bg-white/90 text-black shadow-sm", className)}
      style={box}
      aria-hidden
    >
      {icon && isImage(icon) && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={icon}
          alt=""
          className="size-full object-contain p-[12%]"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
        />
      ) : icon && !isImage(icon) ? (
        <span style={{ lineHeight: 1 }}>{icon}</span>
      ) : (
        <span className="font-bold" style={{ lineHeight: 1 }}>
          {letter}
        </span>
      )}
    </span>
  );
}
