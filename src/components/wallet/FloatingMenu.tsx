"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useDragControls, useMotionValue } from "framer-motion";
import {
  Award,
  Crown,
  Download,
  Fingerprint,
  FlaskConical,
  House,
  Languages,
  Menu,
  MonitorSmartphone,
  RotateCcw,
  Stamp,
  UserRound,
  X,
} from "lucide-react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { useT } from "@/hooks/useT";
import { LANG_SHORT } from "@/i18n";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import { LANGS, LAYOUT_MODES } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";

const BUTTON = 56;
const MARGIN = 12;
const TAP_SLOP = 6;
const RAPID_WINDOW_MS = 3000;

interface MenuItem {
  id: string;
  icon: ReactNode;
  label: string;
  hint?: string;
  keepOpen?: boolean;
  onSelect: () => void;
}

/**
 * Draggable, edge-snapping floating menu.
 * - Drag anywhere; on release it springs to the nearest left/right edge.
 * - A tap (movement < 6px) toggles the menu. Five rapid taps unlock "Curious Explorer".
 */
export function FloatingMenu() {
  const { t, lang } = useT();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const dragControls = useDragControls();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [side, setSide] = useState<"left" | "right">("right");
  const [open, setOpen] = useState(false);
  const [below, setBelow] = useState(true);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const taps = useRef<number[]>([]);
  const placed = useRef(false);

  const navigate = useAppStore((state) => state.navigate);
  const screen = useAppStore((state) => state.screen);
  const setLang = useAppStore((state) => state.setLang);
  const layoutMode = useAppStore((state) => state.layoutMode);
  const setLayoutMode = useAppStore((state) => state.setLayoutMode);
  const openModal = useAppStore((state) => state.openModal);
  const resetOrder = useAppStore((state) => state.resetOrder);
  const unlockBadge = useAppStore((state) => state.unlockBadge);
  const { canInstall, install } = useInstallPrompt();

  // Measure the stage and place the button on the right edge the first time.
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element) return;
    const measure = () => {
      const w = element.clientWidth;
      const h = element.clientHeight;
      setSize({ w, h });
      if (!placed.current && w > 0) {
        placed.current = true;
        x.set(w - BUTTON - MARGIN);
        y.set(Math.round(h * 0.62));
      } else if (w > 0) {
        const edge = x.get() + BUTTON / 2 < w / 2 ? MARGIN : w - BUTTON - MARGIN;
        x.set(edge);
        y.set(Math.min(Math.max(y.get(), MARGIN), h - BUTTON - MARGIN));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [x, y]);

  const updateOrientation = useCallback(() => {
    setBelow(y.get() < size.h / 2);
  }, [size.h, y]);

  const snapToEdge = useCallback(() => {
    if (size.w === 0) return;
    const center = x.get() + BUTTON / 2;
    const toLeft = center < size.w / 2;
    setSide(toLeft ? "left" : "right");
    animate(x, toLeft ? MARGIN : size.w - BUTTON - MARGIN, springs.bouncy);
    const clampedY = Math.min(Math.max(y.get(), MARGIN), size.h - BUTTON - MARGIN);
    animate(y, clampedY, springs.soft);
    setBelow(clampedY < size.h / 2);
  }, [size.h, size.w, x, y]);

  const registerTap = useCallback(() => {
    const now = Date.now();
    taps.current = [...taps.current.filter((time) => now - time < RAPID_WINDOW_MS), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      unlockBadge("curiousExplorer");
    }
  }, [unlockBadge]);

  const cycleLang = () => {
    const next = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];
    setLang(next);
  };
  const cycleLayout = () => {
    const next = LAYOUT_MODES[(LAYOUT_MODES.indexOf(layoutMode) + 1) % LAYOUT_MODES.length];
    setLayoutMode(next);
  };

  const items: MenuItem[] = [
    {
      id: "home",
      icon: <House size={18} />,
      label: t("menu.home"),
      onSelect: () => navigate("lobby"),
    },
    { id: "traits", icon: <Fingerprint size={18} />, label: t("menu.traits"), onSelect: () => navigate("traits") },
    { id: "mypage", icon: <UserRound size={18} />, label: t("menu.myPage"), onSelect: () => navigate("mypage") },
    {
      id: "language",
      icon: <Languages size={18} />,
      label: t("menu.language"),
      hint: LANG_SHORT[lang],
      keepOpen: true,
      onSelect: cycleLang,
    },
    {
      id: "layout",
      icon: <MonitorSmartphone size={18} />,
      label: t("menu.layout"),
      hint: t(`layout.${layoutMode}`),
      keepOpen: true,
      onSelect: cycleLayout,
    },
    { id: "passport", icon: <Stamp size={18} />, label: t("menu.passport"), onSelect: () => openModal("passport") },
    { id: "levels", icon: <Crown size={18} />, label: t("menu.levels"), onSelect: () => openModal("levels") },
    { id: "badges", icon: <Award size={18} />, label: t("menu.badges"), onSelect: () => openModal("badges") },
    { id: "lab", icon: <FlaskConical size={18} />, label: t("menu.lab"), onSelect: () => navigate("lab") },
    { id: "reset", icon: <RotateCcw size={18} />, label: t("menu.reset"), onSelect: () => resetOrder() },
  ];
  if (canInstall) {
    items.push({ id: "install", icon: <Download size={18} />, label: t("menu.install"), onSelect: () => void install() });
  }
  const visibleItems = screen === "lobby" ? items : items.filter((item) => item.id !== "reset");
  const orderedItems = below ? visibleItems : [...visibleItems].reverse();

  return (
    <div ref={wrapperRef} className="pointer-events-none absolute inset-0 z-40">
      <motion.div
        drag
        dragListener={false}
        dragControls={dragControls}
        dragMomentum={false}
        dragElastic={0.12}
        dragConstraints={wrapperRef}
        style={{ x, y, width: BUTTON, height: BUTTON }}
        className="pointer-events-auto absolute top-0 left-0"
        onDragStart={() => setOpen(false)}
        onDrag={updateOrientation}
        onDragEnd={snapToEdge}
      >
        <motion.button
          type="button"
          data-testid="floating-menu-button"
          style={{ touchAction: "none" }}
          onPointerDown={(event) => {
            pointerStart.current = { x: event.clientX, y: event.clientY };
            dragControls.start(event);
          }}
          onPointerUp={(event) => {
            const start = pointerStart.current;
            pointerStart.current = null;
            if (!start) return;
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < TAP_SLOP) {
              setOpen((value) => !value);
              registerTap();
            }
          }}
          data-spotlight="menu"
          aria-label={open ? t("menu.close") : t("menu.open")}
          aria-expanded={open}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setOpen((value) => !value);
              registerTap();
            }
          }}
          whileTap={{ scale: 0.9 }}
          animate={open ? { rotate: 90 } : { rotate: 0, scale: [1, 1.05, 1] }}
          transition={open ? springs.snappy : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="gloss relative flex size-14 items-center justify-center rounded-full bg-linear-to-br from-violet to-coral text-white shadow-lift"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={open ? "close" : "open"}
              initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
              transition={{ duration: 0.15 }}
              className="flex"
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>

        <AnimatePresence>
          {open && (
            <motion.ul
              role="menu"
              data-testid="floating-menu-panel"
              className={cn(
                "absolute flex w-max flex-col gap-2",
                below ? "top-[calc(100%+10px)]" : "bottom-[calc(100%+10px)]",
                side === "right" ? "right-0 items-end" : "left-0 items-start",
              )}
              initial="closed"
              animate="open"
              exit="closed"
              variants={{
                open: { transition: { staggerChildren: 0.04 } },
                closed: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
              }}
            >
              {orderedItems.map((item) => (
                <motion.li
                  key={item.id}
                  role="none"
                  variants={{
                    closed: { opacity: 0, scale: 0.4, y: below ? -16 : 16 },
                    open: { opacity: 1, scale: 1, y: 0, transition: springs.snappy },
                  }}
                  style={{ transformOrigin: side === "right" ? "right center" : "left center" }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    data-testid={`menu-${item.id}`}
                    onClick={() => {
                      item.onSelect();
                      if (!item.keepOpen) setOpen(false);
                    }}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-full paper px-4 text-sm font-bold text-ink shadow-lift active:scale-95",
                      side === "right" && "flex-row-reverse",
                    )}
                  >
                    <span className="text-violet">{item.icon}</span>
                    <span className="whitespace-nowrap">{item.label}</span>
                    {item.hint && (
                      <span className="rounded-full well px-2 py-0.5 text-[11px] font-extrabold text-muted">
                        {item.hint}
                      </span>
                    )}
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
