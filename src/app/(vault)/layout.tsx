"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { useVault } from "@/lib/store/vault-store";

/** Guard: nothing inside (vault) renders while the vault is locked. */
export default function VaultLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const status = useVault((s) => s.status);

  useEffect(() => {
    if (status === "locked" || status === "uninitialized") router.replace("/");
  }, [status, router]);

  if (status !== "unlocked") {
    return (
      <div className="flex min-h-dvh items-center justify-center" aria-busy>
        <span className="size-7 animate-spin rounded-full border-2 border-border border-t-accent" />
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl pb-32">
      {children}
      <BottomNav />
    </div>
  );
}
