"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { RippleButton } from "@/components/common/RippleButton";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useT } from "@/hooks/useT";
import { useAppStore } from "@/store/useAppStore";

/** First-run tip timeline (ms after the lobby first appears). */
const FADE_IN_AT = 500;
const SHATTER_AT = 2000;
const GONE_AT = 3500;
const SHATTER_SECONDS = (GONE_AT - SHATTER_AT) / 1000;

const COLS = 6;
const ROWS = 4;
const SPARKLES = 18;
const SPARKLE_COLORS = ["#FFE27A", "#FFB5D0", "#C9B8FF", "#9FD9D0", "#FFFFFF", "#FFC68E"];

type Phase = "idle" | "in" | "shatter" | "done";

interface Shard {
  col: number;
  row: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  delay: number;
  duration: number;
}

interface Sparkle {
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  rotate: number;
}

/** Small deterministic generator, so the burst looks the same on every device and render. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShards(): Shard[] {
  const random = seeded(20261214);
  const shards: Shard[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      // Direction from the centre of the box to this tile, plus some jitter: the pieces burst outwards and fall.
      const dx = (col + 0.5) / COLS - 0.5;
      const dy = (row + 0.5) / ROWS - 0.5;
      const length = Math.hypot(dx, dy) || 1;
      const push = 130 + random() * 170;
      shards.push({
        col,
        row,
        x: (dx / length) * push + (random() - 0.5) * 70,
        y: (dy / length) * push * 0.7 + 90 + random() * 190,
        rotate: (random() < 0.5 ? -1 : 1) * (110 + random() * 330),
        scale: 0.25 + random() * 0.25,
        delay: random() * 0.12,
        duration: SHATTER_SECONDS - 0.14 - random() * 0.1,
      });
    }
  }
  return shards;
}

function buildSparkles(): Sparkle[] {
  const random = seeded(77421);
  return Array.from({ length: SPARKLES }, (_, index) => {
    const angle = (index / SPARKLES) * Math.PI * 2 + (random() - 0.5) * 0.5;
    const distance = 110 + random() * 150;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance * 0.8,
      size: 9 + random() * 13,
      color: SPARKLE_COLORS[index % SPARKLE_COLORS.length],
      delay: random() * 0.18,
      duration: 0.9 + random() * 0.5,
      rotate: (random() - 0.5) * 240,
    };
  });
}

const BOX_CLASS = "rounded-3xl paper p-4 shadow-lift";

function TipContent({ interactive, onDismiss }: { interactive: boolean; onDismiss: () => void }) {
  const { t } = useT();
  return (
    <>
      <p className="text-base font-extrabold">{t("spotlight.title")}</p>
      <p className="mt-1 text-sm text-muted">{t("spotlight.body")}</p>
      <RippleButton
        data-testid={interactive ? "spotlight-dismiss" : undefined}
        tabIndex={interactive ? undefined : -1}
        className="mt-3 w-full"
        onClick={onDismiss}
      >
        {t("common.gotIt")}
      </RippleButton>
    </>
  );
}

/** The tip broken into glass-like pieces that burst outwards, fall and fade, with a shower of sparkles. */
function Shatter({ width, height }: { width: number; height: number }) {
  const shards = useMemo(() => buildShards(), []);
  const sparkles = useMemo(() => buildSparkles(), []);
  const tileWidth = width / COLS;
  const tileHeight = height / ROWS;
  return (
    <div className="relative" style={{ width, height }} data-testid="spotlight-shatter" aria-hidden>
      {/* soft flash where the box breaks */}
      <motion.div
        className="absolute inset-0 rounded-3xl"
        style={{ background: "radial-gradient(circle, rgba(255,255,255,0.95), rgba(255,226,122,0.55) 45%, rgba(255,255,255,0) 72%)" }}
        initial={{ opacity: 0.9, scale: 0.7 }}
        animate={{ opacity: 0, scale: 1.7 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      />
      {shards.map((shard) => (
        <motion.div
          key={`${shard.row}-${shard.col}`}
          data-testid="spotlight-shard"
          className="absolute overflow-hidden"
          style={{
            left: shard.col * tileWidth,
            top: shard.row * tileHeight,
            width: tileWidth + 0.5,
            height: tileHeight + 0.5,
            filter: "drop-shadow(0 3px 4px rgba(86,70,60,0.28))",
          }}
          initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
          animate={{ x: shard.x, y: shard.y, rotate: shard.rotate, scale: shard.scale, opacity: [1, 1, 0] }}
          transition={{
            x: { duration: shard.duration, delay: shard.delay, ease: [0.15, 0.7, 0.3, 1] },
            y: { duration: shard.duration, delay: shard.delay, ease: [0.45, 0, 0.9, 0.55] },
            rotate: { duration: shard.duration, delay: shard.delay, ease: "easeOut" },
            scale: { duration: shard.duration, delay: shard.delay, ease: "easeIn" },
            opacity: { duration: shard.duration, delay: shard.delay, times: [0, 0.55, 1], ease: "linear" },
          }}
        >
          <div
            className={`pointer-events-none absolute ${BOX_CLASS}`}
            style={{ left: -shard.col * tileWidth, top: -shard.row * tileHeight, width, height }}
          >
            <TipContent interactive={false} onDismiss={() => undefined} />
          </div>
        </motion.div>
      ))}
      {sparkles.map((sparkle, index) => (
        <motion.svg
          key={index}
          viewBox="-12 -12 24 24"
          className="absolute"
          style={{ left: "50%", top: "50%", width: sparkle.size, height: sparkle.size, marginLeft: -sparkle.size / 2, marginTop: -sparkle.size / 2 }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
          animate={{ x: sparkle.x, y: sparkle.y, scale: [0, 1.25, 0.3], opacity: [0, 1, 0], rotate: sparkle.rotate }}
          transition={{ duration: sparkle.duration, delay: sparkle.delay, ease: "easeOut", times: [0, 0.35, 1] }}
        >
          <path d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3Z" fill={sparkle.color} />
        </motion.svg>
      ))}
    </div>
  );
}

/**
 * First-run sample: the "Try the gacha!" tip appears in the middle of the screen 0.5 s after the lobby opens,
 * fades in slowly, shatters into glittering pieces from 2.0 s and is completely gone at 3.5 s. It plays once
 * (the "seen" flag is stored when it ends or is dismissed) and never blocks taps.
 */
export function Spotlight() {
  const hydrated = useAppStore((state) => state.hydrated);
  const seen = useAppStore((state) => state.tutorialSeen);
  const setSeen = useAppStore((state) => state.setTutorialSeen);
  const screen = useAppStore((state) => state.screen);
  const modal = useAppStore((state) => state.modal);
  const { reduced } = useMotionPreference();
  const { t } = useT();
  const [phase, setPhase] = useState<Phase>("idle");
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const active = hydrated && !seen && screen === "lobby" && modal === null;

  useEffect(() => {
    if (!active) return;
    const timers = [
      window.setTimeout(() => setPhase("in"), FADE_IN_AT),
      window.setTimeout(() => {
        const box = boxRef.current;
        if (box) setSize({ width: box.offsetWidth, height: box.offsetHeight });
        setPhase("shatter");
      }, SHATTER_AT),
      window.setTimeout(() => {
        setPhase("done");
        setSeen();
      }, GONE_AT),
    ];
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setPhase("idle");
    };
  }, [active, setSeen]);

  if (phase === "idle" || phase === "done") return null;

  const dismiss = () => {
    setPhase("done");
    setSeen();
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[60] flex items-center justify-center"
      data-testid="spotlight"
      role="dialog"
      aria-label={t("spotlight.title")}
    >
      {phase === "in" && (
        <motion.div
          ref={boxRef}
          className={`pointer-events-auto ${BOX_CLASS}`}
          style={{ width: "min(18rem, 86%)" }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduced ? 0.4 : 1, ease: [0.22, 1, 0.36, 1] }}
        >
          <TipContent interactive onDismiss={dismiss} />
        </motion.div>
      )}
      {phase === "shatter" && size && !reduced && <Shatter width={size.width} height={size.height} />}
      {phase === "shatter" && size && reduced && (
        <motion.div
          className={BOX_CLASS}
          style={{ width: size.width }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: SHATTER_SECONDS * 0.8, ease: "easeOut" }}
        >
          <TipContent interactive={false} onDismiss={() => undefined} />
        </motion.div>
      )}
    </div>
  );
}
