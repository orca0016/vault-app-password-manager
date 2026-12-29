import { isNative } from "@/lib/native";

/** Saves text as a file: browser download on web, share sheet on native. */
export async function saveTextFile(filename: string, text: string, mime = "application/json"): Promise<void> {
  if (isNative()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);
    const path = `exports/${filename}`;
    await Filesystem.writeFile({
      path,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
    try {
      await Share.share({ title: filename, dialogTitle: "ذخیره / اشتراک‌گذاری فایل", url: uri });
    } finally {
      // never leave (possibly plaintext) exports lying around in the cache
      setTimeout(() => {
        void Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => undefined);
      }, 60_000);
    }
    return;
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
