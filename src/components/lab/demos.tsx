"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Reorder, animate, motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import { Bell, ChevronDown, Dices, Heart, Sparkles, Star } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { BadgeMedal } from "@/components/gamification/BadgeMedal";
import { StampArt } from "@/components/gamification/StampArt";
import { EnergyDial, MoodFace } from "@/components/quest/EnergyDial";
import { WalletCard } from "@/components/wallet/WalletCard";
import { useCountUp } from "@/hooks/useCountUp";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { fireConfetti, fireFirework, fireSparkBurst } from "@/lib/effects";
import { shakeKeyframes, springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

/* ---------- shared bits ---------- */

function Box({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-canvas", className)}>
      {children}
    </div>
  );
}

/* ---------- Navigation ---------- */

function SlideDemo() {
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const go = () => {
    setDirection(page === 0 ? 1 : -1);
    setPage(page === 0 ? 1 : 0);
  };
  return (
    <Box>
      <motion.div
        key={page}
        initial={{ opacity: 0, x: direction * 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={springs.soft}
        className={cn("rounded-2xl px-6 py-4 text-lg font-black text-white", page === 0 ? "bg-sunset" : "bg-violet")}
      >
        {page === 0 ? "Screen A" : "Screen B"}
      </motion.div>
      <button type="button" onClick={go} className="absolute right-2 bottom-2 rounded-full bg-white px-3 py-1 text-xs font-bold shadow-soft">
        →
      </button>
    </Box>
  );
}

function HeroDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Box>
      <motion.button
        type="button"
        layout
        onClick={() => setOpen((value) => !value)}
        transition={springs.soft}
        className="bg-linear-to-br from-sunset to-coral text-white"
        style={{ width: open ? "92%" : 96, height: open ? 112 : 64, borderRadius: open ? 20 : 18 }}
      >
        <motion.span layout="position" className="text-sm font-black">
          {open ? "Expanded!" : "Tap me"}
        </motion.span>
      </motion.button>
    </Box>
  );
}

function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Box>
      <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-full bg-white px-4 py-2 text-xs font-bold shadow-soft">
        {open ? "Close" : "Open"}
      </button>
      <motion.div
        initial={false}
        animate={{ x: open ? 0 : "100%" }}
        transition={springs.soft}
        className="absolute inset-y-0 right-0 w-1/2 bg-lavender p-3 text-xs font-bold shadow-lift"
      >
        Drawer
      </motion.div>
    </Box>
  );
}

function AccordionDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Box className="items-start p-3">
      <div className="w-full rounded-2xl bg-white p-3 shadow-soft">
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-sm font-bold">
          Details
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <ChevronDown size={16} aria-hidden />
          </motion.span>
        </button>
        <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} className="overflow-hidden text-xs text-muted">
          <p className="pt-2">Hidden content slides open smoothly.</p>
        </motion.div>
      </div>
    </Box>
  );
}

/* ---------- Feedback ---------- */

function ScaleDownDemo() {
  return (
    <Box>
      <motion.button type="button" whileTap={{ scale: 0.9 }} className="rounded-2xl bg-ink px-6 py-3 text-sm font-extrabold text-white">
        Press and hold
      </motion.button>
    </Box>
  );
}

function RippleDemo() {
  return (
    <Box>
      <RippleButton className="px-6 py-3 text-sm font-extrabold">Tap anywhere on me</RippleButton>
    </Box>
  );
}

function ShakeDemo() {
  const [n, setN] = useState(0);
  return (
    <Box>
      <motion.div
        key={n}
        animate={n === 0 ? undefined : { x: shakeKeyframes }}
        transition={{ duration: 0.45 }}
        className="rounded-2xl border-2 border-coral bg-white px-4 py-2 text-sm font-bold text-coral"
      >
        Nickname required
      </motion.div>
      <button type="button" onClick={() => setN((v) => v + 1)} className="absolute right-2 bottom-2 rounded-full bg-white px-3 py-1 text-xs font-bold shadow-soft">
        Shake
      </button>
    </Box>
  );
}

function ToastDemo() {
  const pushToast = useAppStore((state) => state.pushToast);
  return (
    <Box>
      <RippleButton onClick={() => pushToast("toast.questSaved")} className="px-5 py-3 text-sm font-extrabold">
        Show toast
      </RippleButton>
    </Box>
  );
}

