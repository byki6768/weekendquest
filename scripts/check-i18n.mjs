// Verifies that en.json / ko.json / ja.json (and the quest catalogs) share the exact same key structure,
// contain no empty strings, and use the same {placeholders} in every language.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "i18n");
const langs = ["en", "ko", "ja"];
const sets = [
  { name: "ui", path: (l) => join(root, `${l}.json`) },
  { name: "quests", path: (l) => join(root, "quests", `${l}.json`) },
];

const errors = [];

function flatten(value, prefix = "", out = new Map()) {
  if (typeof value === "string") {
    out.set(prefix, value);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => flatten(item, `${prefix}[${index}]`, out));
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
  } else {
    errors.push(`Unsupported value type at "${prefix}"`);
  }
  return out;
}

function placeholders(text) {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
}

for (const set of sets) {
  const flat = {};
  for (const lang of langs) {
    flat[lang] = flatten(JSON.parse(readFileSync(set.path(lang), "utf8")));
  }
  const base = flat.en;
  for (const lang of langs) {
    const map = flat[lang];
    for (const key of base.keys()) {
      if (!map.has(key)) errors.push(`[${set.name}] ${lang}: missing key "${key}"`);
    }
    for (const key of map.keys()) {
      if (!base.has(key)) errors.push(`[${set.name}] ${lang}: extra key "${key}"`);
    }
    for (const [key, text] of map.entries()) {
      if (text.trim() === "") errors.push(`[${set.name}] ${lang}: empty text at "${key}"`);
      const baseText = base.get(key);
      if (baseText !== undefined && placeholders(baseText) !== placeholders(text)) {
        errors.push(`[${set.name}] ${lang}: placeholder mismatch at "${key}"`);
      }
    }
  }
  console.log(`[${set.name}] ${base.size} keys checked across ${langs.join("/")}`);
}

if (errors.length > 0) {
  console.error(`\ni18n check failed with ${errors.length} problem(s):`);
  for (const message of errors) console.error(` - ${message}`);
  process.exit(1);
}
console.log("i18n check passed.");
