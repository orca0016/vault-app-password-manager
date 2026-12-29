"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useToastStore } from "@/lib/store/toast-store";

const ICONS = {
  success: <CheckCircle2 className="size-5 shrink-0 text-success" />,
  error: <XCircle className="size-5 shrink-0 text-danger" />,
  info: <Info className="size-5 shrink-0 text-accent" />,
};

export function Toaster() {
  const items = useToastStore((s) => s.items);
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+var(--safe-bottom))] z-[70] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-sm shadow-card"
          >
            {ICONS[t.kind]}
            <span>{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
