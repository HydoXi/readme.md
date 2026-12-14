// PDF header & footer: left / centre / right text on the original pages with pdf-lib, on this device.
// Text stays vector (Helvetica) when it fits WinAnsi; other scripts are drawn on a canvas at high resolution and embedded as PNG.
// Placement follows the page as displayed (its /Rotate), like the watermark.
import type { PdfHfOpts } from "./model";
import { markPages } from "./pdf-watermark";

export const PDF_HF_DEFAULT: PdfHfOpts = {
  header: ["", "", ""], footer: ["", "Page {page} of {total}", ""],
  size: 10, color: "#444444", margin: 28, start: 1, skipFirst: false,
};

export const hfDate = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const hfFill = (t: string, page: number, total: number, date: string) =>
  t.replace(/\{page\}/gi, String(page)).replace(/\{total\}/gi, String(total)).replace(/\{date\}/gi, date);

export const hfEmpty = (o: PdfHfOpts) => ![...o.header, ...o.footer].some((s) => s.trim());

const hexRgb = (h: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

function canvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const K = 6; // canvas pixels per PDF point for non-Latin text (≈430 dpi)
const FONT = `"Noto Sans", "Noto Sans Bengali", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Thai", system-ui, sans-serif`;

/** Text in any script → transparent PNG; baseline sits 0.3 × size above the bottom. Sizes in points. */
async function textPng(text: string, size: number, color: string): Promise<{ bytes: Uint8Array; w: number; h: number }> {
  const fs = size * K;
  const m = canvas(8, 8).getContext("2d") as CanvasRenderingContext2D;
  m.font = `400 ${fs}px ${FONT}`;
  const wpx = Math.ceil(m.measureText(text).width) + 4, hpx = Math.ceil(fs * 1.4);
  const c = canvas(wpx, hpx);
  const ctx = c.getContext("2d") as CanvasRenderingContext2D;
  ctx.font = `400 ${fs}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 2, hpx - fs * 0.3);
  const b = "convertToBlob" in c ? await c.convertToBlob({ type: "image/png" }) : await new Promise<Blob | null>((r) => (c as HTMLCanvasElement).toBlob(r, "image/png"));
  if (!b) throw new Error("couldn't draw the text");
  return { bytes: new Uint8Array(await b.arrayBuffer()), w: wpx / K, h: hpx / K };
}

export type PdfHfResult = { bytes: Uint8Array; done: number; total: number };

export async function headFootPdf(bytes: Uint8Array, o: PdfHfOpts, date = hfDate()): Promise<PdfHfResult> {
  if (hfEmpty(o)) throw new Error("type a header or footer first");
  const P = await import("pdf-lib");
  const doc = await P.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const pages = doc.getPages();
  const total = pages.length;
  const start = Math.max(1, Math.round(o.start) || 1);
  const idx = markPages(`${start}-end`, total).filter((i) => !(o.skipFirst && i === 0));
  if (!idx.length) throw new Error(`no pages from page ${start}${o.skipFirst ? " (first page skipped)" : ""} — this PDF has ${total}`);

  const font = await doc.embedFont(P.StandardFonts.Helvetica);
  const size = Math.min(72, Math.max(4, o.size));
  const [r, g, b] = hexRgb(o.color);
  const color = P.rgb(r, g, b);
  const pngs = new Map<string, Awaited<ReturnType<typeof doc.embedPng>> & { tw: number; th: number }>();
  await (globalThis as { document?: Document }).document?.fonts?.ready.catch(() => {});

  for (const i of idx) {
    const pg = pages[i];
    const box = pg.getCropBox();
    const rot = (((pg.getRotation().angle % 360) + 360) % 360) as 0 | 90 | 180 | 270;
    const side = rot === 90 || rot === 270;
    const VW = side ? box.height : box.width, VH = side ? box.width : box.height;
    const mg = Math.min(Math.max(0, o.margin), Math.min(VW, VH) / 3);
    // Visual (x, y up) → the page's own unrotated space.
    const toPage = (vx: number, vy: number): [number, number] => {
      const W = box.width, H = box.height;
      const [x, y] = rot === 0 ? [vx, vy] : rot === 90 ? [W - vy, vx] : rot === 180 ? [W - vx, H - vy] : [vy, H - vx];
      return [box.x + x, box.y + y];
    };
    for (const [row, slots] of [["h", o.header], ["f", o.footer]] as const) {
      // Baseline: headers hang below the top margin (cap height ≈ 0.72 × size), footers sit on the bottom margin.
      const base = row === "h" ? VH - mg - size * 0.72 : mg;
      for (let s = 0; s < 3; s++) {
        const text = hfFill(slots[s] ?? "", i + 1, total, date).trim();
        if (!text) continue;
        let vector = true;
        try {
          font.encodeText(text);
        } catch {
          vector = false;
        }
        if (vector) {
          const w = font.widthOfTextAtSize(text, size);
          const vx = s === 0 ? mg : s === 1 ? (VW - w) / 2 : VW - mg - w;
          const [x, y] = toPage(vx, base);
          pg.drawText(text, { x, y, size, font, color, rotate: P.degrees(rot) });
        } else {
          let img = pngs.get(text);
          if (!img) {
            const t = await textPng(text, size, o.color);
            img = Object.assign(await doc.embedPng(t.bytes), { tw: t.w, th: t.h });
            pngs.set(text, img);
          }
          const vx = s === 0 ? mg : s === 1 ? (VW - img.tw) / 2 : VW - mg - img.tw;
          const [x, y] = toPage(vx, base - size * 0.3);
          pg.drawImage(img, { x, y, width: img.tw, height: img.th, rotate: P.degrees(rot) });
        }
      }
    }
  }
  const out = await doc.save({ useObjectStreams: true });
  return { bytes: out, done: idx.length, total };
}
