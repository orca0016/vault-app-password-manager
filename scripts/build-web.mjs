// Cross-platform static export build:  node scripts/build-web.mjs
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, NEXT_OUTPUT: "export", NEXT_TELEMETRY_DISABLED: "1" },
});
process.exit(result.status ?? 1);
