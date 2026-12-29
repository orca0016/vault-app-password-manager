// Customises the freshly generated Capacitor Android project.
// Run after `npx cap add android` and before `npx cap sync android` / gradle.
// Idempotent and defensive: a missing optional anchor only produces a warning.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const android = path.join(root, "android");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "capacitor.config.json"), "utf8"));
const appId = cfg.appId;

if (!fs.existsSync(android)) {
  console.error("android/ not found. Run `npx cap add android` first.");
  process.exit(1);
}

const warn = (m) => console.warn(`::warning::${m}`);
const read = (p) => fs.readFileSync(p, "utf8");
const write = (p, c) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, c);
};
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });

const main = path.join(android, "app/src/main");

/* 1. MainActivity (FLAG_SECURE) */
const javaRoot = path.join(main, "java");
for (const f of walk(javaRoot)) {
  if (/MainActivity\.(java|kt)$/.test(f)) fs.rmSync(f);
}
const activity = read(path.join(root, "native/android/MainActivity.java")).replaceAll("__APP_ID__", appId);
write(path.join(javaRoot, ...appId.split("."), "MainActivity.java"), activity);
console.log("✔ MainActivity.java (FLAG_SECURE)");

/* 2. Manifest: no cloud backup of app data, explicit biometric permission */
const manifestPath = path.join(main, "AndroidManifest.xml");
let manifest = read(manifestPath);
manifest = manifest.replace(/android:allowBackup="true"/, 'android:allowBackup="false"');
if (!manifest.includes("USE_BIOMETRIC")) {
  manifest = manifest.replace(
    /<\/manifest>/,
    '    <uses-permission android:name="android.permission.USE_BIOMETRIC" />\n</manifest>'
  );
}
write(manifestPath, manifest);
console.log("✔ AndroidManifest.xml");

/* 3. Adaptive launcher icon (pure vector, no image tooling needed) */
write(path.join(main, "res/drawable/vault_icon_foreground.xml"), read(path.join(root, "native/android/vault_icon_foreground.xml")));
write(path.join(main, "res/values/vault_colors.xml"), read(path.join(root, "native/android/vault_colors.xml")));
for (const name of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
  write(path.join(main, "res/mipmap-anydpi-v26", name), read(path.join(root, "native/android/ic_launcher.xml")));
}
console.log("✔ adaptive icon");

/* 4. Version + gradle memory */
const gradlePath = path.join(android, "app/build.gradle");
let gradle = read(gradlePath);
const versionCode = process.env.VERSION_CODE;
const versionName = process.env.VERSION_NAME;
if (versionCode) {
  if (/versionCode\s+\d+/.test(gradle)) gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${Number(versionCode)}`);
  else warn("versionCode anchor not found");
}
if (versionName) {
  if (/versionName\s+"[^"]*"/.test(gradle)) gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);
  else warn("versionName anchor not found");
}
// aapt ignores every asset directory starting with "_" by default, which silently drops Next.js' `_next/`
// (all JS + CSS) from the APK. Re-declare the ignore pattern without the `<dir>_*` rule.
if (!gradle.includes("vaultapp-keep-underscore-assets")) {
  gradle += `
// vaultapp-keep-underscore-assets
android {
    androidResources {
        ignoreAssetsPattern = '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'
    }
}
`;
}
write(gradlePath, gradle);

const propsPath = path.join(android, "gradle.properties");
let props = read(propsPath);
const jvm = "org.gradle.jvmargs=-Xmx3072m -Dfile.encoding=UTF-8";
props = /^org\.gradle\.jvmargs=.*$/m.test(props) ? props.replace(/^org\.gradle\.jvmargs=.*$/m, jvm) : `${props}\n${jvm}\n`;
write(propsPath, props);
console.log("✔ gradle version / memory");
