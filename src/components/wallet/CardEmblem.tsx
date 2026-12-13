import type { ReactNode } from "react";
import type { CategoryId } from "@/lib/types";

const INK = "#4A4358";
const BLUSH = "#FF9FA8";

/** Two dot eyes, a tiny smile and optional blush: the shared kawaii face. */
function Face({ x, y, scale = 1, blush = true }: { x: number; y: number; scale?: number; blush?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="-5" cy="0" r="1.7" fill={INK} />
      <circle cx="5" cy="0" r="1.7" fill={INK} />
      <path d="M-2.4 3.2 Q0 5.4 2.4 3.2" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      {blush && (
        <>
          <ellipse cx="-8.4" cy="3.6" rx="2.2" ry="1.4" fill={BLUSH} opacity="0.7" />
          <ellipse cx="8.4" cy="3.6" rx="2.2" ry="1.4" fill={BLUSH} opacity="0.7" />
        </>
      )}
    </g>
  );
}

function Sparkle({ x, y, s = 1, fill = "#FFE27A" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -4 L1.2 -1.2 L4 0 L1.2 1.2 L0 4 L-1.2 1.2 L-4 0 L-1.2 -1.2 Z"
      fill={fill}
    />
  );
}

/** Gacha capsule: the "let fate choose" card. */
function Capsule() {
  return (
    <>
      <circle cx="24" cy="26" r="14.5" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <path d="M9.5 26 a14.5 14.5 0 0 1 29 0 Z" fill="#FF9FB5" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9.5 26 H38.5" stroke={INK} strokeWidth="1.6" />
      <ellipse cx="18" cy="17" rx="3.4" ry="2" fill="#fff" opacity="0.8" transform="rotate(-30 18 17)" />
      <Face x={24} y={32} scale={0.9} />
      <Sparkle x={38} y={11} s={1.2} />
      <Sparkle x={9} y={12} s={0.8} fill="#BFA8FF" />
    </>
  );
}

/** Paint palette with a cheerful face: "My Own Hobby". */
function Palette() {
  return (
    <>
      <path
        d="M24 9 C 13 9 7 16.5 7 25 C 7 34 14.5 39 22 39 C 26 39 27 36.5 25.6 34.2 C 24 31.6 25.8 29 29 29 H35 C 39.6 29 41.5 26 41.5 22.5 C 41.5 14.5 34 9 24 9 Z"
        fill="#FFE9C9"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="15" cy="19" r="3" fill="#FF8FA3" />
      <circle cx="23" cy="15" r="3" fill="#7ED6C4" />
      <circle cx="32" cy="17.5" r="3" fill="#8EB8FF" />
      <circle cx="35.5" cy="24" r="2.6" fill="#FFD36A" />
      <Face x={20} y={27.5} scale={0.85} />
    </>
  );
}

/** Two happy friends side by side with a heart. */
function Friends() {
  return (
    <>
      <circle cx="16" cy="28" r="10" fill="#FFD7A8" stroke={INK} strokeWidth="1.6" />
      <circle cx="32" cy="28" r="10" fill="#FFB8CE" stroke={INK} strokeWidth="1.6" />
      <path d="M8 20 Q16 12 24 19" fill="#C99B7A" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M24 19 Q32 12 40 20" fill="#FFB347" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <Face x={16} y={28} scale={0.7} />
      <Face x={32} y={28} scale={0.7} />
      <path
        d="M24 14 c -1.6 -3 -6 -1.8 -4.4 1.6 c 1 2 4.4 4 4.4 4 s 3.4 -2 4.4 -4 c 1.6 -3.4 -2.8 -4.6 -4.4 -1.6 z"
        fill="#FF6F91"
        stroke={INK}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </>
  );
}

/** Popcorn bucket: "Home Movie Night". */
function Popcorn() {
  return (
    <>
      <circle cx="15" cy="15" r="5.5" fill="#FFF3C4" stroke={INK} strokeWidth="1.4" />
      <circle cx="24" cy="12" r="6" fill="#FFF3C4" stroke={INK} strokeWidth="1.4" />
      <circle cx="33" cy="15" r="5.5" fill="#FFF3C4" stroke={INK} strokeWidth="1.4" />
      <circle cx="20" cy="18" r="4.6" fill="#FFE9A0" stroke={INK} strokeWidth="1.4" />
      <circle cx="29" cy="18" r="4.6" fill="#FFE9A0" stroke={INK} strokeWidth="1.4" />
      <path d="M10 19 H38 L34.5 41 H13.5 Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17 19 L18.2 41 M24 19 V41 M31 19 L29.8 41" stroke="#FF8FA3" strokeWidth="3.6" />
      <path d="M10 19 H38 L34.5 41 H13.5 Z" fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <Face x={24} y={30} scale={0.85} />
    </>
  );
}