function BadgeBounceDemo() {
  const [n, setN] = useState(0);
  return (
    <Box>
      <button type="button" onClick={() => setN((v) => v + 1)} className="relative flex size-14 items-center justify-center rounded-full bg-white shadow-soft">
        <Bell size={22} aria-hidden />
        <motion.span
          key={n}
          initial={{ scale: 0.3 }}
          animate={{ scale: [0.3, 1.5, 0.9, 1] }}
          transition={{ duration: 0.45 }}
          className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white"
        >
          {n}
        </motion.span>
      </button>
    </Box>
  );
}

/* ---------- Attention ---------- */

function BreathingDemo() {
  return (
    <Box>
      <div className="relative">
        <span aria-hidden className="animate-halo absolute inset-0 rounded-full bg-sunset/50" />
        <div className="animate-breathing relative rounded-full bg-linear-to-r from-sunset to-coral px-6 py-3 text-sm font-extrabold text-white">
          Spin
        </div>
      </div>
    </Box>
  );
}

function PulseDemo() {
  return (
    <Box>
      <div className="animate-pulse-soft flex size-12 items-center justify-center rounded-full bg-coral text-white">
        <Heart size={22} fill="currentColor" aria-hidden />
      </div>
    </Box>
  );
}

function GlowDemo() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--gx", `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty("--gy", `${event.clientY - rect.top}px`);
      }}
      className="relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-ink text-sm font-bold text-white"
      style={{ backgroundImage: "radial-gradient(160px circle at var(--gx, 50%) var(--gy, 50%), rgba(255,122,47,0.65), transparent 70%)" }}
    >
      Move your pointer here
    </div>
  );
}

function FloatingDemo() {
  return (
    <Box>
      <div className="animate-float flex size-14 items-center justify-center rounded-3xl bg-linear-to-br from-violet to-coral text-white shadow-lift">
        <Sparkles size={26} aria-hidden />
      </div>
    </Box>
  );
}

function WobbleDemo() {
  return (
    <Box>
      <div className="animate-wobble flex size-14 items-center justify-center rounded-3xl bg-sunset text-white">
        <Bell size={26} aria-hidden />
      </div>
    </Box>
  );
}

function SpotlightDemo() {
  const [on, setOn] = useState(true);
  return (
    <Box>
      <button type="button" onClick={() => setOn((v) => !v)} className="relative z-10 rounded-full bg-sunset px-4 py-2 text-xs font-extrabold text-white">
        Target
      </button>
      <motion.div
        aria-hidden
        initial={false}
        animate={{ opacity: on ? 1 : 0 }}
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(circle at 50% 50%, transparent 0, transparent 36px, rgba(30,41,59,0.6) 62px)" }}
      />
    </Box>
  );
}

/* ---------- State & depth ---------- */

function FlipDemo() {
  const [flipped, setFlipped] = useState(false);
  return (
    <Box>
      <button type="button" onClick={() => setFlipped((v) => !v)} className="h-20 w-28" style={{ perspective: 600 }}>
        <motion.div
          className="relative size-full"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={springs.soft}
        >
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-sunset text-2xl font-black text-white" style={{ backfaceVisibility: "hidden" }}>
            E
          </div>
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl bg-violet text-2xl font-black text-white"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            I
          </div>
        </motion.div>
      </button>
    </Box>
  );
}

function MorphDemo() {
  const [energy, setEnergy] = useState(20);
  useEffect(() => {
    const id = window.setInterval(() => setEnergy((v) => (v >= 90 ? 10 : v + 35)), 1100);
    return () => window.clearInterval(id);
  }, []);
  return (
    <Box>
      <MoodFace energy={energy} size={84} />
    </Box>
  );
}

function LiquidDemo() {
  const [energy, setEnergy] = useState(35);
  useEffect(() => {
    const id = window.setInterval(() => setEnergy((v) => (v >= 90 ? 15 : v + 25)), 1400);
    return () => window.clearInterval(id);
  }, []);
  return (
    <Box className="h-40">
      <EnergyDial energy={energy} size={130} />
    </Box>
  );
}

function GradientMotionDemo() {
  return (
    <div className="gradient-flow flex h-32 items-center justify-center rounded-2xl text-sm font-extrabold text-white">
      Flowing gradient
    </div>
  );
}

function TiltDemo() {
  return (
    <Box className="h-44 p-3">
      <div className="w-56">
        <WalletCard category={CATEGORY_BY_ID.movie} height={128} showDetails={false} />
      </div>
    </Box>
  );
}

function ParallaxDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: ref });
  const back = useTransform(scrollY, [0, 160], [0, 40]);
  const front = useTransform(scrollY, [0, 160], [0, -30]);
  return (
    <div ref={ref} className="relative h-32 overflow-y-auto rounded-2xl bg-lavender">
      <div className="relative h-72">
        <motion.div style={{ y: back }} className="absolute top-4 left-6 size-16 rounded-full bg-sunset/70" />
        <motion.div style={{ y: front }} className="absolute top-12 left-20 size-12 rounded-2xl bg-violet" />
        <p className="absolute top-2 right-3 text-[11px] font-bold text-muted">Scroll me</p>
      </div>
    </div>
  );
}

function GlassDemo() {
  return (
    <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-sunset via-coral to-violet">
      <motion.div
        animate={{ x: [-30, 30, -30] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="glass rounded-2xl px-5 py-3 text-sm font-extrabold text-white"
      >
        Frosted glass
      </motion.div>
    </div>
  );
}

/* ---------- Loading & data ---------- */

function SpinnerDemo() {
  return (
    <Box>
      <div className="animate-spin-slow flex size-14 items-center justify-center rounded-full bg-sun text-sunset">
        <Star size={28} fill="currentColor" aria-hidden />
      </div>
    </Box>
  );
}

function ShimmerDemo() {
  return (
    <Box className="flex-col gap-2 px-6">
      {[100, 80, 60].map((w) => (
        <div key={w} className="shimmer h-3 rounded-full bg-line" style={{ width: `${w}%` }} />
      ))}
    </Box>
  );
}

function ProgressDemo() {
  return (
    <Box className="px-6">
      <div className="h-3 w-full overflow-hidden rounded-full bg-line">
        <motion.div
          className="h-full rounded-full bg-linear-to-r from-mint to-violet"
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: 2.2, ease: "easeInOut" }}
        />
      </div>
    </Box>
  );
}

function CountUpDemo() {
  const [target, setTarget] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setTarget(1280), 120);
    return () => window.clearTimeout(id);
  }, []);
  const value = useCountUp(target, 1.4);
  return (
    <Box>
      <p className="text-3xl font-black tabular-nums">{value.toLocaleString()}</p>
    </Box>
  );
}

function ChartDemo() {
  const bars = [40, 78, 55, 92, 66];
  return (
    <Box className="items-end gap-2 px-6 pb-3">
      {bars.map((h, i) => (
        <motion.div
          key={i}
          initial={{ height: 0 }}
          animate={{ height: `${h}%` }}
          transition={{ ...springs.soft, delay: i * 0.08 }}
          className="w-6 rounded-t-lg bg-linear-to-t from-violet to-sunset"
        />
      ))}
    </Box>
  );
}

/* ---------- Physics & drag ---------- */

function DragDemo() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="relative h-32 overflow-hidden rounded-2xl bg-canvas">
      <motion.div
        drag
        dragConstraints={ref}
        dragElastic={0.2}
        whileDrag={{ scale: 1.1 }}
        className="absolute top-10 left-10 flex size-12 cursor-grab items-center justify-center rounded-2xl bg-violet text-white active:cursor-grabbing"
      >
        <Dices size={22} aria-hidden />
      </motion.div>
    </div>
  );
}

function SnapEdgeDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(20);
  return (
    <div ref={ref} className="relative h-32 overflow-hidden rounded-2xl bg-canvas">
      <motion.div
        drag="x"
        dragConstraints={ref}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          const width = ref.current?.clientWidth ?? 300;
          const left = x.get() + 24 < width / 2;
          animate(x, left ? 12 : width - 48 - 12, springs.bouncy);
        }}
        className="absolute top-10 left-0 flex size-12 cursor-grab items-center justify-center rounded-full bg-linear-to-br from-violet to-coral text-white"
      >
        <Sparkles size={20} aria-hidden />
      </motion.div>
    </div>
  );
}

function ReorderDemo() {
  const [items, setItems] = useState(["A", "B", "C"]);
  return (
    <Box className="p-3">
      <Reorder.Group axis="x" values={items} onReorder={setItems} className="m-0 flex gap-2 p-0">
        {items.map((item) => (
          <Reorder.Item key={item} value={item} className="flex size-14 cursor-grab list-none items-center justify-center rounded-2xl bg-sunset text-lg font-black text-white">
            {item}
          </Reorder.Item>
        ))}
      </Reorder.Group>
    </Box>
  );
}

