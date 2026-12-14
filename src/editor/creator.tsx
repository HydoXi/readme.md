// Creator tools on image cards: Screen Frame, Grid & Slide, Multi Crop, Watermark, Palette.
// The create button + tool menu on a selected image, wire labels, option panels and re-rendering.
// Loaded lazily (only once an image is on the board); the pixels are made by creator-core.
import { zipSync } from "fflate";
import {
  Archive, Copy, Crop, Download, Droplets, Grid3x3, Loader2, Palette as PaletteIcon, Stamp, SlidersHorizontal, AppWindow,
  Boxes, Images, ShieldCheck, EyeOff, QrCode, X, CheckCircle2, AlertTriangle, Wand2, Brush, Eraser, Undo2,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { fmtSize } from "./convert";
import { wire } from "./converter";
import { type FxOut, type Src, cropRect, renderFx } from "./creator-core";
import { drawStrokes, onInpaintStatus } from "./inpaint-run";
import { CROP_SIZES, FRAME_SIZES, FX_LABEL, FX_TOOLS, GRADIENTS, MARK_POS, WEBSET_WIDTHS, fxLabel, sigOpts } from "./fx-shared";
import {
  type CropOpts, type El, type FrameOpts, type FxSpec, type FxTool, type GridOpts, type IconOpts, type ImageEl, type ImgFx, type MarkOpts,
  type EraseOpts, type EraseStroke, type PaletteOpts, type QrOpts, type RedactBox, type RedactOpts, type ShapeEl, type View, type WebSetOpts, bounds, uid, unionBounds,
} from "./model";

export type CreatorApi = {
  els: () => El[];
  view: () => View;
  /** Replace the board without an undo step (render results). */
  set: (els: El[]) => void;
  /** Replace the board as one undo step (`key` merges quick slider moves). */
  update: (els: El[], key?: string) => void;
  select: (ids: string[]) => void;
  spot: (cur: El, w: number, h: number) => { x: number; y: number };
  addOutputs: (cur: El, els: El[]) => void;
  download: (id: string) => void;
  showError: (msg: string) => void;
  showInfo: (msg: string) => void;
};

const BTN_OFF = 26, CREATE_DY = 80;
const TOOL_ICON: Record<FxTool, typeof Crop> = {
  frame: AppWindow, grid: Grid3x3, crop: Crop, mark: Stamp, palette: PaletteIcon,
  icons: Boxes, webset: Images, meta: ShieldCheck, redact: EyeOff, erase: Wand2, qr: QrCode,
};
/** Tools whose outputs are several cards (a ZIP button appears). */
const MULTI = new Set<FxTool>(["grid", "crop", "webset"]);

type FxCard = ImageEl & { fx: ImgFx; file: NonNullable<ImageEl["file"]> };
const isFx = (e: El): e is FxCard => e.type === "image" && !!e.fx && !!e.file && !e.hidden;

function defaults(tool: FxTool): FxSpec {
  switch (tool) {
    case "frame": return { tool, o: { bg: "honey", color: "#ffffff", pad: 8, radius: 14, shadow: 45, chrome: "browser-light", size: "x" } };
    case "grid": return { tool, o: { mode: "carousel", slides: 3, ratio: "portrait", rows: 3 } };
    case "crop": return { tool, o: { sizes: ["ig-post", "ig-portrait", "ig-story", "x-post", "yt-thumb", "og"], fx: 0.5, fy: 0.5 } };
    case "mark": return { tool, o: { kind: "text", text: "© yourname", color: "#ffffff", pos: "br", opacity: 0.7, size: 24, rotation: 0, margin: 3 } };
    case "palette": return { tool, o: { count: 6, colors: [] } };
    case "icons": return { tool, o: { pad: 8, bg: "#ffffff", transparent: true, radius: 18 } };
    case "webset": return { tool, o: { widths: [...WEBSET_WIDTHS], fmt: "webp", quality: 0.8 } };
    case "meta": return { tool, o: {} };
    case "redact": return { tool, o: { boxes: [], style: "pixelate", strength: 10 } };
    case "erase": return { tool, o: { strokes: [], brush: 0.03, mode: "brush" } };
    case "qr": return { tool, o: QR_DEFAULT };
  }
}
const QR_DEFAULT: QrOpts = {
  kind: "url", url: "https://example.com", text: "Hello from Dotboard",
  wifi: { ssid: "", pass: "", sec: "WPA", hidden: false },
  vcard: { name: "", org: "", phone: "", email: "", url: "" },
  fg: "#171e19", bg: "#ffffff", dots: "square", corners: "square", margin: 4,
};

async function loadSrc(src: string): Promise<Src & { blob: Blob }> {
  const blob = await (await fetch(src)).blob();
  if (blob.type !== "image/svg+xml") {
    try {
      const b = await createImageBitmap(blob);
      return { img: b, w: b.width, h: b.height, blob };
    } catch { /* fall back to <img> */ }
  }
  const img = new Image();
  img.src = src;
  await img.decode();
  return { img, w: img.naturalWidth || 512, h: img.naturalHeight || 512, blob };
}
const closeSrc = (s: Src | null | undefined) => s && "close" in s.img && (s.img as ImageBitmap).close();
const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
const extOf = (mime: string) => (mime === "image/jpeg" ? "jpg" : mime.split("/")[1] ?? "png");
const baseName = (e: ImageEl) => (e.file?.name ?? e.name ?? "image").replace(/\.[^.]+$/, "");
function outName(src: ImageEl | null, spec: FxSpec, o: FxOut, mime: string) {
  if (spec.tool === "qr") return `qr-code.${extOf(mime)}`;
  const b = src ? baseName(src) : "image";
  const SFX: Partial<Record<FxTool, string>> = { frame: "framed", mark: "watermarked", palette: "palette", icons: "icons", meta: "clean", redact: "redacted", erase: "removed" };
  return `${b}-${SFX[spec.tool] ?? o.key}.${extOf(mime)}`;
}
const canvasEl = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const logoId = (spec: FxSpec) => (spec.tool === "mark" && spec.o.kind === "logo" ? spec.o.logo : spec.tool === "qr" ? spec.o.logo : undefined);

/** Render a creator spec for a source card (and its logo card, for watermarks / QR codes). QR codes have no source. */
async function render(src: ImageEl | null, spec: FxSpec, els: El[]): Promise<(FxOut & { src: string })[]> {
  const s = src ? await loadSrc(src.src) : null;
  let logo: Src | null = null;
  try {
    const lid = logoId(spec);
    if (lid) {
      const L = els.find((e): e is ImageEl => e.id === lid && e.type === "image");
      if (L) logo = await loadSrc(L.src);
    }
    if (spec.tool === "mark" || spec.tool === "palette" || spec.tool === "icons") await document.fonts?.load(`700 40px "Satoshi"`).catch(() => {});
    const env = { canvas: canvasEl, srcMime: src?.file?.mime ?? s?.blob.type ?? "", logo, srcBlob: s?.blob ?? null };
    const outs = await renderFx(s ?? { img: canvasEl(1, 1), w: 1, h: 1 }, spec, env);
    return Promise.all(outs.map(async (o) => ({ ...o, src: await toDataUrl(o.blob) })));
  } finally {
    closeSrc(s);
    closeSrc(logo);
  }
}
/** Merge what a render found (palette colours, removed metadata, scan check) into the options. */
function withPatch(spec: FxSpec, o: FxOut): FxSpec {
  if (spec.tool === "palette") return { ...spec, o: { ...spec.o, colors: o.colors ?? [] } };
  return o.patch ? ({ ...spec, o: { ...spec.o, ...o.patch } } as FxSpec) : spec;
}

/** A QR Studio card at a board position (the tool rail calls this; no source image needed). */
export async function makeQrCard(at: { x: number; y: number }, zoom: number): Promise<ImageEl> {
  const spec = defaults("qr");
  const outs = await render(null, spec, []);
  const o = outs[0];
  const size = 320 / zoom;
  const name = outName(null, spec, o, o.blob.type);
  return {
    id: uid(), type: "image", src: o.src, x: at.x - size / 2, y: at.y - size / 2, w: size, h: size, rotation: 0, name,
    file: { name, mime: o.blob.type, size: o.blob.size, pw: o.w, ph: o.h },
    fx: { ...withPatch(spec, o), from: "", set: uid(), idx: 0, key: o.key } as ImgFx,
  };
}

/** Card boxes (relative to the set's top-left) for a tool's outputs. */
function layout(src: ImageEl, spec: FxSpec, outs: { w: number; h: number }[], z: number) {
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  if (spec.tool === "grid") {
    const cols = spec.o.mode === "carousel" ? outs.length : 3;
    const tw = Math.max(src.w / Math.min(cols, 5), 110 / z);
    const k = tw / outs[0].w, gx = 64 / z, gy = 56 / z;
    return outs.map((o, i) => ({ x: (i % cols) * (tw + gx), y: Math.floor(i / cols) * (o.h * k + gy), w: o.w * k, h: o.h * k }));
  }
  if (spec.tool === "crop") {
    const B = Math.min(Math.max(Math.min(src.w, src.h) * 0.6, 150 / z), 320 / z);
    const cols = narrow ? 2 : 4, gx = 70 / z, gy = 60 / z;
    const boxes = outs.map((o) => {
      const k = Math.min(B / o.w, B / o.h);
      return { w: o.w * k, h: o.h * k };
    });
    const res: { x: number; y: number; w: number; h: number }[] = [];
    let y = 0;
    for (let r = 0; r * cols < boxes.length; r++) {
      const row = boxes.slice(r * cols, r * cols + cols);
      let x = 0;
      for (const b of row) {
        res.push({ x, y, ...b });
        x += b.w + gx;
      }
      y += Math.max(...row.map((b) => b.h)) + gy;
    }
    return res;
  }
  if (spec.tool === "webset") {
    // One row, each card as wide as its pixel width (relative to the largest), bottoms aligned.
    const maxW = Math.max(...outs.map((o) => o.w));
    const k = Math.min(Math.max(src.w, 240 / z), 360 / z) / maxW;
    const gx = 60 / z, maxH = Math.max(...outs.map((o) => o.h * k));
    let x = 0;
    return outs.map((o) => {
      const w = Math.max(o.w * k, 40 / z), h = (o.h / o.w) * w;
      const b = { x, y: maxH - h, w, h };
      x += w + gx;
      return b;
    });
  }
  const o = outs[0];
  let k = src.w / (src.file?.pw || o.w);
  if (spec.tool === "frame") k = Math.min(k, (Math.max(src.w, src.h) * 1.25) / Math.max(o.w, o.h));
  if (spec.tool === "palette" || spec.tool === "icons") k = Math.max(src.w, 300 / z) / o.w;
  return [{ x: 0, y: 0, w: o.w * k, h: o.h * k }];
}

/** Everything that changes a set's pixels. */
function setSig(c: FxCard, byId: Map<string, El>) {
  const s = byId.get(c.fx.from);
  const spec = { tool: c.fx.tool, o: c.fx.o } as FxSpec;
  const o = sigOpts(spec);
  const lid = logoId(spec);
  const L = lid ? byId.get(lid) : undefined;
  const tag = (e: El | undefined) => (e && e.type === "image" ? `${e.src.length}:${e.src.slice(-24)}` : "-");
  return JSON.stringify([c.fx.tool, o, tag(s), tag(L)]);
}

function screenRect(el: El, v: View) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}
const seg = (on: boolean) => `flex-1 whitespace-nowrap rounded-lg px-1 py-1 text-[11px] font-medium ${on ? "bg-fx text-on-accent" : "text-fg hover:bg-hover"}`;
const row = "mt-2 flex items-center gap-2";
function Slider({ label, value, min, max, step = 1, fmt, onChange }: { label: string; value: number; min: number; max: number; step?: number; fmt?: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className={row}>
      <span className="w-16 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="min-w-0 flex-1 accent-fx" />
      <span className="w-9 text-right tabular-nums text-fg">{fmt ? fmt(value) : value}</span>
    </label>
  );
}
function Segs<T extends string | number>({ label, value, opts, onChange }: { label?: string; value: T; opts: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className={label ? row : "flex"}>
      {label && <span className="w-16 shrink-0">{label}</span>}
      <div className="flex flex-1 gap-1 rounded-xl bg-hover p-0.5">
        {opts.map(([k, l]) => (
          <button key={String(k)} className={seg(value === k)} onClick={() => onChange(k)}>{l}</button>
        ))}
      </div>
    </div>
  );
}

