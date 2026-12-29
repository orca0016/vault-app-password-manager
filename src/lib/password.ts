export interface GeneratorOptions {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
  avoidAmbiguous: boolean;
}

export const DEFAULT_GENERATOR: GeneratorOptions = {
  length: 20,
  upper: true,
  lower: true,
  digits: true,
  symbols: true,
  avoidAmbiguous: true,
};

const SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
} as const;

const AMBIGUOUS = /[Il1O0o|]/g;

/** Uniform random integer in [0, max) using rejection sampling (no modulo bias). */
function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

export function generatePassword(options: GeneratorOptions): string {
  const pools: string[] = [];
  (["upper", "lower", "digits", "symbols"] as const).forEach((key) => {
    if (options[key]) {
      const pool = options.avoidAmbiguous ? SETS[key].replace(AMBIGUOUS, "") : SETS[key];
      if (pool) pools.push(pool);
    }
  });
  if (pools.length === 0) pools.push(SETS.lower);

  const length = Math.max(pools.length, Math.min(128, Math.round(options.length)));
  const all = pools.join("");
  const chars: string[] = pools.map((p) => p[randomInt(p.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

const COMMON = new Set([
  "password", "123456", "12345678", "123456789", "qwerty", "qwertyuiop", "111111", "iloveyou",
  "admin", "welcome", "letmein", "abc123", "password1", "000000", "1234567890", "passw0rd",
]);

export interface Strength {
  score: 0 | 1 | 2 | 3 | 4;
  bits: number;
  label: string;
}

export const STRENGTH_LABELS = ["خیلی ضعیف", "ضعیف", "متوسط", "قوی", "عالی"] as const;

export function estimateStrength(password: string): Strength {
  if (!password) return { score: 0, bits: 0, label: STRENGTH_LABELS[0] };
  if (COMMON.has(password.toLowerCase())) return { score: 0, bits: 8, label: STRENGTH_LABELS[0] };

  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^A-Za-z0-9]/.test(password)) pool += 28;
  if (pool === 0) pool = 26;

  const unique = new Set(password).size;
  const repeated = password.length - unique;
  const effectiveLength = unique + repeated * 0.3;
  let bits = effectiveLength * Math.log2(pool);
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf|zxcv)/i.test(password)) bits -= 12;
  bits = Math.max(0, Math.round(bits));

  const score = (bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4) as Strength["score"];
  return { score, bits, label: STRENGTH_LABELS[score] };
}
