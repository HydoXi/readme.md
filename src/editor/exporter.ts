import { createElement } from "react";
import { ElementView } from "./ElementView";
import { type El, unionBounds } from "./model";
import { fontCssUrl } from "./fonts";
import { WEB_FONT, webChars } from "./webcard";
import { CARD_FONT, cardChars } from "./xcard";

export type ExportBg = "theme" | "transparent" | "white" | "black";
export type ExportFormat = "svg" | "png" | "webp" | "clipboard";

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(b);
  });

async function toDataUrl(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  return blobToDataUrl(await res.blob());
}

/** Fetch the font CSS for each family/weight and inline every font file as a data URL. */
async function embedFonts(els: El[]) {
  const byFamily = new Map<string, Set<string>>();
  for (const e of els) {
    if (e.type !== "text" && e.type !== "xcard" && e.type !== "webmeta" && e.type !== "webicons") continue;
    const family = e.type === "text" ? e.fontFamily : e.type === "xcard" ? CARD_FONT : WEB_FONT;
    const weight = e.type === "text" ? (e.fontWeight ?? 400) : 400;
    const key = `${weight}|${family}`;
    const text = e.type === "text" ? e.text : e.type === "xcard" ? cardChars(e.data, e.layout) : webChars(e);
    const set = byFamily.get(key) ?? new Set<string>();
    for (const ch of text.replace(/\s/g, "")) set.add(ch);
    set.add(" ");
    byFamily.set(key, set);
  }
  const blocks = await Promise.all(
    [...byFamily].map(async ([key, chars]) => {
      const i = key.indexOf("|");
      const weight = +key.slice(0, i), family = key.slice(i + 1);
      try {
        const css = await (await fetch(fontCssUrl(family, weight, [...chars].join("")))).text();
        const faces = css.match(/@font-face\s*{[^}]*}/g) ?? [];
        const out = await Promise.all(
          faces.map(async (face) => {
            const m = face.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/);
            if (!m) return "";
            const url = m[1].startsWith("//") ? "https:" + m[1] : m[1];
            const data = await toDataUrl(url);
            return face.replace(/src\s*:[^;]+;/, `src: url(${data});`);
          }),
        );
        return out.join("\n");
      } catch {
        return "";
      }
    }),
  );
  return blocks.filter(Boolean).join("\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export async function buildSvg(all: El[], bg: ExportBg, themeBg: string, pad = 32) {
  const els = all.filter((e) => !e.hidden);
  const b = unionBounds(els) ?? { x: 0, y: 0, w: 1, h: 1 };
  const x = Math.floor(b.x - pad), y = Math.floor(b.y - pad);
  const w = Math.ceil(b.w + pad * 2), h = Math.ceil(b.h + pad * 2);
  // Inline any non-embedded image sources.
  const inlined = await Promise.all(
    els.map(async (e) => (e.type === "image" && !e.src.startsWith("data:") ? { ...e, src: await toDataUrl(e.src).catch(() => e.src) } : e)),
  );
  const { renderToStaticMarkup } = await import("react-dom/server");
  const body = renderToStaticMarkup(
    createElement("g", null, ...inlined.map((el) => createElement(ElementView, { key: el.id, el, exporting: true, light: bg === "theme" && themeBg.toLowerCase() === "#f7f6f1" }))),
  );
  const fonts = await embedFonts(els);
  const fill = bg === "theme" ? themeBg : bg === "white" ? "#ffffff" : bg === "black" ? "#000000" : null;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">` +
    (fonts ? `<defs><style>${esc(fonts)}</style></defs>` : "") +
    (fill ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>` : "") +
    body +
    `</svg>`;
  return { svg, w, h };
}

export async function rasterize(svg: string, w: number, h: number, scale: number, type: "image/png" | "image/webp") {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const max = 16000;
    const s = Math.min(scale, max / w, max / h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * s));
    canvas.height = Math.max(1, Math.round(h * s));
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Encoding failed"))), type, 0.95));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function runExport(opts: {
  els: El[];
  format: ExportFormat;
  bg: ExportBg;
  themeBg: string;
  scale: number;
  name: string;
}) {
  const base = (opts.name.trim() || "dotboard").replace(/[^\w\- ]+/g, "").replace(/\s+/g, "-").toLowerCase() || "dotboard";
  if (opts.format === "clipboard") {
    // Hand the promise to ClipboardItem synchronously so Safari keeps the user gesture.
    const blob = buildSvg(opts.els, opts.bg, opts.themeBg).then(({ svg, w, h }) => rasterize(svg, w, h, opts.scale, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return;
  }
  const { svg, w, h } = await buildSvg(opts.els, opts.bg, opts.themeBg);
  if (opts.format === "svg") return download(new Blob([svg], { type: "image/svg+xml" }), `${base}.svg`);
  const type = opts.format === "png" ? "image/png" : "image/webp";
  download(await rasterize(svg, w, h, opts.scale, type), `${base}.${opts.format}`);
}
