import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useSyncExternalStore, useState, useRef, useEffect, memo, useMemo, useLayoutEffect, createElement, useCallback, Suspense, lazy } from "react";
import { Link } from "@tanstack/react-router";
import { Workflow, Upload, X, Check, Plus, Loader2, Pencil, Download, Trash2, FileUp, FolderInput, TriangleAlert, Play, Pause, Square, ChevronDown, Search, ArrowUp, ArrowDown, FileText, Code2, LayoutGrid, Globe, AtSign, Smile, ImageIcon, PenTool, Minus, Shapes, Type, GripVertical, Lock, LockOpen, EyeOff, Eye, FilePlus2, Copy, ArrowRightLeft, ImageUpscale, Columns2, RotateCcw, Cpu, Combine, FolderOpen, CopyPlus, Layers, Sun, Moon, Circle, Triangle, Diamond, Star, Hexagon, Pen, Highlighter, Eraser, MousePointer2, QrCode, ZoomOut, ZoomIn, Maximize, Undo2, Redo2, ClipboardPaste } from "lucide-react";
import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import Dexie from "dexie";
import { c as createSsrRpc, t as takeHandoff, L as Logo, p as parseYouTubeId, f as fetchYouTubeThumb } from "./router-BoTkZiZz.js";
import { createPortal } from "react-dom";
import { c as createServerFn } from "../server.js";
function toBlob(c, mime, quality) {
  if ("convertToBlob" in c) return c.convertToBlob({ type: mime, quality }).catch(() => null);
  return new Promise((res) => c.toBlob(res, mime, quality));
}
function draw(bmp, w, h, mime, cover, makeCanvas) {
  const canvas = makeCanvas(w, h);
  const ctx2 = canvas.getContext("2d");
  if (!ctx2) throw new Error("Canvas unavailable");
  if (mime === "image/jpeg") {
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(0, 0, w, h);
  }
  ctx2.imageSmoothingQuality = "high";
  if (cover) {
    const sw = bmp.width, sh = bmp.height;
    const k = Math.min(sw / w, sh / h);
    const cw = w * k, ch = h * k;
    ctx2.drawImage(bmp, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
  } else ctx2.drawImage(bmp, 0, 0, w, h);
  return { canvas, ctx: ctx2 };
}
async function encode(canvas, ctx2, mime, quality) {
  const native = await toBlob(canvas, mime, quality);
  if (native && native.type === mime) return { blob: native, wasm: false };
  const data = ctx2.getImageData(0, 0, canvas.width, canvas.height);
  const q = Math.round(quality * 100);
  let buf;
  if (mime === "image/webp") {
    const { default: enc } = await import("@jsquash/webp/encode.js");
    buf = await enc(data, { quality: q });
  } else if (mime === "image/avif") {
    const { default: enc } = await import("@jsquash/avif/encode.js");
    buf = await enc(data, { quality: q, speed: 8 });
  } else throw new Error(`Can't encode ${mime}`);
  return { blob: new Blob([buf], { type: mime }), wasm: true };
}
async function withDpi(blob, dpi) {
  if (!dpi || blob.type !== "image/jpeg") return blob;
  const b = new Uint8Array(await blob.arrayBuffer());
  if (b[2] !== 255 || b[3] !== 224 || String.fromCharCode(b[6], b[7], b[8], b[9]) !== "JFIF") return blob;
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));
  b[13] = 1;
  b[14] = d >> 8;
  b[15] = d & 255;
  b[16] = d >> 8;
  b[17] = d & 255;
  return new Blob([b], { type: "image/jpeg" });
}
function baseSize(bmp, req) {
  if (req.exact) return { w: Math.max(1, Math.round(req.exact.w)), h: Math.max(1, Math.round(req.exact.h)), cover: true };
  const sw = bmp.width, sh = bmp.height;
  const s = req.maxW && req.maxW < sw ? req.maxW / sw : 1;
  return { w: Math.max(1, Math.round(sw * s)), h: Math.max(1, Math.round(sh * s)), cover: false };
}
async function encodeBitmap(bmp, req, makeCanvas) {
  if (req.minBytes && req.minBytes > 0) return encodeMin(bmp, req, req.minBytes, req.maxBytes && req.maxBytes > req.minBytes ? req.maxBytes : Infinity, makeCanvas);
  if (req.targetBytes && req.targetBytes > 0) return encodeTarget(bmp, req, req.targetBytes, makeCanvas);
  const { w, h, cover } = baseSize(bmp, req);
  const { canvas, ctx: ctx2 } = draw(bmp, w, h, req.mime, cover, makeCanvas);
  const out = await encode(canvas, ctx2, req.mime, req.quality);
  return { blob: await withDpi(out.blob, req.exact?.dpi), w, h, wasm: out.wasm, quality: req.quality };
}
const Q_MAX = 0.92;
const Q_FLOOR = 0.4;
const Q_FLOOR_FIXED = 0.03;
const MIN_SIDE = 8;
async function encodeTarget(bmp, req, target, makeCanvas) {
  const lossy = req.mime !== "image/png";
  const fixed = !!req.exact;
  let { w, h, cover } = baseSize(bmp, req);
  let smallest = null;
  const dpi = req.exact?.dpi;
  for (let round = 0; round < 12; round++) {
    const { canvas, ctx: ctx2 } = draw(bmp, w, h, req.mime, cover, makeCanvas);
    const tries = /* @__PURE__ */ new Map();
    let wasm = false;
    const at = async (q) => {
      const k = Math.round(q * 100);
      let b = tries.get(k);
      if (!b) {
        const o = await encode(canvas, ctx2, req.mime, k / 100);
        wasm = o.wasm;
        b = o.blob;
        tries.set(k, b);
        if (!smallest || b.size < smallest.blob.size) smallest = { blob: b, w, h, wasm, quality: k / 100, reached: false };
      }
      return b;
    };
    const done = async (q, b) => ({ blob: await withDpi(b, dpi), w, h, wasm, quality: q, reached: true });
    let over;
    if (lossy) {
      const hi = await at(Q_MAX);
      if (hi.size <= target) return done(Q_MAX, hi);
      const floor = fixed ? Q_FLOOR_FIXED : Q_FLOOR;
      const lo = await at(floor);
      if (lo.size <= target) {
        let a = Math.round(floor * 100), z = Math.round(Q_MAX * 100);
        while (z - a > 1) {
          const m = a + z >> 1;
          if ((await at(m / 100)).size <= target) a = m;
          else z = m;
        }
        return done(a / 100, tries.get(a));
      }
      over = lo.size;
    } else {
      const b = await at(1);
      if (b.size <= target) return done(1, b);
      over = b.size;
    }
    if (fixed || w <= MIN_SIDE && h <= MIN_SIDE) break;
    const s2 = Math.min(0.9, Math.sqrt(target / over) * 0.95);
    const nw = Math.max(1, Math.round(w * s2)), nh = Math.max(1, Math.round(h * s2));
    if (Math.max(nw, nh) < MIN_SIDE) break;
    w = nw;
    h = nh;
  }
  const s = smallest;
  if (!s) throw new Error("Couldn't encode");
  return { ...s, blob: await withDpi(s.blob, dpi) };
}
const GROW_SIDE = 8e3;
const GROW_PIXELS = 4e7;
async function encodeMin(bmp, req, min, max, makeCanvas) {
  const lossy = req.mime !== "image/png";
  const fixed = !!req.exact;
  let { w, h, cover } = baseSize(bmp, req);
  const dpi = req.exact?.dpi;
  const q0 = lossy ? Math.min(100, Math.max(50, Math.round(req.quality * 100))) : 100;
  let closest = null;
  const miss = (o) => {
    const d = (x) => x < min ? min - x : x - max;
    if (!closest || d(o.blob.size) < d(closest.blob.size)) closest = o;
  };
  for (let round = 0; round < 8; round++) {
    const { canvas, ctx: ctx2 } = draw(bmp, w, h, req.mime, cover, makeCanvas);
    const tries = /* @__PURE__ */ new Map();
    let wasm = false;
    const at = async (k) => {
      let b = tries.get(k);
      if (!b) {
        const o = await encode(canvas, ctx2, req.mime, k / 100);
        wasm = o.wasm;
        b = o.blob;
        tries.set(k, b);
        if (b.size < min || b.size > max) miss({ blob: b, w, h, wasm, quality: k / 100, reached: false });
      }
      return b;
    };
    const done = async (k) => ({ blob: await withDpi(tries.get(k), dpi), w, h, wasm, quality: k / 100, reached: true });
    const ok = (b) => b.size >= min && b.size <= max;
    const start = await at(q0);
    if (ok(start)) return done(q0);
    if (start.size > max) {
      if (!lossy) break;
      let a = 30, z = q0;
      if ((await at(a)).size > max) break;
      while (z - a > 1) {
        const m = a + z >> 1;
        if ((await at(m)).size <= max) a = m;
        else z = m;
      }
      if (ok(tries.get(a))) return done(a);
      break;
    }
    let top = start;
    if (lossy && q0 < 100) {
      top = await at(100);
      if (top.size >= min) {
        let a = q0, z = 100;
        while (z - a > 1) {
          const m = a + z >> 1;
          if ((await at(m)).size >= min) z = m;
          else a = m;
        }
        if (ok(tries.get(z))) return done(z);
        break;
      }
    }
    if (fixed) break;
    let s = Math.max(1.1, Math.sqrt(min / Math.max(1, top.size)) * 1.06);
    s = Math.min(s, GROW_SIDE / Math.max(w, h), Math.sqrt(GROW_PIXELS / (w * h)));
    if (s <= 1.01) break;
    w = Math.round(w * s);
    h = Math.round(h * s);
  }
  const c = closest;
  if (!c) throw new Error("Couldn't encode");
  return { ...c, blob: await withDpi(c.blob, dpi) };
}
const FORMATS = {
  jpeg: { label: "JPG", mime: "image/jpeg", ext: "jpg", lossy: true, q: 0.82 },
  png: { label: "PNG", mime: "image/png", ext: "png", lossy: false, q: 1 },
  webp: { label: "WebP", mime: "image/webp", ext: "webp", lossy: true, q: 0.8 },
  avif: { label: "AVIF", mime: "image/avif", ext: "avif", lossy: true, q: 0.6 }
};
const FORMAT_ORDER = ["jpeg", "png", "webp", "avif"];
function fmtLabel(mime, name) {
  const f = FORMAT_ORDER.find((k) => FORMATS[k].mime === mime);
  if (f) return FORMATS[f].label;
  if (mime === "image/gif") return "GIF";
  if (mime === "image/svg+xml") return "SVG";
  const ext = name?.match(/\.([a-z0-9]+)$/i)?.[1];
  return (ext ?? mime.replace(/^image\//, "")).toUpperCase() || "Image";
}
function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (Math.round(bytes / 1024) < 1e3) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}
function dataUrlMime(src) {
  return src.match(/^data:([^;,]+)/)?.[1] ?? "";
}
let formatsP = null;
function availableFormats() {
  return formatsP ??= (async () => {
    const wasm = typeof WebAssembly === "object";
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const out = [];
    for (const f of FORMAT_ORDER) {
      const b = await new Promise((res) => c.toBlob(res, FORMATS[f].mime, 0.8));
      if (b?.type === FORMATS[f].mime || (f === "webp" || f === "avif") && wasm) out.push(f);
    }
    return out;
  })();
}
let worker$1;
let seq$1 = 0;
const pending$1 = /* @__PURE__ */ new Map();
function getWorker$1() {
  if (worker$1 !== void 0) return worker$1;
  try {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return worker$1 = null;
    worker$1 = new Worker(new URL("./convert.worker.ts", import.meta.url), { type: "module" });
    worker$1.onmessage = (e) => {
      const p = pending$1.get(e.data.id);
      if (!p) return;
      pending$1.delete(e.data.id);
      if (e.data.error) p.rej(new Error(e.data.error));
      else p.res(e.data);
    };
    worker$1.onerror = () => {
      for (const p of pending$1.values()) p.rej(new Error("Converter crashed"));
      pending$1.clear();
      worker$1 = null;
    };
  } catch {
    worker$1 = null;
  }
  return worker$1;
}
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Couldn't decode that image"));
    img.src = src;
  });
}
const toDataUrl$3 = (b) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});
function exactPx(e) {
  if (!e || !(e.w > 0) || !(e.h > 0)) return null;
  if (e.unit === "px") return { w: Math.round(e.w), h: Math.round(e.h) };
  const dpi = e.dpi > 0 ? e.dpi : 300;
  return { w: Math.max(1, Math.round(e.w / 2.54 * dpi)), h: Math.max(1, Math.round(e.h / 2.54 * dpi)), dpi };
}
function convReq(c) {
  return { mime: FORMATS[c.fmt].mime, quality: c.quality, maxW: c.maxW, targetBytes: c.targetKB ? c.targetKB * 1e3 : null, minBytes: c.minKB ? c.minKB * 1024 : null, maxBytes: c.minKB && c.maxKB ? c.maxKB * 1e3 : null, exact: exactPx(c.exact) };
}
const EXACT_PRESETS = [
  { id: "sign", label: "Signature 140×60 px", size: { w: 140, h: 60, unit: "px", dpi: 300, preset: "sign" } },
  { id: "passport", label: "Passport photo 3.5×4.5 cm", size: { w: 3.5, h: 4.5, unit: "cm", dpi: 300, preset: "passport" } }
];
const TARGET_KBS = [10, 20, 50, 100, 200];
const MIN_KBS = [10, 20, 50, 100, 200];
async function convertImage(src, req) {
  const blob = await (await fetch(src)).blob();
  const w = getWorker$1();
  let out;
  if (w && blob.type !== "image/svg+xml") {
    const bitmap = await createImageBitmap(blob);
    const id = ++seq$1;
    out = await new Promise((res, rej) => {
      pending$1.set(id, { res, rej });
      w.postMessage({ id, bitmap, ...req }, [bitmap]);
    });
  } else {
    const img = await loadImage(src);
    out = await encodeBitmap(img, req, (cw, ch) => Object.assign(document.createElement("canvas"), { width: cw, height: ch }));
  }
  return { src: await toDataUrl$3(out.blob), mime: out.blob.type, size: out.blob.size, w: out.w, h: out.h, quality: out.quality, reached: out.reached };
}
function savings(from, to) {
  if (!from) return "";
  const p = Math.round((1 - to / from) * 100);
  return p >= 0 ? `−${p}%` : `+${-p}%`;
}
const DOC_KINDS = {
  pdf: { label: "PDF", ext: "pdf", mime: "application/pdf", color: "#b42318" },
  epub: { label: "EPUB", ext: "epub", mime: "application/epub+zip", color: "#2f6b2f" },
  docx: { label: "DOCX", ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", color: "#3f5a73" },
  md: { label: "MD", ext: "md", mime: "text/markdown", color: "#4a524a" },
  html: { label: "HTML", ext: "html", mime: "text/html", color: "#a0520c" },
  txt: { label: "TXT", ext: "txt", mime: "text/plain", color: "#6b716b" },
  // Only made by PDF → ZIP (page images); dropped .zip files aren't opened as documents.
  zip: { label: "ZIP", ext: "zip", mime: "application/zip", color: "#7a5a12" }
};
const DOC_ACCEPT = ".pdf,.epub,.docx,.md,.markdown,.html,.htm,.txt,application/pdf,application/epub+zip";
function docKind(f) {
  const ext = f.name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  if (ext === "pdf" || f.type === "application/pdf") return "pdf";
  if (ext === "epub" || f.type === "application/epub+zip") return "epub";
  if (ext === "docx" || f.type === DOC_KINDS.docx.mime) return "docx";
  if (ext === "md" || ext === "markdown" || f.type === "text/markdown") return "md";
  if (ext === "html" || ext === "htm" || f.type === "text/html") return "html";
  if (ext === "txt" || f.type === "text/plain") return "txt";
  return null;
}
function docSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (Math.round(bytes / 1024) < 1e3) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
const docCount = (c) => c ? `${c.n} ${c.unit}${c.n === 1 ? "" : "s"}` : "";
const DOC_CW = 220, DOC_CH = 300;
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s;
function DocCardSvg({ el }) {
  const K = DOC_KINDS[el.file.kind];
  const meta = [docSize(el.file.size), docCount(el.count)].filter(Boolean).join(" · ");
  const font = "Inter, system-ui, -apple-system, Segoe UI, sans-serif";
  return /* @__PURE__ */ jsxs("g", { fontFamily: font, children: [
    /* @__PURE__ */ jsx("rect", { width: DOC_CW, height: DOC_CH, rx: 14, fill: "#ffffff", stroke: "#15191519", strokeWidth: 1 }),
    /* @__PURE__ */ jsx("rect", { x: 12, y: 12, width: 196, height: 204, rx: 8, fill: "#f7f6f1" }),
    el.thumb ? /* @__PURE__ */ jsx("image", { href: el.thumb, x: 16, y: 16, width: 188, height: 196, preserveAspectRatio: "xMidYMid meet" }) : /* @__PURE__ */ jsxs("g", { transform: "translate(76 54)", children: [
      /* @__PURE__ */ jsx("path", { d: "M0,0H48L68,20V120H0Z", fill: "#ffffff", stroke: K.color, strokeWidth: 3, strokeLinejoin: "round" }),
      /* @__PURE__ */ jsx("path", { d: "M48,0V20H68", fill: "none", stroke: K.color, strokeWidth: 3, strokeLinejoin: "round" }),
      /* @__PURE__ */ jsx("rect", { x: -10, y: 70, width: 88, height: 28, rx: 6, fill: K.color }),
      /* @__PURE__ */ jsx("text", { x: 34, y: 89, textAnchor: "middle", fontSize: 15, fontWeight: 700, fill: "#ffffff", children: K.label })
    ] }),
    /* @__PURE__ */ jsx("text", { x: 14, y: 242, fontSize: 14, fontWeight: 600, fill: "#151915", children: clip(el.file.name, 26) }),
    /* @__PURE__ */ jsx("rect", { x: 14, y: 256, width: K.label.length * 8.5 + 12, height: 22, rx: 5, fill: K.color }),
    /* @__PURE__ */ jsx("text", { x: 14 + (K.label.length * 8.5 + 12) / 2, y: 271.5, textAnchor: "middle", fontSize: 12, fontWeight: 700, fill: "#ffffff", children: K.label }),
    /* @__PURE__ */ jsx("text", { x: 14 + K.label.length * 8.5 + 20, y: 271.5, fontSize: 12, fill: "#5a6158", children: meta })
  ] });
}
const ORT_VERSION = "1.31.1";
const ENH_MODEL = {
  bytes: 4876654
};
const ENH = {
  up2: { label: "AI Upscale 2×", short: "AI 2×", scale: 2, ai: true, suffix: "upscaled-2x" },
  up4: { label: "AI Upscale 4×", short: "AI 4×", scale: 4, ai: true, suffix: "upscaled-4x" },
  auto: { label: "Auto enhance", short: "Auto", scale: 1, ai: false, suffix: "enhanced" }
};
const ENH_ORDER = ["up4", "up2", "auto"];
function enhanceLimit(kind) {
  if (!ENH[kind].ai) return 3e7;
  const phone = typeof window !== "undefined" && (window.innerWidth < 640 || (navigator.deviceMemory ?? 8) <= 4);
  return phone ? 4e5 : 105e4;
}
let worker = null;
let seq = 0;
const pending = /* @__PURE__ */ new Map();
const toDataUrl$2 = (b) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});
function getWorker() {
  if (worker) return worker;
  const w = new Worker(new URL("./enhance.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = async (e) => {
    const m = e.data;
    const p = pending.get(m.id);
    if (!p) return;
    if ("error" in m) {
      pending.delete(m.id);
      p.rej(new Error(m.error));
    } else if ("done" in m) {
      pending.delete(m.id);
      p.res({ src: await toDataUrl$2(m.blob), mime: m.blob.type, size: m.blob.size, w: m.w, h: m.h, ms: m.ms, ep: m.ep });
    } else if (m.stage === "download") {
      p.prog({ text: `Downloading AI model (${fmtSize(ENH_MODEL.bytes)})…`, pct: m.pct });
    } else if (m.stage === "init") {
      p.prog({ text: "Starting AI…", pct: 0 });
    } else {
      p.prog({ text: `${ENH[p.kind].label}${m.ep ? ` · ${m.ep === "webgpu" ? "GPU" : "CPU"}` : ""}`, pct: m.pct });
    }
  };
  w.onerror = () => {
    for (const p of pending.values()) p.rej(new Error("Enhancer crashed"));
    pending.clear();
    worker = null;
  };
  return worker = w;
}
async function enhanceImage(src, kind, onProgress) {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") throw new Error("This browser can't run the enhancer");
  const blob = await (await fetch(src)).blob();
  const bitmap = await createImageBitmap(blob);
  const w = getWorker();
  const id = ++seq;
  onProgress({ text: ENH[kind].ai ? "Preparing…" : "Enhancing…", pct: 0 });
  return new Promise((res, rej) => {
    pending.set(id, { res, rej, prog: onProgress, kind });
    w.postMessage({ id, bitmap, kind }, [bitmap]);
  });
}
const FX_TOOLS = [
  { k: "frame", label: "Screen Frame", hint: "Background, window frame, social sizes" },
  { k: "grid", label: "Grid & Slide", hint: "Carousel slides or a profile grid" },
  { k: "crop", label: "Multi Crop", hint: "Every social size at once" },
  { k: "mark", label: "Watermark", hint: "Text or logo, placed or tiled" },
  { k: "palette", label: "Palette", hint: "Dominant colours + code exports" },
  { k: "icons", label: "Icon Pack", hint: "Favicon, app icons, manifest" },
  { k: "webset", label: "Web Image Set", hint: "Responsive widths + srcset" },
  { k: "meta", label: "Metadata Cleaner", hint: "Find and strip GPS, camera, date" },
  { k: "redact", label: "Screen Redact", hint: "Blur, pixelate or black out areas" },
  { k: "erase", label: "Object Remover", hint: "Paint over a person or object to remove it (AI)" }
];
const FX_LABEL = { ...Object.fromEntries(FX_TOOLS.map((t) => [t.k, t.label])), qr: "QR Studio" };
const WEBSET_WIDTHS = [320, 640, 960, 1280, 1920];
function sigOpts(s) {
  if (s.tool === "palette") return { count: s.o.count };
  if (s.tool === "meta") return {};
  if (s.tool === "erase") return s.o.strokes;
  if (s.tool === "qr") {
    const { ok: _ok, ...rest } = s.o;
    return rest;
  }
  return s.o;
}
const FRAME_SIZES = {
  x: { label: "X post", w: 1600, h: 900 },
  linkedin: { label: "LinkedIn", w: 1200, h: 627 },
  ph: { label: "Product Hunt", w: 1270, h: 760 },
  square: { label: "Square", w: 1080, h: 1080 },
  original: { label: "Original", w: 0, h: 0 }
};
const GRADIENTS = {
  honey: { label: "Honey", a: 135, stops: ["#ffe17c", "#ff9f5a"] },
  lagoon: { label: "Lagoon", a: 135, stops: ["#3ec7e0", "#3a6cf4"] },
  meadow: { label: "Meadow", a: 135, stops: ["#a8e063", "#2fb380"] },
  orchid: { label: "Orchid", a: 135, stops: ["#f5a3d0", "#8e6cf0"] },
  ember: { label: "Ember", a: 120, stops: ["#ff7a59", "#e8336b"] },
  ink: { label: "Ink", a: 160, stops: ["#2b3a33", "#0d1210"] },
  dawn: { label: "Dawn", a: 180, stops: ["#fde2c8", "#f7b5b5", "#c9b6f2"] }
};
const CROP_SIZES = [
  { k: "ig-post", label: "IG post", w: 1080, h: 1080 },
  { k: "ig-portrait", label: "IG portrait", w: 1080, h: 1350 },
  { k: "ig-story", label: "IG story", w: 1080, h: 1920 },
  { k: "x-post", label: "X post", w: 1600, h: 900 },
  { k: "x-header", label: "X header", w: 1500, h: 500 },
  { k: "li-post", label: "LinkedIn post", w: 1200, h: 627 },
  { k: "li-banner", label: "LinkedIn banner", w: 1584, h: 396 },
  { k: "yt-thumb", label: "YouTube thumbnail", w: 1280, h: 720 },
  { k: "fb-cover", label: "Facebook cover", w: 1640, h: 624 },
  { k: "og", label: "OG image", w: 1200, h: 630 }
];
const MARK_POS = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];
const gridCount = (o) => o.mode === "carousel" ? o.slides : 3 * o.rows;
function fxLabel(s) {
  switch (s.tool) {
    case "frame":
      return `Frame · ${FRAME_SIZES[s.o.size].label}`;
    case "grid":
      return s.o.mode === "carousel" ? `${s.o.slides} slides` : `Grid 3×${s.o.rows}`;
    case "crop":
      return `Multi Crop · ${s.o.sizes.length} size${s.o.sizes.length === 1 ? "" : "s"}`;
    case "mark":
      return `Watermark · ${s.o.kind === "text" ? `“${s.o.text.slice(0, 16)}”` : "logo"}${s.o.pos === "tile" ? " tiled" : ""}`;
    case "palette":
      return `Palette · ${s.o.count} colours`;
    case "icons":
      return "Icon Pack · 9 files";
    case "webset":
      return `Web set · ${s.o.widths.length} widths ${s.o.fmt === "jpeg" ? "JPG" : s.o.fmt.toUpperCase()}`;
    case "meta":
      return s.o.removed ? s.o.removed.length ? `Removed: ${s.o.removed.join(", ")}` : "No metadata found" : "Strip metadata";
    case "redact":
      return `Redact · ${s.o.boxes.length} area${s.o.boxes.length === 1 ? "" : "s"}`;
    case "erase": {
      const n = s.o.strokes.filter((k) => !k.erase).length;
      return n ? `Remove · ${n} stroke${n === 1 ? "" : "s"}` : "Remove · paint the area";
    }
    case "qr":
      return `QR · ${s.o.kind === "url" ? "URL" : s.o.kind === "wifi" ? "Wi-Fi" : s.o.kind === "vcard" ? "vCard" : "text"}`;
  }
}
const SHAPE_NAMES = {
  rect: "Rectangle",
  ellipse: "Ellipse",
  triangle: "Triangle",
  diamond: "Diamond",
  star: "Star",
  hexagon: "Hexagon"
};
function elLabel(el) {
  if (el.name) return el.name;
  switch (el.type) {
    case "shape":
      return SHAPE_NAMES[el.kind];
    case "text":
      return el.text.split("\n")[0].slice(0, 32) || "Text";
    case "pen":
      return el.variant === "highlighter" ? "Highlight" : "Drawing";
    case "line":
      return el.arrowEnd || el.arrowStart ? "Arrow" : "Line";
    case "image":
      return "Image";
    case "icon":
      return `Icon · ${el.icon}`;
    case "webmeta":
      return `Site info · ${el.host}`;
    case "webicons":
      return `Icons · ${el.host}`;
    case "webhtml":
      return `HTML · ${el.host}`;
    case "doc":
      return el.file.name;
    case "xcard":
      return el.data.kind === "post" ? `X post · @${el.data.post.author.handle}` : `X account · @${el.data.user.handle}`;
  }
}
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const LINE_H = 1.25;
function rot(p, c, deg2) {
  if (!deg2) return { x: p.x, y: p.y };
  const a = deg2 * Math.PI / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
}
function bounds(el) {
  if (el.type === "line") {
    const x2 = Math.min(el.x1, el.x2);
    const y2 = Math.min(el.y1, el.y2);
    return { x: x2, y: y2, w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) };
  }
  const c = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
  const pts = [
    [el.x, el.y],
    [el.x + el.w, el.y],
    [el.x + el.w, el.y + el.h],
    [el.x, el.y + el.h]
  ].map(([x2, y2]) => rot({ x: x2, y: y2 }, c, el.rotation));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