// ---------- colour helpers (palette panel) ----------
const rgbOf = (h: string) => {
  const v = parseInt(h.slice(1), 16);
  return [v >> 16, (v >> 8) & 255, v & 255] as const;
};
function hslOf(h: string) {
  const [r, g, b] = rgbOf(h).map((x) => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hue = 0;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(((hue * 60) + 360) % 360), Math.round(s * 100), Math.round(l * 100)] as const;
}
const rgbStr = (h: string) => `rgb(${rgbOf(h).join(", ")})`;
const hslStr = (h: string) => {
  const [a, b, c] = hslOf(h);
  return `hsl(${a}, ${b}%, ${c}%)`;
};
function paletteExports(cols: string[]) {
  const css = `:root {\n${cols.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n")}\n}`;
  const tw = `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        palette: {\n${cols.map((c, i) => `          ${(i + 1) * 100}: "${c}",`).join("\n")}\n        },\n      },\n    },\n  },\n};`;
  const json = JSON.stringify(cols.map((c) => ({ hex: c, rgb: rgbOf(c), hsl: hslOf(c) })), null, 2);
  return { css, tw, json };
}

function saveFile(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20_000);
}
/** `<picture>` markup for a Web Image Set (file names match the ZIP). */
function websetSnippet(cards: FxCard[]) {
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
/** Text box that keeps its own draft while typing (numbers lists, etc.). */
function Draft({ value, onCommit, label, placeholder }: { value: string; onCommit: (v: string) => void; label: string; placeholder?: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <input value={v} aria-label={label} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={() => onCommit(v)}
      onKeyDown={(e) => e.key === "Enter" && onCommit(v)} className={field} />
  );
}

export default function CreatorChrome({
  elements, selected, view, dragging, api, autoFx, onAutoFx,
}: {
  elements: El[];
  selected: string[];
  view: View;
  dragging: boolean;
  api: CreatorApi;
  /** Start this tool on this image as soon as it's on the board (tool-page handoff). */
  autoFx?: { id: string; tool: FxTool } | null;
  onAutoFx?: () => void;
}) {
  const [menu, setMenu] = useState<string | null>(null);
  const [busy, setBusyState] = useState<Set<string>>(() => new Set());
  const [ghost, setGhost] = useState<{ color: string; x: number; y: number } | null>(null);
  const sigs = useRef(new Map<string, string>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const seq = useRef(new Map<string, number>());
  const setBusy = (k: string, on: boolean) =>
    setBusyState((s) => {
      const n = new Set(s);
      if (on) n.add(k);
      else n.delete(k);
      return n;
    });

  const byId = new Map(elements.map((e) => [e.id, e]));
  const fxCards = elements.filter(isFx);

  // ---------- start a tool ----------
  const start = async (srcId: string, tool: FxTool) => {
    const src = api.els().find((e): e is ImageEl => e.id === srcId && e.type === "image");
    if (!src) return;
    const spec0 = defaults(tool);
    const set = uid();
    setBusy(srcId, true);
    try {
      const outs = await render(src, spec0, api.els());
      const spec = withPatch(spec0, outs[0]);
      const boxes = layout(src, spec, outs, api.view().zoom);
      const ub = unionBounds(boxes.map((b, i) => ({ id: String(i), type: "image", src: "", ...b, rotation: 0 }) as ImageEl))!;
      const at = api.spot(src, ub.w, ub.h);
      const cards: ImageEl[] = outs.map((o, i) => {
        const mime = o.blob.type;
        const name = outName(src, spec, o, mime);
        return {
          id: uid(), type: "image", src: o.src, x: at.x + boxes[i].x, y: at.y + boxes[i].y, w: boxes[i].w, h: boxes[i].h, rotation: 0, name,
          file: { name, mime, size: o.blob.size, pw: o.w, ph: o.h },
          fx: { ...spec, from: srcId, set, idx: i, key: o.key } as ImgFx,
        };
      });
      const all = new Map([...api.els(), ...cards].map((e) => [e.id, e]));
      sigs.current.set(set, setSig(cards[0] as FxCard, all));
      api.addOutputs(src, cards);
    } catch (err) {
      api.showError(`${FX_LABEL[tool]} failed: ${(err as Error)?.message || "unknown error"}`);
    } finally {
      setBusy(srcId, false);
    }
  };

  const autoDone = useRef(new Set<string>());
  useEffect(() => {
    if (!autoFx || autoDone.current.has(autoFx.id) || !elements.some((e) => e.id === autoFx.id)) return;
    autoDone.current.add(autoFx.id);
    onAutoFx?.();
    void start(autoFx.id, autoFx.tool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFx, elements]);

  // ---------- re-render a set when its options or source change ----------
  const rerender = async (set: string) => {
    const token = (seq.current.get(set) ?? 0) + 1;
    seq.current.set(set, token);
    const els0 = api.els();
    const cards = els0.filter((e): e is FxCard => isFx(e) && e.fx.set === set).sort((a, b) => a.fx.idx - b.fx.idx);
    if (!cards.length) return;
    const first = cards[0];
    const src = els0.find((e): e is ImageEl => e.id === first.fx.from && e.type === "image" && !e.hidden) ?? null;
    if (!src && first.fx.tool !== "qr") return;
    const spec = { tool: first.fx.tool, o: first.fx.o } as FxSpec;
    setBusy(set, true);
    try {
      const outs = await render(src, spec, els0);
      if (seq.current.get(set) !== token) return;
      const els = api.els();
      const live = els.filter((e): e is FxCard => isFx(e) && e.fx.set === set).sort((a, b) => a.fx.idx - b.fx.idx);
      if (!live.length) return;
      const cur = withPatch({ tool: live[0].fx.tool, o: live[0].fx.o } as FxSpec, outs[0]);
      const mk = (o: FxOut & { src: string }, i: number, box: { x: number; y: number; w: number; h: number }, id: string): ImageEl => {
        const name = outName(src, cur, o, o.blob.type);
        return {
          id, type: "image", src: o.src, ...box, rotation: 0, name,
          file: { name, mime: o.blob.type, size: o.blob.size, pw: o.w, ph: o.h },
          fx: { ...cur, from: src?.id ?? "", set, idx: i, key: o.key } as ImgFx,
        };
      };
      let next: El[];
      if (outs.length === 1 && live.length === 1) {
        const e = live[0];
        const k = e.w / (e.file.pw || outs[0].w);
        const box = { x: e.x, y: e.y, w: outs[0].w * k, h: outs[0].h * k };
        const upd = { ...e, ...mk(outs[0], 0, box, e.id), hidden: e.hidden, locked: e.locked };
        next = els.map((x) => (x.id === e.id ? upd : x));
      } else {
        // Tiles / sizes: lay the set out again from its top-left, reusing cards by key.
        const ub = unionBounds(live)!;
        const boxes = layout(src!, cur, outs, api.view().zoom);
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
      if (seq.current.get(set) === token) api.showError(`Couldn't update ${FX_LABEL[first.fx.tool]}: ${(err as Error)?.message || "unknown error"}`);
    } finally {
      if (seq.current.get(set) === token) setBusy(set, false);
    }
  };
  useEffect(() => {
    const seen = new Set<string>();
    for (const c of fxCards) {
      if (seen.has(c.fx.set)) continue;
      seen.add(c.fx.set);
      const sig = setSig(c, byId);
      const prev = sigs.current.get(c.fx.set);
      if (prev === sig) continue;
      sigs.current.set(c.fx.set, sig);
      if (prev === undefined) continue; // loaded from storage: already rendered
      clearTimeout(timers.current.get(c.fx.set));
      timers.current.set(c.fx.set, setTimeout(() => rerender(c.fx.set), 180));
    }
  }, [elements]);

  const patch = (set: string, p: Partial<FxSpec["o"]>) => {
    const els = api.els();
    api.update(els.map((e) => (isFx(e) && e.fx.set === set ? { ...e, fx: { ...e.fx, o: { ...e.fx.o, ...p } } as ImgFx } : e)), `fx-${set}`);
  };
  const zipSet = async (set: string) => {
    const cards = api.els().filter((e): e is FxCard => isFx(e) && e.fx.set === set).sort((a, b) => a.fx.idx - b.fx.idx);
    const files: Record<string, Uint8Array> = {};
    for (const c of cards) files[c.file.name] = new Uint8Array(await (await fetch(c.src)).arrayBuffer());
    if (cards[0].fx.tool === "webset") files["picture-snippet.html"] = new TextEncoder().encode(websetSnippet(cards) + "\n");
    const zip = zipSync(files, { level: 0 });
    const src = byId.get(cards[0].fx.from);
    const t = cards[0].fx.tool;
    saveFile(new Blob([zip as BlobPart], { type: "application/zip" }), `${src && src.type === "image" ? baseName(src) : "dotboard"}-${t === "grid" ? "tiles" : t === "webset" ? "web" : "sizes"}.zip`);
  };
  const zipIcons = async (card: FxCard) => {
    const src = byId.get(card.fx.from);
    if (!src || src.type !== "image") return;
    setBusy(card.fx.set, true);
    try {
      const s = await loadSrc(src.src);
      try {
        const { iconFiles } = await import("./dev-core");
        const files = await iconFiles(s, card.fx.o as IconOpts, { canvas: canvasEl, srcMime: s.blob.type }, baseName(src));
        saveFile(new Blob([zipSync(files, { level: 6 }) as BlobPart], { type: "application/zip" }), `${baseName(src)}-icons.zip`);
      } finally {
        closeSrc(s);
      }
    } catch (err) {
      api.showError(`Couldn't build the icon pack: ${(err as Error)?.message || "unknown error"}`);
    } finally {
      setBusy(card.fx.set, false);
    }
  };
  const downloadSvg = async (card: FxCard) => {
    const o = card.fx.o as QrOpts;
    const { qrSvg } = await import("./qr-core");
    const L = o.logo ? byId.get(o.logo) : undefined;
    let logo: { href: string; w: number; h: number } | null = null;
    if (L && L.type === "image") {
      const s = await loadSrc(L.src);
      logo = { href: L.src.startsWith("data:") ? L.src : await toDataUrl(s.blob), w: s.w, h: s.h };
      closeSrc(s);
    }
    saveFile(new Blob([qrSvg(o, logo)], { type: "image/svg+xml" }), "qr-code.svg");
  };
  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text).then(() => api.showInfo(`Copied ${what}`), () => api.showError("Couldn't copy — your browser blocked the clipboard"));
  };

  // Swatch → canvas: drop on a shape/text to recolour it, anywhere else to add a colour square.
  const dragSwatch = (color: string, e: React.PointerEvent) => {
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      setGhost({ color, x: ev.clientX, y: ev.clientY });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setGhost(null);
      if (!moved) return copy(color, color);
      const under = document.elementsFromPoint(ev.clientX, ev.clientY);
      if (under.some((n) => n.closest("[data-fx-panel]"))) return;
      const v = api.view();
      const els = api.els();
      const hitId = under.map((n) => n.closest("[data-id]")?.getAttribute("data-id")).find((id) => id && els.some((x) => x.id === id));
      const hit = hitId ? els.find((x) => x.id === hitId) : undefined;
      if (hit && (hit.type === "shape" || hit.type === "text" || hit.type === "icon") && !hit.locked) {
        api.update(els.map((x) => (x.id !== hit.id ? x : x.type === "shape" ? { ...x, fill: color } : { ...x, color } as El)));
        api.select([hit.id]);
        return;
      }
      const s = 120 / v.zoom;
      const wx = (ev.clientX - v.x) / v.zoom, wy = (ev.clientY - v.y) / v.zoom;
      const sh: ShapeEl = { id: uid(), type: "shape", kind: "rect", x: wx - s / 2, y: wy - s / 2, w: s, h: s, rotation: 0, fill: color, stroke: color, strokeWidth: 0, radius: 12 / v.zoom, name: `Colour ${color}` };
      api.update([...els, sh]);
      api.select([sh.id]);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // Focal-point drag on the source (Multi Crop).
  const dragFocal = (set: string, src: ImageEl, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const r = screenRect(src, api.view());
    const at = (ev: { clientX: number; clientY: number }) => ({
      fx: Math.round(Math.min(1, Math.max(0, (ev.clientX - r.x) / r.w)) * 1000) / 1000,
      fy: Math.round(Math.min(1, Math.max(0, (ev.clientY - r.y) / r.h)) * 1000) / 1000,
    });
    const move = (ev: PointerEvent) => patch(set, at(ev));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    patch(set, at(e));
  };

  // Screen Redact: drag on the source to add a box (shown live while drawing).
  const [drawing, setDrawing] = useState<{ set: string; b: RedactBox } | null>(null);
  const dragRedact = (set: string, src: ImageEl, boxes: RedactBox[], e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const r = screenRect(src, api.view());
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const x0 = clamp((e.clientX - r.x) / r.w), y0 = clamp((e.clientY - r.y) / r.h);
    let b: RedactBox = { x: x0, y: y0, w: 0, h: 0 };
    const move = (ev: PointerEvent) => {
      const x1 = clamp((ev.clientX - r.x) / r.w), y1 = clamp((ev.clientY - r.y) / r.h);
      b = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
      setDrawing({ set, b });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrawing(null);
      if (b.w * r.w < 4 || b.h * r.h < 4) return;
      const rd = (v: number) => Math.round(v * 10000) / 10000;
      patch(set, { boxes: [...boxes, { x: rd(b.x), y: rd(b.y), w: rd(b.w), h: rd(b.h) }] } as Partial<RedactOpts>);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // Object Remover: paint (or erase) the mask on the source; each finished stroke re-runs the fill.
  const [painting, setPainting] = useState<{ set: string; k: EraseStroke } | null>(null);
  const [brushAt, setBrushAt] = useState<{ x: number; y: number } | null>(null);
  const [aiStatus, setAiStatus] = useState<{ text: string; pct: number } | null>(null);
  useEffect(() => onInpaintStatus(setAiStatus), []);
  const paintMask = (set: string, src: ImageEl, o: EraseOpts, e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const r = screenRect(src, api.view());
    const rd = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;
    const at = (ev: { clientX: number; clientY: number }) => [rd((ev.clientX - r.x) / r.w), rd((ev.clientY - r.y) / r.h)];
    let k: EraseStroke = { r: o.brush, pts: at(e), ...(o.mode === "eraser" ? { erase: true } : {}) };
    let lx = e.clientX, ly = e.clientY;
    setPainting({ set, k });
    const move = (ev: PointerEvent) => {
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
      patch(set, { strokes: [...o.strokes, k] } as Partial<EraseOpts>);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const maskCanvas = useRef<HTMLCanvasElement | null>(null);

  const W = typeof window === "undefined" ? 1000 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const selOne = selected.length === 1 ? byId.get(selected[0]) : undefined;
  const selImg = selOne && selOne.type === "image" && !selOne.hidden && !selOne.locked ? selOne : undefined;
  const selFx = selImg && isFx(selImg) ? selImg : undefined;
  const menuEl = menu ? byId.get(menu) : undefined;

  // Crop set whose focal point to show: the selected crop card's set, or the selected source's latest crop set.
  const focalCard = selFx?.fx.tool === "crop" ? selFx : selImg ? [...fxCards].reverse().find((c) => c.fx.tool === "crop" && c.fx.from === selImg.id) : undefined;
  // Redact set whose boxes to show/edit on its source.
  const redactCard = selFx?.fx.tool === "redact" ? selFx : undefined;
  // Object Remover set whose mask to show/paint on its source.
  const eraseCard = selFx?.fx.tool === "erase" ? selFx : undefined;
  const eraseSrc = eraseCard ? byId.get(eraseCard.fx.from) : undefined;
  const eraseRect = eraseSrc && eraseSrc.type === "image" && !eraseSrc.hidden ? screenRect(eraseSrc, view) : null;
  const eraseStrokes = eraseCard ? [...(eraseCard.fx.o as EraseOpts).strokes, ...(painting?.set === eraseCard.fx.set ? [painting.k] : [])] : null;
  // Redraw the mask overlay (red, semi-transparent via CSS opacity so overlaps don't darken).
  useEffect(() => {
    const cv = maskCanvas.current;
    if (!cv || !eraseRect || !eraseStrokes) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(eraseRect.w * dpr)), h = Math.max(1, Math.round(eraseRect.h * dpr));
    if (cv.width !== w || cv.height !== h) Object.assign(cv, { width: w, height: h });
    const g = cv.getContext("2d")!;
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
    const live = fx.tool === "qr" || (src && src.type === "image" && !src.hidden);
    const others = elements.filter((e): e is ImageEl => e.type === "image" && !e.hidden && e.id !== fx.from && !(isFx(e) && e.fx.set === set));
    const setCards = fxCards.filter((c) => c.fx.set === set);
    const n = setCards.length;
    // Tiles / sizes: keep the panel clear of the whole set, not just the selected card.
    // Object Remover: also keep clear of the source, where the mask is painted.
    const ub = unionBounds(fx.tool === "erase" && src && src.type === "image" ? [...setCards, src] : setCards) ?? bounds(el);
    const r = { x: ub.x * view.zoom + view.x, y: ub.y * view.zoom + view.y, w: ub.w * view.zoom, h: ub.h * view.zoom };
    const pw = Math.min(310, W - 16);
    const PH = fx.tool === "qr" ? 560 : fx.tool === "erase" ? 270 : fx.tool === "palette" || fx.tool === "meta" ? 470 : fx.tool === "crop" || fx.tool === "webset" ? 400 : 380;
    const below = r.y + r.h + 18 <= H - PH;
    const right = !below && r.x + r.w + 70 + pw <= W - 80;
    const leftSide = !below && !right && r.x - 24 - pw >= 8;
    const beside = right || leftSide;
    const left = right ? r.x + r.w + 70 : leftSide ? r.x - 24 - pw : Math.max(8, Math.min(r.x, W - pw - 84 /* clear the right tool rail */));
    const top = below ? Math.max(8, r.y + r.h + 18) : beside ? Math.min(Math.max(70, r.y), Math.max(70, H - PH)) : Math.max(70, H - PH);
    const P = <T extends FxSpec["o"]>(p: Partial<T>) => patch(set, p);
    let body: ReactNode = null;
    if (!live) body = <p>The source image was deleted, so settings are locked.</p>;
    else if (fx.tool === "frame") {
      const o = fx.o;
      body = (
        <>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(GRADIENTS).map(([k, g]) => (
              <button key={k} title={g.label} aria-label={`${g.label} background`} onClick={() => P<FrameOpts>({ bg: k })}
                className={`h-7 w-7 rounded-lg border-2 ${o.bg === k ? "border-fg" : "border-transparent"}`}
                style={{ background: `linear-gradient(${g.a}deg, ${g.stops.join(", ")})` }} />
            ))}
            <button title="Solid colour" aria-label="Solid background" onClick={() => P<FrameOpts>({ bg: "solid" })} className={`h-7 w-7 rounded-lg border-2 ${o.bg === "solid" ? "border-fg" : "border-line"}`} style={{ background: o.color }} />
            <button title="Transparent" aria-label="Transparent background" onClick={() => P<FrameOpts>({ bg: "transparent" })} className={`h-7 w-7 rounded-lg border-2 bg-[repeating-conic-gradient(#bbb_0_25%,#eee_0_50%)] bg-[length:10px_10px] ${o.bg === "transparent" ? "border-fg" : "border-line"}`} />
            <button title="Blurred image" aria-label="Blurred image background" onClick={() => P<FrameOpts>({ bg: "blur" })} className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 bg-hover ${o.bg === "blur" ? "border-fg" : "border-line"}`}><Droplets size={13} className="text-fg" /></button>
            {o.bg === "solid" && <input type="color" value={o.color} onChange={(e) => P<FrameOpts>({ color: e.target.value })} aria-label="Background colour" className="h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0" />}
          </div>
          <Segs label="Frame" value={o.chrome} onChange={(v) => P<FrameOpts>({ chrome: v })} opts={[["none", "None"], ["browser-light", "Light"], ["browser-dark", "Dark"], ["mac", "macOS"], ["phone", "Phone"]]} />
          <Slider label="Padding" value={o.pad} min={0} max={30} onChange={(v) => P<FrameOpts>({ pad: v })} />
          <Slider label="Corners" value={o.radius} min={0} max={60} onChange={(v) => P<FrameOpts>({ radius: v })} />
          <Slider label="Shadow" value={o.shadow} min={0} max={100} onChange={(v) => P<FrameOpts>({ shadow: v })} />
          <label className={row}>
            <span className="w-16 shrink-0">Size</span>
            <select value={o.size} onChange={(e) => P<FrameOpts>({ size: e.target.value as FrameOpts["size"] })} className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none">
              {Object.entries(FRAME_SIZES).map(([k, s]) => <option key={k} value={k}>{s.label}{s.w ? ` · ${s.w}×${s.h}` : ""}</option>)}
            </select>
          </label>
        </>
      );
    } else if (fx.tool === "grid") {
      const o = fx.o;
      body = (
        <>
          <Segs value={o.mode} onChange={(v) => P<GridOpts>({ mode: v })} opts={[["carousel", "Carousel slides"], ["grid", "Profile grid"]]} />
          {o.mode === "carousel" ? (
            <>
              <Slider label="Slides" value={o.slides} min={2} max={10} onChange={(v) => P<GridOpts>({ slides: v })} />
              <Segs label="Slide size" value={o.ratio} onChange={(v) => P<GridOpts>({ ratio: v })} opts={[["portrait", "1080×1350"], ["square", "1080×1080"]]} />
            </>
          ) : (
            <Segs label="Grid" value={o.rows} onChange={(v) => P<GridOpts>({ rows: v })} opts={[[1, "3×1"], [2, "3×2"], [3, "3×3"]]} />
          )}
          <p className="mt-2 text-[10.5px]">{o.mode === "carousel" ? "Numbered left to right — post them in that order." : "Numbered in posting order: post 1 first (bottom-right), so the grid lines up on your profile."}</p>
        </>
      );
    } else if (fx.tool === "crop") {
      const o = fx.o;
      body = (
        <>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            {CROP_SIZES.map((s) => (
              <label key={s.k} className="flex cursor-pointer items-center gap-1.5 truncate text-[11px] text-fg">
                <input type="checkbox" className="accent-fx" checked={o.sizes.includes(s.k)}
                  onChange={(e) => {
                    const sizes = e.target.checked ? CROP_SIZES.filter((c) => c.k === s.k || o.sizes.includes(c.k)).map((c) => c.k) : o.sizes.filter((k) => k !== s.k);
                    if (sizes.length) P<CropOpts>({ sizes });
                  }} />
                <span className="truncate">{s.label}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[10.5px]">Drag the green dot on the source image to choose what stays in frame.</p>
          {(o.fx !== 0.5 || o.fy !== 0.5) && <button onClick={() => P<CropOpts>({ fx: 0.5, fy: 0.5 })} className="mt-1 text-[11px] text-fg underline">Re-centre</button>}
        </>
      );
    } else if (fx.tool === "mark") {
      const o = fx.o;
      const logos = elements.filter((e): e is ImageEl => e.type === "image" && !e.hidden && e.id !== fx.from && !(isFx(e) && e.fx.set === set));
      body = (
        <>
          <Segs value={o.kind} onChange={(v) => P<MarkOpts>({ kind: v, ...(v === "logo" && !o.logo && logos[0] ? { logo: logos[0].id } : {}) })} opts={[["text", "Text"], ["logo", "Logo"]]} />
          {o.kind === "text" ? (
            <div className={row}>
              <input value={o.text} maxLength={80} onChange={(e) => P<MarkOpts>({ text: e.target.value })} aria-label="Watermark text" className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none" />
              <input type="color" value={o.color} onChange={(e) => P<MarkOpts>({ color: e.target.value })} aria-label="Text colour" className="h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" />
            </div>
          ) : logos.length ? (
            <label className={row}>
              <span className="w-16 shrink-0">Logo</span>
              <select value={o.logo ?? ""} onChange={(e) => P<MarkOpts>({ logo: e.target.value })} className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none">
                {!o.logo && <option value="">Pick an image card…</option>}
                {logos.map((l) => <option key={l.id} value={l.id}>{l.file?.name ?? l.name ?? "Image"}</option>)}
              </select>
            </label>
          ) : (
            <p className="mt-2 text-[10.5px]">Add your logo to the board as an image, then pick it here.</p>
          )}
          <div className={row}>
            <span className="w-16 shrink-0">Position</span>
            <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-hover p-0.5">
              {MARK_POS.map((p) => (
                <button key={p} aria-label={`Position ${p}`} onClick={() => P<MarkOpts>({ pos: p })} className={`h-5 w-5 rounded ${o.pos === p ? "bg-fx" : "hover:bg-line"}`}>
                  <span className={`mx-auto block h-1.5 w-1.5 rounded-full ${o.pos === p ? "bg-on-accent" : "bg-muted"}`} />
                </button>
              ))}
            </div>
            <button onClick={() => P<MarkOpts>({ pos: "tile" })} className={`ml-auto rounded-lg px-2.5 py-1 text-[11px] font-medium ${o.pos === "tile" ? "bg-fx text-on-accent" : "bg-hover text-fg"}`}>Tiled</button>
          </div>
          <Slider label="Opacity" value={Math.round(o.opacity * 100)} min={5} max={100} onChange={(v) => P<MarkOpts>({ opacity: v / 100 })} />
          <Slider label="Size" value={o.size} min={4} max={80} fmt={(v) => `${v}%`} onChange={(v) => P<MarkOpts>({ size: v })} />
          <Slider label="Rotation" value={o.rotation} min={-90} max={90} fmt={(v) => `${v}°`} onChange={(v) => P<MarkOpts>({ rotation: v })} />
          {o.pos !== "tile" && <Slider label="Margin" value={o.margin} min={0} max={20} fmt={(v) => `${v}%`} onChange={(v) => P<MarkOpts>({ margin: v })} />}
        </>
      );
    } else if (fx.tool === "palette") {
      const o = fx.o;
      const ex = paletteExports(o.colors);
      body = (
        <>
          <Slider label="Colours" value={o.count} min={5} max={10} onChange={(v) => P<PaletteOpts>({ count: v })} />
          <div className="mt-2 max-h-[190px] space-y-1 overflow-y-auto pr-0.5">
            {o.colors.map((c) => (
              <div key={c} className="flex items-center gap-2 text-[11px]">
                <div title="Drag onto the board (or onto a shape) · click to copy" onPointerDown={(e) => dragSwatch(c, e)} className="h-6 w-6 shrink-0 cursor-grab touch-none rounded-md border border-line" style={{ background: c }} />
                <button onClick={() => copy(c, c)} className="w-[58px] shrink-0 text-left font-semibold text-fg hover:underline">{c.toUpperCase()}</button>
                <button onClick={() => copy(rgbStr(c), rgbStr(c))} className="min-w-0 truncate text-left tabular-nums hover:text-fg">{rgbOf(c).join(", ")}</button>
                <button onClick={() => copy(hslStr(c), hslStr(c))} className="ml-auto shrink-0 tabular-nums hover:text-fg">{hslOf(c)[0]}° {hslOf(c)[1]}% {hslOf(c)[2]}%</button>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[10.5px]">Click a value to copy. Drag a swatch onto the board for a colour fill, or onto a shape to recolour it.</p>
          <div className="mt-2 flex gap-1">
            {([["CSS", ex.css, "CSS variables"], ["Tailwind", ex.tw, "Tailwind config"], ["JSON", ex.json, "JSON"]] as const).map(([l, t, w]) => (
              <button key={l} onClick={() => copy(t, w)} className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-line py-1 text-[11px] font-medium text-fg hover:bg-hover"><Copy size={11} /> {l}</button>
            ))}
          </div>
        </>
      );
    } else if (fx.tool === "icons") {
      const o = fx.o;
      body = (
        <>
          <Slider label="Padding" value={o.pad} min={0} max={30} fmt={(v) => `${v}%`} onChange={(v) => P<IconOpts>({ pad: v })} />
          <Slider label="Corners" value={o.radius} min={0} max={50} fmt={(v) => `${v}%`} onChange={(v) => P<IconOpts>({ radius: v })} />
          <div className={row}>
            <span className="w-16 shrink-0">Background</span>
            <div className="flex flex-1 gap-1 rounded-xl bg-hover p-0.5">
              <button className={seg(o.transparent)} onClick={() => P<IconOpts>({ transparent: true })}>Transparent</button>
              <button className={seg(!o.transparent)} onClick={() => P<IconOpts>({ transparent: false })}>Colour</button>
            </div>
            <input type="color" value={o.bg} onChange={(e) => P<IconOpts>({ bg: e.target.value, transparent: false })} aria-label="Icon background colour" className="h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" />
          </div>
          <p className="mt-2 text-[10.5px]">ZIP: favicon.ico (16/32/48), PNGs 16, 32, 180 apple-touch, 192, 512, maskable 512, site.webmanifest and a &lt;link&gt; snippet. Apple and maskable icons always get a solid background.</p>
          <button onClick={() => import("./dev-core").then((m) => copy(m.ICON_SNIPPET, "the <link> snippet"))} className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-line py-1 text-[11px] font-medium text-fg hover:bg-hover"><Copy size={11} /> Copy &lt;link&gt; snippet</button>
        </>
      );
    } else if (fx.tool === "webset") {
      const o = fx.o;
      const srcW = src && src.type === "image" ? src.file?.pw ?? 0 : 0;
      const skipped = o.widths.filter((w) => srcW && w > srcW);
      body = (
        <>
          <label className={row}>
            <span className="w-16 shrink-0">Widths</span>
            <Draft label="Widths in pixels" value={o.widths.join(", ")} placeholder="320, 640, 960" onCommit={(v) => {
              const widths = [...new Set(v.split(/[^0-9]+/).map(Number).filter((n) => n >= 16 && n <= 8000))].sort((a, b) => a - b).slice(0, 12);
              if (widths.length && widths.join() !== o.widths.join()) P<WebSetOpts>({ widths });
            }} />
          </label>
          <Segs label="Format" value={o.fmt} onChange={(v) => P<WebSetOpts>({ fmt: v })} opts={[["webp", "WebP"], ["avif", "AVIF"], ["jpeg", "JPG"]]} />
          <Slider label="Quality" value={Math.round(o.quality * 100)} min={30} max={100} onChange={(v) => P<WebSetOpts>({ quality: v / 100 })} />
          {skipped.length > 0 && <p className="mt-2 text-[10.5px]">Skipped {skipped.join(", ")} — wider than the original ({srcW}px); images are never upscaled.</p>}
          {o.fmt === "avif" && <p className="mt-1 text-[10.5px]">AVIF encodes slowly in the browser — give it a few seconds.</p>}
          <button onClick={() => copy(websetSnippet(setCards), "the <picture> snippet")} className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-line py-1 text-[11px] font-medium text-fg hover:bg-hover"><Copy size={11} /> Copy &lt;picture&gt; / srcset snippet</button>
        </>
      );
    } else if (fx.tool === "meta") {
      const o = fx.o;
      body = (
        <>
          <p className="font-medium text-fg">{fxLabel(fx as FxSpec)}</p>
          {o.found && o.found.length > 0 ? (
            <div className="mt-2 max-h-[220px] space-y-0.5 overflow-y-auto pr-0.5">
              {o.found.map(([k, v], i) => (
                <div key={i} className="flex gap-2 text-[11px]">
                  <span className="w-24 shrink-0 truncate">{k}</span>
                  <span className="min-w-0 truncate text-fg line-through decoration-danger/60">{v}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[10.5px]">Nothing to remove — this file carried no EXIF, GPS, XMP or text metadata.</p>
          )}
          <p className="mt-2 text-[10.5px]">{o.how === "re-encoded" ? "This format can't be cleaned byte-for-byte, so it was re-encoded as PNG (no metadata survives)." : "Lossless: the image data is untouched; only the metadata blocks were cut out. Colour profile and rotation are kept."}</p>
        </>
      );
    } else if (fx.tool === "redact") {
      const o = fx.o;
      body = (
        <>
          <Segs label="Style" value={o.style} onChange={(v) => P<RedactOpts>({ style: v })} opts={[["pixelate", "Pixelate"], ["blur", "Blur"], ["black", "Black bar"]]} />
          {o.style !== "black" && <Slider label="Strength" value={o.strength} min={1} max={30} onChange={(v) => P<RedactOpts>({ strength: v })} />}
          <p className="mt-2 text-[10.5px]">Drag on the original image to add a box. Click × on a box to remove it.</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="tabular-nums">{o.boxes.length} area{o.boxes.length === 1 ? "" : "s"}</span>
            {o.boxes.length > 0 && <button onClick={() => P<RedactOpts>({ boxes: [] })} className="ml-auto text-[11px] text-fg underline">Clear all</button>}
          </div>
        </>
      );
    } else if (fx.tool === "erase") {
      const o = fx.o;
      const n = o.strokes.filter((k) => !k.erase).length;
      const srcW = src && src.type === "image" ? src.file?.pw ?? 0 : 0;
      body = (
        <>
          <div className="flex gap-1 rounded-xl bg-hover p-0.5">
            <button className={`${seg(o.mode === "brush")} flex items-center justify-center gap-1`} onClick={() => P<EraseOpts>({ mode: "brush" })}><Brush size={12} /> Brush</button>
            <button className={`${seg(o.mode === "eraser")} flex items-center justify-center gap-1`} onClick={() => P<EraseOpts>({ mode: "eraser" })}><Eraser size={12} /> Eraser</button>
          </div>
          <Slider label="Size" value={Math.round(o.brush * 1000)} min={4} max={150} fmt={(v) => (srcW ? `${Math.round((v / 1000) * srcW * 2)}` : `${v}`)} onChange={(v) => P<EraseOpts>({ brush: v / 1000 })} />
          <p className="mt-2 text-[10.5px]">
            {o.mode === "brush" ? "Paint over the person or object on the original image — cover it fully, a little past its edges." : "Drag over painted areas to shrink the mask."} Each stroke fills the area with AI (MI-GAN), on your device.
          </p>
          {busy.has(set) && (
            <div className="mt-2 rounded-lg bg-hover px-2 py-1.5 text-[11px] text-fg">
              <div className="flex items-center gap-1.5"><Loader2 size={12} className="animate-spin text-fx" /> {aiStatus?.text ?? "Removing…"}{aiStatus && aiStatus.pct >= 0 && aiStatus.text.startsWith("Down") ? ` ${aiStatus.pct}%` : ""}</div>
              {aiStatus && aiStatus.pct >= 0 && aiStatus.text.startsWith("Down") && <div className="mt-1 h-1 overflow-hidden rounded bg-line"><div className="h-full bg-fx" style={{ width: `${aiStatus.pct}%` }} /></div>}
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-3">
            <span className="tabular-nums">{n} stroke{n === 1 ? "" : "s"}</span>
            {o.strokes.length > 0 && <button onClick={() => P<EraseOpts>({ strokes: o.strokes.slice(0, -1) })} className="ml-auto flex items-center gap-1 text-[11px] text-fg underline"><Undo2 size={11} /> Undo</button>}
            {o.strokes.length > 0 && <button onClick={() => P<EraseOpts>({ strokes: [] })} className="text-[11px] text-fg underline">Clear</button>}
          </div>
        </>
      );
    } else if (fx.tool === "qr") {
      const o = fx.o;
      const inp = (value: string, on: (v: string) => void, label: string, extra = {}) => (
        <input value={value} aria-label={label} placeholder={label} onChange={(e) => on(e.target.value)} className={field} {...extra} />
      );
      body = (
        <>
          <Segs value={o.kind} onChange={(v) => P<QrOpts>({ kind: v })} opts={[["url", "URL"], ["text", "Text"], ["wifi", "Wi-Fi"], ["vcard", "vCard"]]} />
          {o.kind === "url" && <div className={row}>{inp(o.url, (v) => P<QrOpts>({ url: v }), "https://…", { maxLength: 1500 })}</div>}
          {o.kind === "text" && (
            <textarea value={o.text} maxLength={1500} rows={3} aria-label="Text" onChange={(e) => P<QrOpts>({ text: e.target.value })} className={`mt-2 w-full resize-none ${field}`} />
          )}
          {o.kind === "wifi" && (
            <>
              <div className={row}>{inp(o.wifi.ssid, (v) => P<QrOpts>({ wifi: { ...o.wifi, ssid: v } }), "Network name")}</div>
              {o.wifi.sec !== "nopass" && <div className={row}>{inp(o.wifi.pass, (v) => P<QrOpts>({ wifi: { ...o.wifi, pass: v } }), "Password")}</div>}
              <Segs label="Security" value={o.wifi.sec} onChange={(v) => P<QrOpts>({ wifi: { ...o.wifi, sec: v } })} opts={[["WPA", "WPA/WPA2"], ["WEP", "WEP"], ["nopass", "Open"]]} />
              <label className="mt-1.5 flex items-center gap-1.5 text-[11px]"><input type="checkbox" className="accent-fx" checked={o.wifi.hidden} onChange={(e) => P<QrOpts>({ wifi: { ...o.wifi, hidden: e.target.checked } })} /> Hidden network</label>
            </>
          )}
          {o.kind === "vcard" && (
            <div className="mt-1 grid grid-cols-2 gap-1">
              {(["name", "org", "phone", "email", "url"] as const).map((k) => (
                <input key={k} value={o.vcard[k]} aria-label={k} placeholder={{ name: "Full name", org: "Company", phone: "Phone", email: "Email", url: "Website" }[k]}
                  onChange={(e) => P<QrOpts>({ vcard: { ...o.vcard, [k]: e.target.value } })} className={`${field} ${k === "name" ? "col-span-2" : ""}`} />
              ))}
            </div>
          )}
          <div className={row}>
            <span className="w-16 shrink-0">Colours</span>
            <input type="color" value={o.fg} onChange={(e) => P<QrOpts>({ fg: e.target.value })} aria-label="Code colour" className="h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0" />
            <input type="color" value={o.bg} onChange={(e) => P<QrOpts>({ bg: e.target.value })} aria-label="Background colour" className="h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0" />
            <button onClick={() => P<QrOpts>({ fg: o.bg, bg: o.fg })} className="ml-auto text-[11px] text-fg underline">Swap</button>
          </div>
          <Segs label="Dots" value={o.dots} onChange={(v) => P<QrOpts>({ dots: v })} opts={[["square", "Square"], ["rounded", "Rounded"], ["dots", "Dots"]]} />
          <Segs label="Corners" value={o.corners} onChange={(v) => P<QrOpts>({ corners: v })} opts={[["square", "Square"], ["rounded", "Rounded"], ["dot", "Circle"]]} />
          <Slider label="Margin" value={o.margin} min={0} max={8} onChange={(v) => P<QrOpts>({ margin: v })} />
          <label className={row}>
            <span className="w-16 shrink-0">Logo</span>
            <select value={o.logo ?? ""} onChange={(e) => P<QrOpts>({ logo: e.target.value || undefined })} className={field}>
              <option value="">None</option>
              {others.map((l) => <option key={l.id} value={l.id}>{l.file?.name ?? l.name ?? "Image"}</option>)}
            </select>
          </label>
          <div className={`mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium ${busy.has(set) ? "bg-hover text-muted" : o.ok ? "bg-fx-tint text-fg" : "bg-danger/15 text-fg"}`}>
            {busy.has(set) ? <><Loader2 size={13} className="animate-spin" /> Checking…</> : o.ok ? <><CheckCircle2 size={13} className="text-fx" /> Scans OK — decoded back to the same content</> : <><AlertTriangle size={13} className="text-danger" /> Doesn't scan — raise contrast, drop the logo or add margin</>}
          </div>
        </>
      );
    }
    const multi = MULTI.has(fx.tool);
    return (
      <div data-fx-panel="" className="pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass" style={{ left, top, width: pw }}>
        <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-fg">
          {(() => {
            const I = TOOL_ICON[fx.tool];
            return <I size={13} className="text-fx" />;
          })()}
          {FX_LABEL[fx.tool]}
          <span className="ml-auto font-normal tabular-nums text-muted">{el.file.pw}×{el.file.ph} · {fmtSize(el.file.size)}</span>
          {busy.has(set) && <Loader2 size={12} className="animate-spin text-fx" />}
        </div>
        {body}
        <div className="mt-2.5 flex gap-2">
          {fx.tool === "icons" ? (
            <button disabled={!live || busy.has(set)} onClick={() => zipIcons(el)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-fx py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-60">
              <Archive size={14} /> Download ZIP
            </button>
          ) : (
            <button onClick={() => api.download(el.id)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-fx py-1.5 text-sm font-semibold text-on-accent hover:brightness-105">
              <Download size={14} /> {fx.tool === "palette" || fx.tool === "qr" ? "PNG" : multi ? "This one" : "Download"}
            </button>
          )}
          {fx.tool === "qr" && (
            <button onClick={() => downloadSvg(el)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm font-medium text-fg hover:bg-hover">
              <Download size={14} /> SVG
            </button>
          )}
          {multi && (fx.tool === "webset" || n > 1) && (
            <button onClick={() => zipSet(set)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm font-medium text-fg hover:bg-hover">
              <Archive size={14} /> All {n} (ZIP)
            </button>
          )}
        </div>
      </div>
    );
  })();

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* wire labels: one per tool run */}
      {fxCards.map((c) => {
        if (c.fx.idx !== 0) return null;
        const src = byId.get(c.fx.from);
        if (!src || src.hidden) return null;
        const r = screenRect(c, view);
        if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200) return null;
        const w = wire(src, c, view);
        const n = fxCards.filter((x) => x.fx.set === c.fx.set).length;
        const spec = { tool: c.fx.tool, o: c.fx.o } as FxSpec;
        return (
          <div
            key={c.id}
            className="absolute whitespace-nowrap rounded-xl border border-fx/60 bg-panel/95 px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg"
            style={{ left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" }}
          >
            <div className="font-semibold">{FX_LABEL[c.fx.tool]}{busy.has(c.fx.set) && <Loader2 size={11} className="ml-1.5 inline animate-spin text-fx" />}</div>
            <div>{c.fx.tool === "grid" ? `${n} ${c.fx.o.mode === "carousel" ? "slides" : "posts"}` : c.fx.tool === "crop" ? `${n} size${n === 1 ? "" : "s"}` : c.fx.tool === "webset" ? `${n} width${n === 1 ? "" : "s"} · ${c.fx.o.fmt === "jpeg" ? "JPG" : c.fx.o.fmt.toUpperCase()}` : c.fx.tool === "meta" ? fxLabel(spec) : fxLabel(spec).replace(/^[^·]+· /, "")}</div>
          </div>
        );
      })}

      {/* create button on the selected image */}
      {selImg && !dragging && selImg.file && !(selFx?.fx.tool === "palette") && (() => {
        const r = screenRect(selImg, view);
        return (
          <button
            aria-label="Create (frame, slides, crops, watermark, palette, icons, web sizes, metadata, redact)"
            title={`Create: ${FX_TOOLS.map((t) => t.label).join(", ")}`}
            onClick={() => setMenu(menu === selImg.id ? null : selImg.id)}
            disabled={busy.has(selImg.id)}
            className="pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn bg-fx-tint text-fx transition-transform hover:scale-110 disabled:opacity-60"
            style={{ left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2 + CREATE_DY }}
          >
            {busy.has(selImg.id) ? <Loader2 size={15} className="animate-spin" /> : <SlidersHorizontal size={15} strokeWidth={2.5} />}
          </button>
        );
      })()}

      {/* tool menu */}
      {menuEl && menuEl.type === "image" && (() => {
        const r = screenRect(menuEl, view);
        const mw = 236, mh = Math.min(44 + FX_TOOLS.length * 46, H - 16);
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.max(8, Math.min(Math.max(8, r.y + r.h / 2 + CREATE_DY - mh / 2), H - mh - 8));
        return (
          <>
            <div className="pointer-events-auto fixed inset-0 z-30" onPointerDown={() => setMenu(null)} />
            <div className="pointer-events-auto absolute z-30 overflow-y-auto rounded-2xl border border-line bg-panel p-1.5 shadow-soft" style={{ left, top, width: mw, maxHeight: mh }} role="menu">
              <div className="px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">Create</div>
              {FX_TOOLS.map((t) => {
                const I = TOOL_ICON[t.k];
                return (
                  <button
                    key={t.k}
                    role="menuitem"
                    onClick={() => {
                      setMenu(null);
                      start(menuEl.id, t.k);
                    }}
                    className="flex h-[46px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm text-fg hover:bg-fx-tint hover:text-fx"
                  >
                    <I size={16} className="shrink-0" />
                    <span className="flex min-w-0 flex-col">
                      <span>{t.label}</span>
                      <span className="truncate text-[10.5px] leading-tight opacity-60">{t.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        );
      })()}

      {/* Multi Crop focal point (and the selected size's crop area) on the source */}
      {focalCard && !dragging && (() => {
        const src = byId.get(focalCard.fx.from);
        if (!src || src.type !== "image" || src.hidden) return null;
        const o = focalCard.fx.o as CropOpts;
        const r = screenRect(src, view);
        const sw = src.file?.pw ?? src.w, sh = src.file?.ph ?? src.h;
        const size = selFx?.fx.tool === "crop" ? CROP_SIZES.find((s) => s.k === selFx.fx.key) : undefined;
        const cr = size ? cropRect(sw, sh, size.w / size.h, o.fx, o.fy) : null;
        return (
          <>
            {cr && (
              <div className="absolute overflow-hidden" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
                <div className="absolute border-2 border-dashed border-fx shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]"
                  style={{ left: (cr.x / sw) * r.w, top: (cr.y / sh) * r.h, width: (cr.w / sw) * r.w, height: (cr.h / sh) * r.h }} />
              </div>
            )}
            <div
              title="Drag to set the focal point"
              onPointerDown={(e) => dragFocal(focalCard.fx.set, src, e)}
              className="pointer-events-auto absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full border-[3px] border-white bg-fx shadow-[0_0_0_2px_rgba(0,0,0,0.45),0_4px_12px_rgba(0,0,0,0.4)]"
              style={{ left: r.x + o.fx * r.w, top: r.y + o.fy * r.h }}
            />
          </>
        );
      })()}

      {/* Screen Redact: boxes on the source (drag to add, × to remove) */}
      {redactCard && !dragging && (() => {
        const src = byId.get(redactCard.fx.from);
        if (!src || src.type !== "image" || src.hidden) return null;
        const o = redactCard.fx.o as RedactOpts;
        const r = screenRect(src, view);
        const set = redactCard.fx.set;
        const live = drawing?.set === set ? drawing.b : null;
        return (
          <div title="Drag to add a redaction box" onPointerDown={(e) => dragRedact(set, src, o.boxes, e)}
            className="pointer-events-auto absolute cursor-crosshair touch-none outline-2 outline-dashed outline-fx" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
            {o.boxes.map((b, i) => (
              <div key={i} className="absolute border-2 border-danger bg-danger/20" style={{ left: b.x * r.w, top: b.y * r.h, width: b.w * r.w, height: b.h * r.h }}>
                <button aria-label="Remove box" onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => patch(set, { boxes: o.boxes.filter((_, k) => k !== i) } as Partial<RedactOpts>)}
                  className="absolute -right-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-white shadow"><X size={12} strokeWidth={3} /></button>
              </div>
            ))}
            {live && <div className="absolute border-2 border-dashed border-danger bg-danger/15" style={{ left: live.x * r.w, top: live.y * r.h, width: live.w * r.w, height: live.h * r.h }} />}
          </div>
        );
      })()}

      {/* Object Remover: paint the mask on the source (brush circle follows the pointer) */}
      {eraseCard && eraseRect && !dragging && (() => {
        const o = eraseCard.fx.o as EraseOpts;
        const set = eraseCard.fx.set;
        const rad = o.brush * eraseRect.w;
        return (
          <div
            title={o.mode === "brush" ? "Paint over what to remove" : "Erase the mask"}
            onPointerDown={(e) => paintMask(set, eraseSrc as ImageEl, o, e)}
            onPointerMove={(e) => setBrushAt({ x: e.clientX - eraseRect.x, y: e.clientY - eraseRect.y })}
            onPointerLeave={() => !painting && setBrushAt(null)}
            className="pointer-events-auto absolute cursor-none touch-none overflow-hidden outline-2 outline-dashed outline-fx"
            style={{ left: eraseRect.x, top: eraseRect.y, width: eraseRect.w, height: eraseRect.h }}
          >
            <canvas ref={maskCanvas} className="absolute inset-0 h-full w-full opacity-50" />
            {brushAt && (
              <div className={`pointer-events-none absolute rounded-full border-2 ${o.mode === "brush" ? "border-white bg-danger/25" : "border-dashed border-white bg-white/20"} shadow-[0_0_0_1px_rgba(0,0,0,0.5)]`}
                style={{ left: brushAt.x - rad, top: brushAt.y - rad, width: rad * 2, height: rad * 2 }} />
            )}
          </div>
        );
      })()}

      {panel}

      {ghost && <div className="pointer-events-none fixed z-50 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white shadow-soft" style={{ left: ghost.x, top: ghost.y, background: ghost.color }} />}
    </div>
  );
}
