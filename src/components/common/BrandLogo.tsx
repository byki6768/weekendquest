import { cn } from "@/lib/cn";

/**
 * Weekend Quest! app mark: a glossy squircle with a rising sun, two peaks and a quest flag.
 * The artwork lives in `public/icons/logo.svg` (also the source of the PWA icons); the layered drop shadow
 * below gives it a physical, lifted look.
 */
export function LogoMark({ size = 80, className }: { size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-hidden
      data-testid="logo-mark"
      className={cn("inline-block shrink-0", className)}
      style={{
        width: size,
        height: size,
        backgroundImage: "url(/icons/logo.svg)",
        backgroundSize: "100% 100%",
        borderRadius: size * 0.28,
        filter:
          "drop-shadow(0 2px 0 rgba(150,50,85,0.55)) drop-shadow(0 8px 8px rgba(190,70,110,0.4)) drop-shadow(0 20px 22px rgba(120,60,70,0.28))",
      }}
    />
  );
}

/** Two-line wordmark: the last word gets the sunset gradient. Falls back to one line for single words. */
export function Wordmark({ name, size = "28px", className }: { name: string; size?: string; className?: string }) {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : null;
  const first = last ? words.slice(0, -1).join(" ") : name;
  const style = { fontSize: size, lineHeight: 0.98 } as const;
  return (
    <div className={cn("min-w-0 font-black tracking-[-0.035em]", className)} aria-label={name}>
      <p className="truncate text-ink" style={{ ...style, textShadow: "0 1px 0 rgba(255,255,255,0.95), 0 2px 3px rgba(86,70,60,0.12)" }}>
        {first}
      </p>
      {last && (
        <p
          className="truncate bg-linear-to-r from-sunset via-coral to-violet bg-clip-text text-transparent"
          style={{ ...style, filter: "drop-shadow(0 1px 0 rgba(255,255,255,0.9))" }}
        >
          {last}
        </p>
      )}
    </div>
  );
}
