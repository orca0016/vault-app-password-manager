"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { IconPicker } from "@/components/icon-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { platformFormSchema, type Platform, type PlatformFormValues } from "@/lib/schemas";
import { useVault } from "@/lib/store/vault-store";
import { toast } from "@/lib/store/toast-store";
import { PALETTE, cn } from "@/lib/utils";

const EMPTY: PlatformFormValues = { name: "", icon: "🔐", color: PALETTE[0], url: "", notes: "" };

export function PlatformFormSheet({ open, onClose, platform, onSaved }: {
  open: boolean;
  onClose: () => void;
  platform?: Platform;
  onSaved?: (p: Platform) => void;
}) {
  const savePlatform = useVault((s) => s.savePlatform);
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PlatformFormValues>({ resolver: zodResolver(platformFormSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    reset(
      platform
        ? { name: platform.name, icon: platform.icon, color: platform.color, url: platform.url ?? "", notes: platform.notes ?? "" }
        : EMPTY
    );
  }, [open, platform, reset]);

  const submit = handleSubmit(async (values) => {
    const saved = await savePlatform(values, platform?.id);
    toast.success(platform ? "تغییرات ذخیره شد" : "پلتفرم اضافه شد");
    onSaved?.(saved);
    onClose();
  });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={platform ? "ویرایش پلتفرم" : "پلتفرم جدید"}
      footer={
        <Button size="lg" className="w-full" loading={isSubmitting} onClick={() => void submit()}>
          {platform ? "ذخیره تغییرات" : "افزودن"}
        </Button>
      }
    >
      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        <Field label="نام" error={errors.name?.message}>
          <Input {...register("name")} placeholder="مثلاً GitHub" invalid={!!errors.name} autoComplete="off" />
        </Field>
        <Field label="آدرس سایت (اختیاری)" error={errors.url?.message}>
          <Input {...register("url")} placeholder="github.com" className="ltr" inputMode="url" autoCapitalize="none" autoComplete="off" />
        </Field>
        <Field label="آیکون">
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <IconPicker value={field.value} onChange={field.onChange} name={watch("name")} url={watch("url")} />
            )}
          />
        </Field>
        <Field label="رنگ کارت" error={errors.color?.message}>
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <div className="flex flex-wrap items-center gap-2">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`رنگ ${c}`}
                    aria-pressed={field.value.toLowerCase() === c}
                    onClick={() => field.onChange(c)}
                    className={cn(
                      "size-9 rounded-full ring-offset-2 ring-offset-background transition active:scale-90",
                      field.value.toLowerCase() === c && "ring-2 ring-foreground"
                    )}
                    style={{ background: c }}
                  />
                ))}
                <label className="relative flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border text-xs text-muted-foreground">
                  +
                  <input
                    type="color"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    aria-label="انتخاب رنگ دلخواه"
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
              </div>
            )}
          />
        </Field>
        <Field label="یادداشت (اختیاری)">
          <Textarea {...register("notes")} rows={3} />
        </Field>
      </form>
    </Sheet>
  );
}
