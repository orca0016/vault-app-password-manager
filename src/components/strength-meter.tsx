import { estimateStrength } from "@/lib/password";
import { cn } from "@/lib/utils";

const COLORS = ["bg-danger", "bg-danger", "bg-warning", "bg-success", "bg-success"];

export function StrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const s = estimateStrength(password);
  const filled = Math.max(1, s.score);
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i < filled ? COLORS[s.score] : "bg-muted")}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        قدرت رمز: <span className="font-medium text-foreground">{s.label}</span>
      </p>
    </div>
  );
}
