import { markPages } from "./pdf-watermark-Cjlu_fiW.js";
const PDF_HF_DEFAULT = {
  header: ["", "", ""],
  footer: ["", "Page {page} of {total}", ""],
  size: 10,
  color: "#444444",
  margin: 28,
  start: 1,
  skipFirst: false
};
const hfDate = () => (/* @__PURE__ */ new Date()).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const hfFill = (t, page, total, date) => t.replace(/\{page\}/gi, String(page)).replace(/\{total\}/gi, String(total)).replace(/\{date\}/gi, date);
const hfEmpty = (o) => ![...o.header, ...o.footer].some((s) => s.trim());
const hexRgb = (h) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};
function canvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
const K = 6;
const FONT = `"Noto Sans", "Noto Sans Bengali", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Thai", system-ui, sans-serif`;
async function textPng(text, size, color) {
  const fs = size * K;
  const m = canvas(8, 8).getContext("2d");
  m.font = `400 ${fs}px ${FONT}`;
  const wpx = Math.ceil(m.measureText(text).width) + 4, hpx = Math.ceil(fs * 1.4);
  const c = canvas(wpx, hpx);
  const ctx = c.getContext("2d");
  ctx.font = `400 ${fs}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 2, hpx - fs * 0.3);
  const b = "convertToBlob" in c ? await c.convertToBlob({ type: "image/png" }) : await new Promise((r) => c.toBlob(r, "image/png"));
  if (!b) throw new Error("couldn't draw the text");
  return { bytes: new Uint8Array(await b.arrayBuffer()), w: wpx / K, h: hpx / K };
}
async function headFootPdf(bytes, o, date = hfDate()) {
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
  const pngs = /* @__PURE__ */ new Map();
  await globalThis.document?.fonts?.ready.catch(() => {
  });
  for (const i of idx) {
    const pg = pages[i];
    const box = pg.getCropBox();
    const rot = (pg.getRotation().angle % 360 + 360) % 360;
    const side = rot === 90 || rot === 270;
    const VW = side ? box.height : box.width, VH = side ? box.width : box.height;
    const mg = Math.min(Math.max(0, o.margin), Math.min(VW, VH) / 3);
    const toPage = (vx, vy) => {
      const W = box.width, H = box.height;
      const [x, y] = rot === 0 ? [vx, vy] : rot === 90 ? [W - vy, vx] : rot === 180 ? [W - vx, H - vy] : [vy, H - vx];
      return [box.x + x, box.y + y];
    };
    for (const [row, slots] of [["h", o.header], ["f", o.footer]]) {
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
export {
  PDF_HF_DEFAULT,
  headFootPdf,
  hfDate,
  hfEmpty,
  hfFill
};