function SpringDemo() {
  const [up, setUp] = useState(false);
  return (
    <Box>
      <motion.button
        type="button"
        onClick={() => setUp((v) => !v)}
        animate={{ y: up ? -24 : 18, scale: up ? 1.15 : 0.9 }}
        transition={springs.bouncy}
        className="size-14 rounded-full bg-mint shadow-lift"
        aria-label="Spring ball"
      />
    </Box>
  );
}

function SwipeDemo() {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 0, 150], [-14, 0, 14]);
  const like = useTransform(x, [20, 100], [0, 1]);
  const pass = useTransform(x, [-100, -20], [1, 0]);
  return (
    <Box>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        style={{ x, rotate }}
        onDragEnd={() => animate(x, 0, springs.bouncy)}
        className="relative flex h-24 w-36 cursor-grab items-center justify-center rounded-2xl bg-white text-sm font-bold shadow-lift"
      >
        Swipe me
        <motion.span style={{ opacity: like }} className="absolute top-1 left-2 rounded border-2 border-mint px-1 text-xs font-black text-mint">
          LIKE
        </motion.span>
        <motion.span style={{ opacity: pass }} className="absolute top-1 right-2 rounded border-2 border-coral px-1 text-xs font-black text-coral">
          PASS
        </motion.span>
      </motion.div>
    </Box>
  );
}

function MomentumDemo() {
  const [index, setIndex] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const total = 22;
    let elapsed = 0;
    for (let step = 0; step < total; step += 1) {
      const progress = step / total;
      elapsed += 45 + progress ** 3 * 260;
      timers.current.push(window.setTimeout(() => setIndex(step + 1), elapsed));
    }
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);
  const colors = ["#FFD0B0", "#C4F0E6", "#FFC9DC", "#DCD2FC", "#C6E1FC", "#FFE9A8"];
  return (
    <Box>
      <div className="size-16 rounded-3xl shadow-lift" style={{ background: colors[index % colors.length] }} />
    </Box>
  );
}

/* ---------- Reward ---------- */

function TearDemo() {
  const [torn, setTorn] = useState(false);
  return (
    <Box>
      <div className="relative w-48">
        <div className="rounded-t-xl bg-white p-3 text-center text-xs font-bold shadow-soft">Boarding pass</div>
        <div className="border-t-2 border-dotted border-slate-300" />
        <motion.div
          animate={torn ? { y: 40, rotate: 14, opacity: 0, x: 18 } : { y: 0, rotate: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeIn" }}
          className="origin-top-left rounded-b-xl bg-white p-3 text-center text-[11px] text-muted shadow-soft"
        >
          Stub
        </motion.div>
      </div>
      <button type="button" onClick={() => setTorn((v) => !v)} className="absolute right-2 bottom-2 rounded-full bg-coral px-3 py-1 text-xs font-bold text-white">
        Tear
      </button>
    </Box>
  );
}

function StampDemo() {
  return (
    <Box>
      <motion.div
        initial={{ scale: 2.4, rotate: -22, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: 0.95 }}
        transition={{ ...springs.stamp, opacity: { duration: 0.12 } }}
      >
        <StampArt category="cafe" dateText="DEC 13" size={110} />
      </motion.div>
    </Box>
  );
}

function ConfettiDemo() {
  return (
    <Box>
      <RippleButton onClick={() => void fireConfetti()} className="px-5 py-3 text-sm font-extrabold">
        Pop!
      </RippleButton>
    </Box>
  );
}

function FireworkDemo() {
  return (
    <Box>
      <RippleButton onClick={() => void fireFirework()} className="px-5 py-3 text-sm font-extrabold">
        Launch
      </RippleButton>
    </Box>
  );
}

function SparklesDemo() {
  return (
    <Box>
      <RippleButton onClick={() => void fireSparkBurst()} className="px-5 py-3 text-sm font-extrabold">
        Sparkle
      </RippleButton>
    </Box>
  );
}

function RewardBoxDemo() {
  const previewReward = useAppStore((state) => state.previewReward);
  return (
    <Box className="gap-3">
      <BadgeMedal id="fateSeeker" size={52} />
      <RippleButton onClick={() => previewReward("fateSeeker")} className="px-4 py-2 text-xs font-extrabold">
        Open box
      </RippleButton>
    </Box>
  );
}

function XpGainDemo() {
  const [target, setTarget] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setTarget(150), 300);
    return () => window.clearTimeout(id);
  }, [run]);
  const value = useCountUp(target, 1);
  return (
    <Box>
      <motion.div
        key={run}
        initial={{ opacity: 0, y: 20, scale: 0.7 }}
        animate={{ opacity: [0, 1, 1, 0.9], y: [20, -6, -10, -12], scale: [0.7, 1.15, 1, 1] }}
        transition={{ duration: 1.6 }}
        className="rounded-full bg-ink px-4 py-1.5 text-lg font-black text-white shadow-lift"
      >
        +{value} XP
      </motion.div>
      <button
        type="button"
        onClick={() => {
          setTarget(0);
          setRun((v) => v + 1);
        }}
        className="absolute right-2 bottom-2 rounded-full bg-white px-3 py-1 text-xs font-bold shadow-soft"
      >
        Again
      </button>
    </Box>
  );
}

