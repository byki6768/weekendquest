import type { ReactNode } from "react";

const INK = "#4A4358";
const W = 120;
const H = 96;

function Sky({ from, to }: { from: string; to: string }) {
  const id = `sky-${from.replace("#", "")}-${to.replace("#", "")}`;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
    </>
  );
}

function Cloud({ x, y, s = 1, fill = "#fff" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill} opacity="0.95">
      <circle cx="0" cy="0" r="7" />
      <circle cx="9" cy="-4" r="9" />
      <circle cx="19" cy="0" r="7" />
      <rect x="0" y="0" width="19" height="7" rx="3.5" />
    </g>
  );
}

function Sun({ x, y, r = 9, fill = "#FFE08A" }: { x: number; y: number; r?: number; fill?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 5} fill={fill} opacity="0.35" />
      <circle cx={x} cy={y} r={r} fill={fill} />
    </g>
  );
}

function Hill({ y, fill, rx = 90 }: { y: number; fill: string; rx?: number }) {
  return <ellipse cx="60" cy={y + 40} rx={rx} ry="40" fill={fill} />;
}

function Star({ x, y, s = 1, fill = "#FFF3B0" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -4 L1.2 -1.2 L4 0 L1.2 1.2 L0 4 L-1.2 1.2 L-4 0 L-1.2 -1.2 Z"
      fill={fill}
    />
  );
}

