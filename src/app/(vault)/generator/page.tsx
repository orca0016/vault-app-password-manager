"use client";

import { PasswordGeneratorPanel } from "@/components/password-generator";

export default function GeneratorPage() {
  return (
    <div className="px-5 pt-[calc(var(--safe-top)+2rem)]">
      <h1 className="text-2xl font-bold tracking-tight">مولد رمز</h1>
      <p className="mb-6 mt-1 text-[13px] text-muted-foreground">
        رمزها با تولیدکنندهٔ تصادفی امن دستگاه ساخته می‌شوند و هیچ‌جا ذخیره نمی‌شوند.
      </p>
      <PasswordGeneratorPanel />
    </div>
  );
}