/** Little car on a trip: "Domestic Trip". */
function Car() {
  return (
    <>
      <path
        d="M7 30 C7 26 9 24 12 23.5 L16 16.5 C17 15 18.5 14.5 20 14.5 H29 C30.5 14.5 32 15 33 16.5 L36.5 23.5 C40 24 42 26 42 30 V33 H7 Z"
        fill="#9ED0FF"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M17.8 17.5 L15 23 H23 V17 H19.5 Z M26 17 V23 H34 L31.2 17.5 Z" fill="#fff" opacity="0.9" />
      <circle cx="15" cy="34" r="5" fill={INK} />
      <circle cx="34" cy="34" r="5" fill={INK} />
      <circle cx="15" cy="34" r="2" fill="#fff" />
      <circle cx="34" cy="34" r="2" fill="#fff" />
      <Face x={24.5} y={28.5} scale={0.8} />
      <circle cx="40" cy="27" r="1.6" fill="#FFE27A" />
      <Sparkle x={41} y={12} s={0.9} fill="#FFFFFF" />
    </>
  );
}

/** Paper airplane / plane with a cloud: "Best-Value Overseas Trip". */
function Plane() {
  return (
    <>
      <path d="M4 36 Q10 30 16 33 Q20 29 26 32 Q30 31 32 36 Z" fill="#fff" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <g transform="rotate(-18 24 22)">
        <path
          d="M8 22 C8 18 12 17 16 17 H30 C36 17 42 20 42 22 C42 24 36 27 30 27 H16 C12 27 8 26 8 22 Z"
          fill="#fff"
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M18 17 L14 8 H20 L27 17 Z" fill="#FFB8CE" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M18 27 L14 36 H20 L27 27 Z" fill="#FFB8CE" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M8 22 C8 19 11 18 13 18 L13 26 C11 26 8 25 8 22 Z" fill="#FF8FA3" opacity="0.9" />
        <circle cx="33" cy="21.5" r="2" fill="#9ED0FF" stroke={INK} strokeWidth="1" />
        <circle cx="26" cy="21.5" r="2" fill="#9ED0FF" stroke={INK} strokeWidth="1" />
      </g>
      <Sparkle x={40} y={11} s={1} />
    </>
  );
}

/** Coffee cup with steam heart: "Solo Cafe Hopping". */
function Coffee() {
  return (
    <>
      <path d="M9 21 H34 V30 C34 37 29 41 21.5 41 C14 41 9 37 9 30 Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M11 22 H32 V25 H11 Z" fill="#D9A47C" />
      <path d="M34 24 H37.5 C40.5 24 40.5 32 37 32 H33.5" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <Face x={21.5} y={31} scale={0.85} />
      <path
        d="M21 17 c -0.8 -1.7 -3.2 -1 -2.5 1 c 0.6 1.1 2.5 2.2 2.5 2.2 s 1.9 -1.1 2.5 -2.2 c 0.7 -2 -1.7 -2.7 -2.5 -1 z"
        fill="#FF6F91"
      />
      <path d="M14.5 15 Q13 12 14.8 9.5 M28 15 Q26.5 12 28.3 9.5" fill="none" stroke="#C9BFD9" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

const EMBLEMS: Record<CategoryId, () => ReactNode> = {
  aiChoice: Capsule,
  hobby: Palette,
  friends: Friends,
  movie: Popcorn,
  domestic: Car,
  overseas: Plane,
  cafe: Coffee,
};

/**
 * Cute sticker-style emblem that replaces the credit-card chip. Each card concept gets its own character
 * on a soft glass plate.
 */
export function CardEmblem({ id, size = 52 }: { id: CategoryId; size?: number }) {
  const Art = EMBLEMS[id];
  return (
    <span
      aria-hidden
      data-testid={`emblem-${id}`}
      className="inline-flex shrink-0 items-center justify-center rounded-[18px] bg-white/55 shadow-[inset_0_2px_0_rgba(255,255,255,1),inset_0_-3px_4px_rgba(86,70,60,0.12),0_3px_0_rgba(86,70,60,0.2),0_9px_12px_-4px_rgba(86,70,60,0.32)] ring-1 ring-white/80"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 48 48" width={size * 0.86} height={size * 0.86}>
        <Art />
      </svg>
    </span>
  );
}
