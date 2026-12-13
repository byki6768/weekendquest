import { cn } from "@/lib/cn";

/**
 * Weekend Quest! app mark: a pastel squircle with the winking "Moonlight Sprite" fairy who tells you what to do.
 * The artwork lives in `public/icons/logo.svg` (also the source of every install icon, see
 * `scripts/generate-icons.mjs`); the layered drop shadow
 * below gives it a physical, lifted look.
 */
/** `fluid` lets the mark shrink with its parent (never above `size`), so the wordmark next to it keeps its room. */
export function LogoMark({ size = 80, className, fluid = false }: { size?: number; className?: string; fluid?: boolean }) {
  return (
    <span
      role="img"
      aria-hidden
      data-testid="logo-mark"
      className={cn("inline-block shrink-0", className)}
      style={{
        width: fluid ? "100%" : size,
        height: fluid ? "auto" : size,
        aspectRatio: "1 / 1",
        maxWidth: fluid ? size : undefined,
        backgroundImage: "url(/icons/logo.svg)",
        backgroundSize: "100% 100%",
        borderRadius: fluid ? "23.4%" : size * 0.234,
        filter:
          "drop-shadow(0 2px 0 rgba(110,92,170,0.45)) drop-shadow(0 8px 8px rgba(140,110,200,0.35)) drop-shadow(0 20px 22px rgba(90,80,140,0.24))",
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
    <div className={cn("shrink-0 font-black tracking-[-0.035em]", className)} aria-label={name}>
      <p className="whitespace-nowrap text-ink" style={{ ...style, textShadow: "0 1px 0 rgba(255,255,255,0.95), 0 2px 3px rgba(86,70,60,0.12)" }}>
        {first}
      </p>
      {last && (
        <p
          className="whitespace-nowrap bg-linear-to-r from-sunset via-coral to-violet bg-clip-text text-transparent"
          style={{ ...style, filter: "drop-shadow(0 1px 0 rgba(255,255,255,0.9))" }}
        >
          {last}
        </p>
      )}
    </div>
  );
}
