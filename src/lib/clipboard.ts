import { Clipboard } from "@capacitor/clipboard";
import { toast } from "@/lib/store/toast-store";

export const CLIPBOARD_CLEAR_SECONDS = 30;

let timer: ReturnType<typeof setTimeout> | null = null;
let lastSecret: string | null = null;

async function write(value: string): Promise<void> {
  await Clipboard.write({ string: value });
}

async function readCurrent(): Promise<string | null> {
  try {
    const { value } = await Clipboard.read();
    return value;
  } catch {
    return null;
  }
}

/** Clears the clipboard now, but only if it still contains what we put there. */
export async function clearClipboardNow(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  const secret = lastSecret;
  lastSecret = null;
  if (secret === null) return;
  try {
    const current = await readCurrent();
    if (current === null || current === secret) await write("");
  } catch {
    /* ignore: page may not be focused */
  }
}

export async function copyText(value: string, label: string): Promise<void> {
  try {
    await write(value);
    toast.success(`${label} کپی شد`);
  } catch {
    toast.error("کپی انجام نشد");
  }
}

/** Copies a secret and wipes the clipboard after 30 seconds. */
export async function copySecret(value: string, label: string): Promise<void> {
  try {
    await write(value);
    lastSecret = value;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void clearClipboardNow();
    }, CLIPBOARD_CLEAR_SECONDS * 1000);
    toast.success(`${label} کپی شد؛ ${CLIPBOARD_CLEAR_SECONDS} ثانیه دیگر پاک می‌شود`);
  } catch {
    toast.error("کپی انجام نشد");
  }
}
