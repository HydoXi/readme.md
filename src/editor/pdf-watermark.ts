// Watermark PDF: stamp text or a logo onto every (or selected) page with pdf-lib, on this device.
// Text stays vector (Helvetica Bold) when it fits WinAnsi; other scripts are drawn on a canvas and embedded as a PNG.
// Positions follow the page as displayed (its /Rotate), so a mark at "bottom right" is bottom right in any viewer.
import type { PdfMarkOpts } from "./model";

export const PDF_MARK_DEFAULT: PdfMarkOpts = {
  kind: "text", text: "CONFIDENTIAL", color: "#d33a2c", pos: "mc", opacity: 0.25, size: 60, rotation: -45, margin: 4, pages: "",
};

/** "1-3, 5, 8-end" → 0-based page indexes, clamped to the document (pages past the end are skipped). "" → every page. */
export function markPages(text: string, total: number): number[] {
  const t = text.trim();
  if (!t || /^all$/i.test(t)) return [...Array(total).keys()];
  const out = new Set<number>();
  for (const raw of t.split(/[,;]+/)) {
    const tok = raw.trim().toLowerCase();
    if (!tok) continue;
    const m = tok.match(/^(\d+)(?:\s*[-–—]\s*(\d+|end)?)?$/);
    if (!m) throw new Error(`"${raw.trim()}" isn't a page or range like 1-3`);
    const a = Number(m[1]);
    const b = m[2] === undefined ? (/[-–—]/.test(tok) ? total : a) : m[2] === "end" ? total : Number(m[2]);
    for (let p = Math.min(a, b); p <= Math.max(a, b) && p <= total; p++) if (p >= 1) out.add(p - 1);
  }
  return [...out].sort((x, y) => x - y);
}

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
async function pngBytes(c: HTMLCanvasElement | OffscreenCanvas): Promise<Uint8Array> {
  const b = "convertToBlob" in c ? await c.convertToBlob({ type: "image/png" }) : await new Promise<Blob | null>((r) => (c as HTMLCanvasElement).toBlob(r, "image/png"));
  if (!b) throw new Error("couldn't draw the watermark");
  return new Uint8Array(await b.arrayBuffer());
}

