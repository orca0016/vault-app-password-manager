# VaultApp 🔐 — گاوصندوق رمز عبور شخصی (آفلاین)

Next.js (Static Export) + Capacitor 7 · Zustand · React Hook Form + Zod · Tailwind 4 · Framer Motion

## گرفتن APK با GitHub Actions (بدون هیچ تنظیم دستی)

1. پروژه را در یک ریپوی GitHub پوش کنید (`main` یا `master`).
2. تب **Actions ← Build Android APK** خودکار اجرا می‌شود (یا دستی: *Run workflow*).
3. پس از ~۵–۱۰ دقیقه از بخش **Artifacts** فایل `VaultApp-android` را دانلود کنید:
   - `VaultApp-release.apk` – امضاشده، برای نصب روی گوشی
   - `VaultApp-debug.apk` – نسخهٔ دیباگ
4. با پوش کردن تگ `v1.0.0` همین APKها به **Releases** هم اضافه می‌شوند.

> ریپو **نباید** پوشه‌های `android/` و `ios/` را داشته باشد؛ در CI تازه ساخته می‌شوند
> (`npx cap add android` ← `scripts/patch-android.mjs` ← `npx cap sync`). این کار تضمین می‌کند
> نسخهٔ Gradle/SDK همیشه با Capacitor هماهنگ است و خطای وابستگی پیش نمی‌آید.

### امضای ثابت (برای آپدیت روی نسخهٔ قبلی)
بدون تنظیم، هر بار با یک کلید موقت امضا می‌شود. برای کلید ثابت، در *Settings ← Secrets ← Actions* بسازید:

| Secret | مقدار |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 my.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | رمز keystore |
| `ANDROID_KEY_ALIAS` | alias کلید |
| `ANDROID_KEY_PASSWORD` | رمز کلید (اختیاری) |

### iOS
Workflow دستی `Build iOS (unsigned, experimental)` یک `.ipa` امضانشده می‌سازد (برای AltStore/Sideloadly).

## توسعهٔ محلی
```bash
npm ci
npm run dev                  # مرورگر (PWA، بدون بیومتریک)
npx vitest run               # تست‌های رمزنگاری / TOTP / مولد رمز
node scripts/build-web.mjs   # خروجی استاتیک در ./out
# اختیاری (نیازمند Android Studio / JDK 21):
npx cap add android && node scripts/patch-android.mjs && npx cap sync android && npx cap open android
```

## معماری و امنیت
- `PBKDF2-SHA256 (100k)` → `HKDF` → `AES-256-GCM`؛ رمز اصلی هرگز ذخیره نمی‌شود و صحت آن با تگ GCM بررسی می‌شود.
- کلید بیومتریک فقط در Android Keystore / iOS Keychain (بدون sync به iCloud) نگه‌داری می‌شود.
- قفل خودکار (بی‌کاری/پس‌زمینه)، پاک‌شدن کلیپ‌بورد پس از ۳۰ ثانیه، محدودیت تلاش ناموفق.
- اندروید: `FLAG_SECURE` (بدون اسکرین‌شات و بدون پیش‌نمایش در recent apps)، `allowBackup=false`.
- هیچ آنالیتیکس/شبکه‌ای وجود ندارد. (فاوآیکون فقط در صورت انتخاب دستی کاربر مستقیماً از خود سایت گرفته می‌شود.)

## ساختار
```
src/app/(auth)        صفحهٔ قفل / ساخت رمز اصلی
src/app/(vault)       لیست، جزئیات (/vault/platform?id=…)، مولد، سلامت رمزها، تنظیمات
src/lib/crypto        AES-GCM + PBKDF2/HKDF (+ تست)
src/lib/storage       Preferences + SecureStorage
src/lib/biometric     wrapper بیومتریک
src/lib/store         Zustand stores
native/android        کد بومی که در CI روی پروژهٔ تولیدشده اعمال می‌شود
```