function Smile({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x - 4} cy={y} r="1.3" fill={INK} />
      <circle cx={x + 4} cy={y} r="1.3" fill={INK} />
      <path d={`M${x - 2} ${y + 2.5} Q${x} ${y + 4.5} ${x + 2} ${y + 2.5}`} fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

const SCENES: Array<() => ReactNode> = [
  // 1 Picnic on a sunny hill
  () => (
    <>
      <Sky from="#FFE7D1" to="#FFF6E5" />
      <Sun x={95} y={22} />
      <Cloud x={14} y={20} s={0.8} />
      <Hill y={52} fill="#BFE6B8" />
      <rect x="34" y="62" width="44" height="18" rx="3" fill="#FF9DB0" />
      <path d="M34 62 H78 M46 62 V80 M58 62 V80 M70 62 V80" stroke="#fff" strokeWidth="2" opacity="0.8" />
      <path d="M82 66 q8 -10 16 0 v10 h-16 z" fill="#E9B27E" />
      <path d="M84 66 q6 -8 12 0" fill="none" stroke={INK} strokeWidth="1.4" />
      <circle cx="45" cy="55" r="4.5" fill="#fff" />
    </>
  ),
  // 2 Camping tent at night
  () => (
    <>
      <Sky from="#CFC7F5" to="#EDE7FB" />
      <circle cx="94" cy="20" r="9" fill="#FFF6C9" />
      <circle cx="98" cy="17" r="8" fill="#CFC7F5" opacity="0.5" />
      <Star x={20} y={18} s={1.2} />
      <Star x={50} y={12} />
      <Star x={72} y={28} s={0.9} />
      <Hill y={60} fill="#A9CDB6" />
      <path d="M30 78 L52 40 L74 78 Z" fill="#FFB89E" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M52 40 L45 78 H59 Z" fill="#FFE2D4" />
      <path d="M86 78 q-5 -9 0 -15 q5 6 0 15" fill="#FF9F45" />
      <path d="M86 78 q-2 -5 0 -8 q2 3 0 8" fill="#FFE27A" />
    </>
  ),
  // 3 Hot air balloon
  () => (
    <>
      <Sky from="#CBE7FF" to="#EAF5FF" />
      <Cloud x={8} y={70} s={0.9} />
      <Cloud x={78} y={62} s={0.7} />
      <ellipse cx="60" cy="34" rx="22" ry="25" fill="#FF9DB0" stroke={INK} strokeWidth="1.6" />
      <path d="M60 9 C46 18 46 50 60 59 C74 50 74 18 60 9" fill="#FFE27A" opacity="0.9" />
      <path d="M44 52 L52 72 H68 L76 52" fill="none" stroke={INK} strokeWidth="1.2" />
      <rect x="52" y="72" width="16" height="10" rx="3" fill="#E9B27E" stroke={INK} strokeWidth="1.4" />
      <Star x={100} y={20} s={1.1} fill="#fff" />
    </>
  ),
  // 4 Beach umbrella
  () => (
    <>
      <Sky from="#FFF1C9" to="#FFFBEA" />
      <Sun x={98} y={20} fill="#FFD36A" />
      <rect y="62" width="120" height="34" fill="#F6E1B5" />
      <path d="M0 62 Q15 54 30 62 T60 62 T90 62 T120 62 V70 H0 Z" fill="#9ED0FF" />
      <path d="M0 68 Q15 62 30 68 T60 68 T90 68 T120 68 V74 H0 Z" fill="#C5E3FF" />
      <path d="M62 78 L58 36" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M32 40 Q58 12 86 40 Z" fill="#FF9DB0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M45 28 L48 40 M58 24 V40 M72 28 L68 40" stroke="#fff" strokeWidth="2.4" opacity="0.8" />
      <circle cx="30" cy="80" r="4" fill="#FFB347" />
    </>
  ),
  // 5 Coffee cup
  () => (
    <>
      <Sky from="#FFEBD9" to="#FFF8EE" />
      <ellipse cx="60" cy="84" rx="40" ry="6" fill="#F2DCC3" />
      <path d="M32 40 H80 V62 C80 74 72 80 56 80 C40 80 32 74 32 62 Z" fill="#fff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M80 46 H88 C96 46 96 64 87 64 H80" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="33" y="41" width="46" height="7" fill="#D9A47C" />
      <Smile x={56} y={62} />
      <path d="M44 32 Q40 24 46 18 M60 32 Q56 24 62 18 M74 32 Q70 24 76 18" fill="none" stroke="#D8CCE6" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M96 22 c-1 -2 -4 -1 -3 1.5 c1 1.5 3 2.5 3 2.5 s2 -1 3 -2.5 c1 -2.5 -2 -3.5 -3 -1.5 z" fill="#FF6F91" />
    </>
  ),
  // 6 Film clapperboard
  () => (
    <>
      <Sky from="#E3DAFB" to="#F4F0FF" />
      <Star x={20} y={20} s={1.3} fill="#fff" />
      <Star x={100} y={30} fill="#FFE27A" />
      <rect x="26" y="40" width="68" height="40" rx="5" fill="#fff" stroke={INK} strokeWidth="1.8" />
      <path d="M26 40 L36 22 H94 L84 40 Z" fill={INK} />
      <path d="M40 22 L32 40 M54 22 L46 40 M68 22 L60 40 M82 22 L74 40" stroke="#fff" strokeWidth="5" />
      <Smile x={60} y={62} />
      <rect x="34" y="70" width="18" height="3" rx="1.5" fill="#CFC7F5" />
    </>
  ),
  // 7 Little train
  () => (
    <>
      <Sky from="#CFF1E6" to="#EEFAF5" />
      <Cloud x={70} y={14} s={0.8} />
      <Hill y={62} fill="#B7E2C8" />
      <rect y="78" width="120" height="3" fill="#B7A89B" />
      <rect x="14" y="48" width="34" height="28" rx="6" fill="#FFB8CE" stroke={INK} strokeWidth="1.6" />
      <rect x="52" y="48" width="34" height="28" rx="6" fill="#FFE08A" stroke={INK} strokeWidth="1.6" />
      <rect x="88" y="40" width="22" height="36" rx="6" fill="#9ED0FF" stroke={INK} strokeWidth="1.6" />
      <rect x="20" y="54" width="10" height="9" rx="2" fill="#fff" />
      <rect x="34" y="54" width="10" height="9" rx="2" fill="#fff" />
      <rect x="58" y="54" width="10" height="9" rx="2" fill="#fff" />
      <rect x="72" y="54" width="10" height="9" rx="2" fill="#fff" />
      <rect x="94" y="46" width="12" height="10" rx="2" fill="#fff" />
      <circle cx="26" cy="78" r="4" fill={INK} />
      <circle cx="68" cy="78" r="4" fill={INK} />
      <circle cx="98" cy="78" r="4" fill={INK} />
      <circle cx="100" cy="30" r="4" fill="#fff" opacity="0.9" />
      <circle cx="108" cy="22" r="3" fill="#fff" opacity="0.7" />
    </>
  ),
  // 8 Bicycle ride
  () => (
    <>
      <Sky from="#D8EEFF" to="#F2FAFF" />
      <Sun x={24} y={22} fill="#FFD98A" />
      <Hill y={60} fill="#C9EBC2" rx={100} />
      <circle cx="40" cy="68" r="14" fill="none" stroke={INK} strokeWidth="2.4" />
      <circle cx="82" cy="68" r="14" fill="none" stroke={INK} strokeWidth="2.4" />
      <path d="M40 68 L56 46 L74 46 L82 68 M56 46 L62 68 H40 M62 68 L74 46" fill="none" stroke="#FF8FA3" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M52 44 H62 M72 42 L78 42" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <rect x="86" y="34" width="14" height="12" rx="3" fill="#FFE08A" stroke={INK} strokeWidth="1.2" transform="rotate(10 93 40)" />
    </>
  ),
  // 9 Mountains
  () => (
    <>
      <Sky from="#CBE6FF" to="#F2F9FF" />
      <Sun x={96} y={22} />
      <Cloud x={10} y={26} s={0.9} />
      <path d="M0 80 L34 30 L64 80 Z" fill="#9FB8E8" />
      <path d="M26 80 L70 24 L116 80 Z" fill="#B9A8EE" />
      <path d="M70 24 L58 41 L66 38 L70 44 L76 37 L82 41 Z" fill="#fff" />
      <path d="M34 30 L27 41 L33 38 L38 42 Z" fill="#fff" />
      <rect y="76" width="120" height="20" fill="#BDE5B8" />
      <path d="M92 76 l5 -12 l5 12 z M100 76 l4 -9 l4 9 z" fill="#7FC6A0" />
    </>
  ),
  // 10 Cat on a sofa
  () => (
    <>
      <Sky from="#FFE2EA" to="#FFF4F6" />
      <rect x="18" y="52" width="84" height="30" rx="10" fill="#CFC7F5" stroke={INK} strokeWidth="1.6" />
      <rect x="10" y="46" width="20" height="36" rx="8" fill="#B9AEEB" stroke={INK} strokeWidth="1.6" />
      <rect x="90" y="46" width="20" height="36" rx="8" fill="#B9AEEB" stroke={INK} strokeWidth="1.6" />
      <ellipse cx="60" cy="48" rx="20" ry="16" fill="#FFD7A8" stroke={INK} strokeWidth="1.6" />
      <path d="M43 38 L45 24 L54 33 M77 38 L75 24 L66 33" fill="#FFD7A8" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <Smile x={60} y={48} />
      <path d="M60 51 l-2 2 h4 z" fill="#FF8FA3" />
      <path d="M52 52 H44 M52 55 L45 58 M68 52 H76 M68 55 L75 58" stroke={INK} strokeWidth="0.9" />
      <ellipse cx="48" cy="54" rx="3" ry="1.8" fill="#FF9FA8" opacity="0.6" />
      <ellipse cx="72" cy="54" rx="3" ry="1.8" fill="#FF9FA8" opacity="0.6" />
    </>
  ),
  // 11 Kite
  () => (
    <>
      <Sky from="#CBE7FF" to="#EFF8FF" />
      <Cloud x={72} y={72} s={0.8} />
      <Cloud x={6} y={22} s={0.7} />
      <path d="M62 8 L84 32 L62 56 L40 32 Z" fill="#FFB8CE" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M62 8 L62 56 M40 32 H84" stroke="#fff" strokeWidth="1.6" />
      <path d="M62 56 Q50 66 58 76 Q68 86 56 92" fill="none" stroke={INK} strokeWidth="1.4" />
      <path d="M57 68 l-6 -3 l1 6 z M62 80 l7 -2 l-3 6 z" fill="#FFE08A" stroke={INK} strokeWidth="1" />
    </>
  ),
  // 12 Ice cream
  () => (
    <>
      <Sky from="#FFE9D6" to="#FFF7EE" />
      <Star x={22} y={24} s={1.3} fill="#fff" />
      <Star x={100} y={26} s={1.1} fill="#FFD0DC" />
      <path d="M44 50 L60 90 L76 50 Z" fill="#F3C98F" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M50 58 L68 62 M54 68 L72 66 M57 78 L66 76" stroke="#D9A560" strokeWidth="1.4" />
      <circle cx="60" cy="42" r="17" fill="#FFB8CE" stroke={INK} strokeWidth="1.6" />
      <circle cx="60" cy="26" r="13" fill="#CFF1E6" stroke={INK} strokeWidth="1.6" />
      <circle cx="60" cy="12" r="4" fill="#FF6F91" />
      <Smile x={60} y={44} />
    </>
  ),
  // 13 Sailboat
  () => (
    <>
      <Sky from="#D6EEFF" to="#F3FAFF" />
      <Sun x={98} y={20} />
      <rect y="62" width="120" height="34" fill="#9ED0FF" />
      <path d="M0 66 Q15 60 30 66 T60 66 T90 66 T120 66" fill="none" stroke="#fff" strokeWidth="2" opacity="0.8" />
      <path d="M60 14 V62" stroke={INK} strokeWidth="2" />
      <path d="M62 16 L90 56 H62 Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M58 24 L36 56 H58 Z" fill="#FFB8CE" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M32 60 H92 L84 72 H40 Z" fill="#FFE08A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M60 14 L74 18 L60 22 Z" fill="#FF6F91" />
    </>
  ),
  // 14 Ferris wheel
  () => (
    <>
      <Sky from="#F7D7EA" to="#FFF0F5" />
      <Star x={16} y={18} s={1.2} fill="#fff" />
      <Star x={104} y={14} />
      <path d="M44 88 L60 48 L76 88" fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="60" cy="46" r="30" fill="none" stroke={INK} strokeWidth="2.2" />
      <path d="M60 16 V76 M30 46 H90 M39 25 L81 67 M81 25 L39 67" stroke={INK} strokeWidth="1.2" />
      <circle cx="60" cy="16" r="4.5" fill="#FF9DB0" stroke={INK} strokeWidth="1.2" />
      <circle cx="90" cy="46" r="4.5" fill="#FFE08A" stroke={INK} strokeWidth="1.2" />
      <circle cx="60" cy="76" r="4.5" fill="#9ED0FF" stroke={INK} strokeWidth="1.2" />
      <circle cx="30" cy="46" r="4.5" fill="#B9AEEB" stroke={INK} strokeWidth="1.2" />
      <circle cx="81" cy="25" r="4" fill="#C9EBC2" stroke={INK} strokeWidth="1.2" />
      <circle cx="39" cy="67" r="4" fill="#FFB347" stroke={INK} strokeWidth="1.2" />
      <circle cx="60" cy="46" r="4" fill="#fff" stroke={INK} strokeWidth="1.2" />
    </>
  ),
  // 15 Paper lanterns
  () => (
    <>
      <Sky from="#B9B3E8" to="#E4DFF8" />
      <Star x={16} y={70} s={1.1} />
      <Star x={104} y={72} s={1.3} />
      <Star x={60} y={14} s={0.9} fill="#fff" />
      {[
        { x: 28, y: 36, c: "#FFB8CE" },
        { x: 60, y: 46, c: "#FFE08A" },
        { x: 92, y: 34, c: "#FFB89E" },
      ].map((l) => (
        <g key={l.x}>
          <path d={`M${l.x} 0 V${l.y - 12}`} stroke={INK} strokeWidth="1.2" />
          <ellipse cx={l.x} cy={l.y} rx="13" ry="15" fill={l.c} stroke={INK} strokeWidth="1.5" />
          <path d={`M${l.x - 6} ${l.y - 13} Q${l.x - 9} ${l.y} ${l.x - 6} ${l.y + 13} M${l.x + 6} ${l.y - 13} Q${l.x + 9} ${l.y} ${l.x + 6} ${l.y + 13}`} fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.7" />
          <rect x={l.x - 5} y={l.y - 18} width="10" height="4" rx="1.5" fill={INK} />
          <path d={`M${l.x - 3} ${l.y + 15} v8 M${l.x + 3} ${l.y + 15} v6`} stroke={INK} strokeWidth="1.2" />
        </g>
      ))}
    </>
  ),
  // 16 Snowy cabin
  () => (
    <>
      <Sky from="#DDEBFA" to="#F5FAFF" />
      <circle cx="20" cy="22" r="2" fill="#fff" />
      <circle cx="50" cy="14" r="1.6" fill="#fff" />
      <circle cx="96" cy="20" r="2.2" fill="#fff" />
      <circle cx="78" cy="34" r="1.6" fill="#fff" />
      <Hill y={66} fill="#fff" rx={100} />
      <rect x="34" y="46" width="52" height="32" fill="#E9B27E" stroke={INK} strokeWidth="1.6" />
      <path d="M28 48 L60 24 L92 48 Z" fill="#FF9DB0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M36 44 Q60 30 84 44 L92 48 H28 Z" fill="#fff" opacity="0.9" />
      <rect x="74" y="24" width="8" height="14" fill="#B9AEEB" stroke={INK} strokeWidth="1.4" />
      <rect x="52" y="58" width="16" height="20" rx="8" fill="#FFE08A" stroke={INK} strokeWidth="1.4" />
      <rect x="40" y="56" width="9" height="9" rx="2" fill="#FFF3B0" stroke={INK} strokeWidth="1.2" />
      <rect x="71" y="56" width="9" height="9" rx="2" fill="#FFF3B0" stroke={INK} strokeWidth="1.2" />
    </>
  ),
  // 17 Cherry blossom
  () => (
    <>
      <Sky from="#FFE3EC" to="#FFF6F9" />
      <path d="M60 90 V56 M60 66 L40 48 M60 60 L82 42" stroke="#A9806C" strokeWidth="5" strokeLinecap="round" fill="none" />
      {[
        [34, 38, 14],
        [50, 26, 15],
        [72, 28, 15],
        [88, 40, 13],
        [60, 44, 14],
        [44, 48, 11],
        [78, 52, 11],
      ].map(([x, y, r], index) => (
        <circle key={index} cx={x} cy={y} r={r} fill={index % 2 ? "#FFC2D4" : "#FFB0C8"} />
      ))}
      <path d="M16 68 q3 -3 5 0 q-2 3 -5 0 z M98 70 q3 -3 5 0 q-2 3 -5 0 z M26 84 q3 -3 5 0 q-2 3 -5 0 z M92 86 q3 -3 5 0 q-2 3 -5 0 z" fill="#FFB0C8" />
      <rect y="88" width="120" height="8" fill="#CBEAC2" />
    </>
  ),
  // 18 Road trip car
  () => (
    <>
      <Sky from="#D6EEFF" to="#F6FBFF" />
      <Sun x={98} y={22} />
      <Cloud x={12} y={22} s={0.8} />
      <Hill y={56} fill="#C9EBC2" rx={100} />
      <rect y="72" width="120" height="24" fill="#B9B3C4" />
      <path d="M8 84 H30 M46 84 H68 M84 84 H106" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M28 70 C28 62 34 60 38 59 L44 48 C45 46 47 45 49 45 H70 C72 45 74 46 75 48 L81 59 C88 60 92 63 92 70 V74 H28 Z" fill="#FF9DB0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M46 50 L42 59 H58 V49 H48 Z M62 49 V59 H78 L73 50 Z" fill="#fff" />
      <circle cx="42" cy="75" r="6" fill={INK} />
      <circle cx="78" cy="75" r="6" fill={INK} />
      <circle cx="42" cy="75" r="2.4" fill="#fff" />
      <circle cx="78" cy="75" r="2.4" fill="#fff" />
      <rect x="40" y="40" width="40" height="5" rx="2" fill="#E9B27E" />
    </>
  ),
  // 19 Stargazing with telescope
  () => (
    <>
      <Sky from="#A9A6E5" to="#D9D3F5" />
      <circle cx="94" cy="24" r="10" fill="#FFF6C9" />
      <circle cx="98" cy="21" r="9" fill="#B9B3EC" opacity="0.55" />
      {[
        [16, 16, 1.2],
        [40, 28, 0.9],
        [62, 12, 1.1],
        [76, 34, 0.8],
        [28, 46, 1],
      ].map(([x, y, s], index) => (
        <Star key={index} x={x} y={y} s={s} />
      ))}
      <Hill y={66} fill="#8EC5A7" rx={100} />
      <path d="M40 90 L52 68 M64 90 L54 68" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <g transform="rotate(-28 54 62)">
        <rect x="36" y="54" width="40" height="12" rx="5" fill="#FFB8CE" stroke={INK} strokeWidth="1.6" />
        <rect x="72" y="52" width="10" height="16" rx="3" fill="#FFE08A" stroke={INK} strokeWidth="1.6" />
      </g>
    </>
  ),
  // 20 Airplane over clouds
  () => (
    <>
      <Sky from="#BFE0FF" to="#EAF6FF" />
      <Sun x={22} y={22} fill="#FFE59A" />
      <Cloud x={6} y={78} s={1.2} />
      <Cloud x={74} y={70} s={1.1} />
      <g transform="rotate(-12 60 44)">
        <path d="M24 44 C24 38 30 36 36 36 H80 C92 36 100 41 100 44 C100 47 92 52 80 52 H36 C30 52 24 50 24 44 Z" fill="#fff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M44 36 L36 18 H48 L62 36 Z" fill="#FF9DB0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M44 52 L36 70 H48 L62 52 Z" fill="#FF9DB0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M24 44 C24 40 27 38 30 38 L30 50 C27 50 24 48 24 44 Z" fill="#FFE08A" />
        {[58, 68, 78, 88].map((x) => (
          <circle key={x} cx={x} cy="43" r="2.6" fill="#9ED0FF" stroke={INK} strokeWidth="1" />
        ))}
      </g>
    </>
  ),
];

export const HUD_ART_COUNT = SCENES.length;

const ART_NAMES = [
  "picnic",
  "camping",
  "balloon",
  "beach",
  "coffee",
  "film",
  "train",
  "bicycle",
  "mountains",
  "cat",
  "kite",
  "icecream",
  "sailboat",
  "ferris",
  "lanterns",
  "cabin",
  "blossom",
  "roadtrip",
  "stars",
  "airplane",
] as const;

/** One of 20 pastel weekend illustrations used by the level HUD. */
export function HudArt({ index, className }: { index: number; className?: string }) {
  const scene = SCENES[((index % SCENES.length) + SCENES.length) % SCENES.length];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-hidden
      data-art={ART_NAMES[((index % SCENES.length) + SCENES.length) % SCENES.length]}
    >
      {scene()}
    </svg>
  );
}

export const HUD_ART_NAMES: readonly string[] = ART_NAMES;

let sessionSeed: number | null = null;

/** One random number per app start (page load); keeps the random HUD scene stable for the whole session. */
export function getSessionSeed(): number {
  if (sessionSeed === null) sessionSeed = Math.random();
  return sessionSeed;
}

/** `?art=1..20` pins an illustration regardless of unlocks (design review and tests). Returns an index or null. */
export function getForcedArtIndex(): number | null {
  if (typeof window === "undefined") return null;
  const forced = Number(new URLSearchParams(window.location.search).get("art"));
  return forced >= 1 && forced <= SCENES.length ? forced - 1 : null;
}