// Generates the PWA icons (no image dependencies): a sunset-gradient tile with a white sun.
// Usage: node scripts/generate-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");
mkdirSync(outDir, { recursive: true });

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body) >>> 0, 8 + data.length);
  return out;
}

function encodePng(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = pixel(x / size, y / size);
      const i = row + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => Math.round(a + (b - a) * t);

// `rounded`: transparent rounded corners (any); otherwise full-bleed (maskable / apple-touch).
function makePixel({ rounded, scale }) {
  return (u, v) => {
    if (rounded) {
      const r = 0.22;
      const dx = Math.max(Math.abs(u - 0.5) - (0.5 - r), 0);
      const dy = Math.max(Math.abs(v - 0.5) - (0.5 - r), 0);
      if (Math.hypot(dx, dy) > r) return [0, 0, 0, 0];
    }
    // Sunset gradient (#FF7A2F -> #FF5E6C) on the diagonal.
    const t = Math.min(1, Math.max(0, (u + v) / 2));
    let color = [mix(255, 255, t), mix(122, 94, t), mix(47, 108, t)];

    // White sun with soft rays, centered, scaled to stay inside the maskable safe zone.
    const cx = 0.5;
    const cy = 0.5;
    const du = (u - cx) / scale;
    const dv = (v - cy) / scale;
    const dist = Math.hypot(du, dv);
    const angle = Math.atan2(dv, du);
    const core = dist < 0.2;
    const rays = dist > 0.27 && dist < 0.38 && Math.cos(angle * 8) > 0.55;
    if (core || rays) color = [255, 255, 255];
    return [...color, 255];
  };
}

const jobs = [
  { file: "icon-192.png", size: 192, rounded: true, scale: 1 },
  { file: "icon-512.png", size: 512, rounded: true, scale: 1 },
  { file: "maskable-512.png", size: 512, rounded: false, scale: 0.8 },
  { file: "apple-touch-icon.png", size: 180, rounded: false, scale: 0.9 },
];

for (const job of jobs) {
  writeFileSync(join(outDir, job.file), encodePng(job.size, makePixel(job)));
  console.log(`wrote public/icons/${job.file}`);
}
