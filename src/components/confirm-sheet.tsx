"use client";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";

export function ConfirmSheet({ open, title, message, confirmLabel = "حذف", onConfirm, onClose }: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={message}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose}>
            انصراف
          </Button>
          <Button
            variant="danger"
            size="lg"
            onClick={async () => {
              await onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="rounded-2xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
        برای ادامه، هویت شما با بیومتریک یا رمز اصلی تأیید می‌شود.
      </p>
    </Sheet>
  );
}