function unionBounds(els) {
  if (!els.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const el of els) {
    const b = bounds(el);
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const intersects = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
function moveEl(el, dx, dy) {
  if (el.type === "line") return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
  return { ...el, x: el.x + dx, y: el.y + dy };
}
let ctx$2 = null;
function measureText(text, fontSize, fontFamily, fontWeight = 400) {
  ctx$2 ??= document.createElement("canvas").getContext("2d");
  const lines = text.split("\n");
  let w = fontSize * 0.5;
  if (ctx$2) {
    ctx$2.font = `${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
    for (const l of lines) w = Math.max(w, ctx$2.measureText(l).width);
  }
  return { w: Math.ceil(w) + 2, h: lines.length * fontSize * LINE_H };
}
function scaleEls(els, f, anchor, sx, sy) {
  const c = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
  const map = (p) => {
    const l = rot(p, c, -f.rotation);
    return rot({ x: anchor.x + (l.x - anchor.x) * sx, y: anchor.y + (l.y - anchor.y) * sy }, c, f.rotation);
  };
  return els.map((el) => {
    if (el.type === "line") {
      const a = map({ x: el.x1, y: el.y1 });
      const b = map({ x: el.x2, y: el.y2 });
      return { ...el, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }
    const nc = map({ x: el.x + el.w / 2, y: el.y + el.h / 2 });
    if (el.type === "text") {
      const fontSize = Math.max(4, el.fontSize * Math.abs(sy));
      const m = measureText(el.text, fontSize, el.fontFamily, el.fontWeight);
      return { ...el, fontSize, w: m.w, h: m.h, x: nc.x - m.w / 2, y: nc.y - m.h / 2 };
    }
    const w = Math.max(1, el.w * Math.abs(sx));
    const h = Math.max(1, el.h * Math.abs(sy));
    return { ...el, w, h, x: nc.x - w / 2, y: nc.y - h / 2 };
  });
}
function rotateEls(els, c, delta) {
  return els.map((el) => {
    if (el.type === "line") {
      const a = rot({ x: el.x1, y: el.y1 }, c, delta);
      const b = rot({ x: el.x2, y: el.y2 }, c, delta);
      return { ...el, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }
    const nc = rot({ x: el.x + el.w / 2, y: el.y + el.h / 2 }, c, delta);
    return { ...el, x: nc.x - el.w / 2, y: nc.y - el.h / 2, rotation: ((el.rotation + delta) % 360 + 360) % 360 };
  });
}
function shapePoints(kind, w, h) {
  let unit;
  switch (kind) {
    case "triangle":
      unit = [{ x: 0.5, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
      break;
    case "diamond":
      unit = [{ x: 0.5, y: 0 }, { x: 1, y: 0.5 }, { x: 0.5, y: 1 }, { x: 0, y: 0.5 }];
      break;
    case "hexagon":
      unit = [
        { x: 0.25, y: 0 },
        { x: 0.75, y: 0 },
        { x: 1, y: 0.5 },
        { x: 0.75, y: 1 },
        { x: 0.25, y: 1 },
        { x: 0, y: 0.5 }
      ];
      break;
    case "star": {
      const raw = [];
      for (let i = 0; i < 10; i++) {
        const a = (-90 + i * 36) * Math.PI / 180;
        const r = i % 2 ? 0.42 : 1;
        raw.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      const minX = Math.min(...raw.map((p) => p.x)), maxX = Math.max(...raw.map((p) => p.x));
      const minY = Math.min(...raw.map((p) => p.y)), maxY = Math.max(...raw.map((p) => p.y));
      unit = raw.map((p) => ({ x: (p.x - minX) / (maxX - minX), y: (p.y - minY) / (maxY - minY) }));
      break;
    }
    default:
      return null;
  }
  return unit.map((p) => ({ x: p.x * w, y: p.y * h }));
}
function roundedPath(pts, r) {
  const f = (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  if (r <= 0) return "M" + pts.map(f).join("L") + "Z";
  const n = pts.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
    const d1 = Math.hypot(prev.x - p.x, prev.y - p.y);
    const d2 = Math.hypot(next.x - p.x, next.y - p.y);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const a = { x: p.x + (prev.x - p.x) * rr / d1, y: p.y + (prev.y - p.y) * rr / d1 };
    const b = { x: p.x + (next.x - p.x) * rr / d2, y: p.y + (next.y - p.y) * rr / d2 };
    d += `${i === 0 ? "M" : "L"}${f(a)}Q${f(p)} ${f(b)}`;
  }
  return d + "Z";
}
function penPath(el) {
  const sx = el.w / (el.bw || 1);
  const sy = el.h / (el.bh || 1);
  const p = [];
  for (let i = 0; i < el.points.length; i += 2) p.push([el.points[i] * sx, el.points[i + 1] * sy]);
  if (!p.length) return "";
  const f = (q) => `${q[0].toFixed(2)},${q[1].toFixed(2)}`;
  if (p.length === 1) return `M${f(p[0])}l0.01,0`;
  let d = `M${f(p[0])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const mid = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    d += `Q${f(p[i])} ${f(mid)}`;
  }
  return d + `L${f(p[p.length - 1])}`;
}
function penFromWorld(base, world) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < world.length; i += 2) {
    x0 = Math.min(x0, world[i]);
    x1 = Math.max(x1, world[i]);
    y0 = Math.min(y0, world[i + 1]);
    y1 = Math.max(y1, world[i + 1]);
  }
  const points = world.map((v, i) => i % 2 ? v - y0 : v - x0);
  const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
  return { ...base, x: x0, y: y0, w: bw, h: bh, bw, bh, points };
}
class DotboardDB extends Dexie {
  projects;
  pipelines;
  constructor() {
    super("dotboard");
    this.version(1).stores({ projects: "id, updatedAt" });
    this.version(2).stores({ projects: "id, updatedAt", pipelines: "id, updatedAt" });
  }
}
let _db = null;
const db = () => _db ??= new DotboardDB();
const pipeFx = (e) => e.type === "image" && !!e.fx && !["palette", "icons", "qr"].includes(e.fx.tool);
function parentOf(e) {
  if (e.type === "image") return e.conv?.from ?? e.enh?.from ?? (pipeFx(e) ? e.fx.from : void 0);
  if (e.type === "doc" && e.conv && !e.conv.srcIds && (!e.conv.op || e.conv.op === "compress" || e.conv.op === "zip" || e.conv.op === "watermark" && !!e.conv.mark || e.conv.op === "headfoot" && !!e.conv.hf)) return e.conv.from;
}
function stepOf(e, byId) {
  if (e.type === "image" && e.conv) return { op: "img", fmt: e.conv.fmt, quality: e.conv.quality, maxW: e.conv.maxW, ...e.conv.targetKB ? { targetKB: e.conv.targetKB } : {}, ...e.conv.minKB ? { minKB: e.conv.minKB, maxKB: e.conv.maxKB ?? null } : {}, ...e.conv.exact ? { exact: e.conv.exact } : {} };
  if (e.type === "image" && e.enh) return { op: "enhance", kind: e.enh.kind };
  if (e.type === "image" && e.fx && pipeFx(e)) {
    const spec = { tool: e.fx.tool, o: e.fx.o };
    if (spec.tool === "mark" && spec.o.kind === "logo") {
      const L = spec.o.logo ? byId.get(spec.o.logo) : void 0;
      if (!L || L.type !== "image") return null;
      return { op: "fx", spec: { tool: "mark", o: { ...spec.o, logo: void 0, logoSrc: L.src } } };
    }
    if (spec.tool === "meta") return { op: "fx", spec: { tool: "meta", o: {} } };
    return { op: "fx", spec };
  }
  if (e.type === "doc" && e.conv?.op === "compress") return { op: "compress", quality: e.conv.q ?? 0.7, ...e.conv.target ? { target: e.conv.target } : {} };
  if (e.type === "doc" && e.conv?.op === "zip" && e.conv.img) return { op: "pages", ...e.conv.img };
  if (e.type === "doc" && e.conv?.op === "watermark" && e.conv.mark) return { op: "pdfmark", o: e.conv.mark };
  if (e.type === "doc" && e.conv?.op === "headfoot" && e.conv.hf) return { op: "pdfhf", o: e.conv.hf };
  if (e.type === "doc" && e.conv && !e.conv.op) return { op: "doc", fmt: e.conv.fmt };
  return null;
}
function chainFromSelection(els, sel) {
  if (!sel.length) return null;
  const byId = new Map(els.map((e) => [e.id, e]));
  const picked = sel.map((id) => byId.get(id)).filter((e) => !!e);
  const hasSelChild = new Set(picked.map(parentOf).filter((p) => !!p && sel.includes(p)));
  const leaves = picked.filter((e) => !hasSelChild.has(e.id));
  if (!picked.some((e) => parentOf(e) || stepOf(e, byId))) return null;
  if (leaves.length !== 1) return { error: "Select one chain (source → steps → output)" };
  const ids = [];
  const steps = [];
  let cur = leaves[0];
  while (cur) {
    ids.unshift(cur.id);
    const p = parentOf(cur);
    const s = stepOf(cur, byId);
    if (!p || !s) break;
    if (ids.length > 30) break;
    steps.unshift(s);
    cur = byId.get(p);
    if (!cur) return { error: "This chain's source is gone" };
  }
  const root = byId.get(ids[0]);
  if (picked.some((e) => !ids.includes(e.id))) return { error: "Select one chain (source → steps → output)" };
  if (!steps.length) return null;
  if (root.type !== "image" && root.type !== "doc") return null;
  return { input: root.type === "image" ? "image" : root.file.kind, steps, ids };
}
function stepLabel(s) {
  if (s.op === "img") {
    const F = FORMATS[s.fmt];
    const ex = exactPx(s.exact);
    const size = ex ? `${ex.w}×${ex.h}px · ` : s.maxW ? `Resize ${s.maxW}px · ` : "";
    return `${size}${F.label}${s.minKB ? ` ≥ ${s.minKB} KB` : s.targetKB ? ` ≤ ${s.targetKB} KB` : F.lossy ? ` ${Math.round(s.quality * 100)}%` : ""}`;
  }
  if (s.op === "enhance") return ENH[s.kind].label;
  if (s.op === "fx") return fxLabel(s.spec);
  if (s.op === "pdfmark") return `Watermark PDF · ${s.o.kind === "text" ? `“${s.o.text.slice(0, 16)}”` : "logo"}${s.o.pos === "tile" ? " tiled" : ""}${s.o.pages.trim() ? ` · pages ${s.o.pages.trim()}` : ""}`;
  if (s.op === "pdfhf") {
    const t = [...s.o.header, ...s.o.footer].map((x) => x.trim()).filter(Boolean)[0] ?? "";
    return `Header & footer · “${t.slice(0, 18)}”${s.o.start > 1 ? ` · from page ${s.o.start}` : ""}${s.o.skipFirst ? " · skip first" : ""}`;
  }
  if (s.op === "pages") return `Page images · ${s.fmt === "png" ? "PNG" : `JPG ${Math.round(s.quality * 100)}%`} · ${s.dpi} DPI`;
  if (s.op === "compress") return s.target ? `Compress PDF ≤ ${s.target >= 1e6 && s.target % 1e6 === 0 ? `${s.target / 1e6} MB` : `${Math.round(s.target / 1e3)} KB`}` : `Compress PDF ${Math.round(s.quality * 100)}%`;
  return `→ ${DOC_KINDS[s.fmt].label}`;
}
const isSlow = (s) => s.op === "enhance" && ENH[s.kind].ai;
const inputLabel = (i) => i === "image" ? "Images" : DOC_KINDS[i].label;
function pipelineName(c) {
  return [inputLabel(c.input), ...c.steps.map((s) => stepLabel(s).replace(/^→ /, ""))].join(" → ");
}
function outExt(steps) {
  const last = steps[steps.length - 1];
  if (last.op === "img") return FORMATS[last.fmt].ext;
  if (last.op === "doc") return DOC_KINDS[last.fmt].ext;
  if (last.op === "compress" || last.op === "pdfmark" || last.op === "pdfhf") return "pdf";
  if (last.op === "pages") return last.fmt === "png" ? "png" : "jpg";
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    if (s.op === "img") return FORMATS[s.fmt].ext;
  }
  return "png";
}
function pipelineJson(p) {
  return new Blob([JSON.stringify({ dotboard: "pipeline", v: 1, name: p.name, input: p.input, steps: p.steps }, null, 2)], { type: "application/json" });
}
const IMG_FMTS = Object.keys(FORMATS);
const DOC_FMTS = Object.keys(DOC_KINDS);
const ENH_KINDS = Object.keys(ENH);
function validStep(s) {
  if (!s || typeof s !== "object") return false;
  const o = s;
  const q = (v) => typeof v === "number" && v > 0 && v <= 1;
  if (o.op === "img") return IMG_FMTS.includes(o.fmt) && q(o.quality) && (o.maxW === null || typeof o.maxW === "number" && o.maxW > 0);
  if (o.op === "enhance") return ENH_KINDS.includes(o.kind);
  if (o.op === "doc") return DOC_FMTS.includes(o.fmt);
  if (o.op === "compress") return q(o.quality);
  if (o.op === "pdfmark") {
    const m = o.o;
    return !!m && (m.kind === "text" || m.kind === "logo") && typeof m.pages === "string" && typeof m.size === "number" && typeof m.opacity === "number";
  }
  if (o.op === "pdfhf") {
    const m = o.o;
    const row = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "string");
    return !!m && row(m.header) && row(m.footer) && typeof m.size === "number" && typeof m.margin === "number" && typeof m.start === "number" && typeof m.color === "string";
  }
  if (o.op === "pages") return (o.fmt === "png" || o.fmt === "jpeg") && q(o.quality) && typeof o.dpi === "number" && o.dpi >= 36 && o.dpi <= 600;
  if (o.op === "fx") {
    const sp = o.spec;
    return !!sp && ["frame", "grid", "crop", "mark", "webset", "meta", "redact", "erase"].includes(sp.tool) && !!sp.o && typeof sp.o === "object";
  }
  return false;
}
async function parsePipeline(f) {
  let j;
  try {
    j = JSON.parse(await f.text());
  } catch {
    throw new Error("That file isn't a pipeline (.json)");
  }
  const steps = j.steps;
  if (j.dotboard !== "pipeline" || !Array.isArray(steps) || !steps.length || steps.length > 20 || !steps.every(validStep))
    throw new Error("That file isn't a Dotboard pipeline");
  const input = j.input === "image" || DOC_FMTS.includes(j.input) ? j.input : null;
  if (!input) throw new Error("That file isn't a Dotboard pipeline");
  if (input === "image" ? steps.some((s) => s.op === "doc" || s.op === "compress" || s.op === "pages" || s.op === "pdfmark" || s.op === "pdfhf") : steps.some((s) => s.op === "img" || s.op === "enhance" || s.op === "fx"))
    throw new Error("That pipeline mixes image and document steps");
  if (steps.slice(0, -1).some((s) => s.op === "pages")) throw new Error("Page images must be the pipeline's last step");
  const name = typeof j.name === "string" && j.name.trim() ? j.name.trim().slice(0, 80) : pipelineName({ input, steps });
  return { id: uid(), name, input, steps, updatedAt: Date.now() };
}
function dropEntries(dt) {
  const entries = [...dt.items].map((i) => i.kind === "file" ? i.webkitGetAsEntry?.() : null);
  const plain = [...dt.files];
  return async () => {
    if (!entries.some((e) => e?.isDirectory)) return plain;
    const out = [];
    const walk = async (e, path) => {
      if (e.isFile) {
        const f = await new Promise((res, rej) => e.file(res, rej));
        out.push(f);
        relPath.set(f, path + f.name);
      } else if (e.isDirectory) {
        const r = e.createReader();
        for (; ; ) {
          const batch2 = await new Promise((res, rej) => r.readEntries(res, rej));
          if (!batch2.length) break;
          for (const c of batch2) await walk(c, `${path}${e.name}/`);
        }
      }
    };
    for (const e of entries) if (e) await walk(e, "");
    return out;
  };
}
const relPath = /* @__PURE__ */ new WeakMap();
const MIME_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" };
const poolSize = () => Math.max(2, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2)));
function makeWorker() {
  try {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return null;
    return new Worker(new URL("./batch.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
}
function lock() {
  let tail = Promise.resolve();
  return (f) => {
    const run = tail.then(f, f);
    tail = run.then(() => void 0, () => void 0);
    return run;
  };
}
const enhLock = lock();
const docLock = lock();
class BatchRun {
  constructor(pipeline, files, at) {
    this.pipeline = pipeline;
    this.at = at;
    this.files = files;
    this.items = files.map((f) => ({ name: relPath.get(f) ?? (f.webkitRelativePath || f.name), inSize: f.size, status: "queued" }));
    const docs = pipeline.input !== "image";
    this.workers = Math.min(docs ? 2 : poolSize(), files.length);
    for (let i = 0; i < this.workers; i++) this.pool.push(docs ? null : makeWorker());
    for (let i = 0; i < this.workers; i++) this.slot(i);
  }
  pipeline;
  at;
  id = uid();
  items;
  files;
  state = "running";
  workers;
  zipping = null;
  pool = [];
  next = 0;
  resume = null;
  subs = /* @__PURE__ */ new Set();
  ver = 0;
  scheduled = false;
  seq = 0;
  waiting = /* @__PURE__ */ new Map();
  // Subscriptions (renders are batched to one per ~120 ms, so big runs never flood React).
  subscribe = (f) => {
    this.subs.add(f);
    return () => void this.subs.delete(f);
  };
  version = () => this.ver;
  emit(now = false) {
    if (now) {
      this.ver++;
      this.subs.forEach((f) => f());
      return;
    }
    if (this.scheduled) return;
    this.scheduled = true;
    setTimeout(() => {
      this.scheduled = false;
      this.ver++;
      this.subs.forEach((f) => f());
    }, 120);
  }
  get counts() {
    let done = 0, failed = 0, inB = 0, outB = 0;
    for (const it of this.items) {
      if (it.status === "done") {
        done++;
        inB += it.inSize;
        outB += it.outs ? it.outs.reduce((a, o) => a + o.blob.size, 0) : it.out?.size ?? 0;
      } else if (it.status === "error") failed++;
    }
    return { done, failed, finished: done + failed + this.items.filter((i) => i.status === "canceled").length, inB, outB };
  }
  pause() {
    if (this.state === "running") this.state = "paused";
    this.emit(true);
  }
  play() {
    if (this.state !== "paused") return;
    this.state = "running";
    this.resume?.();
    this.resume = null;
    this.emit(true);
  }
  cancel() {
    if (this.state === "done" || this.state === "canceled") return;
    this.state = "canceled";
    for (const it of this.items) if (it.status === "queued" || it.status === "running") it.status = "canceled";
    for (const w of this.pool) w?.terminate();
    for (const p of this.waiting.values()) p.rej(new Error("canceled"));
    this.waiting.clear();
    this.resume?.();
    this.emit(true);
  }
  dispose() {
    this.cancel();
    this.items.forEach((i) => (i.out = void 0, i.outs = void 0));
  }
  async slot(i) {
    for (; ; ) {
      if (this.state === "paused") await new Promise((r) => this.resume = /* @__PURE__ */ ((prev) => () => (prev?.(), r()))(this.resume));
      if (this.state === "canceled") return;
      const n = this.next++;
      if (n >= this.items.length) break;
      const it = this.items[n];
      it.status = "running";
      this.emit();
      try {
        const parts = await this.process(this.files[n], i, it);
        if (it.status === "canceled") return;
        const base = it.name.replace(/\.[^./]+$/, "");
        const isImg = this.pipeline.input === "image";
        it.outs = parts.map((p) => ({
          blob: p.blob,
          name: `${base}${p.suffix ? `-${p.suffix}` : ""}.${isImg && MIME_EXT[p.blob.type] || outExt(this.pipeline.steps)}`
        }));
        it.out = it.outs[0].blob;
        it.outName = it.outs.length > 1 ? `${base} (${it.outs.length} files)` : it.outs[0].name;
        it.status = "done";
      } catch (err) {
        if (it.status === "canceled") return;
        it.status = "error";
        it.error = err?.message || "failed";
      }
      it.step = void 0;
      this.emit();
    }
    if (this.items.every((x) => x.status !== "queued" && x.status !== "running")) {
      if (this.state !== "canceled") this.state = "done";
      for (const w of this.pool) w?.terminate();
      this.emit(true);
    }
  }
  async process(file, slot, it) {
    const steps = this.pipeline.steps;
    const isImgPipe = this.pipeline.input === "image";
    if (isImgPipe && !file.type.startsWith("image/")) throw new Error("not an image");
    let parts = [{ blob: file, suffix: "" }];
    let kind = isImgPipe ? null : docKind(file);
    if (!isImgPipe && !kind) throw new Error("not a document");
    for (let s = 0; s < steps.length; ) {
      const step = steps[s];
      if (step.op === "img" || step.op === "fx") {
        const run = [];
        while (s < steps.length && (steps[s].op === "img" || steps[s].op === "fx")) run.push(steps[s++]);
        it.step = run.map(stepLabel).join(" → ");
        this.emit();
        const next2 = [];
        for (const p of parts) next2.push(...await this.imgSteps(p, run, slot));
        parts = next2;
        continue;
      }
      s++;
      it.step = stepLabel(step);
      this.emit();
      if (step.op === "pages") {
        if (kind !== "pdf") throw new Error("not a PDF");
        const pages = [];
        for (const part of parts) {
          const bytes = new Uint8Array(await part.blob.arrayBuffer());
          const res = await docLock(async () => {
            const dc = await import("./docconvert-CgNY0N06.js");
            const { ZIP_MAX_PAGES } = await import("./docnodes-Dyw9xCbW.js");
            return dc.pdfPageBlobs(bytes, step, ZIP_MAX_PAGES);
          });
          const w = String(res.pages.length).length;
          res.pages.forEach((p, i) => pages.push({ blob: p.blob, suffix: [part.suffix, `p${String(i + 1).padStart(w, "0")}`].filter(Boolean).join("-") }));
        }
        parts = pages;
        continue;
      }
      const next = [];
      for (const part of parts) {
        const cur = part.blob;
        next.push({ suffix: part.suffix, blob: await this.oneStep(step, cur, file, kind) });
      }
      parts = next;
      if (step.op === "doc") kind = step.fmt;
    }
    return parts;
  }
  async oneStep(step, cur, file, kind) {
    if (step.op === "img" || step.op === "fx" || step.op === "pages") throw new Error("unexpected step");
    {
      if (step.op === "enhance") {
        return await enhLock(async () => {
          const bmp = await createImageBitmap(cur);
          const px = bmp.width * bmp.height;
          bmp.close();
          if (px > enhanceLimit(step.kind)) throw new Error(`too large for ${ENH[step.kind].short}`);
          const url = URL.createObjectURL(cur);
          try {
            const r = await enhanceImage(url, step.kind, () => {
            });
            return await (await fetch(r.src)).blob();
          } finally {
            URL.revokeObjectURL(url);
          }
        });
      } else {
        const k = kind;
        return await docLock(async () => {
          const dc = await import("./docconvert-CgNY0N06.js");
          const bytes = new Uint8Array(await cur.arrayBuffer());
          if (step.op === "pdfmark") {
            if (k !== "pdf") throw new Error("not a PDF");
            const { watermarkPdf } = await import("./pdf-watermark-Cjlu_fiW.js");
            return new Blob([(await watermarkPdf(bytes, step.o)).bytes], { type: DOC_KINDS.pdf.mime });
          }
          if (step.op === "pdfhf") {
            if (k !== "pdf") throw new Error("not a PDF");
            const { headFootPdf } = await import("./pdf-headfoot-C6xxf8SU.js");
            return new Blob([(await headFootPdf(bytes, step.o)).bytes], { type: DOC_KINDS.pdf.mime });
          }
          if (step.op === "compress") {
            if (k !== "pdf") throw new Error("not a PDF");
            const { compressMaxPx, compressToTarget } = await import("./docnodes-Dyw9xCbW.js");
            if (step.target) return new Blob([(await compressToTarget(bytes, step.target)).bytes], { type: DOC_KINDS.pdf.mime });
            const res = await dc.pdfJob({ kind: "compress", bytes, quality: step.quality, maxPx: compressMaxPx(step.quality) });
            const best = res.bytes.length < bytes.length ? res.bytes : bytes;
            return new Blob([best], { type: DOC_KINDS.pdf.mime });
          }
          const { TARGETS } = await import("./docnodes-Dyw9xCbW.js");
          if (k !== step.fmt && !TARGETS[k].includes(step.fmt)) throw new Error(`${DOC_KINDS[k].label} → ${DOC_KINDS[step.fmt].label} isn't supported`);
          const doc = await dc.readDoc(k, bytes, file.name);
          if (!doc.chapters.some((c) => c.blocks.length)) throw new Error("no text found");
          const out = await dc.writeDoc(doc, step.fmt);
          return new Blob([out], { type: DOC_KINDS[step.fmt].mime });
        });
      }
    }
  }
  async imgSteps(part, steps, slot) {
    const reqs = steps.map((s) => s.op === "fx" ? { fx: s.spec } : convReq({ ...s }));
    const w = this.pool[slot];
    if (!w || part.blob.type === "image/svg+xml") return mainImgSteps(part, reqs);
    const id = ++this.seq;
    return new Promise((res, rej) => {
      this.waiting.set(id, { res, rej });
      w.onmessage = (e) => {
        const p = this.waiting.get(e.data.id);
        if (!p) return;
        this.waiting.delete(e.data.id);
        if (e.data.error || !e.data.parts?.length) p.rej(new Error(e.data.error || "couldn't encode"));
        else p.res({ parts: e.data.parts });
      };
      w.onerror = () => {
        const p = this.waiting.get(id);
        this.waiting.delete(id);
        p?.rej(new Error("worker crashed"));
        this.pool[slot] = makeWorker();
      };
      w.postMessage({ id, part, steps: reqs });
    }).then((r) => r.parts);
  }
  /** ZIP of every finished output, streamed into Blob parts so it never needs one big buffer. */
  async zip() {
    return zipFiles(this.items.filter((i) => i.status === "done" && i.outs).flatMap((i) => i.outs), (t) => {
      this.zipping = t;
      this.emit();
    }).finally(() => {
      this.zipping = null;
      this.emit(true);
    });
  }
}
async function zipFiles(done, progress = () => {
}) {
  {
    const used = /* @__PURE__ */ new Set();
    const parts = [];
    let chunks = [], held = 0;
    let fail = () => {
    };
    let finish = () => {
    };
    const ended = new Promise((res, rej) => (finish = res, fail = rej));
    const z = new Zip((err, chunk, final) => {
      if (err) return fail(err);
      chunks.push(chunk);
      held += chunk.length;
      if (held > 16 << 20 || final) {
        parts.push(new Blob(chunks));
        chunks = [];
        held = 0;
      }
      if (final) finish();
    });
    for (const [n, it] of done.entries()) {
      progress(`Zipping ${n + 1} of ${done.length}…`);
      let name = it.name, k = 2;
      while (used.has(name.toLowerCase())) name = it.name.replace(/(\.[^.]+)?$/, ` (${k++})$1`);
      used.add(name.toLowerCase());
      const textish = /\.(txt|md|html|htm)$/i.test(name);
      const f = textish ? new ZipDeflate(name, { level: 6 }) : new ZipPassThrough(name);
      z.add(f);
      f.push(new Uint8Array(await it.blob.arrayBuffer()), true);
    }
    z.end();
    await ended;
    return new Blob(parts, { type: "application/zip" });
  }
}
async function mainImgSteps(part, reqs) {
  let parts = [part];
  for (const r of reqs) {
    const next = [];
    for (const p of parts) {
      if ("fx" in r) {
        const { renderFx } = await import("./creator-core-a4xEflUR.js");
        const url = URL.createObjectURL(p.blob);
        const load = async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          return { img, w: img.naturalWidth || 512, h: img.naturalHeight || 512 };
        };
        try {
          const src = await load(url);
          const logo = r.fx.tool === "mark" && r.fx.o.kind === "logo" && r.fx.o.logoSrc ? await load(r.fx.o.logoSrc) : null;
          const outs = await renderFx(src, r.fx, { canvas: (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }), srcMime: p.blob.type, logo, srcBlob: p.blob });
          for (const o of outs) next.push({ blob: o.blob, suffix: outs.length > 1 || r.fx.tool === "webset" ? [p.suffix, o.key].filter(Boolean).join("-") : p.suffix });
        } finally {
          URL.revokeObjectURL(url);
        }
      } else {
        const url = URL.createObjectURL(p.blob);
        try {
          const out = await convertImage(url, r);
          next.push({ blob: await (await fetch(out.src)).blob(), suffix: p.suffix });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    }
    parts = next;
  }
  return parts;
}
function saveBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
}
let runs = [];
const runSubs = /* @__PURE__ */ new Set();
const batchRuns = {
  list: () => runs,
  subscribe: (f) => (runSubs.add(f), () => void runSubs.delete(f)),
  start(p, files, at) {
    const r = new BatchRun(p, files, at);
    runs = [...runs, r];
    runSubs.forEach((f) => f());
    return r;
  },
  move(r, at) {
    r.at = at;
    runs = [...runs];
    runSubs.forEach((f) => f());
  },
  close(r) {
    r.dispose();
    runs = runs.filter((x) => x !== r);
    runSubs.forEach((f) => f());
  }
};
const accepts = (p, f) => p.input === "image" ? f.type.startsWith("image/") : !!docKind(f);
const batch = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BatchRun,
  accepts,
  batchRuns,
  chainFromSelection,
  dropEntries,
  inputLabel,
  isSlow,
  parsePipeline,
  pipelineJson,
  pipelineName,
  saveBlob,
  stepLabel,
  zipFiles
}, Symbol.toStringTag, { value: "Module" }));
const btn = "flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-muted hover:bg-hover hover:text-fg disabled:opacity-40";
function StepChips({ p }) {
  return /* @__PURE__ */ jsxs("div", { className: "mt-1 flex flex-wrap items-center gap-1 text-[11px] text-muted", children: [
    /* @__PURE__ */ jsx("span", { className: "rounded-md bg-hover px-1.5 py-0.5", children: inputLabel(p.input) }),
    p.steps.map((s, i) => /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
      /* @__PURE__ */ jsx("span", { className: "text-muted/60", children: "→" }),
      /* @__PURE__ */ jsxs("span", { className: `rounded-md px-1.5 py-0.5 ${isSlow(s) ? "bg-ai-tint text-fg" : "bg-accent/20 text-fg"}`, children: [
        stepLabel(s).replace(/^→ /, ""),
        isSlow(s) && /* @__PURE__ */ jsx("span", { className: "ml-1 text-[10px] text-muted", children: "slow" })
      ] })
    ] }, i))
  ] });
}
function PipelinesPanel({ chain, saveAsk, onRun, onClose, showError }) {
  const [list, setList] = useState(null);
  const [saving, setSaving] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [over, setOver] = useState(null);
  const pickFor = useRef(null);
  const filesRef = useRef(null);
  const folderRef = useRef(null);
  const importRef = useRef(null);
  const valid = chain && "steps" in chain ? chain : null;
  const reload = () => db().pipelines.orderBy("updatedAt").reverse().toArray().then(setList).catch(() => setList([]));
  useEffect(() => {
    reload();
  }, []);
  useEffect(() => {
    if (saveAsk && valid) setSaving(pipelineName(valid));
  }, [saveAsk]);
  const save = async () => {
    if (!valid || !saving?.trim()) return;
    await db().pipelines.put({ id: uid(), name: saving.trim().slice(0, 80), input: valid.input, steps: valid.steps, updatedAt: Date.now() });
    setSaving(null);
    reload();
  };
  const run = (p, files) => {
    const ok = files.filter((f) => accepts(p, f));
    if (!ok.length) return showError(p.input === "image" ? "No images in what you dropped" : "No documents in what you dropped");
    if (ok.length < files.length) showError(`Skipped ${files.length - ok.length} file${files.length - ok.length === 1 ? "" : "s"} this pipeline can't take`);
    onRun(p, ok);
  };
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto ed-glass flex max-h-[calc(100vh-7rem)] w-[340px] max-w-[92vw] flex-col rounded-2xl border border-line bg-panel/95 max-sm:max-h-[65vh] max-sm:w-full max-sm:max-w-none shadow-soft backdrop-blur ed-glass", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between border-b border-line px-3 py-2.5", children: [
      /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2 text-sm font-semibold text-fg", children: [
        /* @__PURE__ */ jsx(Workflow, { size: 16 }),
        " Pipelines"
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsxs("button", { className: btn, title: "Import a pipeline (.json)", onClick: () => importRef.current?.click(), children: [
          /* @__PURE__ */ jsx(Upload, { size: 13 }),
          " Import"
        ] }),
        /* @__PURE__ */ jsx("button", { onClick: onClose, "aria-label": "Close", title: "Close", className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(X, { size: 16 }) })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "border-b border-line px-3 py-2.5", children: saving !== null && valid ? /* @__PURE__ */ jsxs("form", { onSubmit: (e) => (e.preventDefault(), save()), children: [
      /* @__PURE__ */ jsx("label", { className: "text-[11px] font-medium text-muted", children: "Name this pipeline" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          autoFocus: true,
          value: saving,
          onChange: (e) => setSaving(e.target.value),
          onKeyDown: (e) => (e.stopPropagation(), e.key === "Escape" && setSaving(null)),
          className: "mt-1 w-full rounded-xl border border-line bg-hover px-3 py-1.5 text-sm text-fg outline-none focus:border-accent"
        }
      ),
      /* @__PURE__ */ jsx(StepChips, { p: valid }),
      /* @__PURE__ */ jsxs("div", { className: "mt-2 flex gap-2", children: [
        /* @__PURE__ */ jsxs("button", { type: "submit", disabled: !saving.trim(), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50", children: [
          /* @__PURE__ */ jsx(Check, { size: 14 }),
          " Save"
        ] }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setSaving(null), className: "rounded-xl border border-line px-3 text-sm text-fg hover:bg-hover", children: "Cancel" })
      ] })
    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          disabled: !valid,
          onClick: () => valid && setSaving(pipelineName(valid)),
          className: "flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-40",
          children: [
            /* @__PURE__ */ jsx(Plus, { size: 14 }),
            " Save selection as pipeline"
          ]
        }
      ),
      /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[11px] leading-snug text-muted", children: valid ? /* @__PURE__ */ jsxs(Fragment, { children: [
        "Selected: ",
        pipelineName(valid)
      ] }) : chain && "error" in chain ? chain.error : "Select the last node of a converter chain (e.g. Image → WebP → AVIF), then save it as a reusable recipe." })
    ] }) }),
    /* @__PURE__ */ jsx("div", { className: "min-h-0 flex-1 overflow-y-auto p-2", children: list === null ? /* @__PURE__ */ jsx("div", { className: "flex justify-center py-6 text-muted", children: /* @__PURE__ */ jsx(Loader2, { size: 16, className: "animate-spin" }) }) : !list.length ? /* @__PURE__ */ jsx("p", { className: "px-2 py-5 text-center text-xs text-muted", children: "No pipelines yet." }) : list.map((p) => /* @__PURE__ */ jsxs(
      "div",
      {
        "data-pipeline": p.id,
        onDragOver: (e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          e.stopPropagation();
          setOver(p.id);
        },
        onDragLeave: () => setOver(null),
        onDrop: (e) => {
          e.preventDefault();
          e.stopPropagation();
          setOver(null);
          const read = dropEntries(e.dataTransfer);
          read().then((fs) => run(p, fs)).catch(() => showError("Couldn't read the dropped files"));
        },
        className: `mb-1.5 rounded-xl border px-2.5 py-2 transition-colors ${over === p.id ? "border-accent bg-accent/10" : "border-dashed border-line"}`,
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
            renaming?.id === p.id ? /* @__PURE__ */ jsx(
              "input",
              {
                autoFocus: true,
                value: renaming.name,
                onChange: (e) => setRenaming({ id: p.id, name: e.target.value }),
                onBlur: async () => {
                  if (renaming.name.trim()) await db().pipelines.update(p.id, { name: renaming.name.trim().slice(0, 80) });
                  setRenaming(null);
                  reload();
                },
                onKeyDown: (e) => (e.stopPropagation(), e.key === "Enter" && e.target.blur(), e.key === "Escape" && setRenaming(null)),
                className: "min-w-0 flex-1 rounded-lg border border-accent bg-hover px-2 py-0.5 text-sm text-fg outline-none"
              }
            ) : /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate text-sm font-semibold text-fg", title: p.name, children: p.name }),
            /* @__PURE__ */ jsx("button", { className: "rounded-md p-1 text-muted hover:bg-hover hover:text-fg", title: "Rename", "aria-label": "Rename", onClick: () => setRenaming({ id: p.id, name: p.name }), children: /* @__PURE__ */ jsx(Pencil, { size: 13 }) }),
            /* @__PURE__ */ jsx("button", { className: "rounded-md p-1 text-muted hover:bg-hover hover:text-fg", title: "Export (.json)", "aria-label": "Export", onClick: () => saveBlob(pipelineJson(p), `${p.name.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "pipeline"}.json`), children: /* @__PURE__ */ jsx(Download, { size: 13 }) }),
            /* @__PURE__ */ jsx(
              "button",
              {
                className: "rounded-md p-1 text-muted hover:bg-hover hover:text-danger",
                title: "Delete",
                "aria-label": "Delete",
                onClick: async () => {
                  if (!confirm(`Delete the pipeline "${p.name}"?`)) return;
                  await db().pipelines.delete(p.id);
                  reload();
                },
                children: /* @__PURE__ */ jsx(Trash2, { size: 13 })
              }
            )
          ] }),
          /* @__PURE__ */ jsx(StepChips, { p }),
          /* @__PURE__ */ jsxs("div", { className: "mt-2 flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "flex-1 text-[11px] text-muted/80", children: over === p.id ? "Drop to run" : "Drop files or a folder here" }),
            /* @__PURE__ */ jsxs("button", { className: btn, onClick: () => (pickFor.current = p, filesRef.current?.click()), children: [
              /* @__PURE__ */ jsx(FileUp, { size: 13 }),
              " Files"
            ] }),
            /* @__PURE__ */ jsxs("button", { className: btn, onClick: () => (pickFor.current = p, folderRef.current?.click()), children: [
              /* @__PURE__ */ jsx(FolderInput, { size: 13 }),
              " Folder"
            ] })
          ] })
        ]
      },
      p.id
    )) }),
    [filesRef, folderRef].map((ref, i) => /* @__PURE__ */ jsx(
      "input",
      {
        ref,
        type: "file",
        multiple: true,
        hidden: true,
        accept: i === 0 ? `image/*,${DOC_ACCEPT}` : void 0,
        ...i === 1 ? { webkitdirectory: "" } : {},
        onChange: (e) => {
          const fs = [...e.target.files ?? []];
          e.target.value = "";
          if (pickFor.current && fs.length) run(pickFor.current, fs);
        }
      },
      i
    )),
    /* @__PURE__ */ jsx(
      "input",
      {
        ref: importRef,
        type: "file",
        accept: ".json,application/json",
        hidden: true,
        onChange: async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            await db().pipelines.put(await parsePipeline(f));
            reload();
          } catch (err) {
            showError(err.message);
          }
        }
      }
    )
  ] });
}
function BatchCards({ view, color }) {
  const runs2 = useSyncExternalStore(batchRuns.subscribe, batchRuns.list, batchRuns.list);
  return /* @__PURE__ */ jsx(Fragment, { children: runs2.map((r) => /* @__PURE__ */ jsx(BatchCard, { run: r, view, color }, r.id)) });
}
function BatchCard({ run, view, color }) {
  useSyncExternalStore(run.subscribe, run.version, run.version);
  const drag = useRef(null);
  const left = run.at.x * view.zoom + view.x, top = run.at.y * view.zoom + view.y;
  if (left > window.innerWidth + 50 || top > window.innerHeight + 50 || left < -420 || top < -600) return null;
  const c = run.counts;
  const N = run.items.length;
  const pct = N ? c.finished / N * 100 : 0;
  const live = run.state === "running" || run.state === "paused";
  const pctSaved = c.inB ? Math.round((1 - c.outB / c.inB) * 100) : 0;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: "pointer-events-auto absolute w-[340px] rounded-2xl border-2 bg-panel/95 text-fg shadow-soft backdrop-blur ed-glass",
      style: { left, top, borderColor: color },
      onPointerDown: (e) => e.stopPropagation(),
      onWheel: (e) => e.stopPropagation(),
      "data-batch": run.id,
      children: [
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: "flex cursor-grab items-center gap-2 border-b border-line px-3 py-2 active:cursor-grabbing",
            onPointerDown: (e) => {
              e.target.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, at: run.at };
            },
            onPointerMove: (e) => {
              const d = drag.current;
              if (d) batchRuns.move(run, { x: d.at.x + (e.clientX - d.x) / view.zoom, y: d.at.y + (e.clientY - d.y) / view.zoom });
            },
            onPointerUp: () => drag.current = null,
            children: [
              /* @__PURE__ */ jsx(Workflow, { size: 15, className: "shrink-0" }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsx("div", { className: "truncate text-sm font-semibold", children: run.pipeline.name }),
                /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-muted", children: [
                  "Batch · ",
                  run.workers,
                  " worker",
                  run.workers === 1 ? "" : "s"
                ] })
              ] }),
              /* @__PURE__ */ jsx("button", { onClick: () => (!live || confirm("Stop this batch and close it?")) && batchRuns.close(run), title: "Close", "aria-label": "Close batch", className: "rounded-md p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(X, { size: 15 }) })
            ]
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "px-3 py-2.5", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between text-[12px] tabular-nums", children: [
            /* @__PURE__ */ jsxs("span", { className: "font-semibold", children: [
              c.finished,
              "/",
              N,
              run.state === "paused" ? " · paused" : run.state === "canceled" ? " · canceled" : run.state === "done" ? " · done" : ""
            ] }),
            c.failed > 0 && /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1 text-danger", children: [
              /* @__PURE__ */ jsx(TriangleAlert, { size: 12 }),
              " ",
              c.failed,
              " failed"
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "mt-1 h-2 overflow-hidden rounded-full bg-hover", role: "progressbar", "aria-valuenow": c.finished, "aria-valuemax": N, children: /* @__PURE__ */ jsx("div", { className: "h-full rounded-full transition-[width] duration-200", style: { width: `${pct}%`, background: color } }) }),
          /* @__PURE__ */ jsxs("div", { className: "mt-1.5 text-[12px] tabular-nums text-muted", "data-batch-total": true, children: [
            c.done,
            " file",
            c.done === 1 ? "" : "s",
            " · ",
            fmtSize(c.inB),
            " → ",
            fmtSize(c.outB),
            c.inB > 0 && pctSaved > 0 && /* @__PURE__ */ jsxs("span", { className: "text-ok", children: [
              " · −",
              pctSaved,
              "%"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "mt-2 flex gap-1.5", children: [
            live && /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx("button", { onClick: () => run.state === "paused" ? run.play() : run.pause(), className: "flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[12px] font-medium hover:bg-hover", children: run.state === "paused" ? /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx(Play, { size: 12 }),
                " Resume"
              ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx(Pause, { size: 12 }),
                " Pause"
              ] }) }),
              /* @__PURE__ */ jsxs("button", { onClick: () => run.cancel(), className: "flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[12px] font-medium hover:bg-hover", children: [
                /* @__PURE__ */ jsx(Square, { size: 11 }),
                " Cancel"
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                disabled: !c.done || !!run.zipping,
                onClick: async () => saveBlob(await run.zip(), `${run.pipeline.name.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "batch"}.zip`),
                className: "ml-auto flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-semibold text-on-accent hover:brightness-105 disabled:opacity-40",
                style: { background: color },
                children: run.zipping ? /* @__PURE__ */ jsxs(Fragment, { children: [
                  /* @__PURE__ */ jsx(Loader2, { size: 12, className: "animate-spin" }),
                  " ",
                  run.zipping
                ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                  /* @__PURE__ */ jsx(Download, { size: 12 }),
                  " Download ZIP"
                ] })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "max-h-56 overflow-y-auto border-t border-line px-1.5 py-1", children: run.items.map((it, i) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 rounded-lg px-1.5 py-1 text-[11px] hover:bg-hover", children: [
          /* @__PURE__ */ jsx("span", { className: "w-3 shrink-0", children: it.status === "running" ? /* @__PURE__ */ jsx(Loader2, { size: 11, className: "animate-spin" }) : it.status === "done" ? /* @__PURE__ */ jsx(Check, { size: 11, className: "text-ok" }) : it.status === "error" ? /* @__PURE__ */ jsx(TriangleAlert, { size: 11, className: "text-danger" }) : /* @__PURE__ */ jsx("span", { className: "block h-1.5 w-1.5 rounded-full bg-muted/40" }) }),
          /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate", title: it.error ? `${it.name}: ${it.error}` : it.name, children: it.outName ?? it.name }),
          /* @__PURE__ */ jsx("span", { className: "max-w-[55%] shrink-0 truncate tabular-nums text-muted", children: it.status === "done" ? `${fmtSize(it.inSize)} → ${fmtSize((it.outs ?? []).reduce((a, o) => a + o.blob.size, 0) || it.out.size)}` : it.status === "error" ? it.error : it.status === "running" ? it.step : it.status === "canceled" ? "canceled" : fmtSize(it.inSize) }),
          it.status === "done" && /* @__PURE__ */ jsx("button", { title: "Download", "aria-label": `Download ${it.outName}`, onClick: async () => it.outs && it.outs.length > 1 ? saveBlob(await zipFiles(it.outs.map((o) => ({ ...o, name: o.name.split("/").pop() }))), `${it.outName.split("/").pop().replace(/ \(\d+ files\)$/, "")}.zip`) : saveBlob(it.out, it.outName.split("/").pop()), className: "shrink-0 rounded p-0.5 text-muted hover:text-fg", children: /* @__PURE__ */ jsx(Download, { size: 11 }) })
        ] }, i)) })
      ]
    }
  );
}
const WEB_FONT = "Satoshi";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const C$1 = { bg: "#ffffff", line: "#e6e4dc", fg: "#151915", muted: "#5a6158", gold: "#3e5a3a", tile: "#e8efe2" };
let ctx$1 = null;
function wrapLines(text, font, maxW, maxLines) {
  ctx$1 ??= document.createElement("canvas").getContext("2d");
  const measure = (s) => {
    if (!ctx$1) return s.length * 9;
    ctx$1.font = font;
    return ctx$1.measureText(s).width;
  };
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (measure(next) <= maxW || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
    if (lines.length === maxLines) break;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  const truncated = lines.join(" ").length < words.join(" ").length;
  if (truncated && lines.length) {
    let last = lines[lines.length - 1];
    while (last && measure(`${last}…`) > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.trimEnd()}…`;
  }
  return lines.map((l) => {
    let s = l;
    while (s.length > 1 && measure(s) > maxW) s = s.slice(0, -2) + "…";
    return s;
  });
}
const META_W = 480;
const PAD = 24;
function layoutMeta(title, description) {
  const titleLines = wrapLines(title, `700 24px "${WEB_FONT}", sans-serif`, META_W - PAD * 2, 3);
  const descLines = description ? wrapLines(description, `400 15px "${WEB_FONT}", sans-serif`, META_W - PAD * 2, 5) : [];
  const ch = 76 + titleLines.length * 30 + (descLines.length ? 10 + descLines.length * 22 : 0) + 58;
  return { titleLines, descLines, cw: META_W, ch };
}
function WebMetaSvg({ el }) {
  const font = `"${WEB_FONT}", sans-serif`;
  const descY = 76 + el.titleLines.length * 30 + 10;
  const clip2 = `wm-${el.id}`;
  return /* @__PURE__ */ jsxs("g", { fontFamily: font, children: [
    /* @__PURE__ */ jsx("rect", { width: el.cw, height: el.ch, rx: 18, fill: C$1.bg, stroke: C$1.line, strokeWidth: 1.5 }),
    /* @__PURE__ */ jsx("clipPath", { id: clip2, children: /* @__PURE__ */ jsx("rect", { x: PAD, y: 22, width: 30, height: 30, rx: 7 }) }),
    /* @__PURE__ */ jsx("rect", { x: PAD, y: 22, width: 30, height: 30, rx: 7, fill: C$1.tile }),
    el.favicon ? /* @__PURE__ */ jsx("image", { href: el.favicon, x: PAD + 4, y: 26, width: 22, height: 22, preserveAspectRatio: "xMidYMid meet" }) : /* @__PURE__ */ jsx("text", { x: PAD + 15, y: 43, fontSize: 16, fontWeight: 700, fill: C$1.gold, textAnchor: "middle", children: (el.host[0] ?? "?").toUpperCase() }),
    /* @__PURE__ */ jsx("text", { x: PAD + 42, y: 42, fontSize: 14, fontWeight: 700, fill: C$1.muted, children: el.host }),
    el.titleLines.map((l, i) => /* @__PURE__ */ jsx("text", { x: PAD, y: 76 + i * 30 + 20, fontSize: 24, fontWeight: 700, fill: C$1.fg, children: l }, i)),
    el.descLines.map((l, i) => /* @__PURE__ */ jsx("text", { x: PAD, y: descY + i * 22 + 15, fontSize: 15, fill: C$1.muted, children: l }, i)),
    /* @__PURE__ */ jsx("line", { x1: PAD, x2: el.cw - PAD, y1: el.ch - 46, y2: el.ch - 46, stroke: C$1.line }),
    /* @__PURE__ */ jsx("text", { x: PAD, y: el.ch - 20, fontSize: 12, fontWeight: 700, fill: C$1.gold, children: el.url.length > 64 ? `${el.url.slice(0, 63)}…` : el.url })
  ] });
}
const ICONS_SIZE = { cw: 480, ch: 128 };
function WebIconsSvg({ el }) {
  return /* @__PURE__ */ jsxs("g", { fontFamily: `"${WEB_FONT}", sans-serif`, children: [
    /* @__PURE__ */ jsx("rect", { width: el.cw, height: el.ch, rx: 18, fill: C$1.bg, stroke: C$1.line, strokeWidth: 1.5 }),
    /* @__PURE__ */ jsx("text", { x: PAD, y: 30, fontSize: 11, fontWeight: 700, letterSpacing: 1.5, fill: C$1.muted, children: `ICONS · ${el.icons.length}` }),
    el.icons.length === 0 && /* @__PURE__ */ jsx("text", { x: PAD, y: 80, fontSize: 14, fill: C$1.muted, children: "No icons found on this page" }),
    el.icons.map((ic, i) => {
      const x = PAD + i * 72;
      return /* @__PURE__ */ jsxs("g", { children: [
        /* @__PURE__ */ jsx("rect", { x, y: 46, width: 60, height: 60, rx: 12, fill: C$1.tile }),
        /* @__PURE__ */ jsx("image", { href: ic.src, x: x + 10, y: 56, width: 40, height: 40, preserveAspectRatio: "xMidYMid meet" })
      ] }, i);
    })
  ] });
}
const HTML_SIZE = { cw: 560, ch: 720 };
const MAX_COLS = 74;
const LINE = 15.5;
function htmlPreviewLines(html, n) {
  const out = [];
  for (const raw of html.replace(/>\s*</g, ">\n<").split("\n")) {
    const l = raw.trim();
    if (!l) continue;
    out.push(l.length > MAX_COLS ? `${l.slice(0, MAX_COLS - 1)}…` : l);
    if (out.length >= n) break;
  }
  return out;
}
const TOKEN = /(<\/?[\w!-]+|\/?>)|(\s[\w:@.-]+=)|("[^"]*"?|'[^']*'?)/g;
function colorize(line) {
  const parts = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) parts.push({ t: line.slice(last, m.index), c: C$1.fg });
    parts.push({ t: m[0], c: m[1] ? C$1.gold : m[2] ? "#3f5a73" : "#8c4a33" });
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push({ t: line.slice(last), c: C$1.fg });
  return parts;
}
function WebHtmlSvg({ el }) {
  const rows = Math.floor((el.ch - 84) / LINE);
  const lines = htmlPreviewLines(el.html, rows);
  const kb = Math.max(1, Math.round(el.html.length / 1024));
  const clip2 = `wh-${el.id}`;
  return /* @__PURE__ */ jsxs("g", { children: [
    /* @__PURE__ */ jsx("rect", { width: el.cw, height: el.ch, rx: 18, fill: C$1.bg, stroke: C$1.line, strokeWidth: 1.5 }),
    /* @__PURE__ */ jsx("line", { x1: 0, x2: el.cw, y1: 44, y2: 44, stroke: C$1.line }),
    ["#ff6159", "#ffbd2e", "#28c941"].map((f, i) => /* @__PURE__ */ jsx("circle", { cx: 22 + i * 18, cy: 22, r: 5.5, fill: f }, f)),
    /* @__PURE__ */ jsx("text", { x: 84, y: 27, fontFamily: MONO, fontSize: 12, fill: C$1.muted, children: `view-source: ${el.host}` }),
    /* @__PURE__ */ jsx("text", { x: el.cw - 18, y: 27, fontFamily: MONO, fontSize: 11, fill: C$1.muted, textAnchor: "end", children: `${kb} KB` }),
    /* @__PURE__ */ jsx("clipPath", { id: clip2, children: /* @__PURE__ */ jsx("rect", { x: 0, y: 48, width: el.cw, height: el.ch - 60 }) }),
    /* @__PURE__ */ jsx("g", { clipPath: `url(#${clip2})`, fontFamily: MONO, fontSize: 11.5, children: lines.map((l, i) => /* @__PURE__ */ jsxs("g", { children: [
      /* @__PURE__ */ jsx("text", { x: 38, y: 68 + i * LINE, fill: "#9aa096", textAnchor: "end", children: i + 1 }),
      /* @__PURE__ */ jsx("text", { x: 48, y: 68 + i * LINE, style: { whiteSpace: "pre" }, children: colorize(l).map((p, j) => /* @__PURE__ */ jsx("tspan", { fill: p.c, children: p.t }, j)) })
    ] }, i)) })
  ] });
}
function webChars(el) {
  return el.type === "webmeta" ? [el.host, el.url, ...el.titleLines, ...el.descLines].join("") : `ICONS·0123456789 No icons found on this page`;
}
const CARD_FONT = "Satoshi";
const CW = 560;
const P = 24;
const C = { bg: "#0d0d0d", line: "#2a2a2a", fg: "#f3f3f1", muted: "#8a8a86", blue: "#1d9bf0", gold: "#ffe17c" };
let ctx = null;
function width(s, size, weight = 400) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return s.length * size * 0.55;
  ctx.font = `${weight} ${size}px "${CARD_FONT}", sans-serif`;
  return ctx.measureText(s).width;
}
function wrap(text, size, max, maxLines = 40) {
  const out = [];
  for (const para of text.replace(/\r/g, "").split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      if (width(line + word, size) <= max) {
        line += word;
        continue;
      }
      if (line.trim()) out.push(line.trimEnd());
      line = word.trimStart();
      if (width(line, size) > max) {
        let chunk = "";
        for (const ch of [...line]) {
          if (chunk && width(chunk + ch, size) > max) {
            out.push(chunk);
            chunk = "";
          }
          chunk += ch;
        }
        line = chunk;
      }
    }
    out.push(line.trimEnd());
  }
  while (out.length && !out[out.length - 1]) out.pop();
  if (out.length > maxLines) {
    out.length = maxLines;
    out[maxLines - 1] += "…";
  }
  return out;
}
function fit(s, size, weight, max) {
  if (width(s, size, weight) <= max) return s;
  let t = [...s];
  while (t.length && width(t.join("") + "…", size, weight) > max) t = t.slice(0, -1);
  return t.join("") + "…";
}
const compact = (n) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
function mediaHeight(media) {
  if (!media.length) return 0;
  const W = CW - P * 2;
  if (media.length === 1) return Math.round(Math.min(560, Math.max(160, W * media[0].h / (media[0].w || 1))));
  return media.length === 2 ? 280 : 320;
}
async function layoutCard(r) {
  try {
    await Promise.all([400, 500, 700].map((w) => document.fonts?.load(`${w} 16px "${CARD_FONT}"`)));
  } catch {
  }
  if (r.kind === "post") {
    const p = r.post;
    const text2 = p.text ? wrap(p.text, 18, CW - P * 2) : [];
    const mediaH = mediaHeight(p.media);
    const name2 = fit(p.author.name, 17, 700, CW - P * 2 - 60 - 60);
    const d = p.createdAt ? new Date(p.createdAt) : null;
    const dateLine2 = [
      d && d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      d && d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      p.views != null && `${compact(p.views)} Views`
    ].filter(Boolean).join(" · ");
    const g2 = postGeom({ text: text2, mediaH });
    return { cw: CW, ch: g2.ch, name: name2, nameW: width(name2, 17, 700), text: text2, dateLine: dateLine2, mediaH };
  }
  const u = r.user;
  const text = u.bio ? wrap(u.bio, 16, CW - P * 2, 10) : [];
  const name = fit(u.name, 24, 700, CW - P * 2 - 40);
  const joined = u.joined ? `Joined ${new Date(u.joined).toLocaleDateString("en-US", { month: "long", year: "numeric" })}` : "";
  const dateLine = fit([u.location, u.website, joined].filter(Boolean).join("  ·  "), 14, 400, CW - P * 2);
  const g = accountGeom({ text, dateLine });
  return { cw: CW, ch: g.ch, name, nameW: width(name, 24, 700), text, dateLine, mediaH: 0 };
}
function postGeom(l) {
  let y = P + 48 + 16;
  const textY = y;
  if (l.text.length) y += l.text.length * 26 + 12;
  const mediaY = y;
  if (l.mediaH) y += l.mediaH + 16;
  const dateY = y;
  y += 20 + 14;
  const divY = y;
  y += 16;
  const statsY = y;
  y += 18 + P;
  return { textY, mediaY, dateY, divY, statsY, ch: y };
}
const BANNER_H = Math.round(CW / 3);
const AV = 112;
function accountGeom(l) {
  let y = BANNER_H + AV / 2 + 14;
  const nameY = y;
  y += 30;
  const handleY = y;
  y += 22 + 14;
  const bioY = y;
  if (l.text.length) y += l.text.length * 23 + 12;
  const metaY = y;
  if (l.dateLine) y += 20 + 12;
  const countsY = y;
  y += 20 + P;
  return { nameY, handleY, bioY, metaY, countsY, ch: y };
}
const X_LOGO = "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z";
const ICONS = {
  reply: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"],
  repost: ["m2 9 3-3 3 3", "M13 18H7a2 2 0 0 1-2-2V6", "m22 15-3 3-3-3", "M11 6h6a2 2 0 0 1 2 2v10"],
  like: ["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"],
  bookmark: ["m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"]
};
const FONT = `"${CARD_FONT}", sans-serif`;
function Badge({ x, y, s = 18 }) {
  return /* @__PURE__ */ jsxs("g", { transform: `translate(${x} ${y}) scale(${s / 20})`, children: [
    /* @__PURE__ */ jsx(
      "path",
      {
        d: "M10 0l2.4 1.9 3-.3.9 2.9 2.7 1.4-.7 3 1.5 2.6-2.2 2.1-.1 3-3 .5L12.6 20 10 18.5 7.4 20l-1.9-2.4-3-.5-.1-3L.2 12.5l1.5-2.6-.7-3 2.7-1.4.9-2.9 3 .3z",
        fill: C.blue
      }
    ),
    /* @__PURE__ */ jsx("path", { d: "M6 10.2l2.6 2.6L14.2 7.3", fill: "none", stroke: "#fff", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" })
  ] });
}
function Avatar({ id, src, x, y, s, ring }) {
  const r = s / 2;
  return /* @__PURE__ */ jsxs("g", { children: [
    ring ? /* @__PURE__ */ jsx("circle", { cx: x + r, cy: y + r, r: r + ring, fill: C.bg }) : null,
    /* @__PURE__ */ jsx("clipPath", { id, children: /* @__PURE__ */ jsx("circle", { cx: x + r, cy: y + r, r }) }),
    /* @__PURE__ */ jsx("circle", { cx: x + r, cy: y + r, r, fill: "#2a2a2a" }),
    src && /* @__PURE__ */ jsx("image", { href: src, x, y, width: s, height: s, preserveAspectRatio: "xMidYMid slice", clipPath: `url(#${id})` })
  ] });
}
function MediaGrid({ id, media, x, y, w, h }) {
  const g = 4;
  const cells = [];
  const hw = (w - g) / 2, hh = (h - g) / 2;
  if (media.length === 1) cells.push({ x, y, w, h });
  else if (media.length === 2) cells.push({ x, y, w: hw, h }, { x: x + hw + g, y, w: hw, h });
  else if (media.length === 3) cells.push({ x, y, w: hw, h }, { x: x + hw + g, y, w: hw, h: hh }, { x: x + hw + g, y: y + hh + g, w: hw, h: hh });
  else cells.push({ x, y, w: hw, h: hh }, { x: x + hw + g, y, w: hw, h: hh }, { x, y: y + hh + g, w: hw, h: hh }, { x: x + hw + g, y: y + hh + g, w: hw, h: hh });
  return /* @__PURE__ */ jsxs("g", { children: [
    /* @__PURE__ */ jsx("clipPath", { id, children: /* @__PURE__ */ jsx("rect", { x, y, width: w, height: h, rx: 16 }) }),
    /* @__PURE__ */ jsxs("g", { clipPath: `url(#${id})`, children: [
      /* @__PURE__ */ jsx("rect", { x, y, width: w, height: h, fill: "#1a1a1a" }),
      media.map((m, i) => {
        const c = cells[i];
        return /* @__PURE__ */ jsxs("g", { children: [
          /* @__PURE__ */ jsx("image", { href: m.src, x: c.x, y: c.y, width: c.w, height: c.h, preserveAspectRatio: "xMidYMid slice" }),
          m.type !== "photo" && /* @__PURE__ */ jsxs("g", { transform: `translate(${c.x + c.w / 2} ${c.y + c.h / 2})`, children: [
            /* @__PURE__ */ jsx("circle", { r: 26, fill: "#000", fillOpacity: 0.6, stroke: "#fff", strokeOpacity: 0.9, strokeWidth: 2 }),
            /* @__PURE__ */ jsx("path", { d: "M-8,-12L13,0L-8,12Z", fill: "#fff" })
          ] })
        ] }, i);
      })
    ] }),
    /* @__PURE__ */ jsx("rect", { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: 16, fill: "none", stroke: C.line })
  ] });
}
function Stat({ x, y, icon, value }) {
  return /* @__PURE__ */ jsxs("g", { children: [
    /* @__PURE__ */ jsx("g", { transform: `translate(${x} ${y}) scale(0.75)`, fill: "none", stroke: C.muted, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", children: ICONS[icon].map((d, i) => /* @__PURE__ */ jsx("path", { d }, i)) }),
    /* @__PURE__ */ jsx("text", { x: x + 26, y: y + 14, fontSize: 15, fontFamily: FONT, fill: C.muted, children: compact(value) })
  ] });
}
function XCardSvg({ uid: uid2, data, layout: l }) {
  const id = (s) => `xc-${uid2}-${s}`;
  const W = l.cw;
  const frame = /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("clipPath", { id: id("card"), children: /* @__PURE__ */ jsx("rect", { width: W, height: l.ch, rx: 24 }) }),
    /* @__PURE__ */ jsx("rect", { width: W, height: l.ch, rx: 24, fill: C.bg })
  ] });
  const border = /* @__PURE__ */ jsx("rect", { x: 0.5, y: 0.5, width: W - 1, height: l.ch - 1, rx: 23.5, fill: "none", stroke: C.line });
  const logo = (x, y, fill = C.fg) => /* @__PURE__ */ jsx("g", { transform: `translate(${x} ${y}) scale(${22 / 24})`, children: /* @__PURE__ */ jsx("path", { d: X_LOGO, fill }) });
  if (data.kind === "post") {
    const p = data.post;
    const g2 = postGeom(l);
    const colW = (W - P * 2) / 4;
    return /* @__PURE__ */ jsxs("g", { fontFamily: FONT, children: [
      frame,
      /* @__PURE__ */ jsx(Avatar, { id: id("av"), src: p.author.avatar, x: P, y: P, s: 48 }),
      /* @__PURE__ */ jsx("text", { x: P + 60, y: P + 20, fontSize: 17, fontWeight: 700, fill: C.fg, children: l.name }),
      p.author.verified && /* @__PURE__ */ jsx(Badge, { x: P + 60 + l.nameW + 5, y: P + 5 }),
      /* @__PURE__ */ jsxs("text", { x: P + 60, y: P + 42, fontSize: 15, fill: C.muted, children: [
        "@",
        p.author.handle
      ] }),
      logo(W - P - 22, P + 2),
      l.text.length > 0 && /* @__PURE__ */ jsx("text", { fontSize: 18, fill: C.fg, style: { whiteSpace: "pre" }, children: l.text.map((line, i) => /* @__PURE__ */ jsx("tspan", { x: P, y: g2.textY + 19 + i * 26, children: line || " " }, i)) }),
      l.mediaH > 0 && /* @__PURE__ */ jsx(MediaGrid, { id: id("md"), media: p.media, x: P, y: g2.mediaY, w: W - P * 2, h: l.mediaH }),
      /* @__PURE__ */ jsx("text", { x: P, y: g2.dateY + 15, fontSize: 15, fill: C.muted, children: l.dateLine }),
      /* @__PURE__ */ jsx("line", { x1: P, x2: W - P, y1: g2.divY, y2: g2.divY, stroke: C.line }),
      /* @__PURE__ */ jsx(Stat, { x: P, y: g2.statsY, icon: "reply", value: p.replies }),
      /* @__PURE__ */ jsx(Stat, { x: P + colW, y: g2.statsY, icon: "repost", value: p.reposts }),
      /* @__PURE__ */ jsx(Stat, { x: P + colW * 2, y: g2.statsY, icon: "like", value: p.likes }),
      /* @__PURE__ */ jsx(Stat, { x: P + colW * 3, y: g2.statsY, icon: "bookmark", value: p.bookmarks }),
      border
    ] });
  }
  const u = data.user;
  const g = accountGeom(l);
  return /* @__PURE__ */ jsxs("g", { fontFamily: FONT, children: [
    frame,
    /* @__PURE__ */ jsxs("g", { clipPath: `url(#${id("card")})`, children: [
      /* @__PURE__ */ jsxs("linearGradient", { id: id("bn"), x1: "0", y1: "0", x2: "1", y2: "1", children: [
        /* @__PURE__ */ jsx("stop", { offset: "0", stopColor: C.gold }),
        /* @__PURE__ */ jsx("stop", { offset: "1", stopColor: "#f0a35e" })
      ] }),
      /* @__PURE__ */ jsx("rect", { width: W, height: BANNER_H, fill: `url(#${id("bn")})` }),
      u.banner && /* @__PURE__ */ jsx("image", { href: u.banner, width: W, height: BANNER_H, preserveAspectRatio: "xMidYMid slice" })
    ] }),
    /* @__PURE__ */ jsx(Avatar, { id: id("av"), src: u.avatar, x: P, y: BANNER_H - AV / 2, s: AV, ring: 5 }),
    logo(W - P - 22, BANNER_H + 18),
    /* @__PURE__ */ jsx("text", { x: P, y: g.nameY + 24, fontSize: 24, fontWeight: 700, fill: C.fg, children: l.name }),
    u.verified && /* @__PURE__ */ jsx(Badge, { x: P + l.nameW + 6, y: g.nameY + 5, s: 20 }),
    /* @__PURE__ */ jsxs("text", { x: P, y: g.handleY + 16, fontSize: 15, fill: C.muted, children: [
      "@",
      u.handle
    ] }),
    l.text.length > 0 && /* @__PURE__ */ jsx("text", { fontSize: 16, fill: C.fg, style: { whiteSpace: "pre" }, children: l.text.map((line, i) => /* @__PURE__ */ jsx("tspan", { x: P, y: g.bioY + 17 + i * 23, children: line || " " }, i)) }),
    l.dateLine && /* @__PURE__ */ jsx("text", { x: P, y: g.metaY + 15, fontSize: 14, fill: C.muted, style: { whiteSpace: "pre" }, children: l.dateLine }),
    /* @__PURE__ */ jsxs("text", { x: P, y: g.countsY + 16, fontSize: 15, fill: C.muted, style: { whiteSpace: "pre" }, children: [
      /* @__PURE__ */ jsx("tspan", { fontWeight: 700, fill: C.fg, children: compact(u.following) }),
      " Following     ",
      /* @__PURE__ */ jsx("tspan", { fontWeight: 700, fill: C.fg, children: compact(u.followers) }),
      " Followers     ",
      /* @__PURE__ */ jsx("tspan", { fontWeight: 700, fill: C.fg, children: compact(u.posts) }),
      " Posts"
    ] }),
    border
  ] });
}
function cardChars(data, l) {
  const nums = "0123456789.KMB@·…FollowingersPostsViews ";
  const h = data.kind === "post" ? data.post.author.handle : data.user.handle;
  return l.name + h + l.text.join("") + l.dateLine + nums;
}
function arrowHead(x, y, a, size) {
  const p1 = `${x + Math.cos(a + 2.6) * size},${y + Math.sin(a + 2.6) * size}`;
  const p2 = `${x + Math.cos(a - 2.6) * size},${y + Math.sin(a - 2.6) * size}`;
  return `M${p1}L${x},${y}L${p2}`;
}
const LIGHT_GOLD = "#b8860b";
const ink = (c, light) => light && c?.toLowerCase() === "#ffe17c" ? LIGHT_GOLD : c;
const ElementView = memo(function ElementView2({ el, hidden, exporting, light }) {
  if (el.type === "line") {
    const { x1, y1, x2, y2 } = el;
    const a = Math.atan2(y2 - y1, x2 - x1);
    const size = Math.max(10, el.strokeWidth * 3.5);
    let d2 = `M${x1},${y1}L${x2},${y2}`;
    if (el.arrowEnd) d2 += arrowHead(x2, y2, a, size);
    if (el.arrowStart) d2 += arrowHead(x1, y1, a + Math.PI, size);
    return /* @__PURE__ */ jsxs("g", { "data-id": el.id, children: [
      !exporting && /* @__PURE__ */ jsx("path", { d: `M${x1},${y1}L${x2},${y2}`, stroke: "transparent", strokeWidth: el.strokeWidth + 12, strokeLinecap: "round" }),
      /* @__PURE__ */ jsx("path", { d: d2, fill: "none", stroke: ink(el.stroke, light), strokeWidth: el.strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" })
    ] });
  }
  const tf = `translate(${el.x} ${el.y})` + (el.rotation ? ` rotate(${el.rotation} ${el.w / 2} ${el.h / 2})` : "");
  if (el.type === "shape") {
    const fill = el.fill === "none" ? "transparent" : ink(el.fill, light);
    const common = { fill, stroke: ink(el.stroke, light), strokeWidth: el.strokeWidth, strokeLinejoin: "round" };
    let node;
    if (el.kind === "rect") {
      const r = Math.min(el.radius, el.w / 2, el.h / 2);
      node = /* @__PURE__ */ jsx("rect", { width: el.w, height: el.h, rx: r, ry: r, ...common });
    } else if (el.kind === "ellipse") {
      node = /* @__PURE__ */ jsx("ellipse", { cx: el.w / 2, cy: el.h / 2, rx: el.w / 2, ry: el.h / 2, ...common });
    } else {
      node = /* @__PURE__ */ jsx("path", { d: roundedPath(shapePoints(el.kind, el.w, el.h) ?? [], el.radius), ...common });
    }
    return /* @__PURE__ */ jsx("g", { "data-id": el.id, transform: tf, children: node });
  }
  if (el.type === "text") {
    const lines = el.text.split("\n");
    return /* @__PURE__ */ jsxs("g", { "data-id": el.id, transform: tf, opacity: hidden ? 0 : 1, children: [
      !exporting && /* @__PURE__ */ jsx("rect", { width: el.w, height: el.h, fill: "transparent" }),
      /* @__PURE__ */ jsx(
        "text",
        {
          fontFamily: `"${el.fontFamily}", sans-serif`,
          fontSize: el.fontSize,
          fontWeight: el.fontWeight && el.fontWeight !== 400 ? el.fontWeight : void 0,
          fill: ink(el.color, light),
          style: { whiteSpace: "pre" },
          children: lines.map((l, i) => /* @__PURE__ */ jsx("tspan", { x: 0, y: el.fontSize * LINE_H * (i + 0.5), dominantBaseline: "central", children: l || " " }, i))
        }
      )
    ] });
  }
  if (el.type === "image") {
    return /* @__PURE__ */ jsx("g", { "data-id": el.id, transform: tf, children: /* @__PURE__ */ jsx("image", { href: el.view && el.viewOf === el.src.length ? el.view : el.src, width: el.w, height: el.h, preserveAspectRatio: "none" }) });
  }
  if (el.type === "doc") {
    return /* @__PURE__ */ jsx("g", { "data-id": el.id, transform: tf, children: /* @__PURE__ */ jsx("svg", { width: el.w, height: el.h, viewBox: `0 0 ${DOC_CW} ${DOC_CH}`, overflow: "visible", children: /* @__PURE__ */ jsx(DocCardSvg, { el }) }) });
  }
  if (el.type === "xcard") {
    return /* @__PURE__ */ jsx("g", { "data-id": el.id, transform: tf, children: /* @__PURE__ */ jsx("svg", { width: el.w, height: el.h, viewBox: `0 0 ${el.layout.cw} ${el.layout.ch}`, overflow: "visible", children: /* @__PURE__ */ jsx(XCardSvg, { uid: el.id, data: el.data, layout: el.layout }) }) });
  }
  if (el.type === "webmeta" || el.type === "webicons" || el.type === "webhtml") {
    return /* @__PURE__ */ jsx("g", { "data-id": el.id, transform: tf, children: /* @__PURE__ */ jsx("svg", { width: el.w, height: el.h, viewBox: `0 0 ${el.cw} ${el.ch}`, overflow: "visible", children: el.type === "webmeta" ? /* @__PURE__ */ jsx(WebMetaSvg, { el }) : el.type === "webicons" ? /* @__PURE__ */ jsx(WebIconsSvg, { el }) : /* @__PURE__ */ jsx(WebHtmlSvg, { el }) }) });
  }
  if (el.type === "icon") {
    return /* @__PURE__ */ jsxs("g", { "data-id": el.id, transform: tf, children: [
      !exporting && /* @__PURE__ */ jsx("rect", { width: el.w, height: el.h, fill: "transparent" }),
      /* @__PURE__ */ jsx("svg", { width: el.w, height: el.h, viewBox: el.viewBox, color: ink(el.color, light), overflow: "visible", dangerouslySetInnerHTML: { __html: el.body } })
    ] });
  }
  const d = penPath(el);
  const hl = el.variant === "highlighter";
  return /* @__PURE__ */ jsxs("g", { "data-id": el.id, transform: tf, children: [
    !exporting && /* @__PURE__ */ jsx("path", { d, fill: "none", stroke: "transparent", strokeWidth: el.strokeWidth + 10, strokeLinecap: "round" }),
    /* @__PURE__ */ jsx("path", { d, fill: "none", stroke: ink(el.stroke, light), strokeWidth: el.strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", opacity: hl ? 0.4 : void 0 })
  ] });
});
const SATOSHI = { family: "Satoshi", category: "sans", weights: [400, 500, 700] };
let catalog = null;
let catalogSync = null;
function loadCatalog() {
  catalog ??= import("./google-fonts-BqxWubAY.js").then((m) => {
    const raw = m.default ?? m;
    catalogSync = [SATOSHI, ...raw.map(([family, category, weights]) => ({ family, category, weights }))];
    return catalogSync;
  });
  return catalog;
}
const plus = (f) => encodeURIComponent(f).replace(/%20/g, "+");
function fontCssUrl(family, weight = 400, text) {
  if (family === "Satoshi") return "https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap";
  const fam = weight === 400 ? plus(family) : `${plus(family)}:wght@${weight}`;
  return `https://fonts.googleapis.com/css2?family=${fam}&display=swap${text ? `&text=${encodeURIComponent(text)}` : ""}`;
}
const loaded = /* @__PURE__ */ new Set();
function addSheet(key, href) {
  if (loaded.has(key) || typeof document === "undefined") return;
  loaded.add(key);
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  document.head.appendChild(l);
}
function ensureFont(family, weight = 400) {
  if (family === "Satoshi") return;
  addSheet(`${family}@${weight}`, fontCssUrl(family, weight));
}
function ensurePreview(family) {
  if (family === "Satoshi" || loaded.has(`${family}@400`)) return;
  addSheet(`preview:${family}`, fontCssUrl(family, 400, family));
}
const RECENT_KEY = "dotboard-recent-fonts";
function getRecent() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}
function pushRecent(family) {
  const next = [family, ...getRecent().filter((f) => f !== family)].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}
const WEIGHT_NAMES = {
  100: "Thin",
  200: "ExtraLight",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "SemiBold",
  700: "Bold",
  800: "ExtraBold",
  900: "Black"
};
function nearestWeight(weights, w) {
  return weights.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a, weights[0] ?? 400);
}
const CATS = [
  { id: "all", label: "All" },
  { id: "sans", label: "Sans" },
  { id: "serif", label: "Serif" },
  { id: "display", label: "Display" },
  { id: "handwriting", label: "Handwriting" },
  { id: "mono", label: "Mono" }
];
const ROW = 36;
function FontPicker({
  family,
  weight,
  theme,
  onFamily,
  onWeight
}) {
  const [fonts, setFonts] = useState(null);
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  useEffect(() => {
    loadCatalog().then(setFonts);
  }, []);
  const info = fonts?.find((f) => f.family === family);
  const weights = info?.weights ?? [400];
  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
    /* @__PURE__ */ jsxs(
      "button",
      {
        ref: btnRef,
        onClick: () => setOpen((o) => !o),
        className: "flex max-w-44 items-center gap-1 rounded-lg border border-line bg-field px-2 py-1 text-xs text-fg outline-none hover:border-accent/60",
        "aria-haspopup": "listbox",
        "aria-expanded": open,
        title: "Font",
        children: [
          /* @__PURE__ */ jsx("span", { className: "truncate", style: { fontFamily: `"${family}", sans-serif` }, children: family }),
          /* @__PURE__ */ jsx(ChevronDown, { size: 12, className: "shrink-0 text-muted" })
        ]
      }
    ),
    weights.length > 1 && /* @__PURE__ */ jsx(
      "select",
      {
        value: weights.includes(weight) ? weight : 400,
        onChange: (e) => onWeight(+e.target.value),
        className: "rounded-lg border border-line bg-field px-1.5 py-1 text-xs text-fg outline-none",
        "aria-label": "Font weight",
        title: "Font weight",
        children: weights.map((w) => /* @__PURE__ */ jsx("option", { value: w, children: WEIGHT_NAMES[w] ?? w }, w))
      }
    ),
    open && /* @__PURE__ */ jsx(
      Popover,
      {
        anchor: btnRef.current,
        fonts,
        family,
        theme,
        onClose: () => setOpen(false),
        onPick: (f) => {
          onFamily(f);
          setOpen(false);
        }
      }
    )
  ] });
}
function Popover({
  anchor,
  fonts,
  family,
  theme,
  onClose,
  onPick
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [scroll, setScroll] = useState(0);
  const [pos, setPos] = useState({ left: 8, top: 60, width: 320, height: 420 });
  const boxRef = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const recent = useMemo(getRecent, []);
  useLayoutEffect(() => {
    const place = () => {
      const r = anchor?.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      const width2 = Math.min(320, vw - 16);
      const top = Math.min((r?.bottom ?? 56) + 6, vh - 260);
      const left = Math.max(8, Math.min(r?.left ?? 8, vw - width2 - 8));
      setPos({ left, top, width: width2, height: Math.max(240, Math.min(440, vh - top - 8)) });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [anchor]);
  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus();
    const down = (e) => {
      const t = e.target;
      if (!boxRef.current?.contains(t) && !anchor?.contains(t)) onClose();
    };
    const key = (e) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
    };
  }, [anchor, onClose]);
  const rows = useMemo(() => {
    if (!fonts) return [];
    const needle = q.trim().toLowerCase();
    const match = (f) => (cat === "all" || f.category === cat) && (!needle || f.family.toLowerCase().includes(needle));
    const hits = fonts.filter(match);
    if (needle) hits.sort((a, b) => +!a.family.toLowerCase().startsWith(needle) - +!b.family.toLowerCase().startsWith(needle));
    const out = [];
    if (!needle) {
      const rec = recent.map((r) => fonts.find((f) => f.family === r)).filter((f) => !!f && match(f));
      if (rec.length) {
        out.push({ kind: "head", label: "Recently used" });
        rec.forEach((f) => out.push({ kind: "font", f }));
        out.push({ kind: "head", label: cat === "all" ? "All fonts" : CATS.find((c) => c.id === cat).label });
      }
    }
    hits.forEach((f) => out.push({ kind: "font", f }));
    return out;
  }, [fonts, q, cat, recent]);
  useEffect(() => {
    listRef.current?.scrollTo(0, 0);
    setScroll(0);
  }, [q, cat]);
  const listH = pos.height - 92;
  const start = Math.max(0, Math.floor(scroll / ROW) - 4);
  const end = Math.min(rows.length, Math.ceil((scroll + listH) / ROW) + 4);
  const visible = rows.slice(start, end);
  useEffect(() => {
    const t = setTimeout(() => visible.forEach((r) => r.kind === "font" && ensurePreview(r.f.family)), 80);
    return () => clearTimeout(t);
  }, [start, end, rows]);
  const firstFont = rows.find((r) => r.kind === "font");
  return createPortal(
    /* @__PURE__ */ jsx("div", { className: `ui-${theme}`, children: /* @__PURE__ */ jsxs(
      "div",
      {
        ref: boxRef,
        role: "dialog",
        "aria-label": "Choose a font",
        className: "fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-line bg-panel text-fg shadow-soft",
        style: pos,
        onKeyDown: (e) => e.stopPropagation(),
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 border-b border-line px-3 py-2", children: [
            /* @__PURE__ */ jsx(Search, { size: 14, className: "shrink-0 text-muted" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                ref: inputRef,
                value: q,
                onChange: (e) => setQ(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === "Enter" && firstFont) onPick(firstFont.f);
                  if (e.key === "Escape") onClose();
                },
                placeholder: fonts ? `Search ${fonts.length.toLocaleString()} fonts` : "Loading fonts…",
                className: "min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-sm",
                "aria-label": "Search fonts"
              }
            ),
            /* @__PURE__ */ jsx("button", { onClick: onClose, "aria-label": "Close", className: "rounded-md p-0.5 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(X, { size: 14 }) })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "flex gap-1 overflow-x-auto border-b border-line px-2 py-1.5 [scrollbar-width:none]", children: CATS.map((c) => /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setCat(c.id),
              className: `shrink-0 rounded-lg px-2 py-1 text-xs font-medium ${cat === c.id ? "bg-accent text-on-accent" : "text-muted hover:bg-hover hover:text-fg"}`,
              children: c.label
            },
            c.id
          )) }),
          /* @__PURE__ */ jsxs("div", { ref: listRef, className: "relative flex-1 overflow-y-auto overscroll-contain", onScroll: (e) => setScroll(e.currentTarget.scrollTop), role: "listbox", children: [
            fonts && !rows.length && /* @__PURE__ */ jsxs("p", { className: "p-4 text-center text-sm text-muted", children: [
              "No fonts match “",
              q,
              "”."
            ] }),
            /* @__PURE__ */ jsx("div", { style: { height: rows.length * ROW, position: "relative" }, children: visible.map((r, i) => {
              const top = (start + i) * ROW;
              if (r.kind === "head")
                return /* @__PURE__ */ jsx("p", { className: "absolute inset-x-0 flex items-end px-3 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted", style: { top, height: ROW }, children: r.label }, `h${start + i}`);
              const active = r.f.family === family;
              return /* @__PURE__ */ jsxs(
                "button",
                {
                  role: "option",
                  "aria-selected": active,
                  onClick: () => onPick(r.f),
                  className: `absolute inset-x-0 flex items-center justify-between gap-2 px-3 text-left hover:bg-hover ${active ? "text-accent" : "text-fg"}`,
                  style: { top, height: ROW },
                  children: [
                    /* @__PURE__ */ jsx("span", { className: "truncate text-[17px]", style: { fontFamily: `"${r.f.family}", system-ui, sans-serif` }, children: r.f.family }),
                    /* @__PURE__ */ jsx("span", { className: "shrink-0 text-[10px] text-muted", children: r.f.weights.length > 1 ? `${r.f.weights.length} weights` : "" })
                  ]
                },
                `${start + i}-${r.f.family}`
              );
            }) })
          ] })
        ]
      }
    ) }),
    document.body
  );
}
const fetchX = createServerFn({
  method: "POST"
}).inputValidator((d) => ({
  input: String(d?.input ?? "").slice(0, 500)
})).handler(createSsrRpc("70c5681748b1447849a420b871cf015eed01ec2268816597ac7293a091097c14"));
const captureWebsite = createServerFn({
  method: "POST"
}).inputValidator((d) => ({
  url: String(d?.url ?? "").slice(0, 2e3)
})).handler(createSsrRpc("28f022662585b5c18ca0591150e2cb83e8ee3782a7eacbbc32f826475cd0f5af"));
const blobToDataUrl = (b) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = rej;
  r.readAsDataURL(b);
});
async function toDataUrl$1(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  return blobToDataUrl(await res.blob());
}
async function embedFonts(els) {
  const byFamily = /* @__PURE__ */ new Map();
  for (const e of els) {
    if (e.type !== "text" && e.type !== "xcard" && e.type !== "webmeta" && e.type !== "webicons") continue;
    const family = e.type === "text" ? e.fontFamily : e.type === "xcard" ? CARD_FONT : WEB_FONT;
    const weight = e.type === "text" ? e.fontWeight ?? 400 : 400;
    const key = `${weight}|${family}`;
    const text = e.type === "text" ? e.text : e.type === "xcard" ? cardChars(e.data, e.layout) : webChars(e);
    const set = byFamily.get(key) ?? /* @__PURE__ */ new Set();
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
            const data = await toDataUrl$1(url);
            return face.replace(/src\s*:[^;]+;/, `src: url(${data});`);
          })
        );
        return out.join("\n");
      } catch {
        return "";
      }
    })
  );
  return blocks.filter(Boolean).join("\n");
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
async function buildSvg(all, bg, themeBg, pad = 32) {
  const els = all.filter((e) => !e.hidden);
  const b = unionBounds(els) ?? { x: 0, y: 0, w: 1, h: 1 };
  const x = Math.floor(b.x - pad), y = Math.floor(b.y - pad);
  const w = Math.ceil(b.w + pad * 2), h = Math.ceil(b.h + pad * 2);
  const inlined = await Promise.all(
    els.map(async (e) => e.type === "image" && !e.src.startsWith("data:") ? { ...e, src: await toDataUrl$1(e.src).catch(() => e.src) } : e)
  );
  const { renderToStaticMarkup } = await import("react-dom/server");
  const body = renderToStaticMarkup(
    createElement("g", null, ...inlined.map((el) => createElement(ElementView, { key: el.id, el, exporting: true, light: bg === "theme" && themeBg.toLowerCase() === "#f7f6f1" })))
  );
  const fonts = await embedFonts(els);
  const fill = bg === "theme" ? themeBg : bg === "white" ? "#ffffff" : bg === "black" ? "#000000" : null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">` + (fonts ? `<defs><style>${esc(fonts)}</style></defs>` : "") + (fill ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>` : "") + body + `</svg>`;
  return { svg, w, h };
}
async function rasterize(svg, w, h, scale, type) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const max = 16e3;
    const s = Math.min(scale, max / w, max / h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * s));
    canvas.height = Math.max(1, Math.round(h * s));
    const ctx2 = canvas.getContext("2d");
    ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((res, rej) => canvas.toBlob((b) => b ? res(b) : rej(new Error("Encoding failed")), type, 0.95));
  } finally {
    URL.revokeObjectURL(url);
  }
}
function download(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2e3);
}
async function runExport(opts) {
  const base = (opts.name.trim() || "dotboard").replace(/[^\w\- ]+/g, "").replace(/\s+/g, "-").toLowerCase() || "dotboard";
  if (opts.format === "clipboard") {
    const blob = buildSvg(opts.els, opts.bg, opts.themeBg).then(({ svg: svg2, w: w2, h: h2 }) => rasterize(svg2, w2, h2, opts.scale, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return;
  }
  const { svg, w, h } = await buildSvg(opts.els, opts.bg, opts.themeBg);
  if (opts.format === "svg") return download(new Blob([svg], { type: "image/svg+xml" }), `${base}.svg`);
  const type = opts.format === "png" ? "image/png" : "image/webp";
  download(await rasterize(svg, w, h, opts.scale, type), `${base}.${opts.format}`);
}
const kebab = (n) => n.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])(\d)/g, "$1-$2").toLowerCase();
let lucideCache = null;
function loadLucide() {
  lucideCache ??= import("lucide-react").then((m) => {
    const icons = m.icons;
    const aliases = /* @__PURE__ */ new Map();
    for (const [k, v] of Object.entries(m)) {
      if (k.endsWith("Icon") || k.startsWith("Lucide") || k === "icons" || typeof v !== "object") continue;
      const list = aliases.get(v) ?? [];
      list.push(kebab(k));
      aliases.set(v, list);
    }
    return Object.entries(icons).map(([name, Comp]) => {
      const label = kebab(name);
      return { name, Comp, label, search: [label, ...aliases.get(Comp) ?? []].join(" ") };
    }).sort((a, b) => a.label.localeCompare(b.label));
  });
  return lucideCache;
}
async function lucideIcon(entry) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = renderToStaticMarkup(createElement(entry.Comp, { size: 24 }));
  const inner = html.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1] ?? "";
  return {
    viewBox: "0 0 24 24",
    body: `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`
  };
}
let materialCache = null;
function loadMaterial() {
  materialCache ??= import("./material-symbols-mqFMBGYo.js").then((m) => m.default);
  return materialCache;
}
const materialUrl = (name, style, filled) => `https://fonts.gstatic.com/s/i/short-term/release/materialsymbols${style}/${name}/${filled ? "fill1" : "default"}/24px.svg`;
async function materialIcon(name, style, filled) {
  const res = await fetch(materialUrl(name, style, filled));
  if (!res.ok) throw new Error("Icon download failed");
  const svg = await res.text();
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? "0 -960 960 960";
  const inner = svg.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1] ?? "";
  return { viewBox, body: `<g fill="currentColor">${inner}</g>` };
}
const panel = "ed-glass rounded-2xl border border-line bg-panel/95 shadow-soft backdrop-blur ed-glass";
function IconPicker({ onPick, onClose }) {
  const [set, setSet] = useState("lucide");
  const [q, setQ] = useState("");
  const [lucide, setLucide] = useState(null);
  const [material, setMaterial] = useState(null);
  const [mStyle, setMStyle] = useState("outlined");
  const [filled, setFilled] = useState(false);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const LIMIT = 240;
  useEffect(() => {
    if (set === "lucide" && !lucide) loadLucide().then(setLucide);
    if (set === "material" && !material) loadMaterial().then(setMaterial);
  }, [set, lucide, material]);
  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (set === "lucide") {
      if (!lucide) return [];
      const qq2 = query.replace(/\s+/g, "-");
      if (!qq2) return lucide.slice(0, LIMIT);
      const hits = lucide.filter((e) => e.search.includes(qq2));
      const rank = (e) => e.label === qq2 ? 0 : e.search.split(" ").some((s) => s === qq2) ? 1 : e.label.startsWith(qq2) ? 2 : 3;
      return hits.sort((a, b) => rank(a) - rank(b)).slice(0, LIMIT);
    }
    if (!material) return [];
    const qq = query.replace(/[\s-]+/g, "_");
    return material.filter(([n, tags]) => !query || n.includes(qq) || tags.toLowerCase().includes(query)).slice(0, LIMIT);
  }, [set, lucide, material, query]);
  const pick = async (key, run) => {
    setBusy(key);
    setErr(null);
    try {
      const r = await run();
      onPick({ set, icon: key, ...r });
    } catch {
      setErr("Couldn't load that icon. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: `${panel} flex h-[min(520px,80vh)] w-[min(360px,86vw)] flex-col p-3 max-sm:h-[min(440px,55vh)] max-sm:w-full`, onPointerDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-2 flex items-center justify-between", children: [
      /* @__PURE__ */ jsx("div", { className: "flex rounded-xl bg-hover p-0.5 text-xs", children: ["lucide", "material"].map((s) => /* @__PURE__ */ jsx("button", { onClick: () => setSet(s), className: `rounded-lg px-3 py-1.5 font-medium ${set === s ? "bg-accent text-on-accent" : "text-muted hover:text-fg"}`, children: s === "lucide" ? "Lucide" : "Material Symbols" }, s)) }),
      /* @__PURE__ */ jsx("button", { onClick: onClose, className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", "aria-label": "Close icons", children: /* @__PURE__ */ jsx(X, { size: 16 }) })
    ] }),
    /* @__PURE__ */ jsxs("label", { className: "mb-2 flex items-center gap-2 rounded-xl border border-line bg-field px-2.5 py-1.5", children: [
      /* @__PURE__ */ jsx(Search, { size: 14, className: "text-muted" }),
      /* @__PURE__ */ jsx("input", { autoFocus: true, value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search icons…", className: "w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted/60" })
    ] }),
    set === "material" && /* @__PURE__ */ jsxs("div", { className: "mb-2 flex items-center gap-1 text-xs", children: [
      ["outlined", "rounded", "sharp"].map((s) => /* @__PURE__ */ jsx("button", { onClick: () => setMStyle(s), className: `rounded-lg px-2 py-1 capitalize ${mStyle === s ? "bg-accent text-on-accent" : "bg-hover text-muted hover:text-fg"}`, children: s }, s)),
      /* @__PURE__ */ jsx("button", { onClick: () => setFilled(!filled), className: `ml-auto rounded-lg px-2 py-1 ${filled ? "bg-accent text-on-accent" : "bg-hover text-muted hover:text-fg"}`, children: "Filled" })
    ] }),
    err && /* @__PURE__ */ jsx("p", { className: "mb-2 text-xs text-danger", children: err }),
    /* @__PURE__ */ jsx("div", { className: "grid flex-1 auto-rows-[44px] grid-cols-6 gap-1 overflow-y-auto pr-1", children: set === "lucide" && !lucide || set === "material" && !material ? /* @__PURE__ */ jsx("p", { className: "col-span-6 p-4 text-center text-xs text-muted", children: "Loading icons…" }) : results.length === 0 ? /* @__PURE__ */ jsxs("p", { className: "col-span-6 p-4 text-center text-xs text-muted", children: [
      "No icons match “",
      q,
      "”."
    ] }) : set === "lucide" ? results.map((e) => /* @__PURE__ */ jsx(
      "button",
      {
        title: e.label,
        disabled: !!busy,
        onClick: () => pick(e.label, () => lucideIcon(e)),
        className: "flex items-center justify-center rounded-lg text-fg hover:bg-hover",
        children: /* @__PURE__ */ jsx(e.Comp, { size: 22 })
      },
      e.name
    )) : results.map(([n]) => /* @__PURE__ */ jsx(
      "button",
      {
        title: n.replace(/_/g, " "),
        disabled: !!busy,
        onClick: () => pick(n, () => materialIcon(n, mStyle, filled)),
        className: `flex items-center justify-center rounded-lg hover:bg-hover ${busy === n ? "animate-pulse" : ""}`,
        children: /* @__PURE__ */ jsx(
          "span",
          {
            className: "block h-6 w-6 bg-fg",
            style: { mask: `url(${materialUrl(n, mStyle, filled)}) center/contain no-repeat`, WebkitMask: `url(${materialUrl(n, mStyle, filled)}) center/contain no-repeat` }
          }
        )
      },
      n
    )) }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-[11px] text-muted/70", children: results.length >= LIMIT ? `Showing the first ${LIMIT} — search to narrow down.` : `${results.length} icons` })
  ] });
}
const TYPE_ICON = { text: Type, shape: Shapes, line: Minus, pen: PenTool, image: ImageIcon, icon: Smile, xcard: AtSign, webmeta: Globe, webicons: LayoutGrid, webhtml: Code2, doc: FileText };
function LayersPanel(props) {
  const { elements, selected } = props;
  const [renaming, setRenaming] = useState(null);
  const layerCancel = useRef(false);
  const [dragId, setDragId] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const rows = [...elements].reverse();
  return /* @__PURE__ */ jsxs("div", { className: `${panel} flex max-h-[min(560px,70vh)] w-64 flex-col p-2 max-sm:max-h-[60vh] max-sm:w-full`, onPointerDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-1 flex items-center justify-between px-1.5 py-1", children: [
      /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold uppercase tracking-[0.12em] text-muted", children: "Layers" }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-0.5", children: [
        /* @__PURE__ */ jsx(SmallBtn, { title: "Bring forward", disabled: !selected.length, onClick: () => props.onStep(1), children: /* @__PURE__ */ jsx(ArrowUp, { size: 14 }) }),
        /* @__PURE__ */ jsx(SmallBtn, { title: "Send backward", disabled: !selected.length, onClick: () => props.onStep(-1), children: /* @__PURE__ */ jsx(ArrowDown, { size: 14 }) }),
        /* @__PURE__ */ jsx(SmallBtn, { title: "Close layers", onClick: props.onClose, children: /* @__PURE__ */ jsx(X, { size: 14 }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto", children: [
      rows.length === 0 && /* @__PURE__ */ jsx("p", { className: "p-3 text-center text-xs text-muted", children: "Nothing on the board yet." }),
      rows.map((el, i) => {
        const Icon = TYPE_ICON[el.type];
        const sel = selected.includes(el.id);
        const targetIndex = elements.length - 1 - i;
        return /* @__PURE__ */ jsxs(
          "div",
          {
            "data-row": i,
            draggable: renaming !== el.id,
            onDragStart: (e) => {
              setDragId(el.id);
              e.dataTransfer.effectAllowed = "move";
            },
            onDragOver: (e) => {
              if (!dragId) return;
              e.preventDefault();
              setOverIdx(i);
            },
            onDragEnd: () => {
              setDragId(null);
              setOverIdx(null);
            },
            onDrop: (e) => {
              e.preventDefault();
              if (dragId && dragId !== el.id) props.onReorder(dragId, targetIndex);
              setDragId(null);
              setOverIdx(null);
            },
            onClick: (e) => props.onSelect(el.id, e.shiftKey || e.metaKey || e.ctrlKey),
            onDoubleClick: () => setRenaming(el.id),
            className: `group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${sel ? "bg-accent/20 text-fg" : "text-muted hover:bg-hover hover:text-fg"} ${overIdx === i && dragId !== el.id ? "ring-1 ring-accent" : ""} ${el.hidden ? "opacity-50" : ""}`,
            children: [
              /* @__PURE__ */ jsx(
                "span",
                {
                  title: "Drag to reorder",
                  "aria-label": "Drag to reorder",
                  className: "-ml-1 hidden shrink-0 cursor-grab touch-none rounded p-1 text-muted/70 pointer-coarse:block",
                  onClick: (e) => e.stopPropagation(),
                  onPointerDown: (e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDragId(el.id);
                  },
                  onPointerMove: (e) => {
                    if (dragId !== el.id) return;
                    const row = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-row]");
                    setOverIdx(row ? Number(row.dataset.row) : null);
                  },
                  onPointerUp: () => {
                    if (dragId === el.id && overIdx !== null && overIdx !== i) props.onReorder(el.id, elements.length - 1 - overIdx);
                    setDragId(null);
                    setOverIdx(null);
                  },
                  onPointerCancel: () => {
                    setDragId(null);
                    setOverIdx(null);
                  },
                  children: /* @__PURE__ */ jsx(GripVertical, { size: 14 })
                }
              ),
              /* @__PURE__ */ jsx(Icon, { size: 14, className: "shrink-0" }),
              renaming === el.id ? /* @__PURE__ */ jsx(
                "input",
                {
                  autoFocus: true,
                  defaultValue: elLabel(el),
                  onClick: (e) => e.stopPropagation(),
                  onFocus: () => layerCancel.current = false,
                  onKeyDown: (e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") e.target.blur();
                    if (e.key === "Escape") {
                      layerCancel.current = true;
                      setRenaming(null);
                    }
                  },
                  onBlur: (e) => {
                    const v = e.target.value.trim();
                    const cancelled = layerCancel.current;
                    layerCancel.current = false;
                    if (!cancelled && v !== elLabel(el) && (v || void 0) !== el.name) props.onPatch(el.id, { name: v || void 0 });
                    setRenaming(null);
                  },
                  className: "min-w-0 flex-1 rounded bg-field px-1 text-fg outline-none ring-1 ring-accent"
                }
              ) : /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate", children: elLabel(el) }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  title: el.locked ? "Unlock" : "Lock",
                  onClick: (e) => {
                    e.stopPropagation();
                    props.onPatch(el.id, { locked: !el.locked });
                  },
                  className: `rounded p-0.5 hover:text-fg pointer-coarse:p-1.5 ${el.locked ? "text-accent" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"}`,
                  children: el.locked ? /* @__PURE__ */ jsx(Lock, { size: 13 }) : /* @__PURE__ */ jsx(LockOpen, { size: 13 })
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  title: el.hidden ? "Show" : "Hide",
                  onClick: (e) => {
                    e.stopPropagation();
                    props.onPatch(el.id, { hidden: !el.hidden });
                  },
                  className: `rounded p-0.5 hover:text-fg pointer-coarse:p-1.5 ${el.hidden ? "text-accent" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"}`,
                  children: el.hidden ? /* @__PURE__ */ jsx(EyeOff, { size: 13 }) : /* @__PURE__ */ jsx(Eye, { size: 13 })
                }
              )
            ]
          },
          el.id
        );
      })
    ] }),
    /* @__PURE__ */ jsx("p", { className: "px-1.5 pt-1 text-[11px] text-muted/70", children: "Drag (or the grip on touch) to reorder · double-click to rename" })
  ] });
}
function SmallBtn({ title, onClick, disabled, children }) {
  return /* @__PURE__ */ jsx("button", { title, "aria-label": title, onClick, disabled, className: "rounded-md p-1 text-muted hover:bg-hover hover:text-fg disabled:opacity-30", children });
}
function Thumb({ els }) {
  const vis = els.filter((e) => !e.hidden);
  const b = unionBounds(vis);
  if (!b) return /* @__PURE__ */ jsx("div", { className: "flex h-full items-center justify-center text-xs text-muted/60", children: "Empty" });
  const pad = Math.max(b.w, b.h) * 0.08 + 8;
  return /* @__PURE__ */ jsx("svg", { className: "h-full w-full", viewBox: `${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`, preserveAspectRatio: "xMidYMid meet", children: vis.map((el) => /* @__PURE__ */ jsx(ElementView, { el, exporting: true }, el.id)) });
}
function ProjectsDialog(props) {
  const [list, setList] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const refresh = () => db().projects.orderBy("updatedAt").reverse().toArray().then(setList);
  useEffect(() => {
    refresh();
  }, []);
  const renameCancel = useRef(false);
  const rename = async (p, name) => {
    const n = name.trim() || "Untitled board";
    if (n === p.name) {
      setRenaming(null);
      return;
    }
    await db().projects.update(p.id, { name: n });
    props.onRenamed(p.id, n);
    setRenaming(null);
    refresh();
  };
  const del = async (p) => {
    await db().projects.delete(p.id);
    setConfirmDel(null);
    props.onDeleted(p.id);
    refresh();
  };
  const fmt = (t) => new Date(t).toLocaleString(void 0, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  return /* @__PURE__ */ jsxs(Modal, { title: "Your boards", onClose: props.onClose, wide: true, children: [
    /* @__PURE__ */ jsx("p", { className: "-mt-2 mb-4 text-sm text-muted", children: "Saved in this browser only. Nothing is uploaded." }),
    /* @__PURE__ */ jsxs("div", { className: "grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3", children: [
      /* @__PURE__ */ jsxs("button", { onClick: props.onNew, className: "flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-muted hover:border-accent hover:text-accent", children: [
        /* @__PURE__ */ jsx(FilePlus2, { size: 24 }),
        /* @__PURE__ */ jsx("span", { className: "text-sm font-medium", children: "New board" })
      ] }),
      list?.map((p) => /* @__PURE__ */ jsxs("div", { className: `group flex flex-col overflow-hidden rounded-xl border bg-field ${p.id === props.currentId ? "border-accent" : "border-line"}`, children: [
        /* @__PURE__ */ jsx("button", { onClick: () => props.onOpen(p), className: "h-28 bg-canvas p-2", title: "Open board", children: /* @__PURE__ */ jsx(Thumb, { els: p.elements ?? [] }) }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 px-3 py-2", children: [
          /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
            renaming === p.id ? /* @__PURE__ */ jsx(
              "input",
              {
                autoFocus: true,
                defaultValue: p.name,
                "data-own-escape": true,
                onFocus: () => renameCancel.current = false,
                onKeyDown: (e) => {
                  if (e.key === "Enter") e.target.blur();
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    renameCancel.current = true;
                    setRenaming(null);
                  }
                },
                onBlur: (e) => {
                  if (renameCancel.current) {
                    renameCancel.current = false;
                    return;
                  }
                  rename(p, e.target.value);
                },
                className: "w-full rounded bg-panel px-1 text-sm text-fg outline-none ring-1 ring-accent"
              }
            ) : /* @__PURE__ */ jsx("p", { className: "truncate text-sm font-medium text-fg", children: p.name }),
            /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-muted/80", children: [
              p.id === props.currentId ? "Open now · " : "",
              fmt(p.updatedAt),
              " · ",
              (p.elements ?? []).length,
              " items"
            ] })
          ] }),
          confirmDel === p.id ? /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("button", { onClick: () => del(p), className: "rounded-md bg-danger px-2 py-1 text-xs font-medium text-on-accent", children: "Delete" }),
            /* @__PURE__ */ jsx("button", { onClick: () => setConfirmDel(null), className: "rounded-md px-1.5 py-1 text-xs text-muted hover:text-fg", children: "Keep" })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(SmallBtn, { title: "Rename", onClick: () => setRenaming(p.id), children: /* @__PURE__ */ jsx(Pencil, { size: 14 }) }),
            /* @__PURE__ */ jsx(SmallBtn, { title: "Delete", onClick: () => setConfirmDel(p.id), children: /* @__PURE__ */ jsx(Trash2, { size: 14 }) })
          ] })
        ] })
      ] }, p.id))
    ] })
  ] });
}
function ExportDialog(props) {
  const [format, setFormat] = useState("png");
  const [bg, setBg] = useState("theme");
  const [scale, setScale] = useState(2);
  const [onlySel, setOnlySel] = useState(props.selected.length > 0);
  const [state, setState] = useState({});
  const els = onlySel ? props.elements.filter((e) => props.selected.includes(e.id)) : props.elements;
  const visible = els.filter((e) => !e.hidden);
  const go = async () => {
    setState({ busy: true });
    try {
      await runExport({ els: visible, format, bg, themeBg: props.themeBg, scale, name: props.name });
      setState({ msg: format === "clipboard" ? "Copied to the clipboard as PNG." : "Export downloaded." });
    } catch (e) {
      setState({ err: true, msg: format === "clipboard" ? "The browser blocked clipboard access. Try PNG download instead." : `Export failed: ${e.message}` });
    }
  };
  const bgSwatch = {
    theme: props.themeBg,
    transparent: "repeating-conic-gradient(#888 0 25%, #ccc 0 50%) 0 0/8px 8px",
    white: "#ffffff",
    black: "#000000"
  };
  return /* @__PURE__ */ jsx(Modal, { title: "Export", onClose: props.onClose, children: /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsx(Field, { label: "Format", children: ["png", "webp", "svg", "clipboard"].map((f) => /* @__PURE__ */ jsx(Chip, { on: format === f, onClick: () => setFormat(f), children: f === "clipboard" ? /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
      /* @__PURE__ */ jsx(Copy, { size: 12 }),
      " Clipboard"
    ] }) : f.toUpperCase() }, f)) }),
    /* @__PURE__ */ jsx(Field, { label: "Background", children: ["theme", "transparent", "white", "black"].map((b) => /* @__PURE__ */ jsx(Chip, { on: bg === b, onClick: () => setBg(b), children: /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1.5 capitalize", children: [
      /* @__PURE__ */ jsx("span", { className: "h-3 w-3 rounded-full border border-fg/30", style: { background: bgSwatch[b] } }),
      b
    ] }) }, b)) }),
    format !== "svg" && /* @__PURE__ */ jsx(Field, { label: "Scale", children: [1, 2, 3].map((s) => /* @__PURE__ */ jsxs(Chip, { on: scale === s, onClick: () => setScale(s), children: [
      s,
      "×"
    ] }, s)) }),
    props.selected.length > 0 && /* @__PURE__ */ jsxs(Field, { label: "Content", children: [
      /* @__PURE__ */ jsxs(Chip, { on: onlySel, onClick: () => setOnlySel(true), children: [
        "Selection (",
        props.selected.length,
        ")"
      ] }),
      /* @__PURE__ */ jsx(Chip, { on: !onlySel, onClick: () => setOnlySel(false), children: "Whole board" })
    ] }),
    /* @__PURE__ */ jsx("p", { className: "text-xs text-muted", children: "Fonts and images are embedded, so the file looks the same anywhere." }),
    /* @__PURE__ */ jsxs(
      "button",
      {
        onClick: go,
        disabled: state.busy || !visible.length,
        className: "flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
        children: [
          format === "clipboard" ? /* @__PURE__ */ jsx(Copy, { size: 16 }) : /* @__PURE__ */ jsx(Download, { size: 16 }),
          state.busy ? "Exporting…" : !visible.length ? "Nothing to export" : format === "clipboard" ? "Copy PNG" : `Download ${format.toUpperCase()}`
        ]
      }
    ),
    state.msg && /* @__PURE__ */ jsx("p", { className: `text-center text-xs ${state.err ? "text-danger" : "text-accent"}`, children: state.msg })
  ] }) });
}
function Field({ label, children }) {
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsx("p", { className: "mb-1.5 text-xs font-medium uppercase tracking-wider text-muted", children: label }),
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children })
  ] });
}
function Chip({ on, onClick, children }) {
  return /* @__PURE__ */ jsx("button", { onClick, className: `rounded-lg px-3 py-1.5 text-sm ${on ? "bg-accent text-on-accent" : "bg-hover text-fg hover:ring-1 hover:ring-line"}`, children });
}
function Modal({ title, onClose, wide, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const k = (e) => {
      if (e.key === "Escape") {
        if (e.target?.closest?.("[data-own-escape]")) return;
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-[#151915]/35 p-4 backdrop-blur-sm", onPointerDown: (e) => e.target === e.currentTarget && onClose(), children: /* @__PURE__ */ jsxs("div", { ref, className: `${panel} w-full ${wide ? "max-w-3xl" : "max-w-sm"} p-5`, children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-serif-display text-3xl leading-none tracking-tight text-fg", children: title }),
      /* @__PURE__ */ jsx("button", { onClick: onClose, className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", "aria-label": "Close", children: /* @__PURE__ */ jsx(X, { size: 18 }) })
    ] }),
    children
  ] }) });
}
const GOLD = "var(--ui-img-tint)";
const BTN_OFF = 26;
const MAX_WIDTHS = [3840, 2560, 1920, 1600, 1280, 1024, 800, 640, 480, 320];
const isNode = (e) => e.type === "image" && !!e.file && !e.hidden;
function screenRect$1(el, v) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}
const ENH_DY = 40;
const startDy = (out) => out.type === "image" && out.enh ? ENH_DY : out.type === "image" && out.fx ? ENH_DY * 2 : 0;
function wire(src, out, v) {
  const a = screenRect$1(src, v), b = screenRect$1(out, v);
  const sdy = startDy(out);
  if (b.x < a.x + a.w + BTN_OFF && b.y > a.y + a.h) {
    const x02 = a.x + a.w / 2, y02 = a.y + a.h + 14;
    const x32 = b.x + Math.min(b.w / 2, 40), y32 = b.y - 34;
    const dy = Math.max(24, Math.abs(y32 - y02) / 2);
    return {
      d: `M${x02},${y02}C${x02},${y02 + dy} ${x32},${y32 - dy} ${x32},${y32}`,
      end: { x: x32, y: y32 },
      mid: { x: (x02 + x32) / 2, y: (y02 + y32) / 2 },
      vertical: true
    };
  }
  const x0 = a.x + a.w + BTN_OFF, y0 = a.y + a.h / 2 + sdy;
  const x3 = b.x, y3 = b.y + b.h / 2;
  const dx = Math.max(40, Math.abs(x3 - x0) / 2);
  const x1 = x0 + dx, x2 = x3 - dx;
  return {
    d: `M${x0},${y0}C${x1},${y0} ${x2},${y3} ${x3},${y3}`,
    end: { x: x3, y: y3 },
    mid: { x: (x0 + 3 * x1 + 3 * x2 + x3) / 8, y: (y0 + y3) / 2 },
    vertical: false
  };
}
function Wires({ elements, view, color: gold, enhColor, fxColor }) {
  const byId = new Map(elements.map((e) => [e.id, e]));
  return /* @__PURE__ */ jsx("g", { pointerEvents: "none", children: elements.map((el) => {
    if (el.type === "image" && el.merge && !el.hidden) {
      return /* @__PURE__ */ jsx("g", { children: el.merge.from.map((id) => {
        const src2 = byId.get(id);
        if (!src2 || src2.hidden) return null;
        const { d: d2, end: end2 } = wire(src2, el, view);
        return /* @__PURE__ */ jsxs("g", { children: [
          /* @__PURE__ */ jsx("path", { d: d2, fill: "none", stroke: gold, strokeOpacity: 0.25, strokeWidth: 6, strokeLinecap: "round" }),
          /* @__PURE__ */ jsx("path", { d: d2, fill: "none", stroke: gold, strokeWidth: 2.5, strokeLinecap: "round", className: "wire-flow" }),
          /* @__PURE__ */ jsx("circle", { cx: end2.x, cy: end2.y, r: 4.5, fill: gold })
        ] }, id);
      }) }, el.id);
    }
    const from = isNode(el) ? el.conv?.from ?? el.enh?.from ?? el.fx?.from : void 0;
    if (!from) return null;
    const src = byId.get(from);
    if (!src || src.hidden) return null;
    const { d, end } = wire(src, el, view);
    const color = el.enh ? enhColor : el.fx ? fxColor : gold;
    return /* @__PURE__ */ jsxs("g", { children: [
      /* @__PURE__ */ jsx("path", { d, fill: "none", stroke: color, strokeOpacity: 0.25, strokeWidth: 6, strokeLinecap: "round" }),
      /* @__PURE__ */ jsx("path", { d, fill: "none", stroke: color, strokeWidth: 2.5, strokeLinecap: "round", className: "wire-flow" }),
      /* @__PURE__ */ jsx("circle", { cx: end.x, cy: end.y, r: 4.5, fill: color })
    ] }, el.id);
  }) });
}
function ConverterChrome({
  elements,
  selected,
  view,
  busy,
  dragging,
  onConvert,
  onConv,
  onDownload,
  onCompare,
  enhProgress,
  onEnhance,
  onRetryEnhance,
  onToPdf,
  onOcr
}) {
  const [formats, setFormats] = useState(["jpeg", "png"]);
  const [menu, setMenu] = useState(null);
  const [emenu, setEmenu] = useState(null);
  useEffect(() => {
    availableFormats().then(setFormats);
  }, []);
  const nodes = elements.filter(isNode);
  if (!nodes.length) return null;
  const byId = new Map(elements.map((e) => [e.id, e]));
  const W = typeof window === "undefined" ? 1e3 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const menuNode = menu ? nodes.find((n) => n.id === menu) : void 0;
  const emenuNode = emenu ? nodes.find((n) => n.id === emenu) : void 0;
  const single = selected.length === 1 ? nodes.find((n) => n.id === selected[0] && n.conv) : void 0;
  const singleEnh = selected.length === 1 ? nodes.find((n) => n.id === selected[0] && n.enh) : void 0;
  const pendingEnh = (n) => !!n.enh && !n.enh.done;
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0 overflow-hidden", children: [
    nodes.map((el) => {
      const r = screenRect$1(el, view);
      if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200) return null;
      const from = el.conv?.from ?? el.enh?.from;
      const src = from ? byId.get(from) : void 0;
      const srcNode = src && isNode(src) ? src : void 0;
      const isBusy = busy.has(el.id);
      const prog = enhProgress.get(el.id);
      const w = from && srcNode ? wire(srcNode, el, view) : null;
      return /* @__PURE__ */ jsxs("div", { children: [
        r.w >= 56 && (() => {
          const narrowCard = r.w < 170;
          return /* @__PURE__ */ jsxs(
            "div",
            {
              className: `absolute flex text-[11px] leading-[18px] text-muted ${narrowCard ? "flex-col items-start" : "items-center gap-1.5 whitespace-nowrap"}`,
              style: { left: r.x, top: r.y - (narrowCard ? 40 : 24), width: narrowCard ? r.w : void 0, maxWidth: narrowCard ? r.w : Math.max(r.w, 150) },
              children: [
                /* @__PURE__ */ jsx("span", { className: "min-w-0 max-w-full truncate font-medium text-fg", children: el.file.name }),
                /* @__PURE__ */ jsxs("span", { className: `flex items-center gap-1.5 whitespace-nowrap ${narrowCard ? "max-w-full" : "shrink-0"}`, children: [
                  /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded bg-hover px-1 font-semibold text-fg/80", children: fmtLabel(el.file.mime, el.file.name) }),
                  /* @__PURE__ */ jsx("span", { className: "truncate tabular-nums", children: isBusy && el.conv ? "Encoding…" : pendingEnh(el) ? `${el.file.pw}×${el.file.ph}` : fmtSize(el.file.size) })
                ] })
              ]
            }
          );
        })(),
        prog && /* @__PURE__ */ jsxs("div", { className: "absolute flex items-center justify-center", style: { left: r.x, top: r.y, width: r.w, height: r.h }, children: [
          /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-black/45 backdrop-blur-[2px]" }),
          /* @__PURE__ */ jsxs("div", { className: "relative flex w-[min(80%,240px)] flex-col items-center gap-1.5 rounded-xl bg-panel/95 px-3 py-2.5 text-center text-[11px] text-muted shadow-soft", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 font-medium text-fg", children: [
              /* @__PURE__ */ jsx(Loader2, { size: 13, className: "animate-spin text-ai" }),
              /* @__PURE__ */ jsxs("span", { className: "tabular-nums", children: [
                prog.pct,
                "%"
              ] })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "h-1.5 w-full overflow-hidden rounded-full bg-hover", children: /* @__PURE__ */ jsx("div", { className: "h-full rounded-full bg-ai transition-[width]", style: { width: `${prog.pct}%` } }) }),
            /* @__PURE__ */ jsx("div", { className: "truncate", children: prog.text })
          ] })
        ] }),
        w && srcNode && el.enh && /* @__PURE__ */ jsxs(
          "div",
          {
            className: "absolute whitespace-nowrap rounded-xl border border-ai/40 bg-panel/95 px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg",
            style: { left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" },
            children: [
              /* @__PURE__ */ jsx("div", { className: "font-semibold", children: ENH[el.enh.kind].label }),
              /* @__PURE__ */ jsxs("div", { children: [
                el.enh.sw,
                "×",
                el.enh.sh,
                " → ",
                el.file.pw,
                "×",
                el.file.ph
              ] })
            ]
          }
        ),
        w && srcNode && el.conv && // Sits just above the wire's midpoint so the flowing wire stays visible.
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: "absolute whitespace-nowrap rounded-xl border border-hl bg-batch-tint px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg",
            style: { left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" },
            children: [
              /* @__PURE__ */ jsxs("div", { className: "font-semibold", children: [
                fmtLabel(srcNode.file.mime, srcNode.file.name),
                " → ",
                FORMATS[el.conv.fmt].label,
                el.conv.minKB ? ` · ≥ ${kbL(el.conv.minKB)}` : el.conv.targetKB ? ` · ≤ ${kbL(el.conv.targetKB)}` : ""
              ] }),
              /* @__PURE__ */ jsxs("div", { children: [
                fmtSize(srcNode.file.size),
                " → ",
                fmtSize(el.file.size),
                " ",
                /* @__PURE__ */ jsxs("span", { className: el.conv.minKB ? "" : el.file.size <= srcNode.file.size ? "text-hl-ink" : "text-danger", children: [
                  "(",
                  savings(srcNode.file.size, el.file.size),
                  ")"
                ] })
              ] })
            ]
          }
        ),
        !el.locked && /* @__PURE__ */ jsx(
          "button",
          {
            "aria-label": "Convert image",
            title: "Convert / compress",
            onClick: () => {
              setEmenu(null);
              setMenu(menu === el.id ? null : el.id);
            },
            disabled: isBusy && !el.conv || pendingEnh(el),
            className: "pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn text-img transition-transform hover:scale-110 disabled:opacity-50 disabled:hover:scale-100",
            style: { left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2, background: GOLD },
            children: isBusy && !el.conv ? /* @__PURE__ */ jsx(Loader2, { size: 15, className: "animate-spin" }) : /* @__PURE__ */ jsx(ArrowRightLeft, { size: 15, strokeWidth: 2.5 })
          }
        ),
        !el.locked && /* @__PURE__ */ jsx(
          "button",
          {
            "aria-label": "Enhance image",
            title: "Enhance (AI upscale, auto enhance)",
            onClick: () => {
              setMenu(null);
              setEmenu(emenu === el.id ? null : el.id);
            },
            disabled: pendingEnh(el),
            className: "pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn bg-ai-tint text-ai transition-transform hover:scale-110 disabled:opacity-50 disabled:hover:scale-100",
            style: { left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2 + ENH_DY },
            children: /* @__PURE__ */ jsx(ImageUpscale, { size: 15, strokeWidth: 2.5 })
          }
        )
      ] }, el.id);
    }),
    single && !dragging && (() => {
      const el = single;
      const conv = el.conv;
      const r = screenRect$1(el, view);
      const src = byId.get(conv.from);
      const srcNode = src && isNode(src) ? src : void 0;
      const F = FORMATS[conv.fmt];
      const pw = Math.min(Math.max(r.w, 236), 300, W - 16);
      const left = Math.max(8, Math.min(
        r.x,
        W - pw - 84
        /* clear the right tool rail */
      ));
      const top = Math.max(8, Math.min(Math.max(r.y + r.h + 18, r.y + r.h / 2 + ENH_DY * 2 + 22), H - 8 - (190 + (conv.targetKB || conv.minKB ? 90 : 0) + (conv.exact ? 60 : 0))));
      const widths = MAX_WIDTHS.filter((m) => m < (srcNode?.file.pw ?? 0));
      const cmode = conv.minKB ? "min" : conv.targetKB ? "max" : "q";
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass",
          style: { left, top, width: pw },
          children: [
            srcNode ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx("div", { className: "mb-2 flex rounded-lg bg-hover p-0.5", role: "radiogroup", "aria-label": "Compress mode", children: [["Quality", "q"], ["Max size", "max"], ["Min size", "min"]].map(([label, m]) => /* @__PURE__ */ jsx(
                "button",
                {
                  role: "radio",
                  title: m === "max" ? "Make the file smaller than a size in KB" : m === "min" ? "Increase the file to at least a size in KB" : "Set the quality yourself",
                  "aria-checked": cmode === m,
                  onClick: () => onConv(el.id, m === "q" ? { targetKB: null, minKB: null, got: null } : m === "max" ? { targetKB: conv.targetKB || 50, minKB: null, got: null } : { targetKB: null, minKB: conv.minKB || 20, maxKB: conv.maxKB ?? 50, got: null }),
                  className: `flex-1 rounded-md py-1 text-[11.5px] font-semibold ${cmode === m ? "bg-panel text-fg shadow-sm" : "text-muted hover:text-fg"}`,
                  children: label
                },
                label
              )) }),
              conv.minKB ? /* @__PURE__ */ jsx(MinControls, { el, onConv, busy: busy.has(el.id) }) : conv.targetKB ? /* @__PURE__ */ jsx(TargetControls, { el, onConv, busy: busy.has(el.id) }) : F.lossy && /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Quality" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "range",
                    min: 5,
                    max: 100,
                    step: 1,
                    value: Math.round(conv.quality * 100),
                    onChange: (e) => onConv(el.id, { quality: +e.target.value / 100 }),
                    className: "min-w-0 flex-1 accent-accent"
                  }
                ),
                /* @__PURE__ */ jsx("span", { className: "w-8 text-right tabular-nums text-fg", children: Math.round(conv.quality * 100) })
              ] }),
              /* @__PURE__ */ jsx(ExactControls, { el, onConv }),
              !conv.exact && !conv.minKB && /* @__PURE__ */ jsxs("label", { className: "mt-2 flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Max width" }),
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    value: conv.maxW ?? "",
                    onChange: (e) => onConv(el.id, { maxW: e.target.value ? +e.target.value : null }),
                    className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent",
                    children: [
                      /* @__PURE__ */ jsxs("option", { value: "", children: [
                        "Original (",
                        srcNode.file.pw,
                        "px)"
                      ] }),
                      widths.map((m) => /* @__PURE__ */ jsxs("option", { value: m, children: [
                        m,
                        "px"
                      ] }, m))
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "mt-1.5 tabular-nums", children: [
                el.file.pw,
                "×",
                el.file.ph,
                " · ",
                fmtSize(el.file.size),
                busy.has(el.id) && /* @__PURE__ */ jsx(Loader2, { size: 12, className: "ml-1.5 inline animate-spin text-accent" })
              ] })
            ] }) : /* @__PURE__ */ jsx("p", { children: "Source image was deleted, so settings are locked." }),
            /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex gap-2", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  onClick: () => onDownload(el.id),
                  className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                  children: [
                    /* @__PURE__ */ jsx(Download, { size: 14 }),
                    " Download"
                  ]
                }
              ),
              srcNode && /* @__PURE__ */ jsxs(
                "button",
                {
                  onClick: () => onCompare(el.id),
                  className: "flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm text-fg hover:bg-hover",
                  children: [
                    /* @__PURE__ */ jsx(Columns2, { size: 14 }),
                    " Compare"
                  ]
                }
              )
            ] })
          ]
        }
      );
    })(),
    singleEnh && !dragging && (() => {
      const el = singleEnh;
      const enh = el.enh;
      const r = screenRect$1(el, view);
      const src = byId.get(enh.from);
      const srcNode = src && isNode(src) ? src : void 0;
      const running = enhProgress.has(el.id);
      const pw = Math.min(Math.max(r.w, 236), 300, W - 16);
      const left = Math.max(8, Math.min(
        r.x,
        W - pw - 84
        /* clear the right tool rail */
      ));
      const top = Math.min(r.y + r.h + 18, H - 120);
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass",
          style: { left, top, width: pw },
          children: [
            /* @__PURE__ */ jsxs("div", { className: "tabular-nums", children: [
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-fg", children: ENH[enh.kind].label }),
              " · ",
              el.file.pw,
              "×",
              el.file.ph,
              enh.done && ` · ${fmtSize(el.file.size)}`
            ] }),
            enh.done ? /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex gap-2", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  onClick: () => onDownload(el.id),
                  className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                  children: [
                    /* @__PURE__ */ jsx(Download, { size: 14 }),
                    " Download PNG"
                  ]
                }
              ),
              srcNode && /* @__PURE__ */ jsxs(
                "button",
                {
                  onClick: () => onCompare(el.id),
                  className: "flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm text-fg hover:bg-hover",
                  children: [
                    /* @__PURE__ */ jsx(Columns2, { size: 14 }),
                    " Compare"
                  ]
                }
              )
            ] }) : running ? /* @__PURE__ */ jsx("p", { className: "mt-1.5", children: "Working on your device — you can keep editing." }) : srcNode ? /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => onRetryEnhance(el.id),
                className: "mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ai py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                children: [
                  /* @__PURE__ */ jsx(RotateCcw, { size: 14 }),
                  " Not finished — run again"
                ]
              }
            ) : /* @__PURE__ */ jsx("p", { className: "mt-1.5", children: "Source image was deleted before this finished." })
          ]
        }
      );
    })(),
    emenuNode && (() => {
      const r = screenRect$1(emenuNode, view);
      const mw = 196, mh = 44 + ENH_ORDER.length * 44;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 + ENH_DY - mh / 2), H - mh - 8);
      const px = emenuNode.file.pw * emenuNode.file.ph;
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setEmenu(null) }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel p-1.5 shadow-soft", style: { left, top, width: mw }, role: "menu", children: [
          /* @__PURE__ */ jsx("div", { className: "px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: "Enhance" }),
          ENH_ORDER.map((k) => {
            const tooBig = px > enhanceLimit(k);
            return /* @__PURE__ */ jsxs(
              "button",
              {
                role: "menuitem",
                onClick: () => {
                  setEmenu(null);
                  onEnhance(emenuNode.id, k);
                },
                className: "flex h-11 w-full flex-col items-start justify-center rounded-xl px-2.5 text-left text-sm text-fg hover:bg-ai-tint hover:text-ai",
                children: [
                  /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1.5", children: [
                    ENH[k].ai && /* @__PURE__ */ jsx(Cpu, { size: 12 }),
                    ENH[k].label
                  ] }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10.5px] leading-tight opacity-60", children: tooBig ? "Image too big for this device" : ENH[k].ai ? `${emenuNode.file.pw * ENH[k].scale}×${emenuNode.file.ph * ENH[k].scale} · Real-ESRGAN` : "Levels, color, denoise, sharpen" })
                ]
              },
              k
            );
          })
        ] })
      ] });
    })(),
    menuNode && (() => {
      const r = screenRect$1(menuNode, view);
      const nImgs = selected.includes(menuNode.id) ? nodes.filter((n) => selected.includes(n.id)).length : 1;
      const mw = 150, mh = 44 + (formats.length + (onOcr ? 2 : 1)) * 36 + 9;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), H - mh - 8);
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel p-1.5 shadow-soft", style: { left, top, width: mw }, role: "menu", children: [
          /* @__PURE__ */ jsx("div", { className: "px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: "Convert to" }),
          formats.map((f) => /* @__PURE__ */ jsxs(
            "button",
            {
              role: "menuitem",
              onClick: () => {
                setMenu(null);
                onConvert(menuNode.id, f);
              },
              className: "flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent",
              children: [
                FORMATS[f].label,
                /* @__PURE__ */ jsxs("span", { className: "text-[11px] opacity-60", children: [
                  ".",
                  FORMATS[f].ext
                ] })
              ]
            },
            f
          )),
          /* @__PURE__ */ jsx("div", { className: "mx-2 my-1 border-t border-line" }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              role: "menuitem",
              onClick: () => {
                setMenu(null);
                onToPdf(menuNode.id);
              },
              className: "flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent",
              children: [
                "PDF",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: nImgs > 1 ? `${nImgs} pages` : ".pdf" })
              ]
            }
          ),
          onOcr && /* @__PURE__ */ jsxs(
            "button",
            {
              role: "menuitem",
              onClick: () => {
                setMenu(null);
                onOcr(menuNode.id);
              },
              className: "flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent",
              children: [
                "OCR",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "text" })
              ]
            }
          )
        ] })
      ] });
    })()
  ] });
}
const kb1 = (bytes) => bytes < 1e5 ? `${(Math.floor(bytes / 100) / 10).toFixed(1)} KB` : bytes < 1e6 ? `${Math.floor(bytes / 1e3)} KB` : `${(Math.floor(bytes / 1e4) / 100).toFixed(2)} MB`;
const kbL = (kb) => kb >= 1e3 && kb % 1e3 === 0 ? `${kb / 1e3} MB` : `${kb} KB`;
function TargetControls({ el, onConv, busy }) {
  const conv = el.conv;
  const kb = conv.targetKB;
  const [custom, setCustom] = useState(TARGET_KBS.includes(kb) ? "" : String(kb));
  useEffect(() => {
    if (!TARGET_KBS.includes(kb)) setCustom(String(kb));
  }, [kb]);
  const got = conv.got;
  const target = kb * 1e3;
  const fits = el.file.size <= target;
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1", role: "radiogroup", "aria-label": "Target size", children: [
      TARGET_KBS.map((v) => /* @__PURE__ */ jsx(
        "button",
        {
          role: "radio",
          "aria-checked": kb === v,
          onClick: () => {
            setCustom("");
            onConv(el.id, { targetKB: v });
          },
          className: `rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums ${kb === v ? "bg-accent text-on-accent" : "bg-hover text-fg hover:brightness-95"}`,
          children: v
        },
        v
      )),
      /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            min: 1,
            max: 1e5,
            inputMode: "numeric",
            placeholder: "Other",
            "aria-label": "Custom target in KB",
            value: custom,
            onChange: (e) => {
              setCustom(e.target.value);
              const v = Math.round(+e.target.value);
              if (v >= 1 && v <= 1e5) onConv(el.id, { targetKB: v });
            },
            className: `w-[62px] rounded-md border bg-hover px-1.5 py-0.5 text-[11.5px] text-fg outline-none focus:border-accent ${custom ? "border-accent" : "border-line"}`
          }
        ),
        "KB"
      ] })
    ] }),
    /* @__PURE__ */ jsx("p", { className: `mt-1.5 leading-snug ${!busy && got && !got.reached ? "text-danger" : ""}`, "aria-live": "polite", children: busy ? `Searching for ≤ ${kbL(kb)}…` : !got ? null : got.reached && fits ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("span", { className: "font-semibold text-fg", children: [
        "✓ ",
        kb1(el.file.size)
      ] }),
      " (≤ ",
      kbL(kb),
      ")",
      FORMATS[conv.fmt].lossy ? ` · quality ${Math.round(got.q * 100)}` : ""
    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      "Couldn't reach ",
      kbL(kb),
      ". Smallest we could get: ",
      /* @__PURE__ */ jsx("span", { className: "font-semibold", children: kb1(el.file.size) }),
      ".",
      " ",
      conv.exact ? "Try a smaller pixel size or a bigger target." : conv.fmt === "png" ? "Try JPG or WebP." : "Try a bigger target."
    ] }) })
  ] });
}
function MinControls({ el, onConv, busy }) {
  const conv = el.conv;
  const min = conv.minKB;
  const max = conv.maxKB ?? null;
  const [custom, setCustom] = useState(MIN_KBS.includes(min) ? "" : String(min));
  const [maxTxt, setMaxTxt] = useState(max ? String(max) : "");
  useEffect(() => {
    if (!MIN_KBS.includes(min)) setCustom(String(min));
  }, [min]);
  const got = conv.got;
  const range = max ? `${kbL(min)}–${kbL(max)}` : `≥ ${kbL(min)}`;
  const inRange = el.file.size >= min * 1024 && (!max || el.file.size <= max * 1e3);
  const badMax = max != null && max * 1e3 <= min * 1024;
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1", role: "radiogroup", "aria-label": "Minimum size", children: [
      /* @__PURE__ */ jsx("span", { className: "mr-0.5", children: "At least" }),
      MIN_KBS.map((v) => /* @__PURE__ */ jsx(
        "button",
        {
          role: "radio",
          "aria-checked": min === v,
          onClick: () => {
            setCustom("");
            onConv(el.id, { minKB: v, ...max && max * 1e3 <= v * 1024 ? { maxKB: Math.ceil(v * 2.5) } : {} });
          },
          className: `rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums ${min === v ? "bg-accent text-on-accent" : "bg-hover text-fg hover:brightness-95"}`,
          children: v
        },
        v
      )),
      /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            min: 1,
            max: 2e4,
            inputMode: "numeric",
            placeholder: "Other",
            "aria-label": "Custom minimum in KB",
            value: custom,
            onChange: (e) => {
              setCustom(e.target.value);
              const v = Math.round(+e.target.value);
              if (v >= 1 && v <= 2e4) onConv(el.id, { minKB: v });
            },
            className: `w-[58px] rounded-md border bg-hover px-1.5 py-0.5 text-[11.5px] text-fg outline-none focus:border-accent ${custom ? "border-accent" : "border-line"}`
          }
        ),
        "KB"
      ] })
    ] }),
    /* @__PURE__ */ jsxs("label", { className: "mt-1.5 flex items-center gap-1", children: [
      /* @__PURE__ */ jsx("span", { className: "mr-0.5", children: "At most" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "number",
          min: 1,
          max: 1e5,
          inputMode: "numeric",
          placeholder: "No limit",
          "aria-label": "Maximum in KB",
          value: maxTxt,
          onChange: (e) => {
            setMaxTxt(e.target.value);
            const v = Math.round(+e.target.value);
            if (!e.target.value) onConv(el.id, { maxKB: null });
            else if (v >= 1 && v <= 1e5) onConv(el.id, { maxKB: v });
          },
          className: `w-[72px] rounded-md border bg-hover px-1.5 py-0.5 text-[11.5px] text-fg outline-none focus:border-accent ${badMax ? "border-danger" : "border-line"}`
        }
      ),
      "KB"
    ] }),
    /* @__PURE__ */ jsx("p", { className: `mt-1.5 leading-snug ${!busy && got && !(got.reached && inRange) ? "text-danger" : ""}`, "aria-live": "polite", children: badMax ? "The maximum must be bigger than the minimum." : busy ? `Raising to ${range}…` : !got ? null : got.reached && inRange ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("span", { className: "font-semibold text-fg", children: [
        "✓ ",
        kb1(el.file.size)
      ] }),
      " (",
      range,
      ")",
      FORMATS[conv.fmt].lossy ? ` · quality ${Math.round(got.q * 100)}` : ""
    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      "Couldn't land in ",
      range,
      ". Closest: ",
      /* @__PURE__ */ jsx("span", { className: "font-semibold", children: kb1(el.file.size) }),
      ".",
      " ",
      el.file.size < min * 1024 ? conv.exact ? "Turn off the exact pixel size, or pick a smaller minimum." : "Pick a smaller minimum." : "Widen the range."
    ] }) }),
    /* @__PURE__ */ jsx("p", { className: "mt-1 text-[10.5px] leading-snug", children: "Higher quality and more pixels make the file bigger. They don't add detail." })
  ] });
}
function NumField({ label, value, step, ok, onValue, className }) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (+text !== value) setText(String(value));
  }, [value]);
  return /* @__PURE__ */ jsx(
    "input",
    {
      type: "number",
      step,
      "aria-label": label,
      value: text,
      onChange: (e) => {
        setText(e.target.value);
        const v = +e.target.value;
        if (e.target.value !== "" && ok(v)) onValue(v);
      },
      onBlur: () => setText(String(value)),
      className
    }
  );
}
function ExactControls({ el, onConv }) {
  const ex = el.conv.exact;
  const mode = ex ? ex.preset ?? "custom" : "";
  const set = (patch) => ex && onConv(el.id, { exact: { ...ex, ...patch, preset: void 0 } });
  const num = "w-[52px] rounded-md border border-line bg-hover px-1.5 py-0.5 text-[11.5px] tabular-nums text-fg outline-none focus:border-accent";
  const px = exactPx(ex);
  return /* @__PURE__ */ jsxs("div", { className: "mt-2", children: [
    /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Exact size" }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: mode,
          onChange: (e) => {
            const v = e.target.value;
            const p = EXACT_PRESETS.find((x) => x.id === v);
            if (p) onConv(el.id, { exact: p.size });
            else if (v === "custom") onConv(el.id, { exact: { w: el.file.pw, h: el.file.ph, unit: "px", dpi: 300 } });
            else onConv(el.id, { exact: null });
          },
          className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent",
          children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "Off (keep shape)" }),
            EXACT_PRESETS.map((p) => /* @__PURE__ */ jsx("option", { value: p.id, children: p.label }, p.id)),
            /* @__PURE__ */ jsx("option", { value: "custom", children: "Custom…" })
          ]
        }
      )
    ] }),
    ex && /* @__PURE__ */ jsxs("div", { className: "mt-1.5 flex flex-wrap items-center gap-1 tabular-nums", children: [
      /* @__PURE__ */ jsx(NumField, { label: "Width", value: ex.w, step: ex.unit === "cm" ? 0.1 : 1, ok: (v) => v > 0 && v <= 2e4, onValue: (w) => set({ w }), className: num }),
      "×",
      /* @__PURE__ */ jsx(NumField, { label: "Height", value: ex.h, step: ex.unit === "cm" ? 0.1 : 1, ok: (v) => v > 0 && v <= 2e4, onValue: (h) => set({ h }), className: num }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          "aria-label": "Unit",
          value: ex.unit,
          onChange: (e) => {
            const unit = e.target.value;
            if (unit === ex.unit) return;
            const k = unit === "cm" ? 2.54 / ex.dpi : ex.dpi / 2.54;
            const r = (v) => unit === "cm" ? Math.round(v * k * 100) / 100 : Math.round(v * k);
            set({ unit, w: r(ex.w), h: r(ex.h) });
          },
          className: "rounded-md border border-line bg-hover px-1 py-0.5 text-[11.5px] text-fg outline-none",
          children: [
            /* @__PURE__ */ jsx("option", { value: "px", children: "px" }),
            /* @__PURE__ */ jsx("option", { value: "cm", children: "cm" })
          ]
        }
      ),
      ex.unit === "cm" && /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-1", children: [
        "at",
        /* @__PURE__ */ jsx(NumField, { label: "DPI", value: ex.dpi, step: 1, ok: (v) => v >= 72 && v <= 1200, onValue: (d) => set({ dpi: Math.round(d) }), className: num }),
        "DPI"
      ] }),
      px && ex.unit === "cm" && /* @__PURE__ */ jsxs("span", { className: "w-full text-[10.5px] opacity-70", children: [
        "= ",
        px.w,
        "×",
        px.h,
        " px, centre-cropped to fit"
      ] }),
      px && ex.unit === "px" && /* @__PURE__ */ jsx("span", { className: "w-full text-[10.5px] opacity-70", children: "Centre-cropped to fit" })
    ] })
  ] });
}
function CompareView({ before, after, onClose }) {
  const [pos, setPos] = useState(50);
  const box = useRef(null);
  const drag = useRef(false);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const aspect = (after.file?.pw ?? after.w) / (after.file?.ph ?? after.h);
  const maxW = Math.min(window.innerWidth * 0.94, 1200);
  const maxH = window.innerHeight * 0.72;
  const w = Math.min(maxW, maxH * aspect), h = w / aspect;
  const move = (cx) => {
    const r = box.current.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, (cx - r.left) / r.width * 100)));
  };
  const tag = (el) => `${fmtLabel(el.file?.mime ?? "", el.file?.name)} · ${el.file ? `${el.file.pw}×${el.file.ph} · ` : ""}${fmtSize(el.file?.size ?? 0)}`;
  return /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-3", onPointerDown: (e) => e.target === e.currentTarget && onClose(), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 text-sm text-white", style: { width: w }, children: [
      /* @__PURE__ */ jsx("span", { className: "font-semibold", children: "Compare" }),
      /* @__PURE__ */ jsx("span", { className: "truncate text-white/60", children: after.file?.name }),
      /* @__PURE__ */ jsx("button", { onClick: onClose, "aria-label": "Close compare", className: "ml-auto rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white", children: /* @__PURE__ */ jsx(X, { size: 18 }) })
    ] }),
    /* @__PURE__ */ jsxs(
      "div",
      {
        ref: box,
        className: "relative touch-none select-none overflow-hidden rounded-xl bg-[repeating-conic-gradient(#2a2a2a_0_25%,#1f1f1f_0_50%)] bg-[length:20px_20px]",
        style: { width: w, height: h, cursor: "ew-resize" },
        onPointerDown: (e) => {
          drag.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e.clientX);
        },
        onPointerMove: (e) => drag.current && move(e.clientX),
        onPointerUp: () => drag.current = false,
        onPointerCancel: () => drag.current = false,
        children: [
          /* @__PURE__ */ jsx("img", { src: after.src, alt: "After", draggable: false, className: "absolute inset-0 h-full w-full object-fill" }),
          /* @__PURE__ */ jsx("img", { src: before.src, alt: "Before", draggable: false, className: "absolute inset-0 h-full w-full object-fill", style: { clipPath: `inset(0 ${100 - pos}% 0 0)` } }),
          /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-y-0 w-0.5 bg-accent", style: { left: `${pos}%` }, children: /* @__PURE__ */ jsx("div", { className: "absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent text-on-accent", children: /* @__PURE__ */ jsx(ArrowRightLeft, { size: 14, strokeWidth: 2.5 }) }) }),
          /* @__PURE__ */ jsxs("span", { className: "pointer-events-none absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white", children: [
            "Before · ",
            tag(before)
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "pointer-events-none absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white", children: [
            "After · ",
            tag(after)
          ] })
        ]
      }
    ),
    /* @__PURE__ */ jsx("p", { className: "text-xs text-white/50", children: "Drag to compare" })
  ] });
}
const MERGE_FMT = {
  png: { label: "PNG", mime: "image/png", ext: "png" },
  jpeg: { label: "JPG", mime: "image/jpeg", ext: "jpg" },
  webp: { label: "WebP", mime: "image/webp", ext: "webp" }
};
const LAYOUTS = [
  { k: "row", label: "Side by side" },
  { k: "col", label: "Stacked" },
  { k: "grid", label: "Grid" },
  { k: "free", label: "Freestyle" }
];
const MAX_SIDE = 12e3, MAX_PX = 4e7;
const isMergeable = (e) => e.type === "image" && !e.hidden && !e.locked;
function readingOrder(els) {
  return [...els].sort((a, b) => {
    const ba = bounds(a), bb = bounds(b);
    const dy = ba.y + ba.h / 2 - (bb.y + bb.h / 2);
    return Math.abs(dy) < Math.min(ba.h, bb.h) / 2 ? ba.x - bb.x : dy;
  });
}
const defaultMerge = (from) => ({
  from,
  layout: "row",
  cols: Math.max(2, Math.ceil(Math.sqrt(from.length))),
  gap: 0,
  bg: "transparent",
  align: "center",
  match: "height",
  radius: 0,
  fmt: "png"
});
function gridDims(m, n) {
  const c = Math.max(1, Math.min(m.cols, n));
  return { c, r: Math.ceil(n / c) };
}
function mergeLabel(m, n, w, h) {
  const g = gridDims(m, n);
  const lay = m.layout === "row" ? "side by side" : m.layout === "col" ? "stacked" : m.layout === "grid" ? `grid ${g.c}×${g.r}` : "freestyle";
  return `Merge · ${n} image${n === 1 ? "" : "s"} · ${lay} · ${w}×${h}`;
}
function mergeSig(m, byId) {
  const ins = m.from.map((id) => {
    const e = byId.get(id);
    if (!e || e.type !== "image" || e.hidden) return "-";
    const geo = m.layout === "free" ? `@${Math.round(e.x)},${Math.round(e.y)},${Math.round(e.w)},${Math.round(e.h)},${Math.round(e.rotation)}` : "";
    return `${id}:${e.src.length}:${e.src.slice(-24)}${geo}`;
  });
  return JSON.stringify([m.layout, m.cols, m.gap, m.bg, m.align, m.match, m.radius, m.fmt, ins]);
}
async function loadBitmap(src) {
  const blob = await (await fetch(src)).blob();
  if (blob.type !== "image/svg+xml") {
    try {
      const b = await createImageBitmap(blob);
      return { img: b, w: b.width, h: b.height };
    } catch {
    }
  }
  const img = new Image();
  img.src = src;
  await img.decode();
  return { img, w: img.naturalWidth || 512, h: img.naturalHeight || 512 };
}
const toDataUrl = (b) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});
const off = (free, a) => a === "start" ? 0 : a === "center" ? free / 2 : free;
async function renderMerge(inputs, m, zOrder) {
  if (!inputs.length) throw new Error("no inputs");
  const bms = await Promise.all(inputs.map((e) => loadBitmap(e.src)));
  let items = [];
  let W = 0, H = 0;
  if (m.layout === "free") {
    const U = unionBounds(inputs);
    const s = Math.max(...inputs.map((e, i) => bms[i].w / Math.max(1, e.w)));
    W = U.w * s;
    H = U.h * s;
    items = inputs.map((e) => ({ x: (e.x - U.x) * s, y: (e.y - U.y) * s, w: e.w * s, h: e.h * s, rot: e.rotation }));
  } else {
    let sz = bms.map((b) => ({ w: b.w, h: b.h }));
    if (m.match === "height") {
      const T = Math.max(...sz.map((s) => s.h));
      sz = sz.map((s) => ({ w: s.w * T / s.h, h: T }));
    } else if (m.match === "width") {
      const T = Math.max(...sz.map((s) => s.w));
      sz = sz.map((s) => ({ w: T, h: s.h * T / s.w }));
    }
    const g = m.gap;
    if (m.layout === "row") {
      H = Math.max(...sz.map((s) => s.h));
      let x = 0;
      items = sz.map((s) => {
        const it = { x, y: off(H - s.h, m.align), w: s.w, h: s.h, rot: 0 };
        x += s.w + g;
        return it;
      });
      W = x - g;
    } else if (m.layout === "col") {
      W = Math.max(...sz.map((s) => s.w));
      let y = 0;
      items = sz.map((s) => {
        const it = { x: off(W - s.w, m.align), y, w: s.w, h: s.h, rot: 0 };
        y += s.h + g;
        return it;
      });
      H = y - g;
    } else {
      const { c, r } = gridDims(m, sz.length);
      const cw2 = Array.from({ length: c }, (_, j) => Math.max(...sz.filter((_2, i) => i % c === j).map((s) => s.w)));
      const rh = Array.from({ length: r }, (_, j) => Math.max(...sz.filter((_2, i) => Math.floor(i / c) === j).map((s) => s.h)));
      const cx = cw2.map((_, j) => cw2.slice(0, j).reduce((a, b) => a + b + g, 0));
      const ry = rh.map((_, j) => rh.slice(0, j).reduce((a, b) => a + b + g, 0));
      items = sz.map((s, i) => {
        const col = i % c, row = Math.floor(i / c);
        return { x: cx[col] + off(cw2[col] - s.w, m.align), y: ry[row] + off(rh[row] - s.h, m.align), w: s.w, h: s.h, rot: 0 };
      });
      W = cw2.reduce((a, b) => a + b, 0) + g * (c - 1);
      H = rh.reduce((a, b) => a + b, 0) + g * (r - 1);
    }
  }
  const f = Math.min(1, MAX_SIDE / Math.max(W, H), Math.sqrt(MAX_PX / (W * H)));
  const cw = Math.max(1, Math.round(W * f)), ch = Math.max(1, Math.round(H * f));
  const canvas = Object.assign(document.createElement("canvas"), { width: cw, height: ch });
  const ctx2 = canvas.getContext("2d");
  ctx2.imageSmoothingQuality = "high";
  const F = MERGE_FMT[m.fmt];
  const bg = m.bg === "transparent" && m.fmt === "jpeg" ? "#ffffff" : m.bg;
  if (bg !== "transparent") {
    ctx2.fillStyle = bg;
    ctx2.fillRect(0, 0, cw, ch);
  }
  const order = m.layout === "free" ? inputs.map((_, i) => i).sort((a, b) => zOrder.indexOf(inputs[a].id) - zOrder.indexOf(inputs[b].id)) : inputs.map((_, i) => i);
  for (const i of order) {
    const it = items[i];
    const w = it.w * f, h = it.h * f;
    ctx2.save();
    ctx2.translate((it.x + it.w / 2) * f, (it.y + it.h / 2) * f);
    if (it.rot) ctx2.rotate(it.rot * Math.PI / 180);
    const rr = Math.min(m.radius * f, w / 2, h / 2);
    if (rr > 0) {
      ctx2.beginPath();
      ctx2.roundRect(-w / 2, -h / 2, w, h, rr);
      ctx2.clip();
    }
    ctx2.drawImage(bms[i].img, -w / 2, -h / 2, w, h);
    ctx2.restore();
  }
  for (const b of bms) if ("close" in b.img) b.img.close();
  const blob = await new Promise((res) => canvas.toBlob(res, F.mime, 0.92));
  if (!blob || blob.type !== F.mime) throw new Error(`${F.label} isn't supported in this browser`);
  return { src: await toDataUrl(blob), mime: blob.type, size: blob.size, w: cw, h: ch };
}
function screenRect(el, v) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}
const seg = (on) => `flex-1 whitespace-nowrap rounded-lg px-1 py-1 text-[11px] font-medium ${on ? "bg-accent text-on-accent" : "text-fg hover:bg-hover"}`;
function MergeChrome({
  elements,
  selected,
  view,
  dragging,
  busy,
  onMerge,
  onPatch,
  onDownload
}) {
  const W = typeof window === "undefined" ? 1e3 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const byId = new Map(elements.map((e) => [e.id, e]));
  const selImgs = selected.map((id) => byId.get(id)).filter((e) => !!e && isMergeable(e));
  const outs = elements.filter((e) => e.type === "image" && !!e.merge && !e.hidden);
  const single = selected.length === 1 ? outs.find((o) => o.id === selected[0]) : void 0;
  const liveCount = (m) => m.from.filter((id) => byId.get(id)?.type === "image" && !byId.get(id)?.hidden).length;
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0 overflow-hidden", children: [
    selImgs.length >= 2 && !dragging && (() => {
      const ub = unionBounds(selImgs);
      const x = (ub.x + ub.w / 2) * view.zoom + view.x;
      const y = (ub.y + ub.h) * view.zoom + view.y + 16;
      return /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => onMerge(selImgs.map((e) => e.id)),
          title: "Combine the selected images into one",
          className: "pointer-events-auto absolute flex h-8 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-black/5 bg-accent px-3.5 text-[12.5px] font-semibold text-on-accent shadow-lg hover:brightness-105",
          style: { left: Math.min(Math.max(90, x), W - 90), top: Math.min(Math.max(70, y), H - 56) },
          children: [
            /* @__PURE__ */ jsx(Combine, { size: 14, strokeWidth: 2.5 }),
            " Merge images (",
            selImgs.length,
            ")"
          ]
        }
      );
    })(),
    outs.map((o) => {
      const r = screenRect(o, view);
      if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200 || !o.file) return null;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "absolute whitespace-nowrap rounded-xl border border-accent/50 bg-panel/95 px-2.5 py-1 text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg",
          style: { left: r.x - 40, top: r.y + r.h / 2, transform: "translate(-100%, calc(-100% - 10px))" },
          children: [
            mergeLabel(o.merge, liveCount(o.merge), o.file.pw, o.file.ph),
            busy.has(o.id) && /* @__PURE__ */ jsx(Loader2, { size: 11, className: "ml-1.5 inline animate-spin text-accent" })
          ]
        },
        o.id
      );
    }),
    single && !dragging && (() => {
      const el = single;
      const m = el.merge;
      const r = screenRect(el, view);
      const n = liveCount(m);
      const free = m.layout === "free";
      const pw = Math.min(Math.max(r.w, 280), 320, W - 16);
      const PH = 340;
      const below = r.y + r.h + 18 <= H - PH;
      const beside = !below && r.x + r.w + 70 + pw <= W - 80;
      const left = beside ? r.x + r.w + 70 : Math.max(8, Math.min(
        r.x,
        W - pw - 84
        /* clear the right tool rail */
      ));
      const top = below ? Math.max(8, r.y + r.h + 18) : beside ? Math.min(Math.max(70, r.y), H - PH) : H - PH;
      const set = (p) => onPatch(el.id, p);
      const bgKind = m.bg === "transparent" ? "transparent" : m.bg === "#ffffff" ? "white" : m.bg === "#000000" ? "black" : "custom";
      const alignNames = m.layout === "row" ? ["Top", "Middle", "Bottom"] : m.layout === "col" ? ["Left", "Center", "Right"] : ["Start", "Center", "End"];
      const row = "mt-2 flex items-center gap-2";
      return /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass", style: { left, top, width: pw }, children: [
        n ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("div", { className: "flex gap-1 rounded-xl bg-hover p-0.5", children: LAYOUTS.map((l) => /* @__PURE__ */ jsx(
            "button",
            {
              className: seg(m.layout === l.k),
              onClick: () => set({ layout: l.k, ...m.match !== "none" && l.k !== "free" ? { match: l.k === "col" ? "width" : "height" } : {} }),
              children: l.label
            },
            l.k
          )) }),
          m.layout === "grid" && /* @__PURE__ */ jsxs("label", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Columns" }),
            /* @__PURE__ */ jsx("input", { type: "range", min: 1, max: Math.max(2, n), step: 1, value: Math.min(m.cols, n), onChange: (e) => set({ cols: +e.target.value }), className: "min-w-0 flex-1 accent-accent" }),
            /* @__PURE__ */ jsx("span", { className: "w-8 text-right tabular-nums text-fg", children: Math.min(m.cols, n) })
          ] }),
          !free && /* @__PURE__ */ jsxs("label", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Gap" }),
            /* @__PURE__ */ jsx("input", { type: "range", min: 0, max: 200, step: 2, value: m.gap, onChange: (e) => set({ gap: +e.target.value }), className: "min-w-0 flex-1 accent-accent" }),
            /* @__PURE__ */ jsx("span", { className: "w-8 text-right tabular-nums text-fg", children: m.gap })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Corners" }),
            /* @__PURE__ */ jsx("input", { type: "range", min: 0, max: 200, step: 2, value: m.radius, onChange: (e) => set({ radius: +e.target.value }), className: "min-w-0 flex-1 accent-accent" }),
            /* @__PURE__ */ jsx("span", { className: "w-8 text-right tabular-nums text-fg", children: m.radius })
          ] }),
          !free && /* @__PURE__ */ jsxs("div", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Align" }),
            /* @__PURE__ */ jsx("div", { className: "flex flex-1 gap-1 rounded-xl bg-hover p-0.5", children: ["start", "center", "end"].map((a, i) => /* @__PURE__ */ jsx("button", { className: seg(m.align === a), onClick: () => set({ align: a }), children: alignNames[i] }, a)) })
          ] }),
          !free && /* @__PURE__ */ jsxs("div", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Match" }),
            /* @__PURE__ */ jsx("div", { className: "flex flex-1 gap-1 rounded-xl bg-hover p-0.5", children: ["none", "height", "width"].map((k) => /* @__PURE__ */ jsx("button", { className: seg(m.match === k), onClick: () => set({ match: k }), children: k === "none" ? "Off" : k === "height" ? "Height" : "Width" }, k)) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Background" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: bgKind,
                onChange: (e) => {
                  const v = e.target.value;
                  set({ bg: v === "transparent" ? "transparent" : v === "white" ? "#ffffff" : v === "black" ? "#000000" : "#ffe17c" });
                },
                className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "transparent", children: "Transparent" }),
                  /* @__PURE__ */ jsx("option", { value: "white", children: "White" }),
                  /* @__PURE__ */ jsx("option", { value: "black", children: "Black" }),
                  /* @__PURE__ */ jsx("option", { value: "custom", children: "Custom…" })
                ]
              }
            ),
            bgKind === "custom" && /* @__PURE__ */ jsx("input", { type: "color", value: m.bg, onChange: (e) => set({ bg: e.target.value }), "aria-label": "Background colour", className: "h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: row, children: [
            /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Format" }),
            /* @__PURE__ */ jsx("div", { className: "flex flex-1 gap-1 rounded-xl bg-hover p-0.5", children: ["png", "jpeg", "webp"].map((k) => /* @__PURE__ */ jsx("button", { className: seg(m.fmt === k), onClick: () => set({ fmt: k }), children: MERGE_FMT[k].label }, k)) })
          ] }),
          m.fmt === "jpeg" && m.bg === "transparent" && /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[10.5px]", children: "JPG has no transparency, so the background is white." }),
          free && /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[10.5px]", children: "Freestyle uses the cards' positions on the board — move them and the merge follows." }),
          /* @__PURE__ */ jsxs("div", { className: "mt-2 tabular-nums", children: [
            el.file?.pw,
            "×",
            el.file?.ph,
            " · ",
            fmtSize(el.file?.size ?? 0),
            busy.has(el.id) && /* @__PURE__ */ jsx(Loader2, { size: 12, className: "ml-1.5 inline animate-spin text-accent" })
          ] })
        ] }) : /* @__PURE__ */ jsx("p", { children: "All source images were deleted, so settings are locked." }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onDownload(el.id),
            className: "mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
            children: [
              /* @__PURE__ */ jsx(Download, { size: 14 }),
              " Download ",
              MERGE_FMT[m.fmt].label
            ]
          }
        )
      ] });
    })()
  ] });
}
const FRAME = { w: 1280, h: 720 };
function loadImg(src) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}
async function ogFrame(src) {
  const img = await loadImg(src);
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.w;
  canvas.height = FRAME.h;
  const ctx2 = canvas.getContext("2d");
  if (!ctx2) return null;
  const s = Math.max(FRAME.w / img.naturalWidth, FRAME.h / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx2.fillStyle = "#fff";
  ctx2.fillRect(0, 0, FRAME.w, FRAME.h);
  ctx2.drawImage(img, (FRAME.w - w) / 2, (FRAME.h - h) / 2, w, h);
  try {
    return canvas.toDataURL("image/jpeg", 0.88);
  } catch {
    return null;
  }
}
async function brandFrame(title, host, icon) {
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.w;
  canvas.height = FRAME.h;
  const ctx2 = canvas.getContext("2d");
  ctx2.fillStyle = "#f7f6f1";
  ctx2.fillRect(0, 0, FRAME.w, FRAME.h);
  ctx2.fillStyle = "rgba(21,25,21,0.1)";
  for (let y2 = 24; y2 < FRAME.h; y2 += 32) for (let x = 24; x < FRAME.w; x += 32) ctx2.fillRect(x - 1.5, y2 - 1.5, 3, 3);
  ctx2.fillStyle = "#3e5a3a";
  ctx2.fillRect(0, FRAME.h - 12, FRAME.w, 12);
  const pad = 96;
  let y = 150;
  const img = icon ? await loadImg(icon) : null;
  if (img) {
    ctx2.fillStyle = "#ffffff";
    ctx2.strokeStyle = "rgba(21,25,21,0.1)";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.roundRect(pad, y, 128, 128, 28);
    ctx2.fill();
    ctx2.stroke();
    ctx2.drawImage(img, pad + 20, y + 20, 88, 88);
  } else {
    ctx2.fillStyle = "#e8efe2";
    ctx2.beginPath();
    ctx2.roundRect(pad, y, 128, 128, 28);
    ctx2.fill();
    ctx2.fillStyle = "#3e5a3a";
    ctx2.font = `700 72px "Satoshi", system-ui, sans-serif`;
    ctx2.textAlign = "center";
    ctx2.textBaseline = "middle";
    ctx2.fillText((host[0] ?? "?").toUpperCase(), pad + 64, y + 68);
    ctx2.textAlign = "left";
  }
  ctx2.textBaseline = "alphabetic";
  y += 128 + 90;
  ctx2.fillStyle = "#151915";
  ctx2.font = `700 64px "Satoshi", system-ui, sans-serif`;
  const maxW = FRAME.w - pad * 2;
  const words = title.replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx2.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  if (lines.length > 3) {
    lines.length = 3;
    let l = lines[2];
    while (l && ctx2.measureText(`${l}…`).width > maxW) l = l.slice(0, -1);
    lines[2] = `${l.trimEnd()}…`;
  }
  lines.forEach((l, i) => ctx2.fillText(l, pad, y + i * 78, maxW));
  ctx2.fillStyle = "#3e5a3a";
  ctx2.font = `500 32px "Satoshi", system-ui, sans-serif`;
  ctx2.fillText(host, pad, FRAME.h - 70, maxW);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return icon ? brandFrame(title, host, null) : "";
  }
}
function changedIds(from, to) {
  const prev = new Set(from);
  const ids = to.filter((e) => !prev.has(e) && !e.hidden && !e.locked).map((e) => e.id);
  return ids.length ? ids : null;
}
const ERASER_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Ccircle cx='10' cy='10' r='8' fill='%23ffffff55' stroke='%23b42318' stroke-width='2'/%3E%3C/svg%3E") 10 10, crosshair`;
const THEME_BG = { dark: "#151915", light: "#f7f6f1" };
const loadDocNodes = () => import("./docnodes-Dyw9xCbW.js");
const DocChrome = lazy(loadDocNodes);
const CreatorChrome = lazy(() => import("./creator-vpy-MoId.js"));
const isDocFile = (f) => !f.type.startsWith("image/") && !!docKind(f);
async function readImage(file) {
  const raw = await new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  const img = new Image();
  img.src = raw;
  await img.decode();
  const w = img.naturalWidth || 300, h = img.naturalHeight || 200;
  let view;
  if (file.type !== "image/svg+xml" && file.type !== "image/gif" && (w > 4096 || h > 4096 || file.size > 8e6)) {
    const s = Math.min(1, 2048 / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * s));
    c.height = Math.max(1, Math.round(h * s));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    view = c.toDataURL(file.type === "image/png" ? "image/png" : "image/webp", 0.85);
  }
  return { src: raw, view, w, h, file: { name: file.name || "image", mime: file.type || dataUrlMime(raw), size: file.size, pw: w, ph: h } };
}
const HANDLES = {
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0]
};
const CURSORS = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize"
};
const SWATCHES = ["#151915", "#ffffff", "#3e5a3a", "#87a874", "#ffe17c", "#e9b949", "#8c4a33", "#3f5a73", "#b42318"];
const deg = (r) => r * 180 / Math.PI;
const snapAngle = (from, to, step) => {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const a = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step;
  return { x: from.x + Math.cos(a) * len, y: from.y + Math.sin(a) * len };
};
const isTyping = (t) => t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
function selectionFrame(sel) {
  if (!sel.length) return null;
  if (sel.length === 1) {
    const e = sel[0];
    if (e.type === "line") return null;
    return { x: e.x, y: e.y, w: e.w, h: e.h, rotation: e.rotation };
  }
  const b = unionBounds(sel);
  return { ...b, rotation: 0 };
}
function Editor() {
  const svgRef = useRef(null);
  const [elements, _setEls] = useState([]);
  const elRef = useRef([]);
  const setEls = useCallback((next) => {
    elRef.current = next;
    _setEls(next);
  }, []);
  const [selected, _setSel] = useState([]);
  const selRef = useRef([]);
  const setSel = useCallback((next) => {
    selRef.current = next;
    _setSel(next);
  }, []);
  const [view, _setView] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2, zoom: 1 });
  const viewRef = useRef(view);
  const setView = useCallback((v) => {
    viewRef.current = v;
    _setView(v);
  }, []);
  const [tool, _setTool] = useState("select");
  const toolRef = useRef("select");
  const setTool = useCallback((t) => {
    toolRef.current = t;
    _setTool(t);
  }, []);
  const [shapeKind, setShapeKind] = useState("rect");
  const shapeKindRef = useRef(shapeKind);
  shapeKindRef.current = shapeKind;
  const [style, setStyle] = useState({
    stroke: "#151915",
    fill: "none",
    strokeWidth: 3,
    radius: 8,
    fontFamily: "Satoshi",
    fontWeight: 400,
    arrowStart: false,
    arrowEnd: true
  });
  const styleRef = useRef(style);
  styleRef.current = style;
  const [penVariant, setPenVariant] = useState("pen");
  const penVariantRef = useRef(penVariant);
  penVariantRef.current = penVariant;
  const [theme, setTheme] = useState(() => localStorage.getItem("dotboard-theme-v2") === "dark" ? "dark" : "light");
  useEffect(() => {
    localStorage.setItem("dotboard-theme-v2", theme);
    setStyle(
      (s) => theme === "light" && s.stroke === "#f7f6f1" ? { ...s, stroke: "#151915" } : theme === "dark" && s.stroke === "#151915" ? { ...s, stroke: "#f7f6f1" } : s
    );
  }, [theme]);
  const [iconOpen, setIconOpen] = useState(false);
  const [xOpen, setXOpen] = useState(false);
  const [xBusy, setXBusy] = useState(false);
  const [webOpen, setWebOpen] = useState(false);
  const [webBusy, setWebBusy] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [pipesOpen, setPipesOpen] = useState(false);
  const [saveAsk, setSaveAsk] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [convBusy, setConvBusy] = useState(() => /* @__PURE__ */ new Set());
  const [compareId, setCompareId] = useState(null);
  const modalOpen = projectsOpen || exportOpen || !!compareId;
  const fileRef = useRef(null);
  const dragDepth = useRef(0);
  const [fileOver, setFileOver] = useState(false);
  const erasing = useRef(null);
  const [toast, setToast] = useState(null);
  const showError = (text) => setToast({ text, error: true });
  const showProgress = (text, done) => {
    const t = { text, error: false, sticky: true };
    setToast(t);
    done.finally(() => setToast((cur2) => cur2 === t ? null : cur2));
  };
  useEffect(() => {
    if (!toast || toast.error || toast.sticky) return;
    const t = setTimeout(() => setToast(null), Math.max(3e3, toast.text.length * 70));
    return () => clearTimeout(t);
  }, [toast]);
  const [marquee, setMarquee] = useState(null);
  const [editingId, _setEditing] = useState(null);
  const editingRef = useRef(null);
  const editBefore = useRef(null);
  const setEditing = (id) => {
    editingRef.current = id;
    _setEditing(id);
  };
  const [spaceDown, setSpaceDown] = useState(false);
  const spaceRef = useRef(false);
  const dragRef = useRef(null);
  const [dragKind, setDragKind] = useState(null);
  const clipboard = useRef([]);
  const [hasClip, setHasClip] = useState(false);
  const middleAt = useRef(0);
  const touches = useRef(/* @__PURE__ */ new Map());
  const past = useRef([]);
  const future = useRef([]);
  const lastCommit = useRef(null);
  const [, setHistTick] = useState(0);
  const commit = useCallback((before, key) => {
    const now = Date.now();
    const lc = lastCommit.current;
    if (!(key && lc && lc.key === key && now - lc.t < 800)) {
      past.current.push(before);
      if (past.current.length > 200) past.current.shift();
    }
    lastCommit.current = key ? { key, t: now } : null;
    future.current = [];
    setHistTick((n) => n + 1);
  }, []);
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(elRef.current);
    const cur2 = elRef.current;
    setEls(prev);
    setSel(changedIds(cur2, prev) ?? selRef.current.filter((id) => prev.some((e) => e.id === id)));
    lastCommit.current = null;
    setHistTick((n) => n + 1);
  }, [setEls, setSel]);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(elRef.current);
    const cur2 = elRef.current;
    setEls(next);
    setSel(changedIds(cur2, next) ?? selRef.current.filter((id) => next.some((e) => e.id === id)));
    lastCommit.current = null;
    setHistTick((n) => n + 1);
  }, [setEls, setSel]);
  const projectId = useRef(null);
  const [projectName, setProjectName] = useState("Untitled board");
  const [saveState, setSaveState] = useState("loading");
  const loadProject = useCallback(
    (p) => {
      projectId.current = p?.id ?? uid();
      setProjectName(p?.name ?? "Untitled board");
      setEls((p?.elements ?? []).map((e) => {
        if (!e.groupId) return e;
        const { groupId: _g, ...rest } = e;
        return rest;
      }));
      setView(p?.view ?? { x: window.innerWidth / 2, y: window.innerHeight / 2, zoom: 1 });
      setSel([]);
      past.current = [];
      future.current = [];
      lastCommit.current = null;
      setHistTick((n) => n + 1);
    },
    [setEls, setView, setSel]
  );
  const flushSave = async () => {
    if (!projectId.current) return;
    await db().projects.put({
      id: projectId.current,
      name: projectName,
      elements: elRef.current,
      view: viewRef.current,
      updatedAt: Date.now()
    });
  };
  const switchProject = async (p) => {
    if (editingRef.current) finishEditing();
    await flushSave().catch(() => {
    });
    loadProject(p);
    setProjectsOpen(false);
  };
  useEffect(() => {
    let alive = true;
    db().projects.orderBy("updatedAt").last().then((p) => {
      if (!alive) return;
      loadProject(p ?? null);
      setSaveState("saved");
    }).catch(() => {
      projectId.current = uid();
      setSaveState("error");
    });
    return () => {
      alive = false;
    };
  }, [setEls, setView]);
  useEffect(() => {
    if (saveState === "loading" || !projectId.current) return;
    setSaveState((s) => s === "error" ? s : "saving");
    const t = setTimeout(() => {
      db().projects.put({ id: projectId.current, name: projectName, elements, view, updatedAt: Date.now() }).then(() => setSaveState("saved")).catch(() => setSaveState("error"));
    }, 400);
    return () => clearTimeout(t);
  }, [elements, view, projectName]);
  useEffect(() => {
    for (const e of elements) if (e.type === "text") ensureFont(e.fontFamily, e.fontWeight ?? 400);
  }, [elements]);
  useEffect(() => {
    const remeasure = () => {
      const els = elRef.current;
      if (!els.some((e) => e.type === "text")) return;
      setEls(
        els.map((e) => {
          if (e.type !== "text") return e;
          const m = measureText(e.text, e.fontSize, e.fontFamily, e.fontWeight);
          return m.w === e.w && m.h === e.h ? e : { ...e, w: m.w, h: m.h };
        })
      );
    };
    document.fonts?.addEventListener("loadingdone", remeasure);
    document.fonts?.ready.then(remeasure);
    return () => document.fonts?.removeEventListener("loadingdone", remeasure);
  }, [setEls, saveState === "loading"]);
  const toWorld = (cx, cy) => {
    const r = svgRef.current.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (cx - r.left - v.x) / v.zoom, y: (cy - r.top - v.y) / v.zoom };
  };
  const zoomAt = useCallback(
    (factor, sx, sy) => {
      const v = viewRef.current;
      const px = sx ?? window.innerWidth / 2;
      const py = sy ?? window.innerHeight / 2;
      const z2 = Math.min(20, Math.max(0.05, v.zoom * factor));
      const wx = (px - v.x) / v.zoom;
      const wy = (py - v.y) / v.zoom;
      setView({ zoom: z2, x: px - wx * z2, y: py - wy * z2 });
    },
    [setView]
  );
  const fitView = useCallback(() => {
    const b = unionBounds(elRef.current);
    const W = window.innerWidth, H = window.innerHeight;
    if (!b) return setView({ x: W / 2, y: H / 2, zoom: 1 });
    const pad = 100;
    const z2 = Math.min(4, Math.max(0.05, Math.min((W - pad * 2) / Math.max(b.w, 1), (H - pad * 2) / Math.max(b.h, 1))));
    setView({ zoom: z2, x: W / 2 - (b.x + b.w / 2) * z2, y: H / 2 - (b.y + b.h / 2) * z2 });
  }, [setView]);
  useEffect(() => {
    const svg = svgRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 25e-4) * (e.ctrlKey && !e.metaKey ? 2 : 1)), e.clientX, e.clientY);
      } else {
        const v = viewRef.current;
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
        const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
        setView({ ...v, x: v.x - dx, y: v.y - dy });
      }
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [zoomAt, setView]);
  const patchEls = (before, changed) => {
    const m = new Map(changed.map((e) => [e.id, e]));
    return before.map((e) => m.get(e.id) ?? e);
  };
  const deleteSelected = () => {
    const ids = new Set(selRef.current);
    if (!ids.size) return;
    const before = elRef.current;
    setEls(before.filter((e) => !ids.has(e.id)));
    setSel([]);
    commit(before);
  };
  const cloneEls = (src, offset) => {
    return src.map((e) => {
      const { groupId: _g, ...rest } = { ...moveEl(e, offset, offset), id: uid() };
      return rest;
    });
  };
  const duplicate = () => {
    const sel = elRef.current.filter((e) => selRef.current.includes(e.id));
    if (!sel.length) return;
    const clones = cloneEls(sel, 16);
    const before = elRef.current;
    setEls([...before, ...clones]);
    setSel(clones.map((c) => c.id));
    commit(before);
  };
  const copySel = () => {
    const sel = elRef.current.filter((x) => selRef.current.includes(x.id));
    if (!sel.length) return;
    clipboard.current = sel;
    setHasClip(true);
    navigator.clipboard?.writeText("").catch(() => {
    });
  };
  const paste = () => {
    if (!clipboard.current.length) return;
    const clones = cloneEls(clipboard.current, 16);
    clipboard.current = clones;
    const before = elRef.current;
    setEls([...before, ...clones]);
    setSel(clones.map((c) => c.id));
    commit(before);
  };
  const viewCenter = () => {
    const v = viewRef.current;
    return { x: (window.innerWidth / 2 - v.x) / v.zoom, y: (window.innerHeight / 2 - v.y) / v.zoom };
  };
  const clearOfContent = (added) => {
    const z2 = viewRef.current.zoom;
    const pad = 60 / z2;
    const others = elRef.current.filter((e) => !e.hidden);
    let moved = false;
    for (let i = 0; i < 200; i++) {
      const gb = unionBounds(added);
      const hits = others.filter((o) => intersects(bounds(o), { x: gb.x - pad, y: gb.y - pad, w: gb.w + 2 * pad, h: gb.h + 2 * pad }));
      if (!hits.length) break;
      const hb = unionBounds(hits);
      const dx = hb.x + hb.w + 110 / z2 - gb.x;
      for (const e of added) e.x += dx;
      moved = true;
    }
    return moved;
  };
  const showNew = (added) => {
    const narrow = window.innerWidth < 640;
    const gb = unionBounds(added);
    const v = viewRef.current;
    const W = window.innerWidth, H = window.innerHeight;
    const fitW = narrow ? W - 160 : W - 300, fitH = H - 260;
    const sx = gb.x * v.zoom + v.x, sy = gb.y * v.zoom + v.y;
    const off2 = sx < 0 || sy < 60 || sx + gb.w * v.zoom > W - 90 || sy + gb.h * v.zoom > H - 60;
    if (off2 || gb.w * v.zoom > fitW || gb.h * v.zoom > fitH) {
      const zz = Math.max(0.05, Math.min(v.zoom, fitW / gb.w, fitH / gb.h));
      const cx = narrow ? (W - 140) / 2 + 8 : W / 2;
      setView({ zoom: zz, x: cx - (gb.x + gb.w / 2) * zz, y: H / 2 + 20 - (gb.y + gb.h / 2) * zz });
    }
  };
  const addImages = async (files, at) => {
    const z2 = viewRef.current.zoom;
    const narrow = window.innerWidth < 640;
    const usable = narrow ? window.innerWidth - 140 : window.innerWidth;
    let c = at ?? viewCenter();
    if (!at && narrow) {
      const v = viewRef.current;
      c = { x: ((window.innerWidth - 140) / 2 + 8 - v.x) / v.zoom, y: c.y };
    }
    const added = [];
    const nImg = files.filter((f) => f.type.startsWith("image/")).length;
    const nCols = narrow ? 2 : Math.min(nImg, 4);
    const box = nImg > 1 ? Math.max(120, Math.min(320, ((narrow ? window.innerWidth - 160 : window.innerWidth - 300) - 96 * (nCols - 1)) / nCols)) : Math.min(480, usable * (narrow ? 0.85 : 0.55));
    for (const f of files) {
      try {
        const img = await readImage(f);
        const s = Math.min(1, box / z2 / Math.max(img.w, img.h));
        const w = img.w * s, h = img.h * s;
        added.push({ id: uid(), type: "image", src: img.src, ...img.view ? { view: img.view, viewOf: img.src.length } : {}, file: img.file, x: c.x - w / 2, y: c.y - h / 2, w, h, rotation: 0, name: f.name.replace(/\.[^.]+$/, "") || void 0 });
      } catch {
        showError(`Couldn't read ${f.name}`);
      }
    }
    if (!added.length) return added;
    if (added.length > 1) {
      const cols = nCols;
      const gx = 96 / z2, gy = 70 / z2;
      const rows = [];
      for (let i = 0; i < added.length; i += cols) rows.push(added.slice(i, i + cols));
      const rowW = rows.map((r) => r.reduce((a, e) => a + e.w, 0) + gx * (r.length - 1));
      const rowH = rows.map((r) => Math.max(...r.map((e) => e.h)));
      const totalW = Math.max(...rowW), totalH = rowH.reduce((a, b) => a + b, 0) + gy * (rows.length - 1);
      let y = c.y - totalH / 2;
      rows.forEach((r, ri) => {
        let x = c.x - totalW / 2;
        for (const e of r) {
          e.x = x;
          e.y = y + (rowH[ri] - e.h) / 2;
          x += e.w + gx;
        }
        y += rowH[ri] + gy;
      });
    }
    const moved = added.length > 1 || !at ? clearOfContent(added) : false;
    if (added.length > 1 || moved) showNew(added);
    const before = elRef.current;
    setEls([...before, ...added]);
    setSel(added.map((a) => a.id));
    setTool("select");
    commit(before);
    return added;
  };
  const addIcon = (ic) => {
    const c = viewCenter();
    const size = 96 / viewRef.current.zoom;
    const el = { id: uid(), type: "icon", ...ic, color: styleRef.current.stroke, x: c.x - size / 2, y: c.y - size / 2, w: size, h: size, rotation: 0 };
    if (clearOfContent([el])) showNew([el]);
    const before = elRef.current;
    setEls([...before, el]);
    setSel([el.id]);
    commit(before);
  };
  const captureX = async (input) => {
    if (xBusy) return false;
    setXBusy(true);
    try {
      const res = await fetchX({ data: { input } });
      if ("error" in res) {
        showError(res.error);
        return false;
      }
      const layout = await layoutCard(res);
      const c = viewCenter();
      const z2 = viewRef.current.zoom;
      const w = layout.cw / z2, h = layout.ch / z2;
      const existing = unionBounds(elRef.current.filter((e) => !e.hidden));
      const x = existing ? existing.x + existing.w + 120 / z2 : c.x - w / 2;
      const y = existing ? existing.y : c.y - h / 2;
      const el = { id: uid(), type: "xcard", data: res, layout, x, y, w, h, rotation: 0 };
      if (existing) {
        const W = window.innerWidth, H = window.innerHeight;
        setView({ zoom: z2, x: W / 2 - (x + w / 2) * z2, y: Math.max(100, H / 2 - h * z2 / 2) - y * z2 });
      }
      const before = elRef.current;
      setEls([...before, el]);
      setSel([el.id]);
      setTool("select");
      commit(before);
      return true;
    } catch {
      showError("Couldn't capture that — try again");
      return false;
    } finally {
      setXBusy(false);
    }
  };
  const captureYouTube = async (id) => {
    try {
      const file = await fetchYouTubeThumb(id);
      const added = await addImages([file]);
      if (added.length) {
        showNew(added);
        return true;
      }
      return false;
    } catch {
      showError("Couldn't get that video's thumbnail. Check the link and your connection, then try again.");
      return false;
    }
  };
  const captureWeb = async (input) => {
    const ytId = parseYouTubeId(input, false);
    if (ytId) return captureYouTube(ytId);
    if (webBusy) return false;
    setWebBusy(true);
    try {
      let res;
      try {
        res = await Promise.race([
          captureWebsite({ data: { url: input } }),
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3e4))
        ]);
      } catch {
        showError("That site took too long to capture (it's very heavy or slow). Try again, or try a lighter page.");
        return false;
      }
      if ("error" in res) {
        showError(res.error);
        return false;
      }
      await document.fonts?.load(`700 24px "Satoshi"`).catch(() => {
      });
      const base = { rotation: 0 };
      const GAP = 40;
      const FRAME_W = 640;
      const FRAME_H = FRAME_W * FRAME.h / FRAME.w;
      const c = viewCenter();
      const ogSrc = res.og ? await ogFrame(res.og.src) : null;
      const frameSrc = ogSrc ?? await brandFrame(res.title, res.host, res.icons[0]?.src ?? null);
      const meta = layoutMeta(res.title, res.description);
      const colW = Math.max(meta.cw, ICONS_SIZE.cw);
      const colH = meta.ch + GAP + ICONS_SIZE.ch;
      const totalW = FRAME_W + GAP + colW + GAP + HTML_SIZE.cw;
      const existing = unionBounds(elRef.current.filter((e) => !e.hidden));
      const x0 = existing ? existing.x + existing.w + 120 : c.x - totalW / 2;
      const y0 = existing ? existing.y : c.y - Math.max(FRAME_H, colH, HTML_SIZE.ch) / 2;
      const added = [];
      let x = x0;
      if (frameSrc) {
        added.push({ ...base, id: uid(), type: "image", src: frameSrc, x, y: y0, w: FRAME_W, h: FRAME_H, name: `${ogSrc ? "OG image" : "Site card"} · ${res.host}` });
        x += FRAME_W + GAP;
      }
      let y = y0;
      added.push({
        ...base,
        id: uid(),
        type: "webmeta",
        url: res.url,
        host: res.host,
        favicon: res.icons[0]?.src ?? null,
        titleLines: meta.titleLines,
        descLines: meta.descLines,
        cw: meta.cw,
        ch: meta.ch,
        x,
        y,
        w: meta.cw,
        h: meta.ch
      });
      y += meta.ch + GAP;
      added.push({ ...base, id: uid(), type: "webicons", host: res.host, icons: res.icons, ...ICONS_SIZE, x, y, w: ICONS_SIZE.cw, h: ICONS_SIZE.ch });
      x += colW + GAP;
      added.push({ ...base, id: uid(), type: "webhtml", url: res.url, host: res.host, html: res.html, ...HTML_SIZE, x, y: y0, w: HTML_SIZE.cw, h: HTML_SIZE.ch });
      const before = elRef.current;
      setEls([...before, ...added]);
      setSel([added[0].id]);
      setTool("select");
      commit(before);
      const b = unionBounds(added);
      const W = window.innerWidth, H = window.innerHeight;
      const z2 = Math.min(1, Math.max(0.05, Math.min((W - 200) / b.w, (H - 200) / b.h)));
      setView({ zoom: z2, x: W / 2 - (b.x + b.w / 2) * z2, y: H / 2 - (b.y + b.h / 2) * z2 });
      return true;
    } catch {
      showError("Couldn't place that capture on the board — try again");
      return false;
    } finally {
      setWebBusy(false);
    }
  };
  const findImg = (id) => elRef.current.find((e) => e.id === id && e.type === "image");
  const setBusy = (id, on) => setConvBusy((s) => {
    const n = new Set(s);
    if (on) n.add(id);
    else n.delete(id);
    return n;
  });
  const convertFrom = async (srcId, fmt, quality, opts) => {
    const src = findImg(srcId);
    if (!src) return;
    const F = FORMATS[fmt];
    const q = F.lossy && quality != null ? quality : F.q;
    setBusy(srcId, true);
    try {
      const conv = { from: srcId, fmt, quality: q, maxW: null, targetKB: opts?.targetKB ?? null, minKB: opts?.minKB ?? null, maxKB: opts?.maxKB ?? null, exact: opts?.exact ?? null };
      const out = await convertImage(src.src, convReq(conv));
      if (out.mime !== F.mime) throw new Error("unsupported");
      if (conv.targetKB || conv.minKB) conv.got = { q: out.quality ?? q, reached: !!out.reached };
      const cur2 = findImg(srcId) ?? src;
      const base = (cur2.file?.name ?? cur2.name ?? "image").replace(/\.[^.]+$/, "");
      const name = `${base}${conv.minKB ? `-min${conv.minKB}kb` : conv.targetKB ? `-${conv.targetKB}kb` : ""}.${F.ext}`;
      placeOutput(cur2, out.w, out.h, (box) => ({
        id: uid(),
        type: "image",
        src: out.src,
        ...box,
        rotation: 0,
        name,
        file: { name, mime: out.mime, size: out.size, pw: out.w, ph: out.h },
        conv
      }));
    } catch {
      showError(`Couldn't convert to ${F.label} in this browser`);
    } finally {
      setBusy(srcId, false);
    }
  };
  const placeOutput = (cur2, pw, ph, make) => {
    const k = cur2.w / (cur2.file?.pw || pw);
    const w = pw * k, h = ph * k;
    const el = make({ ...outputSpot(cur2, w, h), w, h });
    addOutputs(cur2, [el]);
    return el;
  };
  const outputSpot = (cur2, w, h) => {
    const cb = bounds(cur2);
    const z2 = viewRef.current.zoom;
    const narrow = window.innerWidth < 640;
    const x = narrow ? cb.x : cb.x + cb.w + Math.max(320 / z2, cb.w * 0.5);
    const padTop = 40 / z2, padBottom = 150 / z2;
    let y = narrow ? cb.y + cb.h + 110 / z2 : cb.y;
    const others = elRef.current.filter((e) => !e.hidden && e.id !== cur2.id);
    for (let i = 0; i < 100; i++) {
      const hit = others.find((o) => intersects(bounds(o), { x, y: y - padTop, w, h: h + padTop + padBottom }));
      if (!hit) break;
      const hb = bounds(hit);
      y = hb.y + hb.h + padBottom + 140 / z2;
    }
    return { x, y };
  };
  const addOutputs = (cur2, outs) => {
    const before = elRef.current;
    setEls([...before, ...outs]);
    setSel([outs[0].id]);
    setTool("select");
    commit(before);
    const b = unionBounds([cur2, ...outs]);
    const ob = unionBounds(outs);
    const v = viewRef.current;
    const W = window.innerWidth, H = window.innerHeight;
    const narrow = W < 640;
    const sx = ob.x * v.zoom + v.x, sy = ob.y * v.zoom + v.y;
    const railW = narrow ? 90 : 70;
    if (sx < 0 || sy < 60 || sx + ob.w * v.zoom + 40 > W - railW || sy + ob.h * v.zoom + 150 > H) {
      const usableW = W - railW - 60;
      const zz = Math.min(v.zoom, Math.max(0.05, Math.min(usableW / b.w, (H - 330) / b.h)));
      setView({ zoom: zz, x: 10 + usableW / 2 - (b.x + b.w / 2) * zz, y: 130 + (H - 330) / 2 - (b.y + b.h / 2) * zz });
    }
  };
  const docApi = {
    els: () => elRef.current,
    view: () => viewRef.current,
    add: (added, select) => {
      const before = elRef.current;
      setEls([...before, ...added]);
      setSel(select);
      setTool("select");
      commit(before);
      const b = unionBounds(added);
      const v = viewRef.current;
      const W = window.innerWidth, H = window.innerHeight;
      if (b && (b.x * v.zoom + v.x < 0 || b.y * v.zoom + v.y < 60 || (b.x + b.w) * v.zoom + v.x > W - 80 || (b.y + b.h) * v.zoom + v.y > H - 60)) {
        const z2 = Math.min(v.zoom, Math.max(0.05, Math.min((W - 160) / b.w, (H - 260) / b.h)));
        setView({ zoom: z2, x: W / 2 - (b.x + b.w / 2) * z2, y: Math.max(100, H / 2 - b.h * z2 / 2) - b.y * z2 });
      }
    },
    patch: (id, patch) => setEls(elRef.current.map((e) => e.id === id && e.type === "doc" ? { ...e, ...patch } : e)),
    update: (id, patch) => {
      const before = elRef.current;
      setEls(before.map((e) => e.id === id && e.type === "doc" ? { ...e, ...patch } : e));
      commit(before);
    },
    remove: (ids) => {
      const before = elRef.current;
      setEls(before.filter((e) => !ids.includes(e.id)));
      setSel([]);
      commit(before);
    },
    spot: outputSpot,
    addOutputs,
    showError,
    showProgress
  };
  const creatorApi = {
    els: () => elRef.current,
    view: () => viewRef.current,
    set: (next) => setEls(next),
    update: (next, key) => {
      const before = elRef.current;
      setEls(next);
      commit(before, key);
    },
    select: (ids) => setSel(ids),
    spot: outputSpot,
    addOutputs,
    download: (id) => void downloadImg(id),
    showError,
    showInfo: (text) => setToast({ text, error: false })
  };
  const addQr = () => {
    const v = viewRef.current;
    const at = { x: (window.innerWidth / 2 - v.x) / v.zoom, y: (window.innerHeight / 2 - v.y) / v.zoom };
    import("./creator-vpy-MoId.js").then((m) => m.makeQrCard(at, v.zoom)).then((el) => {
      if (clearOfContent([el])) showNew([el]);
      const before = elRef.current;
      setEls([...before, el]);
      setSel([el.id]);
      setTool("select");
      commit(before);
    }).catch(() => showError("Couldn't load QR Studio — check your connection and try again"));
  };
  const addDocs = (files, at) => {
    loadDocNodes().then((m) => m.addDocFiles(docApi, files, at)).catch(() => showError("Couldn't load the document converter — check your connection and try again"));
  };
  const handoffDone = useRef(false);
  useEffect(() => {
    if (saveState === "loading" || handoffDone.current) return;
    handoffDone.current = true;
    takeHandoff().then(async (h) => {
      if (!h) return;
      const f = h.file;
      const files = h.files?.length ? h.files : [f];
      if (h.tool === "images-pdf") {
        const imgs = await addImages(files.filter((x) => x.type.startsWith("image/")));
        if (!imgs.length) return;
        const m = await loadDocNodes();
        await m.imagesToPdf(docApi, imgs[0].id, imgs.map((i) => i.id), true);
        return;
      }
      if (h.tool === "ocr" || h.tool === "ocr-docx") {
        const want = h.tool === "ocr-docx" ? "docx" : "both";
        const m = await loadDocNodes();
        const langs = h.langs?.length ? h.langs : m.savedOcrLangs();
        if (f.type.startsWith("image/")) {
          const [img2] = await addImages([f]);
          if (!img2) return;
          setDocForce(true);
          await m.ocrDoc(docApi, img2.id, langs, want);
        } else {
          const { added, ready } = await m.addDocFiles(docApi, [f]);
          await ready;
          if (added[0]) await m.ocrDoc(docApi, added[0].id, langs, want);
        }
        return;
      }
      if (h.tool === "merge" || h.tool === "split" || h.tool === "pages" || h.tool === "to-epub" || h.tool === "to-pdf" || h.tool === "to-zip" || h.tool === "size" || h.tool === "hand" || h.tool === "audio" || h.tool === "rotate" || h.tool === "flatten" || h.tool === "watermark" || h.tool === "headfoot") {
        const m = await loadDocNodes();
        const { added, ready } = await m.addDocFiles(docApi, files);
        await ready;
        if (!added.length) return;
        const id = added[0].id;
        if (h.tool === "merge") {
          if (added.length > 1) await m.mergePdfs(docApi, added.map((a) => a.id));
        } else if (h.tool === "split") await m.splitPdf(docApi, id, "every", "");
        else if (h.tool === "pages") await m.expandPages(docApi, id);
        else if (h.tool === "to-zip") await m.pdfToZip(docApi, id, m.ZIP_DEFAULT);
        else if (h.tool === "size") m.requestAnalyze(id);
        else if (h.tool === "hand") await m.handwriteDoc(docApi, id);
        else if (h.tool === "audio") m.requestAudio(id);
        else if (h.tool === "rotate") m.requestRotate(id);
        else if (h.tool === "flatten") m.requestFlatten(id);
        else if (h.tool === "watermark") m.requestWatermark(id);
        else if (h.tool === "headfoot") m.requestHeadFoot(id);
        else await m.convertDoc(docApi, id, h.tool === "to-epub" ? "epub" : "pdf");
        return;
      }
      if (!f.type.startsWith("image/")) {
        const isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
        if (isPdf && h.tool === "compress" && (h.targetKB || h.quality)) {
          const m = await loadDocNodes();
          const { added, ready } = await m.addDocFiles(docApi, [f]);
          await ready;
          if (added[0]) await m.compressPdf(docApi, added[0].id, h.quality ?? 0.7, h.targetKB ? h.targetKB * 1e3 : void 0);
        } else if (isDocFile(f)) addDocs([f]);
        else showError(`Dotboard can't open ${f.name} yet`);
        return;
      }
      const [img] = await addImages([f]);
      if (!img) return;
      if (h.tool === "upscale") enhanceFrom(img.id, h.scale === 4 ? "up4" : "up2");
      else if (h.tool === "meta" || h.tool === "erase") setAutoFx({ id: img.id, tool: h.tool });
      else if ((h.tool === "compress" || h.tool === "convert") && h.fmt) await convertFrom(img.id, h.fmt, h.quality, { targetKB: h.targetKB, minKB: h.minKB, maxKB: h.maxKB, exact: h.exact });
    }).catch(() => {
    });
  }, [saveState]);
  const [autoFx, setAutoFx] = useState(null);
  const [docForce, setDocForce] = useState(false);
  const ocrImage = (id) => {
    setDocForce(true);
    loadDocNodes().then((m) => m.requestOcr(id)).catch(() => showError("Couldn't load OCR — check your connection and try again"));
  };
  const imagesToPdf = (id) => {
    loadDocNodes().then((m) => m.imagesToPdf(docApi, id, selRef.current)).catch(() => showError("Couldn't load the document converter — check your connection and try again"));
  };
  const [enhProg, setEnhProg] = useState(() => /* @__PURE__ */ new Map());
  const setProg = (id, p) => setEnhProg((m) => {
    const n = new Map(m);
    if (p) n.set(id, p);
    else n.delete(id);
    return n;
  });
  const runEnhance = async (id) => {
    const el = findImg(id);
    const src = el?.enh && findImg(el.enh.from);
    if (!el?.enh || !src) return;
    const kind = el.enh.kind;
    setProg(id, { text: "Preparing…", pct: 0 });
    try {
      const out = await enhanceImage(src.src, kind, (p) => setProg(id, p));
      console.info(`[enhance] ${kind} ${el.enh.sw}×${el.enh.sh} → ${out.w}×${out.h} in ${out.ms} ms (${out.ep ?? "classical"})`);
      const before = elRef.current;
      if (!before.some((e) => e.id === id)) return;
      setEls(
        before.map((e) => {
          if (e.id !== id || e.type !== "image" || !e.enh) return e;
          const k = e.w / (e.file?.pw || out.w);
          return { ...e, src: out.src, w: out.w * k, h: out.h * k, file: { ...e.file, mime: out.mime, size: out.size, pw: out.w, ph: out.h }, enh: { ...e.enh, done: true } };
        })
      );
      commit(before);
    } catch (err) {
      showError(`${ENH[kind].label} failed: ${err?.message ?? "unknown error"}`);
    } finally {
      setProg(id, null);
    }
  };
  const enhanceFrom = (srcId, kind) => {
    const cur2 = findImg(srcId);
    if (!cur2) return;
    const sw = cur2.file?.pw ?? Math.round(cur2.w), sh = cur2.file?.ph ?? Math.round(cur2.h);
    const limit = enhanceLimit(kind);
    if (sw * sh > limit) {
      const maxSide = Math.floor(Math.sqrt(limit * (sw / sh)));
      showError(`Too big for ${ENH[kind].label} on this device (max about ${maxSide}px wide). Convert it with a smaller max width first.`);
      return;
    }
    const s = ENH[kind].scale;
    const base = (cur2.file?.name ?? cur2.name ?? "image").replace(/\.[^.]+$/, "");
    const name = `${base}-${ENH[kind].suffix}.png`;
    const el = placeOutput(cur2, sw * s, sh * s, (box) => ({
      id: uid(),
      type: "image",
      src: cur2.src,
      ...box,
      rotation: 0,
      name,
      file: { name, mime: "image/png", size: 0, pw: sw * s, ph: sh * s },
      enh: { from: srcId, kind, sw, sh, done: false }
    }));
    runEnhance(el.id);
  };
  const encSeq = useRef(/* @__PURE__ */ new Map());
  const encTimers = useRef(/* @__PURE__ */ new Map());
  const runEncode = async (id) => {
    const token = (encSeq.current.get(id) ?? 0) + 1;
    encSeq.current.set(id, token);
    const el = findImg(id);
    const src = el?.conv && findImg(el.conv.from);
    if (!el?.conv || !src) return;
    const F = FORMATS[el.conv.fmt];
    setBusy(id, true);
    try {
      const out = await convertImage(src.src, convReq(el.conv));
      if (encSeq.current.get(id) !== token) return;
      setEls(
        elRef.current.map((e) => {
          if (e.id !== id || e.type !== "image" || !e.conv) return e;
          const k = e.w / (e.file?.pw || out.w);
          const conv = { ...e.conv, got: e.conv.targetKB || e.conv.minKB ? { q: out.quality ?? e.conv.quality, reached: !!out.reached } : null };
          return { ...e, src: out.src, w: out.w * k, h: out.h * k, conv, file: { ...e.file, mime: out.mime, size: out.size, pw: out.w, ph: out.h } };
        })
      );
    } catch {
      showError(`Couldn't re-encode ${F.label}`);
    } finally {
      if (encSeq.current.get(id) === token) setBusy(id, false);
    }
  };
  const updateConv = (id, patch) => {
    const before = elRef.current;
    const el = findImg(id);
    if (!el?.conv) return;
    setEls(before.map((e) => e.id === id && e.type === "image" ? { ...e, conv: { ...e.conv, ...patch } } : e));
    commit(before, `conv-${id}`);
    clearTimeout(encTimers.current.get(id));
    encTimers.current.set(id, setTimeout(() => runEncode(id), 180));
  };
  const downloadImg = async (id) => {
    const el = findImg(id);
    if (!el) return;
    const url = URL.createObjectURL(await (await fetch(el.src)).blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = el.file?.name ?? "image";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
  };
  const mergeSigs = useRef(/* @__PURE__ */ new Map());
  const mergeTimers = useRef(/* @__PURE__ */ new Map());
  const mergeInputs = (m) => m.from.map((id) => findImg(id)).filter((e) => !!e && !e.hidden);
  const mergeName = (m, n) => `merged-${n}-images.${MERGE_FMT[m.fmt].ext}`;
  const mergeFrom = async (ids) => {
    const imgs = readingOrder(ids.map(findImg).filter((e) => !!e));
    if (imgs.length < 2) return;
    const m = defaultMerge(imgs.map((e) => e.id));
    try {
      const out = await renderMerge(imgs, m, elRef.current.map((e) => e.id));
      const ub = unionBounds(imgs);
      const k = imgs[0].w / (imgs[0].file?.pw || out.w);
      const w = out.w * k, h = out.h * k;
      const anchor = { id: "__merge", type: "image", src: "", ...ub, rotation: 0 };
      const name = mergeName(m, imgs.length);
      const el = {
        id: uid(),
        type: "image",
        src: out.src,
        ...outputSpot(anchor, w, h),
        w,
        h,
        rotation: 0,
        name,
        file: { name, mime: out.mime, size: out.size, pw: out.w, ph: out.h },
        merge: m
      };
      mergeSigs.current.set(el.id, mergeSig(m, new Map(elRef.current.map((e) => [e.id, e]))));
      addOutputs(anchor, [el]);
    } catch (err) {
      showError(`Couldn't merge images: ${err?.message || "unknown error"}`);
    }
  };
  const runMerge = async (id, sig) => {
    const el = findImg(id);
    if (!el?.merge) return;
    const inputs = mergeInputs(el.merge);
    if (!inputs.length) return;
    setBusy(id, true);
    try {
      const out = await renderMerge(inputs, el.merge, elRef.current.map((e) => e.id));
      if (mergeSigs.current.get(id) !== sig) return;
      setEls(
        elRef.current.map((e) => {
          if (e.id !== id || e.type !== "image" || !e.merge) return e;
          const k = e.w / (e.file?.pw || out.w);
          const name = mergeName(e.merge, inputs.length);
          return { ...e, src: out.src, name, w: out.w * k, h: out.h * k, file: { name, mime: out.mime, size: out.size, pw: out.w, ph: out.h } };
        })
      );
    } catch (err) {
      showError(`Couldn't update the merge: ${err?.message || "unknown error"}`);
    } finally {
      if (mergeSigs.current.get(id) === sig) setBusy(id, false);
    }
  };
  useEffect(() => {
    const byId = new Map(elements.map((e) => [e.id, e]));
    for (const e of elements) {
      if (e.type !== "image" || !e.merge) continue;
      const sig = mergeSig(e.merge, byId);
      const prev = mergeSigs.current.get(e.id);
      if (prev === sig) continue;
      mergeSigs.current.set(e.id, sig);
      if (prev === void 0) continue;
      clearTimeout(mergeTimers.current.get(e.id));
      mergeTimers.current.set(e.id, setTimeout(() => runMerge(e.id, sig), 160));
    }
  }, [elements]);
  const updateMerge = (id, patch) => {
    const before = elRef.current;
    setEls(before.map((e) => e.id === id && e.type === "image" && e.merge ? { ...e, merge: { ...e.merge, ...patch } } : e));
    commit(before, `merge-${id}`);
  };
  const patchEl = (id, patch) => {
    const before = elRef.current;
    setEls(before.map((e) => e.id === id ? { ...e, ...patch } : e));
    if (patch.hidden || patch.locked) setSel(selRef.current.filter((s) => s !== id));
    commit(before);
  };
  const reorder = (id, to) => {
    const before = elRef.current;
    const el = before.find((e) => e.id === id);
    if (!el) return;
    const rest = before.filter((e) => e.id !== id);
    rest.splice(Math.max(0, Math.min(rest.length, to)), 0, el);
    setEls(rest);
    commit(before);
  };
  const stepOrder = (dir) => {
    const ids = new Set(selRef.current);
    if (!ids.size) return;
    const before = elRef.current;
    const arr = [...before];
    if (dir === 1) {
      for (let i = arr.length - 2; i >= 0; i--)
        if (ids.has(arr[i].id) && !ids.has(arr[i + 1].id)) [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
    } else {
      for (let i = 1; i < arr.length; i++)
        if (ids.has(arr[i].id) && !ids.has(arr[i - 1].id)) [arr[i], arr[i - 1]] = [arr[i - 1], arr[i]];
    }
    setEls(arr);
    commit(before);
  };
  const eraseAt = (cx, cy) => {
    const set = erasing.current;
    if (!set) return;
    const r = 6;
    const hitIds = /* @__PURE__ */ new Set();
    for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      for (const n of document.elementsFromPoint(cx + dx, cy + dy)) {
        if (!svgRef.current?.contains(n)) continue;
        const id = n.closest("[data-id]")?.getAttribute("data-id");
        if (id) hitIds.add(id);
      }
    }
    const fresh = [...hitIds].filter((id) => !set.has(id) && !elRef.current.find((e) => e.id === id)?.locked);
    if (!fresh.length) return;
    fresh.forEach((id) => set.add(id));
    setEls(elRef.current.filter((e) => !set.has(e.id)));
  };
  const selectTool = (t) => {
    if (t === "image") {
      fileRef.current?.click();
      return;
    }
    if (t === "icon") {
      setXOpen(false);
      setWebOpen(false);
      setIconOpen((o) => !o);
      return;
    }
    if (t === "web") {
      setIconOpen(false);
      setXOpen(false);
      setWebOpen((o) => !o);
      return;
    }
    if (t === "x") {
      setIconOpen(false);
      setWebOpen(false);
      setXOpen((o) => !o);
      return;
    }
    setTool(t);
    if (t !== "select") setSel([]);
  };
  const applyStyle = (patch, key) => {
    setStyle((s) => ({ ...s, ...patch }));
    const ids = new Set(selRef.current);
    if (!ids.size) return;
    const before = elRef.current;
    const next = before.map((e) => {
      if (!ids.has(e.id)) return e;
      if (e.type === "text") {
        const t = { ...e };
        if (patch.stroke) t.color = patch.stroke;
        if (patch.fontFamily || patch.fontWeight !== void 0) {
          if (patch.fontFamily) t.fontFamily = patch.fontFamily;
          if (patch.fontWeight !== void 0) t.fontWeight = patch.fontWeight;
          const m = measureText(t.text, t.fontSize, t.fontFamily, t.fontWeight);
          t.w = m.w;
          t.h = m.h;
        }
        return t;
      }
      if (e.type === "line") {
        const { stroke: stroke2, strokeWidth: strokeWidth2, arrowStart, arrowEnd } = patch;
        return { ...e, ...stroke2 && { stroke: stroke2 }, ...strokeWidth2 && { strokeWidth: strokeWidth2 }, ...arrowStart !== void 0 && { arrowStart }, ...arrowEnd !== void 0 && { arrowEnd } };
      }
      if (e.type === "pen") {
        const { stroke: stroke2, strokeWidth: strokeWidth2 } = patch;
        return { ...e, ...stroke2 && { stroke: stroke2 }, ...strokeWidth2 && { strokeWidth: strokeWidth2 } };
      }
      if (e.type === "icon") return patch.stroke ? { ...e, color: patch.stroke } : e;
      if (e.type === "image" || e.type === "xcard" || e.type === "webmeta" || e.type === "webicons" || e.type === "webhtml" || e.type === "doc") return e;
      const { stroke, strokeWidth, fill, radius } = patch;
      return { ...e, ...stroke && { stroke }, ...strokeWidth && { strokeWidth }, ...fill && { fill }, ...radius !== void 0 && { radius } };
    });
    setEls(next);
    commit(before, key);
  };
  const startEditing = (id, before) => {
    editBefore.current = before ?? elRef.current;
    setSel([id]);
    setEditing(id);
  };
  const finishEditing = useCallback(() => {
    const id = editingRef.current;
    if (!id) return;
    setEditing(null);
    const before = editBefore.current ?? elRef.current;
    editBefore.current = null;
    const el = elRef.current.find((e) => e.id === id);
    const wasThere = before.find((e) => e.id === id);
    if (el && !el.text.trim()) {
      setEls(elRef.current.filter((e) => e.id !== id));
      setSel([]);
      if (wasThere) commit(before);
      return;
    }
    if (el && (!wasThere || wasThere.text !== el.text)) commit(before);
  }, [commit, setEls, setSel]);
  const updateText = (id, text) => {
    setEls(
      elRef.current.map((e) => {
        if (e.id !== id || e.type !== "text") return e;
        const m = measureText(text, e.fontSize, e.fontFamily, e.fontWeight);
        return { ...e, text, w: m.w, h: m.h };
      })
    );
  };
  const beginDrag = (d) => {
    dragRef.current = d;
    setDragKind(d.kind);
  };
  const onPointerDown = (e) => {
    const svg = svgRef.current;
    if (e.pointerType === "touch") {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size >= 2) {
        e.preventDefault();
        svg.setPointerCapture(e.pointerId);
        const d = dragRef.current;
        if (d && "before" in d) setEls(d.before);
        if (d?.kind === "marquee") {
          setMarquee(null);
          setSel(d.base);
        }
        if (d?.kind === "erase") erasing.current = null;
        const [a, b] = [...touches.current.values()];
        beginDrag({ kind: "pinch", mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), view: viewRef.current });
        return;
      }
    }
    if (editingRef.current) finishEditing();
    const p = toWorld(e.clientX, e.clientY);
    if (e.button === 1 || e.button === 0 && spaceRef.current) {
      e.preventDefault();
      svg.setPointerCapture(e.pointerId);
      const v = viewRef.current;
      beginDrag({ kind: "pan", sx: e.clientX, sy: e.clientY, vx: v.x, vy: v.y });
      return;
    }
    if (e.button !== 0) return;
    svg.setPointerCapture(e.pointerId);
    const target = e.target;
    const handle = target.closest("[data-handle]")?.getAttribute("data-handle");
    const hitId = target.closest("[data-id]")?.getAttribute("data-id") ?? null;
    const els = elRef.current;
    const st = styleRef.current;
    const t = toolRef.current;
    if (t === "select") {
      const sel = els.filter((x) => selRef.current.includes(x.id));
      const ids = new Set(selRef.current);
      if (handle === "rotate") {
        const f = selectionFrame(sel);
        const c = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
        beginDrag({ kind: "rotate", c, a0: deg(Math.atan2(p.y - c.y, p.x - c.x)), rot0: f.rotation, single: sel.length === 1, orig: els, ids, before: els });
      } else if (handle === "p1" || handle === "p2") {
        beginDrag({ kind: "endpoint", id: sel[0].id, which: handle === "p1" ? 1 : 2, before: els });
      } else if (handle && handle in HANDLES) {
        beginDrag({ kind: "resize", handle, frame: selectionFrame(sel), orig: els, ids, before: els });
      } else if (target.closest("[data-move]")) {
        beginDrag({ kind: "move", start: p, orig: els, ids, before: els });
      } else if (hitId) {
        let next = selRef.current;
        const grp = [hitId];
        if (e.shiftKey) next = next.includes(hitId) ? next.filter((i) => !grp.includes(i)) : [.../* @__PURE__ */ new Set([...next, ...grp])];
        else if (!next.includes(hitId)) next = grp;
        setSel(next);
        if (next.includes(hitId)) beginDrag({ kind: "move", start: p, orig: els, ids: new Set(next), before: els });
      } else {
        const base = e.shiftKey ? selRef.current : [];
        if (!e.shiftKey) setSel([]);
        beginDrag({ kind: "marquee", start: p, base });
        setMarquee({ x: p.x, y: p.y, w: 0, h: 0 });
      }
      return;
    }
    if (t === "shape") {
      const el = {
        id: uid(),
        type: "shape",
        kind: shapeKindRef.current,
        x: p.x,
        y: p.y,
        w: 1,
        h: 1,
        rotation: 0,
        stroke: st.stroke,
        fill: st.fill,
        strokeWidth: st.strokeWidth,
        radius: st.radius
      };
      setEls([...els, el]);
      setSel([el.id]);
      beginDrag({ kind: "create", id: el.id, start: p, before: els });
    } else if (t === "line") {
      const el = {
        id: uid(),
        type: "line",
        x1: p.x,
        y1: p.y,
        x2: p.x,
        y2: p.y,
        stroke: st.stroke,
        strokeWidth: st.strokeWidth,
        arrowStart: st.arrowStart,
        arrowEnd: st.arrowEnd
      };
      setEls([...els, el]);
      setSel([el.id]);
      beginDrag({ kind: "create", id: el.id, start: p, before: els });
    } else if (t === "pen" && penVariantRef.current === "eraser") {
      erasing.current = /* @__PURE__ */ new Set();
      setSel([]);
      beginDrag({ kind: "erase", last: { x: e.clientX, y: e.clientY }, before: els });
      eraseAt(e.clientX, e.clientY);
    } else if (t === "pen") {
      const id = uid();
      const pts = [p.x, p.y];
      const hl = penVariantRef.current === "highlighter";
      setEls([...els, penFromWorld({ id, type: "pen", rotation: 0, stroke: st.stroke, strokeWidth: hl ? Math.max(12, st.strokeWidth * 4) : st.strokeWidth, ...hl && { variant: "highlighter" } }, pts)]);
      setSel([]);
      beginDrag({ kind: "pen", id, pts, before: els });
    } else if (t === "text") {
      e.preventDefault();
      const hit = hitId ? els.find((x) => x.id === hitId) : void 0;
      setTool("select");
      if (hit?.type === "text") {
        startEditing(hit.id);
        return;
      }
      const fontSize = Math.round(32 / Math.max(viewRef.current.zoom, 0.25));
      const m = measureText("", fontSize, st.fontFamily, st.fontWeight);
      const el = {
        id: uid(),
        type: "text",
        text: "",
        fontSize,
        fontFamily: st.fontFamily,
        fontWeight: st.fontWeight,
        color: st.stroke,
        x: p.x,
        y: p.y - fontSize * LINE_H / 2,
        w: m.w,
        h: m.h,
        rotation: 0
      };
      setEls([...els, el]);
      startEditing(el.id, els);
    }
  };
  const onPointerMove = (e) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = dragRef.current;
    if (!d) return;
    const p = toWorld(e.clientX, e.clientY);
    switch (d.kind) {
      case "pinch": {
        if (touches.current.size < 2) return;
        const [a, b] = [...touches.current.values()];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const v0 = d.view;
        const zoom = Math.min(20, Math.max(0.05, v0.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / d.dist)));
        const r = svgRef.current.getBoundingClientRect();
        const wx = (d.mid.x - r.left - v0.x) / v0.zoom, wy = (d.mid.y - r.top - v0.y) / v0.zoom;
        setView({ zoom, x: mid.x - r.left - wx * zoom, y: mid.y - r.top - wy * zoom });
        break;
      }
      case "pan":
        setView({ ...viewRef.current, x: d.vx + e.clientX - d.sx, y: d.vy + e.clientY - d.sy });
        break;
      case "move": {
        let dx = p.x - d.start.x, dy = p.y - d.start.y;
        if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0;
        setEls(d.orig.map((el) => d.ids.has(el.id) ? moveEl(el, dx, dy) : el));
        break;
      }
      case "marquee": {
        const r = { x: Math.min(d.start.x, p.x), y: Math.min(d.start.y, p.y), w: Math.abs(p.x - d.start.x), h: Math.abs(p.y - d.start.y) };
        setMarquee(r);
        const hits = elRef.current.filter((el) => !el.hidden && !el.locked && intersects(bounds(el), r)).map((el) => el.id);
        setSel([.../* @__PURE__ */ new Set([...d.base, ...hits])]);
        break;
      }
      case "resize": {
        const f = d.frame;
        const [hx, hy] = HANDLES[d.handle];
        const c = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
        const q = rot(p, c, -f.rotation);
        const lp = { x1: q.x, y1: q.y };
        const ax = e.altKey ? c.x : c.x - hx * f.w / 2;
        const ay = e.altKey ? c.y : c.y - hy * f.h / 2;
        const hpx = c.x + hx * f.w / 2, hpy = c.y + hy * f.h / 2;
        let sx = hx ? (lp.x1 - ax) / (hpx - ax || 1) : 1;
        let sy = hy ? (lp.y1 - ay) / (hpy - ay || 1) : 1;
        const sel = d.orig.filter((el) => d.ids.has(el.id));
        const keepRatio = sel.length === 1 && (sel[0].type === "text" || sel[0].type === "image" || sel[0].type === "icon" || sel[0].type === "xcard" || sel[0].type === "webmeta" || sel[0].type === "webicons" || sel[0].type === "webhtml" || sel[0].type === "doc");
        const uniform = sel.length === 1 && sel[0].type === "text" ? true : keepRatio ? !e.shiftKey : e.shiftKey;
        if (uniform) {
          if (hx && hy) {
            const s = Math.max(Math.abs(sx), Math.abs(sy));
            sx = Math.sign(sx || 1) * s;
            sy = Math.sign(sy || 1) * s;
          } else if (hx) sy = Math.abs(sx);
          else sx = Math.abs(sy);
        }
        setEls(patchEls(d.orig, scaleEls(sel, f, { x: ax, y: ay }, sx, sy)));
        break;
      }
      case "rotate": {
        let delta = deg(Math.atan2(p.y - d.c.y, p.x - d.c.x)) - d.a0;
        if (e.shiftKey) delta = d.single ? Math.round((d.rot0 + delta) / 15) * 15 - d.rot0 : Math.round(delta / 15) * 15;
        const sel = d.orig.filter((el) => d.ids.has(el.id));
        setEls(patchEls(d.orig, rotateEls(sel, d.c, delta)));
        break;
      }
      case "endpoint": {
        setEls(
          elRef.current.map((el) => {
            if (el.id !== d.id || el.type !== "line") return el;
            const fixed = d.which === 1 ? { x: el.x2, y: el.y2 } : { x: el.x1, y: el.y1 };
            const q = e.shiftKey ? snapAngle(fixed, p, Math.PI / 4) : p;
            return d.which === 1 ? { ...el, x1: q.x, y1: q.y } : { ...el, x2: q.x, y2: q.y };
          })
        );
        break;
      }
      case "create": {
        const s = d.start;
        setEls(
          elRef.current.map((el) => {
            if (el.id !== d.id) return el;
            if (el.type === "line") {
              const q = e.shiftKey ? snapAngle(s, p, Math.PI / 4) : p;
              return { ...el, x2: q.x, y2: q.y };
            }
            if (el.type !== "shape") return el;
            let dx = p.x - s.x, dy = p.y - s.y;
            if (e.shiftKey) {
              const m = Math.max(Math.abs(dx), Math.abs(dy));
              dx = (dx < 0 ? -1 : 1) * m;
              dy = (dy < 0 ? -1 : 1) * m;
            }
            if (e.altKey) return { ...el, x: s.x - Math.abs(dx), y: s.y - Math.abs(dy), w: Math.max(1, 2 * Math.abs(dx)), h: Math.max(1, 2 * Math.abs(dy)) };
            return { ...el, x: Math.min(s.x, s.x + dx), y: Math.min(s.y, s.y + dy), w: Math.max(1, Math.abs(dx)), h: Math.max(1, Math.abs(dy)) };
          })
        );
        break;
      }
      case "erase": {
        const dist = Math.hypot(e.clientX - d.last.x, e.clientY - d.last.y);
        const steps = Math.max(1, Math.ceil(dist / 5));
        for (let i = 1; i <= steps; i++) eraseAt(d.last.x + (e.clientX - d.last.x) * i / steps, d.last.y + (e.clientY - d.last.y) * i / steps);
        d.last = { x: e.clientX, y: e.clientY };
        break;
      }
      case "pen": {
        const n = d.pts.length;
        if (Math.hypot(p.x - d.pts[n - 2], p.y - d.pts[n - 1]) < 1.5 / viewRef.current.zoom) return;
        d.pts.push(p.x, p.y);
        setEls(
          elRef.current.map(
            (el) => el.id === d.id && el.type === "pen" ? penFromWorld({ id: el.id, type: "pen", rotation: 0, stroke: el.stroke, strokeWidth: el.strokeWidth, variant: el.variant }, d.pts) : el
          )
        );
        break;
      }
    }
  };
  const onPointerUp = (e) => {
    touches.current.delete(e.pointerId);
    const d = dragRef.current;
    if (d?.kind === "pinch" && touches.current.size > 0) {
      dragRef.current = null;
      setDragKind(null);
      return;
    }
    dragRef.current = null;
    setDragKind(null);
    if (!d) return;
    if (d.kind === "marquee") setMarquee(null);
    if (d.kind === "erase") erasing.current = null;
    if (d.kind === "move" || d.kind === "resize" || d.kind === "rotate" || d.kind === "endpoint" || d.kind === "pen" || d.kind === "erase") {
      if (elRef.current !== d.before) commit(d.before);
    }
    if (d.kind === "create") {
      const el = elRef.current.find((x) => x.id === d.id);
      if (!el) return;
      if (el.type === "line" && Math.hypot(el.x2 - el.x1, el.y2 - el.y1) < 3) {
        const len = 160 / viewRef.current.zoom;
        setEls(elRef.current.map((x) => x.id === el.id ? { ...el, x2: el.x1 + len } : x));
      } else if (el.type === "shape" && el.w < 3 && el.h < 3) {
        const size = 120 / viewRef.current.zoom;
        setEls(elRef.current.map((x) => x.id === el.id ? { ...el, x: d.start.x - size / 2, y: d.start.y - size / 2, w: size, h: size } : x));
      }
      commit(d.before);
      setTool("select");
      setSel([el.id]);
    }
  };
  const onDoubleClick = (e) => {
    const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => svgRef.current?.contains(n) && n.closest("[data-id]"));
    const id = (hit ?? e.target).closest("[data-id]")?.getAttribute("data-id");
    const el = id && elRef.current.find((x) => x.id === id);
    if (el && el.type === "text") startEditing(el.id);
  };
  useEffect(() => {
    const down = (e) => {
      if (isTyping(e.target) || modalOpen) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (e.key === " ") {
        e.preventDefault();
        if (!spaceRef.current) {
          spaceRef.current = true;
          setSpaceDown(true);
        }
        return;
      }
      if (mod) {
        if (k === "z") e.shiftKey ? redo() : undo();
        else if (k === "y") redo();
        else if (k === "d") duplicate();
        else if (k === "a") setSel(elRef.current.filter((x) => !x.hidden && !x.locked).map((x) => x.id));
        else if (k === "c") copySel();
        else if (k === "x") {
          copySel();
          deleteSelected();
        } else if (k === "v") return;
        else if (k === "=" || k === "+") zoomAt(1.2);
        else if (k === "-") zoomAt(1 / 1.2);
        else if (k === "0") zoomAt(1 / viewRef.current.zoom);
        else return;
        e.preventDefault();
        return;
      }
      if (e.altKey) return;
      if (k === "p") {
        if (penVariantRef.current === "eraser") setPenVariant("pen");
        else if (toolRef.current === "pen") setPenVariant(penVariantRef.current === "pen" ? "highlighter" : "pen");
        if (toolRef.current !== "pen") selectTool("pen");
        return;
      }
      if (k === "e") {
        setPenVariant("eraser");
        selectTool("pen");
        return;
      }
      const map = { v: "select", t: "text", l: "line", r: "shape", i: "image", o: "icon", x: "x", w: "web" };
      if (map[k]) {
        e.preventDefault();
        selectTool(map[k]);
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === "Escape") {
        if (iconOpen) setIconOpen(false);
        else if (xOpen) setXOpen(false);
        else if (webOpen) setWebOpen(false);
        else if (selRef.current.length) setSel([]);
        else setTool("select");
      } else if (e.key.startsWith("Arrow") && selRef.current.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        const before = elRef.current;
        const ids = new Set(selRef.current);
        setEls(before.map((x) => ids.has(x.id) ? moveEl(x, dx, dy) : x));
        commit(before, "nudge");
      }
    };
    const up = (e) => {
      if (e.key === " ") {
        spaceRef.current = false;
        setSpaceDown(false);
      }
    };
    const onPaste = (e) => {
      if (isTyping(e.target) || modalOpen) return;
      if (Date.now() - middleAt.current < 1e3) {
        e.preventDefault();
        return;
      }
      const all = [...e.clipboardData?.files ?? []];
      const files = all.filter((f) => f.type.startsWith("image/"));
      const docs = all.filter(isDocFile);
      e.preventDefault();
      const txt = e.clipboardData?.getData("text/plain")?.trim() ?? "";
      if (docs.length) addDocs(docs);
      if (files.length) addImages(files);
      else if (docs.length) return;
      else if (parseYouTubeId(txt, false)) {
        showProgress("Getting the YouTube thumbnail…", captureYouTube(parseYouTubeId(txt, false)));
      } else if (/^https?:\/\/(www\.|mobile\.)?(x|twitter|fxtwitter|fixupx|vxtwitter)\.com\/\S+$/i.test(txt)) {
        showProgress("Making a card from that X link…", captureX(txt));
      } else if (/^https?:\/\/[^\s/]+\.[^\s/]+\S*$/i.test(txt)) {
        showProgress(`Capturing ${txt.replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "")}… (up to ~25s)`, captureWeb(txt));
      } else paste();
    };
    const onMouse = (e) => {
      if (e.button === 1) middleAt.current = Date.now();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("paste", onPaste);
    const MOUSE_EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "auxclick"];
    MOUSE_EVENTS.forEach((n) => window.addEventListener(n, onMouse, true));
    return () => {
      MOUSE_EVENTS.forEach((n) => window.removeEventListener(n, onMouse, true));
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("paste", onPaste);
    };
  });
  const selEls = elements.filter((e) => selected.includes(e.id));
  const frame = editingId ? null : selectionFrame(selEls);
  const z = view.zoom;
  const toScreen = (p) => ({ x: p.x * z + view.x, y: p.y * z + view.y });
  let spacing = 24;
  while (spacing * z < 14) spacing *= 2;
  while (spacing * z > 48) spacing /= 2;
  const S = spacing * z;
  const editingEl = editingId ? elements.find((e) => e.id === editingId) : void 0;
  const showResize = !!frame && !dragKind?.match(/move|marquee/);
  const singleText = selEls.length === 1 && selEls[0].type === "text";
  const ctxTypes = new Set(selEls.length ? selEls.map((e) => e.type) : tool === "shape" ? ["shape"] : tool === "line" ? ["line"] : tool === "pen" && penVariant !== "eraser" ? ["pen"] : tool === "text" ? ["text"] : []);
  const NO_STYLE = /* @__PURE__ */ new Set(["image", "xcard", "webmeta", "webicons", "webhtml", "doc"]);
  const hasColor = [...ctxTypes].some((t) => !NO_STYLE.has(t));
  const first = selEls.find((e) => !NO_STYLE.has(e.type));
  const cur = {
    stroke: first ? first.type === "text" ? first.color : first.type === "icon" ? first.color : first.stroke : style.stroke,
    fill: first?.type === "shape" ? first.fill : style.fill,
    strokeWidth: first && "strokeWidth" in first ? first.strokeWidth : style.strokeWidth,
    radius: first?.type === "shape" ? first.radius : style.radius,
    fontFamily: first?.type === "text" ? first.fontFamily : style.fontFamily,
    fontWeight: first?.type === "text" ? first.fontWeight ?? 400 : style.fontWeight,
    arrowStart: first?.type === "line" ? first.arrowStart : style.arrowStart,
    arrowEnd: first?.type === "line" ? first.arrowEnd : style.arrowEnd
  };
  const chain = useMemo(() => chainFromSelection(elements, selected), [elements, selected]);
  const SEL = theme === "light" ? "#3e5a3a" : "#b9cfa6";
  const ENH_WIRE = theme === "light" ? "#3f5a73" : "#b3c7da";
  const CONV_WIRE = theme === "light" ? "#e9b949" : "#ffe17c";
  const FX_WIRE = theme === "light" ? "#8c4a33" : "#e8b8a3";
  const DOC_WIRE = theme === "light" ? "#8a6a2f" : "#e3cf9f";
  const HANDLE_FILL = theme === "light" ? "#ffffff" : "#151915";
  const cursor = spaceDown || dragKind === "pan" ? dragKind === "pan" ? "grabbing" : "grab" : tool === "select" ? "default" : tool === "text" ? "text" : tool === "pen" && penVariant === "eraser" ? ERASER_CURSOR : "crosshair";
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: `font-inter fixed inset-0 select-none overflow-clip bg-canvas text-fg ui-${theme}`,
      onScroll: (e) => {
        const n = e.currentTarget;
        if (n.scrollLeft || n.scrollTop) n.scrollTo(0, 0);
      },
      onDragEnter: (e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        dragDepth.current++;
        setFileOver(true);
      },
      onDragLeave: (e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setFileOver(false);
      },
      onDragOver: (e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      },
      onDrop: (e) => {
        dragDepth.current = 0;
        setFileOver(false);
        const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        const docs = [...e.dataTransfer.files].filter(isDocFile);
        if (!files.length && !docs.length) return;
        e.preventDefault();
        if (docs.length) addDocs(docs, toWorld(e.clientX, e.clientY));
        if (files.length) addImages(files, toWorld(e.clientX, e.clientY));
      },
      children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            ref: fileRef,
            type: "file",
            accept: `image/*,${DOC_ACCEPT}`,
            multiple: true,
            hidden: true,
            onChange: (e) => {
              const all = [...e.target.files ?? []];
              e.target.value = "";
              const files = all.filter((f) => !isDocFile(f));
              const docs = all.filter(isDocFile);
              if (docs.length) addDocs(docs);
              if (files.length) addImages(files);
            }
          }
        ),
        /* @__PURE__ */ jsxs(
          "svg",
          {
            ref: svgRef,
            className: "absolute inset-0 h-full w-full touch-none",
            style: { cursor },
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel: onPointerUp,
            onDoubleClick,
            onContextMenu: (e) => e.preventDefault(),
            children: [
              /* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsx("pattern", { id: "dots", width: S, height: S, patternUnits: "userSpaceOnUse", x: view.x % S - S / 2, y: view.y % S - S / 2, children: /* @__PURE__ */ jsx("circle", { cx: S / 2, cy: S / 2, r: Math.min(1.4, 0.8 + S / 60), style: { fill: "var(--ui-dot)" }, opacity: (theme === "light" ? 0.1 : 0.1) + Math.min(0.08, S / 500) }) }) }),
              /* @__PURE__ */ jsx("rect", { width: "100%", height: "100%", fill: "url(#dots)" }),
              /* @__PURE__ */ jsx("g", { transform: `translate(${view.x} ${view.y}) scale(${z})`, children: elements.map(
                (el) => el.hidden ? null : el.locked ? /* @__PURE__ */ jsx("g", { pointerEvents: "none", children: /* @__PURE__ */ jsx(ElementView, { el, light: theme === "light" }) }, el.id) : /* @__PURE__ */ jsx(ElementView, { el, hidden: el.id === editingId, light: theme === "light" }, el.id)
              ) }),
              /* @__PURE__ */ jsx(Wires, { elements, view, color: CONV_WIRE, enhColor: ENH_WIRE, fxColor: FX_WIRE }),
              selEls.length > 1 && selEls.map((el) => {
                const b = bounds(el);
                const p = toScreen(b);
                return /* @__PURE__ */ jsx("rect", { x: p.x, y: p.y, width: b.w * z, height: b.h * z, fill: "none", stroke: SEL, strokeOpacity: 0.5, strokeDasharray: "4 3", pointerEvents: "none" }, el.id);
              }),
              selEls.length === 1 && selEls[0].type === "line" && !editingId && (() => {
                const l = selEls[0];
                const a = toScreen({ x: l.x1, y: l.y1 }), b = toScreen({ x: l.x2, y: l.y2 });
                return /* @__PURE__ */ jsxs("g", { children: [
                  /* @__PURE__ */ jsx("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: SEL, strokeOpacity: 0.5, strokeDasharray: "4 3", pointerEvents: "none" }),
                  dragKind !== "move" && /* @__PURE__ */ jsxs(Fragment, { children: [
                    /* @__PURE__ */ jsx("circle", { "data-handle": "p1", cx: a.x, cy: a.y, r: 6, fill: HANDLE_FILL, stroke: SEL, strokeWidth: 2, style: { cursor: "move" } }),
                    /* @__PURE__ */ jsx("circle", { "data-handle": "p2", cx: b.x, cy: b.y, r: 6, fill: HANDLE_FILL, stroke: SEL, strokeWidth: 2, style: { cursor: "move" } })
                  ] })
                ] });
              })(),
              frame && (() => {
                const c = toScreen({ x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 });
                const w = frame.w * z, h = frame.h * z;
                const handles = Object.keys(HANDLES).filter((k) => !singleText || k.length === 2);
                return /* @__PURE__ */ jsxs("g", { transform: `translate(${c.x} ${c.y}) rotate(${frame.rotation})`, children: [
                  /* @__PURE__ */ jsx(
                    "rect",
                    {
                      x: -w / 2 - 4,
                      y: -h / 2 - 4,
                      width: w + 8,
                      height: h + 8,
                      fill: selEls.length > 1 ? "transparent" : "none",
                      "data-move": selEls.length > 1 ? "" : void 0,
                      stroke: SEL,
                      strokeWidth: 1.5,
                      pointerEvents: selEls.length > 1 ? "all" : "none",
                      style: { cursor: "move" }
                    }
                  ),
                  showResize && /* @__PURE__ */ jsxs(Fragment, { children: [
                    /* @__PURE__ */ jsx("line", { x1: 0, y1: -h / 2 - 4, x2: 0, y2: -h / 2 - 26, stroke: SEL, strokeWidth: 1.5, pointerEvents: "none" }),
                    /* @__PURE__ */ jsx("circle", { "data-handle": "rotate", cx: 0, cy: -h / 2 - 30, r: 6, fill: SEL, stroke: HANDLE_FILL, strokeWidth: 1.5, style: { cursor: "grab" } }),
                    handles.map((k) => {
                      const [hx, hy] = HANDLES[k];
                      return /* @__PURE__ */ jsx(
                        "rect",
                        {
                          "data-handle": k,
                          x: hx * (w / 2 + 4) - 5,
                          y: hy * (h / 2 + 4) - 5,
                          width: 10,
                          height: 10,
                          rx: 2,
                          fill: HANDLE_FILL,
                          stroke: SEL,
                          strokeWidth: 1.5,
                          style: { cursor: CURSORS[k] }
                        },
                        k
                      );
                    })
                  ] })
                ] });
              })(),
              marquee && (() => {
                const p = toScreen(marquee);
                return /* @__PURE__ */ jsx("rect", { x: p.x, y: p.y, width: marquee.w * z, height: marquee.h * z, fill: `${SEL}14`, stroke: SEL, strokeDasharray: "4 3", pointerEvents: "none" });
              })()
            ]
          }
        ),
        /* @__PURE__ */ jsx(
          ConverterChrome,
          {
            elements,
            selected: editingId ? [] : selected,
            view,
            busy: convBusy,
            dragging: dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan",
            onConvert: convertFrom,
            onConv: updateConv,
            onDownload: downloadImg,
            onCompare: setCompareId,
            enhProgress: enhProg,
            onEnhance: enhanceFrom,
            onRetryEnhance: runEnhance,
            onToPdf: imagesToPdf,
            onOcr: ocrImage
          }
        ),
        /* @__PURE__ */ jsx(
          MergeChrome,
          {
            elements,
            selected: editingId ? [] : selected,
            view,
            dragging: dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan" || dragKind === "marquee",
            busy: convBusy,
            onMerge: mergeFrom,
            onPatch: updateMerge,
            onDownload: downloadImg
          }
        ),
        elements.some((e) => e.type === "image") && /* @__PURE__ */ jsx(Suspense, { fallback: null, children: /* @__PURE__ */ jsx(
          CreatorChrome,
          {
            elements,
            selected: editingId ? [] : selected,
            view,
            dragging: dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan" || dragKind === "marquee",
            api: creatorApi,
            autoFx,
            onAutoFx: () => setAutoFx(null)
          }
        ) }),
        (docForce || elements.some((e) => e.type === "doc" || e.type === "image" && e.docPage)) && /* @__PURE__ */ jsx(Suspense, { fallback: null, children: /* @__PURE__ */ jsx(
          DocChrome,
          {
            elements,
            selected: editingId ? [] : selected,
            view,
            dragging: dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan",
            color: DOC_WIRE,
            api: docApi
          }
        ) }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0 overflow-hidden", children: [
          /* @__PURE__ */ jsx(BatchCards, { view, color: CONV_WIRE }),
          chain && "steps" in chain && !editingId && dragKind !== "move" && dragKind !== "pan" && (() => {
            const leaf = elements.find((e) => e.id === chain.ids[chain.ids.length - 1]);
            if (!leaf) return null;
            const b = bounds(leaf);
            const p = toScreen(b);
            return /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => {
                  setPipesOpen(true);
                  setSaveAsk((n) => n + 1);
                },
                title: "Save this chain as a reusable pipeline",
                className: "pointer-events-auto absolute flex h-7 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-panel/95 px-3 text-[12px] font-semibold text-fg shadow-soft hover:border-accent",
                style: { left: p.x + b.w * z / 2, top: Math.max(64, p.y - 66) },
                children: [
                  /* @__PURE__ */ jsx(Workflow, { size: 13 }),
                  " Save as pipeline"
                ]
              }
            );
          })()
        ] }),
        pipesOpen && /* @__PURE__ */ jsx("div", { className: `absolute right-[76px] top-20 z-20 max-sm:inset-x-2 max-sm:bottom-[76px] max-sm:top-auto ${ctxTypes.size > 0 && !editingId ? "max-lg:top-44 max-sm:top-auto" : ""}`, children: /* @__PURE__ */ jsx(
          PipelinesPanel,
          {
            chain,
            saveAsk,
            onClose: () => setPipesOpen(false),
            showError,
            onRun: (p, files) => {
              const c = viewCenter();
              batchRuns.start(p, files, { x: c.x - 170 / viewRef.current.zoom, y: c.y - 200 / viewRef.current.zoom });
            }
          }
        ) }),
        editingEl && (() => {
          const p = toScreen(editingEl);
          return /* @__PURE__ */ jsx(
            "textarea",
            {
              autoFocus: true,
              ref: (n) => {
                if (n && document.activeElement !== n) requestAnimationFrame(() => n.focus());
              },
              wrap: "off",
              spellCheck: false,
              value: editingEl.text,
              placeholder: "Type…",
              onChange: (e) => updateText(editingEl.id, e.target.value),
              onBlur: finishEditing,
              onKeyDown: (e) => {
                e.stopPropagation();
                if (e.key === "Escape") {
                  e.preventDefault();
                  finishEditing();
                }
              },
              className: "absolute resize-none overflow-hidden border-0 bg-transparent p-0 outline-none placeholder:text-fg/30",
              style: {
                left: p.x,
                top: p.y,
                width: editingEl.w * z + editingEl.fontSize * z,
                height: editingEl.h * z,
                font: `${editingEl.fontWeight ?? 400} ${editingEl.fontSize * z}px "${editingEl.fontFamily}", sans-serif`,
                lineHeight: LINE_H,
                color: editingEl.color,
                caretColor: SEL,
                transform: editingEl.rotation ? `rotate(${editingEl.rotation}deg)` : void 0,
                transformOrigin: `${editingEl.w * z / 2}px ${editingEl.h * z / 2}px`,
                whiteSpace: "pre"
              }
            }
          );
        })(),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start gap-2 sm:inset-x-4 sm:top-4 sm:gap-3 lg:flex-nowrap", children: [
          /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto flex min-w-0 shrink-0 items-center gap-1 rounded-2xl border border-line bg-panel/90 py-1 pl-2.5 pr-3 shadow-soft backdrop-blur ed-glass sm:gap-3 sm:px-4 sm:py-2", children: [
            /* @__PURE__ */ jsx(Link, { to: "/", "aria-label": "Dotboard home", className: "text-fg max-[379px]:hidden", children: /* @__PURE__ */ jsx(Logo, { className: "[&>span:last-child]:max-sm:hidden" }) }),
            /* @__PURE__ */ jsx("span", { className: "h-5 w-px bg-line max-sm:hidden" }),
            /* @__PURE__ */ jsx("button", { onClick: () => setProjectsOpen(true), title: "Your boards", "aria-label": "Your boards", className: "flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg sm:-mx-1 sm:h-auto sm:w-auto sm:p-1", children: /* @__PURE__ */ jsx(FolderOpen, { size: 16 }) }),
            /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-col max-sm:leading-tight sm:flex-row sm:items-center sm:gap-3", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  value: projectName,
                  onChange: (e) => setProjectName(e.target.value),
                  onKeyDown: (e) => e.key === "Enter" && e.target.blur(),
                  className: "w-36 bg-transparent text-sm text-fg outline-none focus:text-accent max-sm:w-[76px]",
                  "aria-label": "Board name"
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "inline-grid text-xs text-muted/80 max-sm:text-[10px]", "aria-live": "polite", children: ["Saving…", "Saved locally", "Not saved", "Loading…"].map((label) => {
                const cur2 = saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved locally" : saveState === "error" ? "Not saved" : "Loading…";
                return /* @__PURE__ */ jsx("span", { className: `col-start-1 row-start-1 whitespace-nowrap ${cur2 === label ? "" : "invisible"}`, "aria-hidden": cur2 !== label, children: label }, label);
              }) })
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "order-last flex min-w-0 basis-full justify-center lg:order-none lg:flex-1 lg:basis-auto", children: ctxTypes.size > 0 && !editingId && /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl border border-line bg-panel/90 px-3 py-2 shadow-soft backdrop-blur ed-glass", children: [
            hasColor && /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center justify-center gap-1", children: SWATCHES.map((c) => /* @__PURE__ */ jsx(
              "button",
              {
                title: c,
                onClick: () => applyStyle({ stroke: c }, "stroke"),
                className: `h-7 w-7 rounded-full border sm:h-5 sm:w-5 ${cur.stroke === c ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : ""} border-fg/20`,
                style: { background: c }
              },
              c
            )) }),
            (ctxTypes.has("shape") || ctxTypes.has("line") || ctxTypes.has("pen")) && /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-xs text-muted", children: [
              "Weight",
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "range",
                  min: 1,
                  max: 24,
                  value: cur.strokeWidth,
                  onChange: (e) => applyStyle({ strokeWidth: +e.target.value }, "sw"),
                  className: "w-20 accent-accent"
                }
              )
            ] }),
            ctxTypes.has("shape") && /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-center gap-1 text-xs text-muted", children: [
                "Fill",
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    onClick: () => applyStyle({ fill: "none" }, "fill"),
                    className: `ml-1 h-7 w-7 rounded-full border border-fg/30 sm:h-5 sm:w-5 bg-[linear-gradient(135deg,transparent_45%,#ff6b6b_45%,#ff6b6b_55%,transparent_55%)] ${cur.fill === "none" ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : ""}`,
                    title: "Hollow"
                  }
                ),
                SWATCHES.map((c) => /* @__PURE__ */ jsx(
                  "button",
                  {
                    onClick: () => applyStyle({ fill: c }, "fill"),
                    className: `h-6 w-6 rounded border border-fg/20 sm:h-4 sm:w-4 ${cur.fill === c ? "ring-2 ring-accent ring-offset-1 ring-offset-panel" : ""}`,
                    style: { background: c },
                    title: `Fill ${c}`
                  },
                  c
                ))
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-xs text-muted", children: [
                "Radius",
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "range",
                    min: 0,
                    max: 80,
                    value: cur.radius,
                    onChange: (e) => applyStyle({ radius: +e.target.value }, "radius"),
                    className: "w-16 accent-accent"
                  }
                )
              ] })
            ] }),
            ctxTypes.has("line") && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 text-xs text-muted", children: [
              "Arrows",
              /* @__PURE__ */ jsx(PanelToggle, { on: cur.arrowStart, onClick: () => applyStyle({ arrowStart: !cur.arrowStart }, "as"), children: "←" }),
              /* @__PURE__ */ jsx(PanelToggle, { on: cur.arrowEnd, onClick: () => applyStyle({ arrowEnd: !cur.arrowEnd }, "ae"), children: "→" })
            ] }),
            ctxTypes.has("text") && /* @__PURE__ */ jsx(
              FontPicker,
              {
                family: cur.fontFamily,
                weight: cur.fontWeight,
                theme,
                onFamily: (f) => {
                  const w = nearestWeight(f.weights, cur.fontWeight);
                  ensureFont(f.family, w);
                  pushRecent(f.family);
                  applyStyle({ fontFamily: f.family, fontWeight: w }, "font");
                },
                onWeight: (w) => {
                  ensureFont(cur.fontFamily, w);
                  applyStyle({ fontWeight: w }, "fontw");
                }
              }
            ),
            selEls.length > 0 && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-0.5", children: [
              /* @__PURE__ */ jsx("button", { onClick: copySel, title: "Copy (Ctrl C)", "aria-label": "Copy", className: "rounded-lg p-3 sm:p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(Copy, { size: 16 }) }),
              /* @__PURE__ */ jsx("button", { onClick: duplicate, title: "Duplicate (Ctrl D)", "aria-label": "Duplicate", className: "rounded-lg p-3 sm:p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(CopyPlus, { size: 16 }) }),
              /* @__PURE__ */ jsx("button", { onClick: deleteSelected, title: "Delete (Del)", "aria-label": "Delete", className: "rounded-lg p-3 sm:p-1 text-muted hover:bg-hover hover:text-danger", children: /* @__PURE__ */ jsx(Trash2, { size: 16 }) })
            ] })
          ] }) }),
          /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto ml-auto flex shrink-0 items-center gap-0.5 rounded-2xl border border-line bg-panel/90 p-1 shadow-soft backdrop-blur ed-glass sm:gap-1", children: [
            /* @__PURE__ */ jsx(IconBtn, { title: "Pipelines (batch)", active: pipesOpen, onClick: () => setPipesOpen(!pipesOpen), children: /* @__PURE__ */ jsx(Workflow, { size: 16 }) }),
            /* @__PURE__ */ jsx(IconBtn, { title: "Layers", active: layersOpen, onClick: () => setLayersOpen(!layersOpen), children: /* @__PURE__ */ jsx(Layers, { size: 16 }) }),
            /* @__PURE__ */ jsx(IconBtn, { title: theme === "dark" ? "Light theme" : "Dark theme", onClick: () => setTheme(theme === "dark" ? "light" : "dark"), children: theme === "dark" ? /* @__PURE__ */ jsx(Sun, { size: 16 }) : /* @__PURE__ */ jsx(Moon, { size: 16 }) }),
            /* @__PURE__ */ jsxs("button", { onClick: () => setExportOpen(true), "aria-label": "Export", title: "Export", className: "flex items-center justify-center gap-1.5 rounded-xl bg-accent text-sm font-semibold text-on-accent hover:brightness-110 max-sm:h-10 max-sm:w-10 sm:ml-1 sm:px-3 sm:py-1.5", children: [
              /* @__PURE__ */ jsx(Download, { size: 15 }),
              " ",
              /* @__PURE__ */ jsx("span", { className: "max-sm:hidden", children: "Export" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-3 max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:translate-y-0 max-sm:flex-col max-sm:items-stretch max-sm:gap-2", children: [
          tool === "shape" && /* @__PURE__ */ jsx(OptionRail, { children: [
            ["rect", Square, "Rectangle"],
            ["ellipse", Circle, "Ellipse"],
            ["triangle", Triangle, "Triangle"],
            ["diamond", Diamond, "Diamond"],
            ["star", Star, "Star"],
            ["hexagon", Hexagon, "Hexagon"]
          ].map(([k, Icon, label]) => /* @__PURE__ */ jsx(RailButton, { label, active: shapeKind === k, onClick: () => setShapeKind(k), children: /* @__PURE__ */ jsx(Icon, { size: 18 }) }, k)) }),
          iconOpen && /* @__PURE__ */ jsx(
            IconPicker,
            {
              onClose: () => setIconOpen(false),
              onPick: (ic) => {
                addIcon(ic);
                setTool("select");
              }
            }
          ),
          xOpen && /* @__PURE__ */ jsx(XCapturePanel, { busy: xBusy, onClose: () => setXOpen(false), onSubmit: async (v) => await captureX(v) && setXOpen(false) }),
          webOpen && /* @__PURE__ */ jsx(WebCapturePanel, { busy: webBusy, onClose: () => setWebOpen(false), onSubmit: async (v) => await captureWeb(v) && setWebOpen(false) }),
          tool === "pen" && !iconOpen && !xOpen && !webOpen && /* @__PURE__ */ jsx(OptionRail, { children: [
            ["pen", Pen, "Pen"],
            ["highlighter", Highlighter, "Highlighter"],
            ["eraser", Eraser, "Eraser"]
          ].map(([v, Icon, label]) => /* @__PURE__ */ jsx(RailButton, { label, kbd: v === "eraser" ? "E" : void 0, active: penVariant === v, onClick: () => setPenVariant(v), children: /* @__PURE__ */ jsx(Icon, { size: 18 }) }, v)) }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-end gap-2 max-sm:flex-row max-sm:items-stretch", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => fileRef.current?.click(),
                title: "Upload images, PDFs or documents (EPUB, DOCX, MD, HTML, TXT)",
                "aria-label": "Upload file",
                className: "flex w-[54px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-black/5 bg-accent py-2 text-[10.5px] font-bold leading-none text-on-accent shadow-soft hover:brightness-110",
                children: [
                  /* @__PURE__ */ jsx(Upload, { size: 18, strokeWidth: 2.5 }),
                  "Upload"
                ]
              }
            ),
            /* @__PURE__ */ jsxs("div", { className: "no-scrollbar flex flex-col items-end gap-1 rounded-2xl border border-line bg-panel/90 p-1.5 shadow-soft backdrop-blur ed-glass max-sm:min-w-0 max-sm:flex-1 max-sm:flex-row max-sm:items-center max-sm:overflow-x-auto", children: [
              [
                ["select", MousePointer2, "Select", "V"],
                ["text", Type, "Text", "T"],
                ["image", ImageIcon, "Image", "I"],
                ["line", Minus, "Line", "L"],
                ["shape", Shapes, "Shape", "R"],
                ["icon", Smile, "Icon", "O"],
                ["pen", PenTool, "Pen", "P"],
                ["x", XLogo, "X capture", "X"],
                ["web", Globe, "Website capture", "W"]
              ].map(([t, Icon, label, key]) => /* @__PURE__ */ jsx(
                RailButton,
                {
                  label,
                  kbd: key,
                  active: t === "icon" ? iconOpen : t === "x" ? xOpen : t === "web" ? webOpen : tool === t,
                  onClick: () => selectTool(t),
                  children: /* @__PURE__ */ jsx(Icon, { size: 18, className: t === "line" ? "-rotate-45" : "" })
                },
                t
              )),
              /* @__PURE__ */ jsx(RailButton, { label: "QR Studio", onClick: addQr, children: /* @__PURE__ */ jsx(QrCode, { size: 18 }) })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: `absolute bottom-4 left-4 flex items-center gap-2 max-sm:inset-x-3 max-sm:bottom-[76px] max-sm:justify-between ${tool === "shape" || tool === "pen" || iconOpen || xOpen || webOpen || layersOpen || pipesOpen ? "max-sm:hidden" : ""}`, children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center rounded-2xl border border-line bg-panel/90 p-1 shadow-soft backdrop-blur ed-glass", children: [
            /* @__PURE__ */ jsx(IconBtn, { title: "Zoom out (Ctrl -)", onClick: () => zoomAt(1 / 1.2), children: /* @__PURE__ */ jsx(ZoomOut, { size: 16 }) }),
            /* @__PURE__ */ jsxs("button", { onClick: () => zoomAt(1 / view.zoom), title: "Reset zoom (Ctrl 0)", className: "h-10 w-12 text-center text-xs tabular-nums text-muted hover:text-fg sm:h-auto sm:w-14", children: [
              Math.round(view.zoom * 100),
              "%"
            ] }),
            /* @__PURE__ */ jsx(IconBtn, { title: "Zoom in (Ctrl +)", onClick: () => zoomAt(1.2), children: /* @__PURE__ */ jsx(ZoomIn, { size: 16 }) }),
            /* @__PURE__ */ jsx(IconBtn, { title: "Fit to view", onClick: fitView, children: /* @__PURE__ */ jsx(Maximize, { size: 16 }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center rounded-2xl border border-line bg-panel/90 p-1 shadow-soft backdrop-blur ed-glass", children: [
            /* @__PURE__ */ jsx(IconBtn, { title: "Undo (Ctrl Z)", disabled: !past.current.length, onClick: undo, children: /* @__PURE__ */ jsx(Undo2, { size: 16 }) }),
            /* @__PURE__ */ jsx(IconBtn, { title: "Redo (Shift Ctrl Z)", disabled: !future.current.length, onClick: redo, children: /* @__PURE__ */ jsx(Redo2, { size: 16 }) }),
            /* @__PURE__ */ jsx(IconBtn, { title: "Paste copied items (Ctrl V)", disabled: !hasClip, onClick: paste, children: /* @__PURE__ */ jsx(ClipboardPaste, { size: 16 }) })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute bottom-16 right-5 hidden text-xs text-muted/50 md:block", children: "Space-drag to pan · Ctrl + scroll to zoom · drop or paste images" }),
        layersOpen && /* @__PURE__ */ jsx("div", { className: `absolute left-4 top-20 z-20 max-sm:inset-x-2 max-sm:bottom-[76px] max-sm:top-auto ${ctxTypes.size > 0 && !editingId ? "max-lg:top-44 max-sm:top-auto" : ""}`, children: /* @__PURE__ */ jsx(
          LayersPanel,
          {
            elements,
            selected,
            onSelect: (id, add) => {
              const el = elRef.current.find((x) => x.id === id);
              if (!el || el.hidden || el.locked) return;
              setTool("select");
              setSel(add ? selRef.current.includes(id) ? selRef.current.filter((x) => x !== id) : [...selRef.current, id] : [id]);
            },
            onPatch: patchEl,
            onReorder: reorder,
            onStep: stepOrder,
            onClose: () => setLayersOpen(false)
          }
        ) }),
        projectsOpen && /* @__PURE__ */ jsx(
          ProjectsDialog,
          {
            currentId: projectId.current,
            onClose: () => setProjectsOpen(false),
            onNew: () => switchProject(null),
            onOpen: (p) => p.id === projectId.current ? setProjectsOpen(false) : switchProject(p),
            onRenamed: (id, name) => id === projectId.current && setProjectName(name),
            onDeleted: (id) => {
              if (id !== projectId.current) return;
              db().projects.orderBy("updatedAt").last().then((p) => loadProject(p ?? null));
            }
          }
        ),
        exportOpen && /* @__PURE__ */ jsx(ExportDialog, { elements, selected, themeBg: THEME_BG[theme], name: projectName, onClose: () => setExportOpen(false) }),
        compareId && (() => {
          const after = elements.find((e) => e.id === compareId && e.type === "image");
          const from = after?.conv?.from ?? after?.enh?.from;
          const before = from && elements.find((e) => e.id === from && e.type === "image");
          return after && before ? /* @__PURE__ */ jsx(CompareView, { before, after, onClose: () => setCompareId(null) }) : null;
        })(),
        toast && /* @__PURE__ */ jsxs(
          "div",
          {
            role: toast.error ? "alert" : "status",
            className: `absolute bottom-20 left-1/2 z-30 flex max-w-[92vw] max-sm:bottom-[136px] -translate-x-1/2 items-start gap-3 rounded-xl border bg-panel px-4 py-2 text-sm text-fg shadow-soft sm:max-w-md ${toast.error ? "border-danger/60" : "border-line"}`,
            children: [
              /* @__PURE__ */ jsx("span", { children: toast.text }),
              toast.error && /* @__PURE__ */ jsx("button", { onClick: () => setToast(null), "aria-label": "Dismiss", title: "Dismiss", className: "-mr-1 shrink-0 rounded-md p-0.5 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(X, { size: 16 }) })
            ]
          }
        ),
        elements.length === 0 && saveState !== "loading" && /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute left-1/2 top-1/2 flex w-[min(560px,calc(100vw-120px))] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center max-sm:w-[calc(100vw-32px)] max-sm:-translate-y-[60%]", children: [
          tool === "select" ? /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => fileRef.current?.click(),
              className: "pointer-events-auto flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-accent/40 bg-panel/70 px-6 py-10 text-fg shadow-soft backdrop-blur transition-colors hover:border-accent hover:bg-panel/90 max-sm:py-7",
              children: [
                /* @__PURE__ */ jsx("span", { className: "flex h-14 w-14 items-center justify-center rounded-full bg-accent text-on-accent shadow-soft", children: /* @__PURE__ */ jsx(Upload, { size: 26, strokeWidth: 2.5 }) }),
                /* @__PURE__ */ jsx("span", { className: "font-serif-display text-2xl leading-tight sm:text-3xl", children: "Drop images, PDFs or documents here, or click to upload" }),
                /* @__PURE__ */ jsx("span", { className: "text-xs text-muted", children: "JPG · PNG · WebP · AVIF · PDF · EPUB · DOCX · Markdown · HTML · TXT. Files stay on your device." })
              ]
            }
          ) : /* @__PURE__ */ jsx("p", { className: "font-serif-display text-5xl text-fg/20 sm:text-7xl", children: "Start drawing" }),
          /* @__PURE__ */ jsx("p", { className: "mt-3 text-sm text-muted/70 max-sm:hidden", children: "Or pick a tool on the right — R shape · L line · T text · P pen · I image · O icon · X capture a post · W capture a website" })
        ] }),
        fileOver && /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-3 z-50 flex items-center justify-center rounded-3xl border-2 border-dashed border-accent bg-canvas/75 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-3 text-fg", children: [
          /* @__PURE__ */ jsx("span", { className: "flex h-16 w-16 items-center justify-center rounded-full bg-accent text-on-accent shadow-soft", children: /* @__PURE__ */ jsx(Upload, { size: 30, strokeWidth: 2.5 }) }),
          /* @__PURE__ */ jsx("span", { className: "font-serif-display text-5xl sm:text-6xl", children: "Drop to add" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm text-muted", children: "Images, PDFs and documents" })
        ] }) })
      ]
    }
  );
}
function XLogo({ size = 18, className }) {
  return /* @__PURE__ */ jsx("svg", { width: size - 2, height: size - 2, viewBox: "0 0 24 24", fill: "currentColor", className, "aria-hidden": true, children: /* @__PURE__ */ jsx("path", { d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" }) });
}
function XCapturePanel({ busy, onClose, onSubmit }) {
  const [v, setV] = useState("");
  return /* @__PURE__ */ jsxs(
    "form",
    {
      onSubmit: (e) => {
        e.preventDefault();
        if (v.trim() && !busy) onSubmit(v.trim());
      },
      className: "w-80 rounded-2xl border border-line bg-panel/95 p-3 shadow-soft backdrop-blur ed-glass max-sm:w-full",
      children: [
        /* @__PURE__ */ jsxs("div", { className: "mb-2 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2 text-sm font-semibold text-fg", children: [
            /* @__PURE__ */ jsx(XLogo, { size: 16 }),
            " Capture from X"
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: onClose, className: "text-xs text-muted hover:text-fg", children: "Close" })
        ] }),
        /* @__PURE__ */ jsx(
          "input",
          {
            autoFocus: true,
            value: v,
            onChange: (e) => setV(e.target.value),
            onKeyDown: (e) => e.key === "Escape" && onClose(),
            placeholder: "x.com/user/status/… or @handle",
            className: "w-full rounded-xl border border-line bg-hover px-3 py-2 text-sm text-fg outline-none placeholder:text-muted/60 focus:border-accent"
          }
        ),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs text-muted", children: "Paste a post link for a post card, or a handle / profile link for an account card." }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "submit",
            disabled: busy || !v.trim(),
            className: "mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
            children: busy ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx(Loader2, { size: 15, className: "animate-spin" }),
              " Capturing…"
            ] }) : "Add card"
          }
        )
      ]
    }
  );
}
function WebCapturePanel({ busy, onClose, onSubmit }) {
  const [v, setV] = useState("");
  return /* @__PURE__ */ jsxs(
    "form",
    {
      onSubmit: (e) => {
        e.preventDefault();
        if (v.trim() && !busy) onSubmit(v.trim());
      },
      className: "w-80 rounded-2xl border border-line bg-panel/95 p-3 shadow-soft backdrop-blur ed-glass max-sm:w-full",
      children: [
        /* @__PURE__ */ jsxs("div", { className: "mb-2 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2 text-sm font-semibold text-fg", children: [
            /* @__PURE__ */ jsx(Globe, { size: 16 }),
            " Capture a website"
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: onClose, className: "text-xs text-muted hover:text-fg", children: "Close" })
        ] }),
        /* @__PURE__ */ jsx(
          "input",
          {
            autoFocus: true,
            value: v,
            onChange: (e) => setV(e.target.value),
            onKeyDown: (e) => e.key === "Escape" && onClose(),
            placeholder: "https://example.com",
            className: "w-full rounded-xl border border-line bg-hover px-3 py-2 text-sm text-fg outline-none placeholder:text-muted/60 focus:border-accent"
          }
        ),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs text-muted", children: "Adds the OG image in a 16:9 frame, title & description, icons and the HTML source as separate pieces you can move on their own. YouTube links give the video's thumbnail instead." }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "submit",
            disabled: busy || !v.trim(),
            className: "mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
            children: busy ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx(Loader2, { size: 15, className: "animate-spin" }),
              " Capturing… (up to ~25s)"
            ] }) : "Capture"
          }
        )
      ]
    }
  );
}
function OptionRail({ children }) {
  return /* @__PURE__ */ jsx("div", { className: "flex flex-col items-end gap-1 rounded-2xl border border-line bg-panel/90 p-1.5 shadow-soft backdrop-blur ed-glass max-sm:flex-row max-sm:justify-center", children });
}
function RailButton({ label, kbd, active, disabled, onClick, children }) {
  return /* @__PURE__ */ jsxs(
    "button",
    {
      onClick,
      disabled,
      "aria-label": label,
      className: `group flex h-10 min-w-10 shrink-0 items-center justify-end rounded-xl px-2.5 transition-colors max-sm:justify-center ${active ? "bg-accent text-on-accent" : disabled ? "text-muted/35" : "text-muted hover:bg-hover hover:text-fg"}`,
      children: [
        /* @__PURE__ */ jsxs("span", { className: "max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-200 group-hover:mr-2 group-hover:max-w-40 max-sm:hidden", children: [
          label,
          kbd && /* @__PURE__ */ jsx("span", { className: `ml-2 rounded px-1 text-[10px] ${active ? "bg-white/20" : "bg-hover"}`, children: kbd })
        ] }),
        children
      ]
    }
  );
}
function IconBtn({ title, onClick, disabled, active, children }) {
  return /* @__PURE__ */ jsx("button", { title, "aria-label": title, onClick, disabled, className: `flex h-10 w-10 items-center justify-center rounded-xl hover:bg-hover hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent sm:h-auto sm:w-auto sm:p-2 ${active ? "bg-accent-tint text-accent" : "text-muted"}`, children });
}
function PanelToggle({ on, onClick, children }) {
  return /* @__PURE__ */ jsx("button", { onClick, className: `h-6 w-6 rounded-md text-sm ${on ? "bg-accent text-on-accent" : "bg-hover text-muted hover:text-fg"}`, children });
}
function AppPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? /* @__PURE__ */ jsx(Editor, {}) : /* @__PURE__ */ jsx("div", { className: "fixed inset-0 bg-[#f7f6f1]" });
}
const app = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  component: AppPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  CROP_SIZES as C,
  DOC_KINDS as D,
  FRAME_SIZES as F,
  GRADIENTS as G,
  MARK_POS as M,
  ORT_VERSION as O,
  WEBSET_WIDTHS as W,
  docSize as a,
  docKind as b,
  bounds as c,
  docCount as d,
  uid as e,
  DOC_CH as f,
  DOC_CW as g,
  fxLabel as h,
  intersects as i,
  FX_LABEL as j,
  fmtSize as k,
  FX_TOOLS as l,
  gridCount as m,
  encodeBitmap as n,
  batch as o,
  app as p,
  sigOpts as s,
  unionBounds as u,
  wire as w
};