function LevelUpDemo() {
  const previewLevelUp = useAppStore((state) => state.previewLevelUp);
  return (
    <Box>
      <RippleButton onClick={previewLevelUp} className="px-5 py-3 text-sm font-extrabold">
        Level up!
      </RippleButton>
    </Box>
  );
}

/* ---------- Ambient ---------- */

function AmbientDemo() {
  const { t } = useT();
  const ambient = useAppStore((state) => state.ambient);
  const setAmbient = useAppStore((state) => state.setAmbient);
  const modes = useMemo(() => ["off", "sparkle", "snow", "rain"] as const, []);
  return (
    <Box className="flex-wrap gap-2 p-3">
      {modes.map((mode) => (
        <button
          key={mode}
          type="button"
          data-testid={`ambient-${mode}`}
          aria-pressed={ambient === mode}
          onClick={() => setAmbient(mode)}
          className={cn(
            "min-h-9 rounded-full px-3 text-xs font-extrabold",
            ambient === mode ? "bg-ink text-white" : "bg-white text-ink shadow-soft",
          )}
        >
          {t(`lab.ambientOptions.${mode}`)}
        </button>
      ))}
    </Box>
  );
}

export type DemoId = keyof typeof DEMO_COMPONENTS;

const DEMO_COMPONENTS = {
  slide: SlideDemo,
  hero: HeroDemo,
  drawer: DrawerDemo,
  accordion: AccordionDemo,
  scaleDown: ScaleDownDemo,
  ripple: RippleDemo,
  shake: ShakeDemo,
  toast: ToastDemo,
  badgeBounce: BadgeBounceDemo,
  breathing: BreathingDemo,
  pulse: PulseDemo,
  glow: GlowDemo,
  floating: FloatingDemo,
  wobble: WobbleDemo,
  spotlight: SpotlightDemo,
  flip: FlipDemo,
  morph: MorphDemo,
  liquid: LiquidDemo,
  gradientMotion: GradientMotionDemo,
  tilt: TiltDemo,
  parallax: ParallaxDemo,
  glass: GlassDemo,
  spinner: SpinnerDemo,
  shimmer: ShimmerDemo,
  progress: ProgressDemo,
  countUp: CountUpDemo,
  chart: ChartDemo,
  drag: DragDemo,
  snapEdge: SnapEdgeDemo,
  reorder: ReorderDemo,
  spring: SpringDemo,
  swipe: SwipeDemo,
  momentum: MomentumDemo,
  tear: TearDemo,
  stamp: StampDemo,
  confetti: ConfettiDemo,
  firework: FireworkDemo,
  sparkles: SparklesDemo,
  rewardBox: RewardBoxDemo,
  xpGain: XpGainDemo,
  levelUp: LevelUpDemo,
  ambient: AmbientDemo,
} satisfies Record<string, ComponentType>;

export const DEMOS: Record<DemoId, ComponentType> = DEMO_COMPONENTS;

export const DEMO_GROUPS: { id: string; items: DemoId[] }[] = [
  { id: "navigation", items: ["slide", "hero", "drawer", "accordion"] },
  { id: "feedback", items: ["scaleDown", "ripple", "shake", "toast", "badgeBounce"] },
  { id: "attention", items: ["breathing", "pulse", "glow", "floating", "wobble", "spotlight"] },
  { id: "state", items: ["flip", "morph", "liquid", "gradientMotion", "tilt", "parallax", "glass"] },
  { id: "loading", items: ["spinner", "shimmer", "progress", "countUp", "chart"] },
  { id: "physics", items: ["drag", "snapEdge", "reorder", "spring", "swipe", "momentum"] },
  { id: "reward", items: ["tear", "stamp", "confetti", "firework", "sparkles", "rewardBox", "xpGain", "levelUp"] },
  { id: "ambient", items: ["ambient"] },
];
