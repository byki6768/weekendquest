/** Particle effects built on canvas-confetti. All of them honor reduced-motion via the library flag. */
const PALETTE = ["#FF7A2F", "#FF5E6C", "#2EC4B6", "#8B6DF6", "#FFB703", "#3B9EFF"];

type Origin = { x: number; y: number };

async function getConfetti() {
  const mod = await import("canvas-confetti");
  return mod.default;
}

export async function fireConfetti(origin: Origin = { x: 0.5, y: 0.6 }, count = 120) {
  const confetti = await getConfetti();
  confetti({
    particleCount: count,
    spread: 80,
    startVelocity: 42,
    origin,
    colors: PALETTE,
    disableForReducedMotion: true,
    zIndex: 200,
  });
}

export async function fireSparkBurst(origin: Origin = { x: 0.5, y: 0.5 }) {
  const confetti = await getConfetti();
  confetti({
    particleCount: 36,
    spread: 360,
    startVelocity: 22,
    gravity: 0.6,
    ticks: 70,
    scalar: 0.8,
    shapes: ["star"],
    origin,
    colors: ["#FFFFFF", "#FFE9A8", "#FFB703"],
    disableForReducedMotion: true,
    zIndex: 200,
  });
}

/** A multi-burst finale used for Level Up. */
export async function fireFirework() {
  const confetti = await getConfetti();
  const bursts: Array<[number, Origin]> = [
    [0, { x: 0.25, y: 0.45 }],
    [260, { x: 0.75, y: 0.4 }],
    [520, { x: 0.5, y: 0.3 }],
    [820, { x: 0.35, y: 0.35 }],
    [1050, { x: 0.65, y: 0.32 }],
  ];
  for (const [delay, origin] of bursts) {
    window.setTimeout(() => {
      confetti({
        particleCount: 70,
        spread: 360,
        startVelocity: 32,
        gravity: 0.9,
        ticks: 110,
        origin,
        colors: PALETTE,
        disableForReducedMotion: true,
        zIndex: 200,
      });
    }, delay);
  }
}

export function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Vibration is a nicety; ignore failures.
    }
  }
}
