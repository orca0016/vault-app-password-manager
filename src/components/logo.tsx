export function Logo({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <defs>
        <linearGradient id="vault-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c75ff" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="120" fill="url(#vault-logo-g)" />
      <path d="M256 110l118 44v90c0 82-52 138-118 162-66-24-118-80-118-162v-90z" fill="#fff" />
      <circle cx="256" cy="250" r="26" fill="#4f46e5" />
      <rect x="244" y="260" width="24" height="64" rx="8" fill="#4f46e5" />
    </svg>
  );
}
