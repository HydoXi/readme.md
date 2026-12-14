// PDF to Handwriting: text (from a PDF, DOCX, TXT … or typed) written out in a handwriting font on
// lined, plain or grid paper, page by page on a canvas, then packed into a PDF. All in the browser.
// The fonts are served from our own site (/fonts/hand, OFL), so nothing is fetched from third parties.
import type { HandOpts } from "./model";
import type { Block } from "./doc-shared";
import { readDoc } from "./docconvert";
import type { DocKind } from "./model";

export type { HandOpts };
export type HandFont = HandOpts["font"];

export const HAND_FONTS: { id: HandFont; label: string; note: string; file: string; scale: number }[] = [
  { id: "caveat", label: "Caveat", note: "quick pen", file: "Caveat.ttf", scale: 1.0 },
  { id: "indie", label: "Indie Flower", note: "rounded", file: "IndieFlower.ttf", scale: 0.74 },
  { id: "kalam", label: "Kalam", note: "Hindi + English", file: "Kalam.ttf", scale: 0.7 },
];
export const HAND_INKS = { blue: "#1f3c94", black: "#232323" } as const;
const MARGIN_MM = { narrow: 12, normal: 20, wide: 30 } as const;
const SIZES_MM = { a4: [210, 297], letter: [215.9, 279.4] } as const;
/** Pages written at most (each page is a full-size image until the PDF is made). */
export const HAND_MAX_PAGES = 60;
const DPI = 150;

export const HAND_DEFAULT: HandOpts = { font: "caveat", ink: "blue", paper: "lined", size: "a4", jitter: 1, margin: "normal" };
const DEVANAGARI = /[\u0900-\u097F]/;
/** Kalam is the only font with Devanagari: pick it when the text is Hindi/Marathi/Nepali. */
export const handDefaultFor = (text: string): HandOpts => ({ ...HAND_DEFAULT, font: DEVANAGARI.test(text) ? "kalam" : "caveat" });

export const handLabel = (o: HandOpts) =>
  [HAND_FONTS.find((f) => f.id === o.font)?.label, o.ink === "blue" ? "blue ink" : "black ink", `${o.paper} ${o.size === "a4" ? "A4" : "Letter"}`].join(" · ");

// ---------- text ----------
const runs = (b: { runs: { text: string }[] }) => b.runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
function blockText(b: Block): string | null {
  if (b.t === "h" || b.t === "p" || b.t === "quote") return runs(b);
  if (b.t === "li") return `${"   ".repeat(b.depth)}${b.ordered ? `${b.n}.` : "•"} ${runs(b)}`;
  if (b.t === "pre") return b.text;
  if (b.t === "hr") return "";
  return null;
}

/** The plain text of a document card, paragraph per line. Empty for a scanned PDF without text. */
export async function docText(kind: DocKind, bytes: Uint8Array, name: string): Promise<string> {
  if (kind === "txt") return new TextDecoder().decode(bytes);
  try {
    const doc = await readDoc(kind, bytes, name);
    const out: string[] = [];
    for (const ch of doc.chapters)
      for (const b of ch.blocks) {
        const t = blockText(b);
        if (t !== null) out.push(t);
      }
    return out.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  } catch {
    return "";
  }
}

