/** Google Fonts helpers: catalog (lazy JSON), CSS2 loading, recents. */
export type FontCat = "sans" | "serif" | "display" | "handwriting" | "mono";
export type FontInfo = { family: string; category: FontCat; weights: number[] };

/** Non-Google font served by Fontshare (app default). */
const SATOSHI: FontInfo = { family: "Satoshi", category: "sans", weights: [400, 500, 700] };

let catalog: Promise<FontInfo[]> | null = null;
let catalogSync: FontInfo[] | null = null;
export function loadCatalog() {
  catalog ??= import("./google-fonts.json").then((m) => {
    const raw = (m.default ?? m) as unknown as [string, FontCat, number[]][];
    catalogSync = [SATOSHI, ...raw.map(([family, category, weights]) => ({ family, category, weights }))];
    return catalogSync;
  });
  return catalog;
}
export const fontInfo = (family: string) => catalogSync?.find((f) => f.family === family);

const plus = (f: string) => encodeURIComponent(f).replace(/%20/g, "+");

/** CSS2 URL for one family at one weight (optionally subset to `text`). */
export function fontCssUrl(family: string, weight = 400, text?: string) {
  if (family === "Satoshi") return "https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap";
  const fam = weight === 400 ? plus(family) : `${plus(family)}:wght@${weight}`;
  return `https://fonts.googleapis.com/css2?family=${fam}&display=swap${text ? `&text=${encodeURIComponent(text)}` : ""}`;
}

const loaded = new Set<string>();
function addSheet(key: string, href: string) {
  if (loaded.has(key) || typeof document === "undefined") return;
  loaded.add(key);
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  document.head.appendChild(l);
}

/** Load a family/weight for use on the canvas. */
export function ensureFont(family: string, weight = 400) {
  if (family === "Satoshi") return; // loaded globally in the root route
  addSheet(`${family}@${weight}`, fontCssUrl(family, weight));
}

/** Load only the glyphs needed to preview a family name in its own font. */
export function ensurePreview(family: string) {
  if (family === "Satoshi" || loaded.has(`${family}@400`)) return;
  addSheet(`preview:${family}`, fontCssUrl(family, 400, family));
}

const RECENT_KEY = "dotboard-recent-fonts";
export function getRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}
export function pushRecent(family: string) {
  const next = [family, ...getRecent().filter((f) => f !== family)].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

export const WEIGHT_NAMES: Record<number, string> = {
  100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black",
};

/** Nearest supported weight. */
export function nearestWeight(weights: number[], w: number) {
  return weights.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a), weights[0] ?? 400);
}
