import { jsxs, Fragment, jsx } from "react/jsx-runtime";
import { zipSync } from "fflate";
import { Droplets, Copy, Brush, Eraser, Loader2, Undo2, CheckCircle2, AlertTriangle, QrCode, Wand2, EyeOff, ShieldCheck, Images, Boxes, Palette, Stamp, Crop, Grid3x3, AppWindow, Archive, Download, SlidersHorizontal, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { u as unionBounds, c as bounds, G as GRADIENTS, F as FRAME_SIZES, C as CROP_SIZES, M as MARK_POS, h as fxLabel, j as FX_LABEL, k as fmtSize, w as wire, l as FX_TOOLS, e as uid, s as sigOpts, W as WEBSET_WIDTHS } from "./app-CA1fqWTA.js";
import { cropRect, renderFx } from "./creator-core-a4xEflUR.js";
import { onInpaintStatus, drawStrokes } from "./inpaint-run-Dwgv5hAt.js";
import "@tanstack/react-router";
import "dexie";
import "./router-BoTkZiZz.js";
import "./tool-pages-DgMsmkar.js";
import "../server.js";
import "node:async_hooks";
import "h3-v2";
import "@tanstack/router-core";
import "seroval";
import "@tanstack/history";
import "@tanstack/router-core/ssr/client";
import "@tanstack/router-core/ssr/server";
import "@tanstack/react-router/ssr/server";
import "react-dom";
const BTN_OFF = 26, CREATE_DY = 80;
const TOOL_ICON = {
  frame: AppWindow,
  grid: Grid3x3,
  crop: Crop,
  mark: Stamp,
  palette: Palette,
  icons: Boxes,
  webset: Images,
  meta: ShieldCheck,
  redact: EyeOff,
  erase: Wand2,
  qr: QrCode
};
const MULTI = /* @__PURE__ */ new Set(["grid", "crop", "webset"]);
const isFx = (e) => e.type === "image" && !!e.fx && !!e.file && !e.hidden;
function defaults(tool) {
  switch (tool) {
    case "frame":
      return { tool, o: { bg: "honey", color: "#ffffff", pad: 8, radius: 14, shadow: 45, chrome: "browser-light", size: "x" } };
    case "grid":
      return { tool, o: { mode: "carousel", slides: 3, ratio: "portrait", rows: 3 } };
    case "crop":
      return { tool, o: { sizes: ["ig-post", "ig-portrait", "ig-story", "x-post", "yt-thumb", "og"], fx: 0.5, fy: 0.5 } };
    case "mark":
      return { tool, o: { kind: "text", text: "© yourname", color: "#ffffff", pos: "br", opacity: 0.7, size: 24, rotation: 0, margin: 3 } };
    case "palette":
      return { tool, o: { count: 6, colors: [] } };
    case "icons":
      return { tool, o: { pad: 8, bg: "#ffffff", transparent: true, radius: 18 } };
    case "webset":
      return { tool, o: { widths: [...WEBSET_WIDTHS], fmt: "webp", quality: 0.8 } };
    case "meta":
      return { tool, o: {} };
    case "redact":
      return { tool, o: { boxes: [], style: "pixelate", strength: 10 } };
    case "erase":
      return { tool, o: { strokes: [], brush: 0.03, mode: "brush" } };
    case "qr":
      return { tool, o: QR_DEFAULT };
  }
}
const QR_DEFAULT = {
  kind: "url",
  url: "https://example.com",
  text: "Hello from Dotboard",
  wifi: { ssid: "", pass: "", sec: "WPA", hidden: false },
  vcard: { name: "", org: "", phone: "", email: "", url: "" },
  fg: "#171e19",
  bg: "#ffffff",
  dots: "square",
  corners: "square",
  margin: 4
};
async function loadSrc(src) {
  const blob = await (await fetch(src)).blob();
  if (blob.type !== "image/svg+xml") {
    try {
      const b = await createImageBitmap(blob);
      return { img: b, w: b.width, h: b.height, blob };
    } catch {
    }
  }
  const img = new Image();
  img.src = src;
  await img.decode();
  return { img, w: img.naturalWidth || 512, h: img.naturalHeight || 512, blob };
}
const closeSrc = (s) => s && "close" in s.img && s.img.close();
const toDataUrl = (b) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});
const extOf = (mime) => mime === "image/jpeg" ? "jpg" : mime.split("/")[1] ?? "png";
const baseName = (e) => (e.file?.name ?? e.name ?? "image").replace(/\.[^.]+$/, "");
function outName(src, spec, o, mime) {
  if (spec.tool === "qr") return `qr-code.${extOf(mime)}`;
  const b = src ? baseName(src) : "image";
  const SFX = { frame: "framed", mark: "watermarked", palette: "palette", icons: "icons", meta: "clean", redact: "redacted", erase: "removed" };
  return `${b}-${SFX[spec.tool] ?? o.key}.${extOf(mime)}`;
}
const canvasEl = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const logoId = (spec) => spec.tool === "mark" && spec.o.kind === "logo" ? spec.o.logo : spec.tool === "qr" ? spec.o.logo : void 0;
async function render(src, spec, els) {
  const s = src ? await loadSrc(src.src) : null;
  let logo = null;
  try {
    const lid = logoId(spec);
    if (lid) {
      const L = els.find((e) => e.id === lid && e.type === "image");
      if (L) logo = await loadSrc(L.src);
    }
    if (spec.tool === "mark" || spec.tool === "palette" || spec.tool === "icons") await document.fonts?.load(`700 40px "Satoshi"`).catch(() => {
    });
    const env = { canvas: canvasEl, srcMime: src?.file?.mime ?? s?.blob.type ?? "", logo, srcBlob: s?.blob ?? null };
    const outs = await renderFx(s ?? { img: canvasEl(1, 1), w: 1, h: 1 }, spec, env);
    return Promise.all(outs.map(async (o) => ({ ...o, src: await toDataUrl(o.blob) })));
  } finally {
    closeSrc(s);
    closeSrc(logo);
  }
}
function withPatch(spec, o) {
  if (spec.tool === "palette") return { ...spec, o: { ...spec.o, colors: o.colors ?? [] } };
  return o.patch ? { ...spec, o: { ...spec.o, ...o.patch } } : spec;
}
async function makeQrCard(at, zoom) {
  const spec = defaults("qr");
  const outs = await render(null, spec, []);
  const o = outs[0];
  const size = 320 / zoom;
  const name = outName(null, spec, o, o.blob.type);
  return {
    id: uid(),
    type: "image",
    src: o.src,
    x: at.x - size / 2,
    y: at.y - size / 2,
    w: size,
    h: size,
    rotation: 0,
    name,
    file: { name, mime: o.blob.type, size: o.blob.size, pw: o.w, ph: o.h },
    fx: { ...withPatch(spec, o), from: "", set: uid(), idx: 0, key: o.key }
  };
}
function layout(src, spec, outs, z) {
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  if (spec.tool === "grid") {
    const cols = spec.o.mode === "carousel" ? outs.length : 3;
    const tw = Math.max(src.w / Math.min(cols, 5), 110 / z);
    const k2 = tw / outs[0].w, gx = 64 / z, gy = 56 / z;
    return outs.map((o2, i) => ({ x: i % cols * (tw + gx), y: Math.floor(i / cols) * (o2.h * k2 + gy), w: o2.w * k2, h: o2.h * k2 }));
  }
  if (spec.tool === "crop") {
    const B = Math.min(Math.max(Math.min(src.w, src.h) * 0.6, 150 / z), 320 / z);
    const cols = narrow ? 2 : 4, gx = 70 / z, gy = 60 / z;
    const boxes = outs.map((o2) => {
      const k2 = Math.min(B / o2.w, B / o2.h);
      return { w: o2.w * k2, h: o2.h * k2 };
    });
    const res = [];
    let y = 0;
    for (let r = 0; r * cols < boxes.length; r++) {
      const row2 = boxes.slice(r * cols, r * cols + cols);
      let x = 0;
      for (const b of row2) {
        res.push({ x, y, ...b });
        x += b.w + gx;
      }
      y += Math.max(...row2.map((b) => b.h)) + gy;
    }
    return res;
  }
  if (spec.tool === "webset") {
    const maxW = Math.max(...outs.map((o2) => o2.w));
    const k2 = Math.min(Math.max(src.w, 240 / z), 360 / z) / maxW;
    const gx = 60 / z, maxH = Math.max(...outs.map((o2) => o2.h * k2));
    let x = 0;
    return outs.map((o2) => {
      const w = Math.max(o2.w * k2, 40 / z), h = o2.h / o2.w * w;
      const b = { x, y: maxH - h, w, h };
      x += w + gx;
      return b;
    });
  }
  const o = outs[0];
  let k = src.w / (src.file?.pw || o.w);
  if (spec.tool === "frame") k = Math.min(k, Math.max(src.w, src.h) * 1.25 / Math.max(o.w, o.h));
  if (spec.tool === "palette" || spec.tool === "icons") k = Math.max(src.w, 300 / z) / o.w;
  return [{ x: 0, y: 0, w: o.w * k, h: o.h * k }];
}
function setSig(c, byId) {
  const s = byId.get(c.fx.from);
  const spec = { tool: c.fx.tool, o: c.fx.o };
  const o = sigOpts(spec);
  const lid = logoId(spec);
  const L = lid ? byId.get(lid) : void 0;
  const tag = (e) => e && e.type === "image" ? `${e.src.length}:${e.src.slice(-24)}` : "-";
  return JSON.stringify([c.fx.tool, o, tag(s), tag(L)]);
}
function screenRect(el, v) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}
const seg = (on) => `flex-1 whitespace-nowrap rounded-lg px-1 py-1 text-[11px] font-medium ${on ? "bg-fx text-on-accent" : "text-fg hover:bg-hover"}`;
const row = "mt-2 flex items-center gap-2";
function Slider({ label, value, min, max, step = 1, fmt, onChange }) {
  return /* @__PURE__ */ jsxs("label", { className: row, children: [
    /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: label }),
    /* @__PURE__ */ jsx("input", { type: "range", min, max, step, value, onChange: (e) => onChange(+e.target.value), className: "min-w-0 flex-1 accent-fx" }),
    /* @__PURE__ */ jsx("span", { className: "w-9 text-right tabular-nums text-fg", children: fmt ? fmt(value) : value })
  ] });
}
function Segs({ label, value, opts, onChange }) {
  return /* @__PURE__ */ jsxs("div", { className: label ? row : "flex", children: [
    label && /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: label }),
    /* @__PURE__ */ jsx("div", { className: "flex flex-1 gap-1 rounded-xl bg-hover p-0.5", children: opts.map(([k, l]) => /* @__PURE__ */ jsx("button", { className: seg(value === k), onClick: () => onChange(k), children: l }, String(k))) })
  ] });
}
const rgbOf = (h) => {
  const v = parseInt(h.slice(1), 16);
  return [v >> 16, v >> 8 & 255, v & 255];
};
function hslOf(h) {
  const [r, g, b] = rgbOf(h).map((x) => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hue = 0;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) hue = mx === r ? (g - b) / d % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((hue * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}
const rgbStr = (h) => `rgb(${rgbOf(h).join(", ")})`;
const hslStr = (h) => {
  const [a, b, c] = hslOf(h);
  return `hsl(${a}, ${b}%, ${c}%)`;
};
function paletteExports(cols) {
  const css = `:root {
${cols.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n")}
}`;
  const tw = `// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        palette: {
${cols.map((c, i) => `          ${(i + 1) * 100}: "${c}",`).join("\n")}
        },
      },
    },
  },
};`;
  const json = JSON.stringify(cols.map((c) => ({ hex: c, rgb: rgbOf(c), hsl: hslOf(c) })), null, 2);
  return { css, tw, json };
}
function saveFile(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2e4);
}
function websetSnippet(cards) {
  const list = [...cards].sort((a, b) => a.file.pw - b.file.pw);
  const srcset = list.map((c) => `${c.file.name} ${c.file.pw}w`).join(",\n            ");
  const big = list[list.length - 1];
  const mid = list.find((c) => c.file.pw >= 960) ?? big;
  const sizes = `(max-width: ${big.file.pw}px) 100vw, ${big.file.pw}px`;
  return `<picture>
  <source type="${big.file.mime}"
          srcset="${srcset}"
          sizes="${sizes}">
  <img src="${mid.file.name}"
       srcset="${srcset}"
       sizes="${sizes}"
       width="${big.file.pw}" height="${big.file.ph}" alt="" loading="lazy" decoding="async">
</picture>`;
}
const field = "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none";
function Draft({ value, onCommit, label, placeholder }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return /* @__PURE__ */ jsx(
    "input",
    {
      value: v,
      "aria-label": label,
      placeholder,
      onChange: (e) => setV(e.target.value),
      onBlur: () => onCommit(v),
      onKeyDown: (e) => e.key === "Enter" && onCommit(v),
      className: field
    }
  );
}
function CreatorChrome({
  elements,
  selected,
  view,
  dragging,
  api,
  autoFx,
  onAutoFx
}) {
  const [menu, setMenu] = useState(null);
  const [busy, setBusyState] = useState(() => /* @__PURE__ */ new Set());
  const [ghost, setGhost] = useState(null);
  const sigs = useRef(/* @__PURE__ */ new Map());
  const timers = useRef(/* @__PURE__ */ new Map());
  const seq = useRef(/* @__PURE__ */ new Map());
  const setBusy = (k, on) => setBusyState((s) => {
    const n = new Set(s);
    if (on) n.add(k);
    else n.delete(k);
    return n;
  });
  const byId = new Map(elements.map((e) => [e.id, e]));
  const fxCards = elements.filter(isFx);
  const start = async (srcId, tool) => {
    const src = api.els().find((e) => e.id === srcId && e.type === "image");
    if (!src) return;
    const spec0 = defaults(tool);
    const set = uid();
    setBusy(srcId, true);
    try {
      const outs = await render(src, spec0, api.els());
      const spec = withPatch(spec0, outs[0]);
      const boxes = layout(src, spec, outs, api.view().zoom);
      const ub = unionBounds(boxes.map((b, i) => ({ id: String(i), type: "image", src: "", ...b, rotation: 0 })));
      const at = api.spot(src, ub.w, ub.h);
      const cards = outs.map((o, i) => {
        const mime = o.blob.type;
        const name = outName(src, spec, o, mime);
        return {
          id: uid(),
          type: "image",
          src: o.src,
          x: at.x + boxes[i].x,
          y: at.y + boxes[i].y,
          w: boxes[i].w,
          h: boxes[i].h,
          rotation: 0,
          name,
          file: { name, mime, size: o.blob.size, pw: o.w, ph: o.h },
          fx: { ...spec, from: srcId, set, idx: i, key: o.key }
        };
      });
      const all = new Map([...api.els(), ...cards].map((e) => [e.id, e]));
      sigs.current.set(set, setSig(cards[0], all));
      api.addOutputs(src, cards);
    } catch (err) {
      api.showError(`${FX_LABEL[tool]} failed: ${err?.message || "unknown error"}`);
    } finally {
      setBusy(srcId, false);
    }
  };
  const autoDone = useRef(/* @__PURE__ */ new Set());
  useEffect(() => {
    if (!autoFx || autoDone.current.has(autoFx.id) || !elements.some((e) => e.id === autoFx.id)) return;
    autoDone.current.add(autoFx.id);
    onAutoFx?.();
    void start(autoFx.id, autoFx.tool);
  }, [autoFx, elements]);
  const rerender = async (set) => {
    const token = (seq.current.get(set) ?? 0) + 1;
    seq.current.set(set, token);
    const els0 = api.els();
    const cards = els0.filter((e) => isFx(e) && e.fx.set === set).sort((a, b) => a.fx.idx - b.fx.idx);
    if (!cards.length) return;
    const first = cards[0];
    const src = els0.find((e) => e.id === first.fx.from && e.type === "image" && !e.hidden) ?? null;
    if (!src && first.fx.tool !== "qr") return;
    const spec = { tool: first.fx.tool, o: first.fx.o };
    setBusy(set, true);
    try {
      const outs = await render(src, spec, els0);
      if (seq.current.get(set) !== token) return;
      const els = api.els();
      const live = els.filter((e) => isFx(e) && e.fx.set === set).sort((a, b) => a.fx.idx - b.fx.idx);
      if (!live.length) return;
      const cur = withPatch({ tool: live[0].fx.tool, o: live[0].fx.o }, outs[0]);
      const mk = (o, i, box, id) => {
        const name = outName(src, cur, o, o.blob.type);
        return {
          id,
          type: "image",
          src: o.src,
          ...box,
          rotation: 0,
          name,
          file: { name, mime: o.blob.type, size: o.blob.size, pw: o.w, ph: o.h },
          fx: { ...cur, from: src?.id ?? "", set, idx: i, key: o.key }
        };
      };
      let next;
      if (outs.length === 1 && live.length === 1) {
        const e = live[0];
        const k = e.w / (e.file.pw || outs[0].w);
        const box = { x: e.x, y: e.y, w: outs[0].w * k, h: outs[0].h * k };
        const upd = { ...e, ...mk(outs[0], 0, box, e.id), hidden: e.hidden, locked: e.locked };
        next = els.map((x) => x.id === e.id ? upd : x);
      } else {
        const ub = unionBounds(live);
        const boxes = layout(src, cur, outs, api.view().zoom);
        const byKey = new Map(live.map((c) => [c.fx.key, c]));
        const made = outs.map((o, i) => mk(o, i, { ...boxes[i], x: ub.x + boxes[i].x, y: ub.y + boxes[i].y }, byKey.get(o.key)?.id ?? uid()));
        const firstIdx = els.findIndex((x) => x.id === live[0].id);
        const rest = els.filter((x) => !(isFx(x) && x.fx.set === set));
        const at = Math.min(firstIdx, rest.length);
        next = [...rest.slice(0, at), ...made, ...rest.slice(at)];
        const sel = selected.filter((id) => next.some((x) => x.id === id));
        if (!sel.length && selected.some((id) => live.some((c) => c.id === id))) api.select([made[0].id]);
      }
      api.set(next);
    } catch (err) {
      if (seq.current.get(set) === token) api.showError(`Couldn't update ${FX_LABEL[first.fx.tool]}: ${err?.message || "unknown error"}`);
    } finally {
      if (seq.current.get(set) === token) setBusy(set, false);
    }
  };
  useEffect(() => {
    const seen = /* @__PURE__ */ new Set();
    for (const c of fxCards) {
      if (seen.has(c.fx.set)) continue;
      seen.add(c.fx.set);
      const sig = setSig(c, byId);
      const prev = sigs.current.get(c.fx.set);
      if (prev === sig) continue;
      sigs.current.set(c.fx.set, sig);
      if (prev === void 0) continue;
      clearTimeout(timers.current.get(c.fx.set));
      timers.current.set(c.fx.set, setTimeout(() => rerender(c.fx.set), 180));
    }
  }, [elements]);
  const patch = (set, p) => {
    const els = api.els();
    api.update(els.map((e) => isFx(e) && e.fx.set === set ? { ...e, fx: { ...e.fx, o: { ...e.fx.o, ...p } } } : e), `fx-${set}`);
  };
  const zipSet = async (set) => {
    const cards = api.els().filter((e) => isFx(e) && e.fx.set === set).sort((a, b) => a.fx.idx - b.fx.idx);
    const files = {};
    for (const c of cards) files[c.file.name] = new Uint8Array(await (await fetch(c.src)).arrayBuffer());
    if (cards[0].fx.tool === "webset") files["picture-snippet.html"] = new TextEncoder().encode(websetSnippet(cards) + "\n");
    const zip = zipSync(files, { level: 0 });
    const src = byId.get(cards[0].fx.from);
    const t = cards[0].fx.tool;
    saveFile(new Blob([zip], { type: "application/zip" }), `${src && src.type === "image" ? baseName(src) : "dotboard"}-${t === "grid" ? "tiles" : t === "webset" ? "web" : "sizes"}.zip`);
  };
  const zipIcons = async (card) => {
    const src = byId.get(card.fx.from);
    if (!src || src.type !== "image") return;
    setBusy(card.fx.set, true);
    try {
      const s = await loadSrc(src.src);
      try {
        const { iconFiles } = await import("./dev-core-Cd9_2z8G.js");
        const files = await iconFiles(s, card.fx.o, { canvas: canvasEl, srcMime: s.blob.type }, baseName(src));
        saveFile(new Blob([zipSync(files, { level: 6 })], { type: "application/zip" }), `${baseName(src)}-icons.zip`);
      } finally {
        closeSrc(s);
      }
    } catch (err) {
      api.showError(`Couldn't build the icon pack: ${err?.message || "unknown error"}`);
    } finally {
      setBusy(card.fx.set, false);
    }
  };
  const downloadSvg = async (card) => {
    const o = card.fx.o;
    const { qrSvg } = await import("./qr-core-CYWtZM1t.js");
    const L = o.logo ? byId.get(o.logo) : void 0;
    let logo = null;
    if (L && L.type === "image") {
      const s = await loadSrc(L.src);
      logo = { href: L.src.startsWith("data:") ? L.src : await toDataUrl(s.blob), w: s.w, h: s.h };
      closeSrc(s);
    }
    saveFile(new Blob([qrSvg(o, logo)], { type: "image/svg+xml" }), "qr-code.svg");
  };
  const copy = (text, what) => {
    navigator.clipboard?.writeText(text).then(() => api.showInfo(`Copied ${what}`), () => api.showError("Couldn't copy — your browser blocked the clipboard"));
  };
  const dragSwatch = (color, e) => {
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      setGhost({ color, x: ev.clientX, y: ev.clientY });
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setGhost(null);
      if (!moved) return copy(color, color);
      const under = document.elementsFromPoint(ev.clientX, ev.clientY);
      if (under.some((n) => n.closest("[data-fx-panel]"))) return;
      const v = api.view();
      const els = api.els();
      const hitId = under.map((n) => n.closest("[data-id]")?.getAttribute("data-id")).find((id) => id && els.some((x) => x.id === id));
      const hit = hitId ? els.find((x) => x.id === hitId) : void 0;
      if (hit && (hit.type === "shape" || hit.type === "text" || hit.type === "icon") && !hit.locked) {
        api.update(els.map((x) => x.id !== hit.id ? x : x.type === "shape" ? { ...x, fill: color } : { ...x, color }));
        api.select([hit.id]);
        return;
      }
      const s = 120 / v.zoom;
      const wx = (ev.clientX - v.x) / v.zoom, wy = (ev.clientY - v.y) / v.zoom;
      const sh = { id: uid(), type: "shape", kind: "rect", x: wx - s / 2, y: wy - s / 2, w: s, h: s, rotation: 0, fill: color, stroke: color, strokeWidth: 0, radius: 12 / v.zoom, name: `Colour ${color}` };
      api.update([...els, sh]);
      api.select([sh.id]);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const dragFocal = (set, src, e) => {
    e.preventDefault();
    e.stopPropagation();
    const r = screenRect(src, api.view());
    const at = (ev) => ({
      fx: Math.round(Math.min(1, Math.max(0, (ev.clientX - r.x) / r.w)) * 1e3) / 1e3,
      fy: Math.round(Math.min(1, Math.max(0, (ev.clientY - r.y) / r.h)) * 1e3) / 1e3
    });
    const move = (ev) => patch(set, at(ev));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    patch(set, at(e));
  };
  const [drawing, setDrawing] = useState(null);
  const dragRedact = (set, src, boxes, e) => {
    e.preventDefault();
    e.stopPropagation();
    const r = screenRect(src, api.view());
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const x0 = clamp((e.clientX - r.x) / r.w), y0 = clamp((e.clientY - r.y) / r.h);
    let b = { x: x0, y: y0, w: 0, h: 0 };
    const move = (ev) => {
      const x1 = clamp((ev.clientX - r.x) / r.w), y1 = clamp((ev.clientY - r.y) / r.h);
      b = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
      setDrawing({ set, b });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrawing(null);
      if (b.w * r.w < 4 || b.h * r.h < 4) return;
      const rd = (v) => Math.round(v * 1e4) / 1e4;
      patch(set, { boxes: [...boxes, { x: rd(b.x), y: rd(b.y), w: rd(b.w), h: rd(b.h) }] });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const [painting, setPainting] = useState(null);
  const [brushAt, setBrushAt] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  useEffect(() => onInpaintStatus(setAiStatus), []);
  const paintMask = (set, src, o, e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const r = screenRect(src, api.view());
    const rd = (v) => Math.round(Math.min(1, Math.max(0, v)) * 1e4) / 1e4;
    const at = (ev) => [rd((ev.clientX - r.x) / r.w), rd((ev.clientY - r.y) / r.h)];
    let k = { r: o.brush, pts: at(e), ...o.mode === "eraser" ? { erase: true } : {} };
    let lx = e.clientX, ly = e.clientY;
    setPainting({ set, k });
    const move = (ev) => {
      setBrushAt({ x: ev.clientX - r.x, y: ev.clientY - r.y });
      if (Math.hypot(ev.clientX - lx, ev.clientY - ly) < 3) return;
      lx = ev.clientX;
      ly = ev.clientY;
      k = { ...k, pts: [...k.pts, ...at(ev)] };
      setPainting({ set, k });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setPainting(null);
      if (k.erase && !o.strokes.some((s) => !s.erase)) return;
      patch(set, { strokes: [...o.strokes, k] });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const maskCanvas = useRef(null);
  const W = typeof window === "undefined" ? 1e3 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const selOne = selected.length === 1 ? byId.get(selected[0]) : void 0;
  const selImg = selOne && selOne.type === "image" && !selOne.hidden && !selOne.locked ? selOne : void 0;
  const selFx = selImg && isFx(selImg) ? selImg : void 0;
  const menuEl = menu ? byId.get(menu) : void 0;
  const focalCard = selFx?.fx.tool === "crop" ? selFx : selImg ? [...fxCards].reverse().find((c) => c.fx.tool === "crop" && c.fx.from === selImg.id) : void 0;
  const redactCard = selFx?.fx.tool === "redact" ? selFx : void 0;
  const eraseCard = selFx?.fx.tool === "erase" ? selFx : void 0;
  const eraseSrc = eraseCard ? byId.get(eraseCard.fx.from) : void 0;
  const eraseRect = eraseSrc && eraseSrc.type === "image" && !eraseSrc.hidden ? screenRect(eraseSrc, view) : null;
  const eraseStrokes = eraseCard ? [...eraseCard.fx.o.strokes, ...painting?.set === eraseCard.fx.set ? [painting.k] : []] : null;
  useEffect(() => {
    const cv = maskCanvas.current;
    if (!cv || !eraseRect || !eraseStrokes) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(eraseRect.w * dpr)), h = Math.max(1, Math.round(eraseRect.h * dpr));
    if (cv.width !== w || cv.height !== h) Object.assign(cv, { width: w, height: h });
    const g = cv.getContext("2d");
    g.clearRect(0, 0, w, h);
    drawStrokes(g, eraseStrokes, w, h, 1, 0, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#ef4444";
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";
  });
  const panel = (() => {
    if (!selFx || dragging) return null;
    const el = selFx;
    const fx = el.fx;
    const set = fx.set;
    const src = byId.get(fx.from);
    const live = fx.tool === "qr" || src && src.type === "image" && !src.hidden;
    const others = elements.filter((e) => e.type === "image" && !e.hidden && e.id !== fx.from && !(isFx(e) && e.fx.set === set));
    const setCards = fxCards.filter((c) => c.fx.set === set);
    const n = setCards.length;
    const ub = unionBounds(fx.tool === "erase" && src && src.type === "image" ? [...setCards, src] : setCards) ?? bounds(el);
    const r = { x: ub.x * view.zoom + view.x, y: ub.y * view.zoom + view.y, w: ub.w * view.zoom, h: ub.h * view.zoom };
    const pw = Math.min(310, W - 16);
    const PH = fx.tool === "qr" ? 560 : fx.tool === "erase" ? 270 : fx.tool === "palette" || fx.tool === "meta" ? 470 : fx.tool === "crop" || fx.tool === "webset" ? 400 : 380;
    const below = r.y + r.h + 18 <= H - PH;
    const right = !below && r.x + r.w + 70 + pw <= W - 80;
    const leftSide = !below && !right && r.x - 24 - pw >= 8;
    const beside = right || leftSide;
    const left = right ? r.x + r.w + 70 : leftSide ? r.x - 24 - pw : Math.max(8, Math.min(
      r.x,
      W - pw - 84
      /* clear the right tool rail */
    ));
    const top = below ? Math.max(8, r.y + r.h + 18) : beside ? Math.min(Math.max(70, r.y), Math.max(70, H - PH)) : Math.max(70, H - PH);
    const P = (p) => patch(set, p);
    let body = null;
    if (!live) body = /* @__PURE__ */ jsx("p", { children: "The source image was deleted, so settings are locked." });
    else if (fx.tool === "frame") {
      const o = fx.o;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-1.5", children: [
          Object.entries(GRADIENTS).map(([k, g]) => /* @__PURE__ */ jsx(
            "button",
            {
              title: g.label,
              "aria-label": `${g.label} background`,
              onClick: () => P({ bg: k }),
              className: `h-7 w-7 rounded-lg border-2 ${o.bg === k ? "border-fg" : "border-transparent"}`,
              style: { background: `linear-gradient(${g.a}deg, ${g.stops.join(", ")})` }
            },
            k
          )),
          /* @__PURE__ */ jsx("button", { title: "Solid colour", "aria-label": "Solid background", onClick: () => P({ bg: "solid" }), className: `h-7 w-7 rounded-lg border-2 ${o.bg === "solid" ? "border-fg" : "border-line"}`, style: { background: o.color } }),
          /* @__PURE__ */ jsx("button", { title: "Transparent", "aria-label": "Transparent background", onClick: () => P({ bg: "transparent" }), className: `h-7 w-7 rounded-lg border-2 bg-[repeating-conic-gradient(#bbb_0_25%,#eee_0_50%)] bg-[length:10px_10px] ${o.bg === "transparent" ? "border-fg" : "border-line"}` }),
          /* @__PURE__ */ jsx("button", { title: "Blurred image", "aria-label": "Blurred image background", onClick: () => P({ bg: "blur" }), className: `flex h-7 w-7 items-center justify-center rounded-lg border-2 bg-hover ${o.bg === "blur" ? "border-fg" : "border-line"}`, children: /* @__PURE__ */ jsx(Droplets, { size: 13, className: "text-fg" }) }),
          o.bg === "solid" && /* @__PURE__ */ jsx("input", { type: "color", value: o.color, onChange: (e) => P({ color: e.target.value }), "aria-label": "Background colour", className: "h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0" })
        ] }),
        /* @__PURE__ */ jsx(Segs, { label: "Frame", value: o.chrome, onChange: (v) => P({ chrome: v }), opts: [["none", "None"], ["browser-light", "Light"], ["browser-dark", "Dark"], ["mac", "macOS"], ["phone", "Phone"]] }),
        /* @__PURE__ */ jsx(Slider, { label: "Padding", value: o.pad, min: 0, max: 30, onChange: (v) => P({ pad: v }) }),
        /* @__PURE__ */ jsx(Slider, { label: "Corners", value: o.radius, min: 0, max: 60, onChange: (v) => P({ radius: v }) }),
        /* @__PURE__ */ jsx(Slider, { label: "Shadow", value: o.shadow, min: 0, max: 100, onChange: (v) => P({ shadow: v }) }),
        /* @__PURE__ */ jsxs("label", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Size" }),
          /* @__PURE__ */ jsx("select", { value: o.size, onChange: (e) => P({ size: e.target.value }), className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none", children: Object.entries(FRAME_SIZES).map(([k, s]) => /* @__PURE__ */ jsxs("option", { value: k, children: [
            s.label,
            s.w ? ` · ${s.w}×${s.h}` : ""
          ] }, k)) })
        ] })
      ] });
    } else if (fx.tool === "grid") {
      const o = fx.o;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Segs, { value: o.mode, onChange: (v) => P({ mode: v }), opts: [["carousel", "Carousel slides"], ["grid", "Profile grid"]] }),
        o.mode === "carousel" ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(Slider, { label: "Slides", value: o.slides, min: 2, max: 10, onChange: (v) => P({ slides: v }) }),
          /* @__PURE__ */ jsx(Segs, { label: "Slide size", value: o.ratio, onChange: (v) => P({ ratio: v }), opts: [["portrait", "1080×1350"], ["square", "1080×1080"]] })
        ] }) : /* @__PURE__ */ jsx(Segs, { label: "Grid", value: o.rows, onChange: (v) => P({ rows: v }), opts: [[1, "3×1"], [2, "3×2"], [3, "3×3"]] }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: o.mode === "carousel" ? "Numbered left to right — post them in that order." : "Numbered in posting order: post 1 first (bottom-right), so the grid lines up on your profile." })
      ] });
    } else if (fx.tool === "crop") {
      const o = fx.o;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-x-2 gap-y-1", children: CROP_SIZES.map((s) => /* @__PURE__ */ jsxs("label", { className: "flex cursor-pointer items-center gap-1.5 truncate text-[11px] text-fg", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              className: "accent-fx",
              checked: o.sizes.includes(s.k),
              onChange: (e) => {
                const sizes = e.target.checked ? CROP_SIZES.filter((c) => c.k === s.k || o.sizes.includes(c.k)).map((c) => c.k) : o.sizes.filter((k) => k !== s.k);
                if (sizes.length) P({ sizes });
              }
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "truncate", children: s.label })
        ] }, s.k)) }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: "Drag the green dot on the source image to choose what stays in frame." }),
        (o.fx !== 0.5 || o.fy !== 0.5) && /* @__PURE__ */ jsx("button", { onClick: () => P({ fx: 0.5, fy: 0.5 }), className: "mt-1 text-[11px] text-fg underline", children: "Re-centre" })
      ] });
    } else if (fx.tool === "mark") {
      const o = fx.o;
      const logos = elements.filter((e) => e.type === "image" && !e.hidden && e.id !== fx.from && !(isFx(e) && e.fx.set === set));
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Segs, { value: o.kind, onChange: (v) => P({ kind: v, ...v === "logo" && !o.logo && logos[0] ? { logo: logos[0].id } : {} }), opts: [["text", "Text"], ["logo", "Logo"]] }),
        o.kind === "text" ? /* @__PURE__ */ jsxs("div", { className: row, children: [
          /* @__PURE__ */ jsx("input", { value: o.text, maxLength: 80, onChange: (e) => P({ text: e.target.value }), "aria-label": "Watermark text", className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none" }),
          /* @__PURE__ */ jsx("input", { type: "color", value: o.color, onChange: (e) => P({ color: e.target.value }), "aria-label": "Text colour", className: "h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" })
        ] }) : logos.length ? /* @__PURE__ */ jsxs("label", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Logo" }),
          /* @__PURE__ */ jsxs("select", { value: o.logo ?? "", onChange: (e) => P({ logo: e.target.value }), className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none", children: [
            !o.logo && /* @__PURE__ */ jsx("option", { value: "", children: "Pick an image card…" }),
            logos.map((l) => /* @__PURE__ */ jsx("option", { value: l.id, children: l.file?.name ?? l.name ?? "Image" }, l.id))
          ] })
        ] }) : /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: "Add your logo to the board as an image, then pick it here." }),
        /* @__PURE__ */ jsxs("div", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Position" }),
          /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-0.5 rounded-lg bg-hover p-0.5", children: MARK_POS.map((p) => /* @__PURE__ */ jsx("button", { "aria-label": `Position ${p}`, onClick: () => P({ pos: p }), className: `h-5 w-5 rounded ${o.pos === p ? "bg-fx" : "hover:bg-line"}`, children: /* @__PURE__ */ jsx("span", { className: `mx-auto block h-1.5 w-1.5 rounded-full ${o.pos === p ? "bg-on-accent" : "bg-muted"}` }) }, p)) }),
          /* @__PURE__ */ jsx("button", { onClick: () => P({ pos: "tile" }), className: `ml-auto rounded-lg px-2.5 py-1 text-[11px] font-medium ${o.pos === "tile" ? "bg-fx text-on-accent" : "bg-hover text-fg"}`, children: "Tiled" })
        ] }),
        /* @__PURE__ */ jsx(Slider, { label: "Opacity", value: Math.round(o.opacity * 100), min: 5, max: 100, onChange: (v) => P({ opacity: v / 100 }) }),
        /* @__PURE__ */ jsx(Slider, { label: "Size", value: o.size, min: 4, max: 80, fmt: (v) => `${v}%`, onChange: (v) => P({ size: v }) }),
        /* @__PURE__ */ jsx(Slider, { label: "Rotation", value: o.rotation, min: -90, max: 90, fmt: (v) => `${v}°`, onChange: (v) => P({ rotation: v }) }),
        o.pos !== "tile" && /* @__PURE__ */ jsx(Slider, { label: "Margin", value: o.margin, min: 0, max: 20, fmt: (v) => `${v}%`, onChange: (v) => P({ margin: v }) })
      ] });
    } else if (fx.tool === "palette") {
      const o = fx.o;
      const ex = paletteExports(o.colors);
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Slider, { label: "Colours", value: o.count, min: 5, max: 10, onChange: (v) => P({ count: v }) }),
        /* @__PURE__ */ jsx("div", { className: "mt-2 max-h-[190px] space-y-1 overflow-y-auto pr-0.5", children: o.colors.map((c) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-[11px]", children: [
          /* @__PURE__ */ jsx("div", { title: "Drag onto the board (or onto a shape) · click to copy", onPointerDown: (e) => dragSwatch(c, e), className: "h-6 w-6 shrink-0 cursor-grab touch-none rounded-md border border-line", style: { background: c } }),
          /* @__PURE__ */ jsx("button", { onClick: () => copy(c, c), className: "w-[58px] shrink-0 text-left font-semibold text-fg hover:underline", children: c.toUpperCase() }),
          /* @__PURE__ */ jsx("button", { onClick: () => copy(rgbStr(c), rgbStr(c)), className: "min-w-0 truncate text-left tabular-nums hover:text-fg", children: rgbOf(c).join(", ") }),
          /* @__PURE__ */ jsxs("button", { onClick: () => copy(hslStr(c), hslStr(c)), className: "ml-auto shrink-0 tabular-nums hover:text-fg", children: [
            hslOf(c)[0],
            "° ",
            hslOf(c)[1],
            "% ",
            hslOf(c)[2],
            "%"
          ] })
        ] }, c)) }),
        /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[10.5px]", children: "Click a value to copy. Drag a swatch onto the board for a colour fill, or onto a shape to recolour it." }),
        /* @__PURE__ */ jsx("div", { className: "mt-2 flex gap-1", children: [["CSS", ex.css, "CSS variables"], ["Tailwind", ex.tw, "Tailwind config"], ["JSON", ex.json, "JSON"]].map(([l, t, w]) => /* @__PURE__ */ jsxs("button", { onClick: () => copy(t, w), className: "flex flex-1 items-center justify-center gap-1 rounded-lg border border-line py-1 text-[11px] font-medium text-fg hover:bg-hover", children: [
          /* @__PURE__ */ jsx(Copy, { size: 11 }),
          " ",
          l
        ] }, l)) })
      ] });
    } else if (fx.tool === "icons") {
      const o = fx.o;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Slider, { label: "Padding", value: o.pad, min: 0, max: 30, fmt: (v) => `${v}%`, onChange: (v) => P({ pad: v }) }),
        /* @__PURE__ */ jsx(Slider, { label: "Corners", value: o.radius, min: 0, max: 50, fmt: (v) => `${v}%`, onChange: (v) => P({ radius: v }) }),
        /* @__PURE__ */ jsxs("div", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Background" }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-1 gap-1 rounded-xl bg-hover p-0.5", children: [
            /* @__PURE__ */ jsx("button", { className: seg(o.transparent), onClick: () => P({ transparent: true }), children: "Transparent" }),
            /* @__PURE__ */ jsx("button", { className: seg(!o.transparent), onClick: () => P({ transparent: false }), children: "Colour" })
          ] }),
          /* @__PURE__ */ jsx("input", { type: "color", value: o.bg, onChange: (e) => P({ bg: e.target.value, transparent: false }), "aria-label": "Icon background colour", className: "h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: "ZIP: favicon.ico (16/32/48), PNGs 16, 32, 180 apple-touch, 192, 512, maskable 512, site.webmanifest and a <link> snippet. Apple and maskable icons always get a solid background." }),
        /* @__PURE__ */ jsxs("button", { onClick: () => import("./dev-core-Cd9_2z8G.js").then((m) => copy(m.ICON_SNIPPET, "the <link> snippet")), className: "mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-line py-1 text-[11px] font-medium text-fg hover:bg-hover", children: [
          /* @__PURE__ */ jsx(Copy, { size: 11 }),
          " Copy <link> snippet"
        ] })
      ] });
    } else if (fx.tool === "webset") {
      const o = fx.o;
      const srcW = src && src.type === "image" ? src.file?.pw ?? 0 : 0;
      const skipped = o.widths.filter((w) => srcW && w > srcW);
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("label", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Widths" }),
          /* @__PURE__ */ jsx(Draft, { label: "Widths in pixels", value: o.widths.join(", "), placeholder: "320, 640, 960", onCommit: (v) => {
            const widths = [...new Set(v.split(/[^0-9]+/).map(Number).filter((n2) => n2 >= 16 && n2 <= 8e3))].sort((a, b) => a - b).slice(0, 12);
            if (widths.length && widths.join() !== o.widths.join()) P({ widths });
          } })
        ] }),
        /* @__PURE__ */ jsx(Segs, { label: "Format", value: o.fmt, onChange: (v) => P({ fmt: v }), opts: [["webp", "WebP"], ["avif", "AVIF"], ["jpeg", "JPG"]] }),
        /* @__PURE__ */ jsx(Slider, { label: "Quality", value: Math.round(o.quality * 100), min: 30, max: 100, onChange: (v) => P({ quality: v / 100 }) }),
        skipped.length > 0 && /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[10.5px]", children: [
          "Skipped ",
          skipped.join(", "),
          " — wider than the original (",
          srcW,
          "px); images are never upscaled."
        ] }),
        o.fmt === "avif" && /* @__PURE__ */ jsx("p", { className: "mt-1 text-[10.5px]", children: "AVIF encodes slowly in the browser — give it a few seconds." }),
        /* @__PURE__ */ jsxs("button", { onClick: () => copy(websetSnippet(setCards), "the <picture> snippet"), className: "mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-line py-1 text-[11px] font-medium text-fg hover:bg-hover", children: [
          /* @__PURE__ */ jsx(Copy, { size: 11 }),
          " Copy <picture> / srcset snippet"
        ] })
      ] });
    } else if (fx.tool === "meta") {
      const o = fx.o;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("p", { className: "font-medium text-fg", children: fxLabel(fx) }),
        o.found && o.found.length > 0 ? /* @__PURE__ */ jsx("div", { className: "mt-2 max-h-[220px] space-y-0.5 overflow-y-auto pr-0.5", children: o.found.map(([k, v], i) => /* @__PURE__ */ jsxs("div", { className: "flex gap-2 text-[11px]", children: [
          /* @__PURE__ */ jsx("span", { className: "w-24 shrink-0 truncate", children: k }),
          /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate text-fg line-through decoration-danger/60", children: v })
        ] }, i)) }) : /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: "Nothing to remove — this file carried no EXIF, GPS, XMP or text metadata." }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: o.how === "re-encoded" ? "This format can't be cleaned byte-for-byte, so it was re-encoded as PNG (no metadata survives)." : "Lossless: the image data is untouched; only the metadata blocks were cut out. Colour profile and rotation are kept." })
      ] });
    } else if (fx.tool === "redact") {
      const o = fx.o;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Segs, { label: "Style", value: o.style, onChange: (v) => P({ style: v }), opts: [["pixelate", "Pixelate"], ["blur", "Blur"], ["black", "Black bar"]] }),
        o.style !== "black" && /* @__PURE__ */ jsx(Slider, { label: "Strength", value: o.strength, min: 1, max: 30, onChange: (v) => P({ strength: v }) }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px]", children: "Drag on the original image to add a box. Click × on a box to remove it." }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1.5 flex items-center gap-2", children: [
          /* @__PURE__ */ jsxs("span", { className: "tabular-nums", children: [
            o.boxes.length,
            " area",
            o.boxes.length === 1 ? "" : "s"
          ] }),
          o.boxes.length > 0 && /* @__PURE__ */ jsx("button", { onClick: () => P({ boxes: [] }), className: "ml-auto text-[11px] text-fg underline", children: "Clear all" })
        ] })
      ] });
    } else if (fx.tool === "erase") {
      const o = fx.o;
      const n2 = o.strokes.filter((k) => !k.erase).length;
      const srcW = src && src.type === "image" ? src.file?.pw ?? 0 : 0;
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex gap-1 rounded-xl bg-hover p-0.5", children: [
          /* @__PURE__ */ jsxs("button", { className: `${seg(o.mode === "brush")} flex items-center justify-center gap-1`, onClick: () => P({ mode: "brush" }), children: [
            /* @__PURE__ */ jsx(Brush, { size: 12 }),
            " Brush"
          ] }),
          /* @__PURE__ */ jsxs("button", { className: `${seg(o.mode === "eraser")} flex items-center justify-center gap-1`, onClick: () => P({ mode: "eraser" }), children: [
            /* @__PURE__ */ jsx(Eraser, { size: 12 }),
            " Eraser"
          ] })
        ] }),
        /* @__PURE__ */ jsx(Slider, { label: "Size", value: Math.round(o.brush * 1e3), min: 4, max: 150, fmt: (v) => srcW ? `${Math.round(v / 1e3 * srcW * 2)}` : `${v}`, onChange: (v) => P({ brush: v / 1e3 }) }),
        /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[10.5px]", children: [
          o.mode === "brush" ? "Paint over the person or object on the original image — cover it fully, a little past its edges." : "Drag over painted areas to shrink the mask.",
          " Each stroke fills the area with AI (MI-GAN), on your device."
        ] }),
        busy.has(set) && /* @__PURE__ */ jsxs("div", { className: "mt-2 rounded-lg bg-hover px-2 py-1.5 text-[11px] text-fg", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(Loader2, { size: 12, className: "animate-spin text-fx" }),
            " ",
            aiStatus?.text ?? "Removing…",
            aiStatus && aiStatus.pct >= 0 && aiStatus.text.startsWith("Down") ? ` ${aiStatus.pct}%` : ""
          ] }),
          aiStatus && aiStatus.pct >= 0 && aiStatus.text.startsWith("Down") && /* @__PURE__ */ jsx("div", { className: "mt-1 h-1 overflow-hidden rounded bg-line", children: /* @__PURE__ */ jsx("div", { className: "h-full bg-fx", style: { width: `${aiStatus.pct}%` } }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1.5 flex items-center gap-3", children: [
          /* @__PURE__ */ jsxs("span", { className: "tabular-nums", children: [
            n2,
            " stroke",
            n2 === 1 ? "" : "s"
          ] }),
          o.strokes.length > 0 && /* @__PURE__ */ jsxs("button", { onClick: () => P({ strokes: o.strokes.slice(0, -1) }), className: "ml-auto flex items-center gap-1 text-[11px] text-fg underline", children: [
            /* @__PURE__ */ jsx(Undo2, { size: 11 }),
            " Undo"
          ] }),
          o.strokes.length > 0 && /* @__PURE__ */ jsx("button", { onClick: () => P({ strokes: [] }), className: "text-[11px] text-fg underline", children: "Clear" })
        ] })
      ] });
    } else if (fx.tool === "qr") {
      const o = fx.o;
      const inp = (value, on, label, extra = {}) => /* @__PURE__ */ jsx("input", { value, "aria-label": label, placeholder: label, onChange: (e) => on(e.target.value), className: field, ...extra });
      body = /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Segs, { value: o.kind, onChange: (v) => P({ kind: v }), opts: [["url", "URL"], ["text", "Text"], ["wifi", "Wi-Fi"], ["vcard", "vCard"]] }),
        o.kind === "url" && /* @__PURE__ */ jsx("div", { className: row, children: inp(o.url, (v) => P({ url: v }), "https://…", { maxLength: 1500 }) }),
        o.kind === "text" && /* @__PURE__ */ jsx("textarea", { value: o.text, maxLength: 1500, rows: 3, "aria-label": "Text", onChange: (e) => P({ text: e.target.value }), className: `mt-2 w-full resize-none ${field}` }),
        o.kind === "wifi" && /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("div", { className: row, children: inp(o.wifi.ssid, (v) => P({ wifi: { ...o.wifi, ssid: v } }), "Network name") }),
          o.wifi.sec !== "nopass" && /* @__PURE__ */ jsx("div", { className: row, children: inp(o.wifi.pass, (v) => P({ wifi: { ...o.wifi, pass: v } }), "Password") }),
          /* @__PURE__ */ jsx(Segs, { label: "Security", value: o.wifi.sec, onChange: (v) => P({ wifi: { ...o.wifi, sec: v } }), opts: [["WPA", "WPA/WPA2"], ["WEP", "WEP"], ["nopass", "Open"]] }),
          /* @__PURE__ */ jsxs("label", { className: "mt-1.5 flex items-center gap-1.5 text-[11px]", children: [
            /* @__PURE__ */ jsx("input", { type: "checkbox", className: "accent-fx", checked: o.wifi.hidden, onChange: (e) => P({ wifi: { ...o.wifi, hidden: e.target.checked } }) }),
            " Hidden network"
          ] })
        ] }),
        o.kind === "vcard" && /* @__PURE__ */ jsx("div", { className: "mt-1 grid grid-cols-2 gap-1", children: ["name", "org", "phone", "email", "url"].map((k) => /* @__PURE__ */ jsx(
          "input",
          {
            value: o.vcard[k],
            "aria-label": k,
            placeholder: { name: "Full name", org: "Company", phone: "Phone", email: "Email", url: "Website" }[k],
            onChange: (e) => P({ vcard: { ...o.vcard, [k]: e.target.value } }),
            className: `${field} ${k === "name" ? "col-span-2" : ""}`
          },
          k
        )) }),
        /* @__PURE__ */ jsxs("div", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Colours" }),
          /* @__PURE__ */ jsx("input", { type: "color", value: o.fg, onChange: (e) => P({ fg: e.target.value }), "aria-label": "Code colour", className: "h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0" }),
          /* @__PURE__ */ jsx("input", { type: "color", value: o.bg, onChange: (e) => P({ bg: e.target.value }), "aria-label": "Background colour", className: "h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0" }),
          /* @__PURE__ */ jsx("button", { onClick: () => P({ fg: o.bg, bg: o.fg }), className: "ml-auto text-[11px] text-fg underline", children: "Swap" })
        ] }),
        /* @__PURE__ */ jsx(Segs, { label: "Dots", value: o.dots, onChange: (v) => P({ dots: v }), opts: [["square", "Square"], ["rounded", "Rounded"], ["dots", "Dots"]] }),
        /* @__PURE__ */ jsx(Segs, { label: "Corners", value: o.corners, onChange: (v) => P({ corners: v }), opts: [["square", "Square"], ["rounded", "Rounded"], ["dot", "Circle"]] }),
        /* @__PURE__ */ jsx(Slider, { label: "Margin", value: o.margin, min: 0, max: 8, onChange: (v) => P({ margin: v }) }),
        /* @__PURE__ */ jsxs("label", { className: row, children: [
          /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Logo" }),
          /* @__PURE__ */ jsxs("select", { value: o.logo ?? "", onChange: (e) => P({ logo: e.target.value || void 0 }), className: field, children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "None" }),
            others.map((l) => /* @__PURE__ */ jsx("option", { value: l.id, children: l.file?.name ?? l.name ?? "Image" }, l.id))
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: `mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium ${busy.has(set) ? "bg-hover text-muted" : o.ok ? "bg-fx-tint text-fg" : "bg-danger/15 text-fg"}`, children: busy.has(set) ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(Loader2, { size: 13, className: "animate-spin" }),
          " Checking…"
        ] }) : o.ok ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(CheckCircle2, { size: 13, className: "text-fx" }),
          " Scans OK — decoded back to the same content"
        ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(AlertTriangle, { size: 13, className: "text-danger" }),
          " Doesn't scan — raise contrast, drop the logo or add margin"
        ] }) })
      ] });
    }
    const multi = MULTI.has(fx.tool);
    return /* @__PURE__ */ jsxs("div", { "data-fx-panel": "", className: "pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass", style: { left, top, width: pw }, children: [
      /* @__PURE__ */ jsxs("div", { className: "mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-fg", children: [
        (() => {
          const I = TOOL_ICON[fx.tool];
          return /* @__PURE__ */ jsx(I, { size: 13, className: "text-fx" });
        })(),
        FX_LABEL[fx.tool],
        /* @__PURE__ */ jsxs("span", { className: "ml-auto font-normal tabular-nums text-muted", children: [
          el.file.pw,
          "×",
          el.file.ph,
          " · ",
          fmtSize(el.file.size)
        ] }),
        busy.has(set) && /* @__PURE__ */ jsx(Loader2, { size: 12, className: "animate-spin text-fx" })
      ] }),
      body,
      /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex gap-2", children: [
        fx.tool === "icons" ? /* @__PURE__ */ jsxs("button", { disabled: !live || busy.has(set), onClick: () => zipIcons(el), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-fx py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-60", children: [
          /* @__PURE__ */ jsx(Archive, { size: 14 }),
          " Download ZIP"
        ] }) : /* @__PURE__ */ jsxs("button", { onClick: () => api.download(el.id), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-fx py-1.5 text-sm font-semibold text-on-accent hover:brightness-105", children: [
          /* @__PURE__ */ jsx(Download, { size: 14 }),
          " ",
          fx.tool === "palette" || fx.tool === "qr" ? "PNG" : multi ? "This one" : "Download"
        ] }),
        fx.tool === "qr" && /* @__PURE__ */ jsxs("button", { onClick: () => downloadSvg(el), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm font-medium text-fg hover:bg-hover", children: [
          /* @__PURE__ */ jsx(Download, { size: 14 }),
          " SVG"
        ] }),
        multi && (fx.tool === "webset" || n > 1) && /* @__PURE__ */ jsxs("button", { onClick: () => zipSet(set), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm font-medium text-fg hover:bg-hover", children: [
          /* @__PURE__ */ jsx(Archive, { size: 14 }),
          " All ",
          n,
          " (ZIP)"
        ] })
      ] })
    ] });
  })();
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0 overflow-hidden", children: [
    fxCards.map((c) => {
      if (c.fx.idx !== 0) return null;
      const src = byId.get(c.fx.from);
      if (!src || src.hidden) return null;
      const r = screenRect(c, view);
      if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200) return null;
      const w = wire(src, c, view);
      const n = fxCards.filter((x) => x.fx.set === c.fx.set).length;
      const spec = { tool: c.fx.tool, o: c.fx.o };
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "absolute whitespace-nowrap rounded-xl border border-fx/60 bg-panel/95 px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg",
          style: { left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" },
          children: [
            /* @__PURE__ */ jsxs("div", { className: "font-semibold", children: [
              FX_LABEL[c.fx.tool],
              busy.has(c.fx.set) && /* @__PURE__ */ jsx(Loader2, { size: 11, className: "ml-1.5 inline animate-spin text-fx" })
            ] }),
            /* @__PURE__ */ jsx("div", { children: c.fx.tool === "grid" ? `${n} ${c.fx.o.mode === "carousel" ? "slides" : "posts"}` : c.fx.tool === "crop" ? `${n} size${n === 1 ? "" : "s"}` : c.fx.tool === "webset" ? `${n} width${n === 1 ? "" : "s"} · ${c.fx.o.fmt === "jpeg" ? "JPG" : c.fx.o.fmt.toUpperCase()}` : c.fx.tool === "meta" ? fxLabel(spec) : fxLabel(spec).replace(/^[^·]+· /, "") })
          ]
        },
        c.id
      );
    }),
    selImg && !dragging && selImg.file && !(selFx?.fx.tool === "palette") && (() => {
      const r = screenRect(selImg, view);
      return /* @__PURE__ */ jsx(
        "button",
        {
          "aria-label": "Create (frame, slides, crops, watermark, palette, icons, web sizes, metadata, redact)",
          title: `Create: ${FX_TOOLS.map((t) => t.label).join(", ")}`,
          onClick: () => setMenu(menu === selImg.id ? null : selImg.id),
          disabled: busy.has(selImg.id),
          className: "pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn bg-fx-tint text-fx transition-transform hover:scale-110 disabled:opacity-60",
          style: { left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2 + CREATE_DY },
          children: busy.has(selImg.id) ? /* @__PURE__ */ jsx(Loader2, { size: 15, className: "animate-spin" }) : /* @__PURE__ */ jsx(SlidersHorizontal, { size: 15, strokeWidth: 2.5 })
        }
      );
    })(),
    menuEl && menuEl.type === "image" && (() => {
      const r = screenRect(menuEl, view);
      const mw = 236, mh = Math.min(44 + FX_TOOLS.length * 46, H - 16);
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.max(8, Math.min(Math.max(8, r.y + r.h / 2 + CREATE_DY - mh / 2), H - mh - 8));
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0 z-30", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute z-30 overflow-y-auto rounded-2xl border border-line bg-panel p-1.5 shadow-soft", style: { left, top, width: mw, maxHeight: mh }, role: "menu", children: [
          /* @__PURE__ */ jsx("div", { className: "px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: "Create" }),
          FX_TOOLS.map((t) => {
            const I = TOOL_ICON[t.k];
            return /* @__PURE__ */ jsxs(
              "button",
              {
                role: "menuitem",
                onClick: () => {
                  setMenu(null);
                  start(menuEl.id, t.k);
                },
                className: "flex h-[46px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm text-fg hover:bg-fx-tint hover:text-fx",
                children: [
                  /* @__PURE__ */ jsx(I, { size: 16, className: "shrink-0" }),
                  /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 flex-col", children: [
                    /* @__PURE__ */ jsx("span", { children: t.label }),
                    /* @__PURE__ */ jsx("span", { className: "truncate text-[10.5px] leading-tight opacity-60", children: t.hint })
                  ] })
                ]
              },
              t.k
            );
          })
        ] })
      ] });
    })(),
    focalCard && !dragging && (() => {
      const src = byId.get(focalCard.fx.from);
      if (!src || src.type !== "image" || src.hidden) return null;
      const o = focalCard.fx.o;
      const r = screenRect(src, view);
      const sw = src.file?.pw ?? src.w, sh = src.file?.ph ?? src.h;
      const size = selFx?.fx.tool === "crop" ? CROP_SIZES.find((s) => s.k === selFx.fx.key) : void 0;
      const cr = size ? cropRect(sw, sh, size.w / size.h, o.fx, o.fy) : null;
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        cr && /* @__PURE__ */ jsx("div", { className: "absolute overflow-hidden", style: { left: r.x, top: r.y, width: r.w, height: r.h }, children: /* @__PURE__ */ jsx(
          "div",
          {
            className: "absolute border-2 border-dashed border-fx shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]",
            style: { left: cr.x / sw * r.w, top: cr.y / sh * r.h, width: cr.w / sw * r.w, height: cr.h / sh * r.h }
          }
        ) }),
        /* @__PURE__ */ jsx(
          "div",
          {
            title: "Drag to set the focal point",
            onPointerDown: (e) => dragFocal(focalCard.fx.set, src, e),
            className: "pointer-events-auto absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full border-[3px] border-white bg-fx shadow-[0_0_0_2px_rgba(0,0,0,0.45),0_4px_12px_rgba(0,0,0,0.4)]",
            style: { left: r.x + o.fx * r.w, top: r.y + o.fy * r.h }
          }
        )
      ] });
    })(),
    redactCard && !dragging && (() => {
      const src = byId.get(redactCard.fx.from);
      if (!src || src.type !== "image" || src.hidden) return null;
      const o = redactCard.fx.o;
      const r = screenRect(src, view);
      const set = redactCard.fx.set;
      const live = drawing?.set === set ? drawing.b : null;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          title: "Drag to add a redaction box",
          onPointerDown: (e) => dragRedact(set, src, o.boxes, e),
          className: "pointer-events-auto absolute cursor-crosshair touch-none outline-2 outline-dashed outline-fx",
          style: { left: r.x, top: r.y, width: r.w, height: r.h },
          children: [
            o.boxes.map((b, i) => /* @__PURE__ */ jsx("div", { className: "absolute border-2 border-danger bg-danger/20", style: { left: b.x * r.w, top: b.y * r.h, width: b.w * r.w, height: b.h * r.h }, children: /* @__PURE__ */ jsx(
              "button",
              {
                "aria-label": "Remove box",
                onPointerDown: (e) => e.stopPropagation(),
                onClick: () => patch(set, { boxes: o.boxes.filter((_, k) => k !== i) }),
                className: "absolute -right-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-white shadow",
                children: /* @__PURE__ */ jsx(X, { size: 12, strokeWidth: 3 })
              }
            ) }, i)),
            live && /* @__PURE__ */ jsx("div", { className: "absolute border-2 border-dashed border-danger bg-danger/15", style: { left: live.x * r.w, top: live.y * r.h, width: live.w * r.w, height: live.h * r.h } })
          ]
        }
      );
    })(),
    eraseCard && eraseRect && !dragging && (() => {
      const o = eraseCard.fx.o;
      const set = eraseCard.fx.set;
      const rad = o.brush * eraseRect.w;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          title: o.mode === "brush" ? "Paint over what to remove" : "Erase the mask",
          onPointerDown: (e) => paintMask(set, eraseSrc, o, e),
          onPointerMove: (e) => setBrushAt({ x: e.clientX - eraseRect.x, y: e.clientY - eraseRect.y }),
          onPointerLeave: () => !painting && setBrushAt(null),
          className: "pointer-events-auto absolute cursor-none touch-none overflow-hidden outline-2 outline-dashed outline-fx",
          style: { left: eraseRect.x, top: eraseRect.y, width: eraseRect.w, height: eraseRect.h },
          children: [
            /* @__PURE__ */ jsx("canvas", { ref: maskCanvas, className: "absolute inset-0 h-full w-full opacity-50" }),
            brushAt && /* @__PURE__ */ jsx(
              "div",
              {
                className: `pointer-events-none absolute rounded-full border-2 ${o.mode === "brush" ? "border-white bg-danger/25" : "border-dashed border-white bg-white/20"} shadow-[0_0_0_1px_rgba(0,0,0,0.5)]`,
                style: { left: brushAt.x - rad, top: brushAt.y - rad, width: rad * 2, height: rad * 2 }
              }
            )
          ]
        }
      );
    })(),
    panel,
    ghost && /* @__PURE__ */ jsx("div", { className: "pointer-events-none fixed z-50 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white shadow-soft", style: { left: ghost.x, top: ghost.y, background: ghost.color } })
  ] });
}
export {
  CreatorChrome as default,
  makeQrCard
};