// ---------- fonts ----------
const faces = new Map<string, Promise<void>>();
function face(family: string, url: string) {
  let p = faces.get(family);
  if (!p) {
    p = new FontFace(family, `url(${url})`).load().then((f) => {
      document.fonts.add(f);
    });
    p.catch(() => faces.delete(family));
    faces.set(family, p);
  }
  return p;
}
const NOTO: [RegExp, string, string][] = [
  [/[\u0980-\u09FF]/, "DBH Noto Bengali", "/fonts/noto/NotoSansBengali-Regular.ttf"],
  [/[\u0B80-\u0BFF]/, "DBH Noto Tamil", "/fonts/noto/NotoSansTamil-Regular.ttf"],
  [/[\u0E00-\u0E7F]/, "DBH Noto Thai", "/fonts/noto/NotoSansThai-Regular.ttf"],
];
/** Load the chosen font, Kalam as the Devanagari fallback, and Noto for other scripts in the text. */
async function fontStack(font: HandFont, text: string) {
  const f = HAND_FONTS.find((x) => x.id === font) ?? HAND_FONTS[0];
  const fams = [`DBH ${f.id}`];
  const loads = [face(fams[0], `/fonts/hand/${f.file}`)];
  if (f.id !== "kalam" && DEVANAGARI.test(text)) {
    fams.push("DBH kalam");
    loads.push(face("DBH kalam", "/fonts/hand/Kalam.ttf"));
  }
  for (const [re, fam, url] of NOTO)
    if (re.test(text)) {
      fams.push(fam);
      loads.push(face(fam, url).catch(() => {}));
    }
  await Promise.all(loads);
  return { css: fams.map((x) => `"${x}"`).join(", ") + ", cursive", scale: f.scale };
}

// ---------- layout + drawing ----------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Words whose letters can be drawn one by one (Latin etc.). Indic, Thai … are drawn as whole words so they stay shaped. */
const SIMPLE = /^[\u0000-\u024F\u2000-\u206F\u20A0-\u20CF]+$/;
const graphemes = (s: string) => {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment) : Array.from(s);
};

type Placed = { word: string; x: number };
type Line = { words: Placed[] } | null; // null = blank line

export type HandResult = { pdf: Uint8Array; pages: number; truncated: boolean };

