"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { PasswordGeneratorPanel } from "@/components/password-generator";
import { StrengthMeter } from "@/components/strength-meter";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput, Textarea } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { credentialFormSchema, type Credential, type CredentialFormValues } from "@/lib/schemas";
import { toast } from "@/lib/store/toast-store";
import { useVault } from "@/lib/store/vault-store";
import { isValidTotpSecret } from "@/lib/totp";

const EMPTY: CredentialFormValues = { label: "", email: "", username: "", password: "", totp: "", notes: "" };

export function CredentialFormSheet({ open, onClose, platformId, credential }: {
  open: boolean;
  onClose: () => void;
  platformId: string;
  credential?: Credential;
}) {
  const saveCredential = useVault((s) => s.saveCredential);
  const defaults = useVault((s) => s.credentialDefaults);
  const [generator, setGenerator] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CredentialFormValues>({ resolver: zodResolver(credentialFormSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    setGenerator(false);
    reset(
      credential
        ? {
            label: credential.label,
            email: credential.email ?? "",
            username: credential.username ?? "",
            password: credential.password,
            totp: credential.totp ?? "",
            notes: credential.notes ?? "",
          }
        : { ...EMPTY, ...defaults }
    );
  }, [open, credential, defaults, reset]);

  const submit = handleSubmit(async (values) => {
    if (values.totp && !isValidTotpSecret(values.totp)) {
      setError("totp", { message: "کلید TOTP معتبر نیست (Base32 یا لینک otpauth)" });
      return;
    }
    await saveCredential(platformId, values, credential?.id);
    toast.success(credential ? "تغییرات ذخیره شد" : "اعتبارنامه اضافه شد");
    onClose();
  });

  const password = watch("password");

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={credential ? "ویرایش اعتبارنامه" : "اعتبارنامه جدید"}
      footer={
        <Button size="lg" className="w-full" loading={isSubmitting} onClick={() => void submit()}>
          {credential ? "ذخیره تغییرات" : "افزودن"}
        </Button>
      }
    >
      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        {!credential && defaults && (
          <Button type="button" variant="outline" onClick={() => {
            setValue("email", defaults.email, { shouldDirty: true });
            setValue("username", defaults.username, { shouldDirty: true });
            setValue("password", defaults.password, { shouldDirty: true, shouldValidate: true });
          }}>استفاده از پیش‌فرض‌ها</Button>
        )}
        <Field label="عنوان حساب" error={errors.label?.message}>
          <Input {...register("label")} placeholder="مثلاً اکانت اصلی" invalid={!!errors.label} autoComplete="off" />
        </Field>
        <Field label="ایمیل">
          <Input {...register("email")} type="email" className="ltr" placeholder="me@example.com" autoCapitalize="none" autoComplete="off" />
        </Field>
        <Field label="نام کاربری">
          <Input {...register("username")} className="ltr" autoCapitalize="none" autoComplete="off" />
        </Field>
        <Field
          label="رمز عبور"
          error={errors.password?.message}
          action={
            <button
              type="button"
              onClick={() => setGenerator((v) => !v)}
              className="flex min-h-11 items-center gap-1.5 px-1 text-[13px] font-medium text-accent"
            >
              <Wand2 className="size-4" />
              تولید رمز قوی
            </button>
          }
        >
          <PasswordInput {...register("password")} className="mono" invalid={!!errors.password}
            autoCapitalize="none" autoComplete="new-password" spellCheck={false} />
        </Field>
        <StrengthMeter password={password} />
        {generator && (
          <div className="rounded-3xl border border-border bg-muted/50 p-4">
            <PasswordGeneratorPanel
              onUse={(pw) => {
                setValue("password", pw, { shouldValidate: true, shouldDirty: true });
                setGenerator(false);
              }}
            />
          </div>
        )}
        <Field label="کلید TOTP (اختیاری)" error={errors.totp?.message} hint="برای نمایش کد دو مرحله‌ای ۶ رقمی داخل اپ">
          <Input {...register("totp")} className="mono" placeholder="JBSWY3DPEHPK3PXP" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
        </Field>
        <Field label="یادداشت (اختیاری)">
          <Textarea {...register("notes")} rows={3} />
        </Field>
      </form>
    </Sheet>
  );
}