/** Text in any script → a crisp transparent PNG (for text Helvetica can't encode). */
async function textPng(text: string, color: string): Promise<{ bytes: Uint8Array; w: number; h: number }> {
  const FONT = `"Satoshi", "Noto Sans", system-ui, sans-serif`;
  await (globalThis as { document?: Document }).document?.fonts?.load(`700 40px "Satoshi"`).catch(() => {});
  const fs = 160;
  const m = canvas(8, 8).getContext("2d") as CanvasRenderingContext2D;
  m.font = `700 ${fs}px ${FONT}`;
  const w = Math.ceil(m.measureText(text).width) + 16, h = Math.ceil(fs * 1.35);
  const c = canvas(w, h);
  const ctx = c.getContext("2d") as CanvasRenderingContext2D;
  ctx.font = `700 ${fs}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  return { bytes: await pngBytes(c), w, h };
}

/** A logo data URL → PNG or JPG bytes pdf-lib can embed (other formats are redrawn as PNG). */
async function logoBytes(src: string): Promise<{ bytes: Uint8Array; png: boolean }> {
  const blob = await (await fetch(src)).blob();
  if (blob.type === "image/png" || blob.type === "image/jpeg") return { bytes: new Uint8Array(await blob.arrayBuffer()), png: blob.type === "image/png" };
  const bmp = await createImageBitmap(blob);
  const c = canvas(bmp.width, bmp.height);
  (c.getContext("2d") as CanvasRenderingContext2D).drawImage(bmp, 0, 0);
  bmp.close();
  return { bytes: await pngBytes(c), png: true };
}

export type PdfMarkResult = { bytes: Uint8Array; marked: number; total: number };

export async function watermarkPdf(bytes: Uint8Array, o: PdfMarkOpts): Promise<PdfMarkResult> {
  const P = await import("pdf-lib");
  const doc = await P.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const pages = doc.getPages();
  const idx = markPages(o.pages, pages.length);
  if (!idx.length) throw new Error(`no pages in that range (this PDF has ${pages.length})`);

  // What gets drawn: vector text, or an embedded image (logo, or text in a non-Latin script).
  type Item = { ar: number; draw: (pg: import("pdf-lib").PDFPage, x: number, y: number, w: number, deg: number) => void; offY: number };
  let item: Item;
  const opacity = Math.min(1, Math.max(0.02, o.opacity));
  if (o.kind === "logo") {
    if (!o.logoSrc) throw new Error("pick a logo first");
    const L = await logoBytes(o.logoSrc);
    const img = L.png ? await doc.embedPng(L.bytes) : await doc.embedJpg(L.bytes);
    const ar = img.height / img.width;
    item = { ar, offY: ar / 2, draw: (pg, x, y, w, deg) => pg.drawImage(img, { x, y, width: w, height: w * ar, opacity, rotate: P.degrees(deg) }) };
  } else {
    const text = o.text.trim() || "©";
    const font = await doc.embedFont(P.StandardFonts.HelveticaBold);
    let vector = true;
    try {
      font.encodeText(text);
    } catch {
      vector = false;
    }
    if (vector) {
      const w1 = Math.max(0.01, font.widthOfTextAtSize(text, 1));
      const [r, g, b] = hexRgb(o.color);
      // Caps sit ~0.36 × size above the baseline: that's the visual centre.
      item = { ar: 1.1 / w1, offY: 0.36 / w1, draw: (pg, x, y, w, deg) => pg.drawText(text, { x, y, size: w / w1, font, color: P.rgb(r, g, b), opacity, rotate: P.degrees(deg) }) };
    } else {
      const t = await textPng(text, o.color);
      const img = await doc.embedPng(t.bytes);
      const ar = t.h / t.w;
      item = { ar, offY: ar / 2, draw: (pg, x, y, w, deg) => pg.drawImage(img, { x, y, width: w, height: w * ar, opacity, rotate: P.degrees(deg) }) };
    }
  }

  for (const i of idx) {
    const pg = pages[i];
    const box = pg.getCropBox();
    const rot = (((pg.getRotation().angle % 360) + 360) % 360) as 0 | 90 | 180 | 270;
    const side = rot === 90 || rot === 270;
    const VW = side ? box.height : box.width, VH = side ? box.width : box.height;
    const mw = Math.max(4, (o.size / 100) * VW), mh = mw * item.ar;
    const beta = -o.rotation; // UI: positive = clockwise; PDF: counter-clockwise
    const br = (beta * Math.PI) / 180;
    // Visual centre (y up) → the drawing origin on the page, then into the page's own (unrotated) space.
    const stamp = (cx: number, cy: number) => {
      const lx = mw / 2, ly = mw * item.offY;
      const vx = cx - (lx * Math.cos(br) - ly * Math.sin(br));
      const vy = cy - (lx * Math.sin(br) + ly * Math.cos(br));
      const W = box.width, H = box.height;
      const [x, y] = rot === 0 ? [vx, vy] : rot === 90 ? [W - vy, vx] : rot === 180 ? [W - vx, H - vy] : [vy, H - vx];
      item.draw(pg, box.x + x, box.y + y, mw, beta + rot);
    };
    if (o.pos === "tile") {
      // Same lattice as the image watermark: rows rotated around the page centre, every other row offset.
      const D = Math.hypot(VW, VH);
      const stepX = mw * 1.7, stepY = Math.max(mh * 2.6, mw * 0.45);
      const a = (o.rotation * Math.PI) / 180;
      let row = 0;
      for (let y = -D / 2; y <= D / 2 + stepY; y += stepY, row++) {
        for (let x = -D / 2 - (row % 2 ? stepX / 2 : 0); x <= D / 2 + stepX; x += stepX) {
          const ix = VW / 2 + x * Math.cos(a) - y * Math.sin(a);
          const iy = VH / 2 + x * Math.sin(a) + y * Math.cos(a);
          if (ix < -mw || ix > VW + mw || iy < -mw || iy > VH + mw) continue;
          stamp(ix, VH - iy);
        }
      }
    } else {
      // Keep the rotated mark's bounding box inside the margin.
      const m = (o.margin / 100) * Math.min(VW, VH);
      const bw = Math.abs(mw * Math.cos(br)) + Math.abs(mh * Math.sin(br)), bh = Math.abs(mw * Math.sin(br)) + Math.abs(mh * Math.cos(br));
      const col = o.pos[1], rowC = o.pos[0];
      const cx = col === "l" ? m + bw / 2 : col === "c" ? VW / 2 : VW - m - bw / 2;
      const cy = rowC === "t" ? VH - m - bh / 2 : rowC === "m" ? VH / 2 : m + bh / 2;
      stamp(cx, cy);
    }
  }
  const out = await doc.save({ useObjectStreams: true });
  return { bytes: out, marked: idx.length, total: pages.length };
}