export async function renderHandwriting(text: string, o: HandOpts, onPage?: (i: number) => void): Promise<HandResult> {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").replace(/[^\S\n]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) throw new Error("there's no text to write");
  const { css, scale } = await fontStack(o.font, clean);
  const mm = DPI / 25.4;
  const [wmm, hmm] = SIZES_MM[o.size];
  const W = Math.round(wmm * mm), H = Math.round(hmm * mm);
  const pitch = 8.5 * mm;
  const margin = MARGIN_MM[o.margin] * mm;
  const fontPx = pitch * scale;
  const left = margin + (o.paper === "lined" ? 3.5 * mm : 0);
  const right = W - margin * 0.85;
  const top = Math.max(margin, 22 * mm) + pitch; // first baseline: under a header band, like a notebook
  const bottom = H - margin * 0.8;
  const perPage = Math.max(1, Math.floor((bottom - top) / pitch) + 1);
  const j = o.jitter;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  // Devanagari in a Latin-only font falls back to Kalam, at Kalam's own size.
  const mainFont = `${fontPx}px ${css}`;
  const devaFont = `${pitch * (HAND_FONTS.find((f) => f.id === "kalam")?.scale ?? 0.7)}px "DBH kalam", ${css}`;
  const fontFor = (w: string) => (o.font !== "kalam" && DEVANAGARI.test(w) ? devaFont : mainFont);
  ctx.font = mainFont;
  ctx.textBaseline = "alphabetic";
  const cache = new Map<string, number>();
  const measure = (s: string) => {
    let w = cache.get(s);
    if (w === undefined) {
      ctx.font = fontFor(s);
      w = SIMPLE.test(s) && j ? graphemes(s).reduce((a, c) => a + ctx.measureText(c).width, 0) : ctx.measureText(s).width;
      cache.set(s, w);
    }
    return w;
  };
  ctx.font = mainFont;
  const space = ctx.measureText(" ").width * 1.15;

  // Wrap every paragraph into lines that fit between the margins.
  const lines: Line[] = [];
  const maxW = right - left;
  for (const para of clean.split("\n")) {
    if (!para.trim()) {
      lines.push(null);
      continue;
    }
    const indent = para.match(/^ */)![0].length;
    let x = indent * space * 0.6;
    let cur: Placed[] = [];
    const flush = () => {
      lines.push({ words: cur });
      cur = [];
      x = 0;
    };
    for (let word of para.trim().split(/ +/)) {
      let w = measure(word);
      // A word wider than the line is broken into pieces.
      while (w > maxW) {
        const g = graphemes(word);
        let k = 1;
        while (k < g.length && measure(g.slice(0, k + 1).join("")) <= maxW - x) k++;
        if (x > 0 && measure(g.slice(0, k).join("")) > maxW - x) {
          flush();
          continue;
        }
        cur.push({ word: g.slice(0, k).join(""), x });
        flush();
        word = g.slice(k).join("");
        w = measure(word);
      }
      if (x > 0 && x + w > maxW) flush();
      cur.push({ word, x });
      x += w + space;
    }
    if (cur.length) flush();
  }
  // Pages: no blank line at the top of a page.
  const pages: Line[][] = [];
  let page: Line[] = [];
  let truncated = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l === null && page.length === 0) continue;
    page.push(l);
    if (page.length === perPage) {
      pages.push(page);
      page = [];
      if (pages.length >= HAND_MAX_PAGES) {
        truncated = lines.slice(i + 1).some((x) => x);
        break;
      }
    }
  }
  if (page.some((l) => l)) pages.push(page);

  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const ptW = (wmm / 25.4) * 72, ptH = (hmm / 25.4) * 72;
  const ink = HAND_INKS[o.ink];
  for (let p = 0; p < pages.length; p++) {
    onPage?.(p + 1);
    const r = rng(9173 + p * 7919 + clean.length);
    const sd = () => r() * 2 - 1;
    // Paper
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = o.paper === "plain" ? "#ffffff" : "#fffefa";
    ctx.fillRect(0, 0, W, H);
    if (o.paper === "lined") {
      ctx.strokeStyle = "rgba(70,125,200,0.38)";
      ctx.lineWidth = 1.4;
      for (let y = top; y <= bottom + 1; y += pitch) {
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(W, Math.round(y) + 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(215,55,60,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(margin, 0);
      ctx.lineTo(margin, H);
      ctx.stroke();
    } else if (o.paper === "grid") {
      ctx.strokeStyle = "rgba(70,125,200,0.2)";
      ctx.lineWidth = 1;
      const g = pitch / 2;
      for (let y = top % g; y < H; y += g) {
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(W, Math.round(y) + 0.5);
        ctx.stroke();
      }
      for (let x = left % g; x < W; x += g) {
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, H);
        ctx.stroke();
      }
    }
    // Ink
    ctx.fillStyle = ink;
    pages[p].forEach((line, li) => {
      if (!line) return;
      const base = top + li * pitch - pitch * 0.12;
      const slope = sd() * 0.0035 * j; // the whole line drifts a little
      const lineDy = sd() * 0.06 * pitch * j;
      const lineDx = sd() * 0.25 * mm * j;
      let drift = 0;
      for (const pw of line.words) {
        drift += sd() * 0.04 * space * j; // word spacing wanders
        const wx = left + pw.x + lineDx + drift;
        const wy = base + lineDy + (wx - left) * slope + sd() * 0.035 * fontPx * j;
        ctx.font = fontFor(pw.word);
        ctx.globalAlpha = j ? 0.86 + r() * 0.12 : 0.95;
        if (!j || !SIMPLE.test(pw.word)) {
          ctx.setTransform(1, 0, 0, 1, wx, wy);
          if (j) ctx.rotate(sd() * 0.012 * j);
          ctx.fillText(pw.word, 0, 0);
          continue;
        }
        let cx = 0;
        for (const c of graphemes(pw.word)) {
          const cw = ctx.measureText(c).width;
          const s = 1 + sd() * 0.035 * j;
          ctx.setTransform(s, 0, 0, s, wx + cx, wy + sd() * 0.022 * fontPx * j);
          ctx.rotate(sd() * 0.035 * j);
          ctx.fillText(c, 0, 0);
          cx += cw + sd() * 0.02 * fontPx * j;
        }
      }
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("couldn't draw the page"))), "image/jpeg", 0.86));
    const img = await pdf.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    pdf.addPage([ptW, ptH]).drawImage(img, { x: 0, y: 0, width: ptW, height: ptH });
  }
  pdf.setTitle("Handwritten pages");
  pdf.setProducer("Dotboard");
  canvas.width = canvas.height = 0;
  return { pdf: await pdf.save(), pages: pages.length, truncated };
}
