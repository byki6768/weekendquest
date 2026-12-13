// Generates every install / app icon from the brand artwork `public/icons/logo.svg`
// (the "Moonlight Sprite" fairy). Uses `sharp`, which ships with Next.js.
// Usage: node scripts/generate-icons.mjs
//
// Outputs:
//   public/icons/icon-192.png, icon-512.png   rounded corners (Android / desktop PWA, "any")
//   public/icons/maskable-512.png             full bleed, art inside the safe zone (Android adaptive icons)
//   public/icons/apple-touch-icon.png         full bleed 180x180 (iPhone / iPad home screen)
//   src/app/icon.png                          512x512 browser tab / desktop shortcut icon
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");
mkdirSync(outDir, { recursive: true });

const source = readFileSync(join(outDir, "logo.svg"), "utf8");
const VIEW = 512;

// Rounded artwork as-is; full-bleed artwork without the rounded clip.
const roundedSvg = source;
const bleedSvg = source.replace(/<rect width="512" height="512" rx="\d+"\/>/, '<rect width="512" height="512"/>');
if (bleedSvg === source) throw new Error("logo.svg must contain the rounded clip rect (rx) so full-bleed variants can be derived");

/** Full-bleed tile whose artwork is scaled down inside the safe zone; the gradient keeps filling the edges. */
function paddedBleedSvg(scale) {
  const inner = bleedSvg.replace(/<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const offset = ((1 - scale) / 2) * VIEW;
  // Full-size background layers (gradient + glow) stay unscaled so the edges are filled without a seam.
  const fills = inner.match(/<rect width="512" height="512" fill="url\(#[^"]+\)"\/>/g) ?? [];
  if (fills.length === 0) throw new Error("logo.svg needs full-size background rects with a gradient fill");
  const artwork = fills.reduce((markup, fill) => markup.replace(fill, ""), inner);
  const defs = inner.match(/<defs>[\s\S]*?<\/defs>/)?.[0] ?? "";
  const artworkWithoutDefs = artwork.replace(defs, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" width="${VIEW}" height="${VIEW}">
  ${defs}
  ${fills.join("\n  ")}
  <g transform="translate(${offset} ${offset}) scale(${scale})">${artworkWithoutDefs}</g>
</svg>`;
}

const jobs = [
  { path: join(outDir, "icon-192.png"), size: 192, svg: roundedSvg },
  { path: join(outDir, "icon-512.png"), size: 512, svg: roundedSvg },
  { path: join(outDir, "maskable-512.png"), size: 512, svg: paddedBleedSvg(0.8) },
  { path: join(outDir, "apple-touch-icon.png"), size: 180, svg: paddedBleedSvg(0.94) },
  { path: join(root, "src", "app", "icon.png"), size: 512, svg: roundedSvg },
];

for (const job of jobs) {
  const png = await sharp(Buffer.from(job.svg), { density: 384 }).resize(job.size, job.size).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(job.path, png);
  console.log(`wrote ${job.path.replace(root + "\\", "").replace(root + "/", "")} (${job.size}x${job.size})`);
}
