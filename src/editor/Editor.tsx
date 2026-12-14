import { Link } from "@tanstack/react-router";
import {
  Circle,
  Diamond,
  Download,
  Eraser,
  FolderOpen,
  Hexagon,
  Highlighter,
  ImageIcon,
  Layers,
  Globe,
  QrCode,
  Loader2,
  Maximize,
  Minus,
  Moon,
  MousePointer2,
  Pen,
  PenTool,
  Redo2,
  Shapes,
  Smile,
  Square,
  Star,
  Sun,
  Trash2,
  Triangle,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
  X as XIcon,
  Copy,
  CopyPlus,
  ClipboardPaste,
  Workflow,
  Upload,
} from "lucide-react";
import { type ReactNode, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { batchRuns, chainFromSelection } from "./batch";
import { BatchCards, PipelinesPanel } from "./batchui";
import { DOC_ACCEPT, docKind } from "./doccard";
import type { DocApi } from "./docnodes";
import type { CreatorApi } from "./creator";
import { ElementView } from "./ElementView";
import { Logo } from "~/landing/ui";
import { FontPicker } from "./FontPicker";
import { ensureFont, nearestWeight, pushRecent } from "./fonts";
import { layoutCard } from "./xcard";
import { fetchX } from "./xfetch";
import { captureWebsite } from "./webcapture";
import { fetchYouTubeThumb, parseYouTubeId } from "./youtube";
import { HTML_SIZE, ICONS_SIZE, layoutMeta } from "./webcard";
import { ExportDialog, IconPicker, LayersPanel, type PickedIcon, ProjectsDialog } from "./Panels";
import { FORMATS, convReq, convertImage, dataUrlMime } from "./convert";
import { CompareView, ConverterChrome, Wires } from "./converter";
import { MERGE_FMT, MergeChrome, defaultMerge, mergeSig, readingOrder, renderMerge } from "./merge";
import { ENH, enhanceImage, enhanceLimit, type EnhProgress } from "./enhance";
import {
  type El,
  type EnhKind,
  type ImgConv,
  type ImgExact,
  type ImgMerge,
  type ImgFile,
  type ImgFormat,
  type IconEl,
  type ImageEl,
  type DocEl,
  type Project,
  type Frame,
  type LineEl,
  type Pt,
  type Rect,
  type ShapeEl,
  type ShapeKind,
  type TextEl,
  type View,
  type XCardEl,
  type WebHtmlEl,
  type WebIconsEl,
  type WebMetaEl,
  LINE_H,
  bounds,
  db,
  intersects,
  measureText,
  moveEl,
  penFromWorld,
  rot,
  rotateEls,
  scaleEls,
  uid,
  unionBounds,
} from "./model";

/** Size of the 16:9 frame website captures place on the board (the image itself is 1280×720). */
const FRAME = { w: 1280, h: 720 } as const;

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

/** The OG image cover-cropped into a 1280×720 (16:9) frame. Null if it can't be decoded. */
async function ogFrame(src: string): Promise<string | null> {
  const img = await loadImg(src);
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.w;
  canvas.height = FRAME.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const s = Math.max(FRAME.w / img.naturalWidth, FRAME.h / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, FRAME.w, FRAME.h);
  ctx.drawImage(img, (FRAME.w - w) / 2, (FRAME.h - h) / 2, w, h);
  try {
    return canvas.toDataURL("image/jpeg", 0.88);
  } catch {
    return null;
  }
}

/** 16:9 Dotboard-styled card with the site's favicon and title, for sites without an OG image. */
async function brandFrame(title: string, host: string, icon: string | null): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.w;
  canvas.height = FRAME.h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f7f6f1";
  ctx.fillRect(0, 0, FRAME.w, FRAME.h);
  // Dot grid, like the canvas.
  ctx.fillStyle = "rgba(21,25,21,0.1)";
  for (let y = 24; y < FRAME.h; y += 32) for (let x = 24; x < FRAME.w; x += 32) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  ctx.fillStyle = "#3e5a3a";
  ctx.fillRect(0, FRAME.h - 12, FRAME.w, 12);
  const pad = 96;
  let y = 150;
  const img = icon ? await loadImg(icon) : null;
  if (img) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(21,25,21,0.1)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, y, 128, 128, 28);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(img, pad + 20, y + 20, 88, 88);
  } else {
    ctx.fillStyle = "#e8efe2";
    ctx.beginPath();
    ctx.roundRect(pad, y, 128, 128, 28);
    ctx.fill();
    ctx.fillStyle = "#3e5a3a";
    ctx.font = `700 72px "Satoshi", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((host[0] ?? "?").toUpperCase(), pad + 64, y + 68);
    ctx.textAlign = "left";
  }
  ctx.textBaseline = "alphabetic";
  y += 128 + 90;
  ctx.fillStyle = "#151915";
  ctx.font = `700 64px "Satoshi", system-ui, sans-serif`;
  const maxW = FRAME.w - pad * 2;
  const words = title.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  if (lines.length > 3) {
    lines.length = 3;
    let l = lines[2];
    while (l && ctx.measureText(`${l}…`).width > maxW) l = l.slice(0, -1);
    lines[2] = `${l.trimEnd()}…`;
  }
  lines.forEach((l, i) => ctx.fillText(l, pad, y + i * 78, maxW));
  ctx.fillStyle = "#3e5a3a";
  ctx.font = `500 32px "Satoshi", system-ui, sans-serif`;
  ctx.fillText(host, pad, FRAME.h - 70, maxW);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    // A favicon that taints the canvas: draw again without it.
    return icon ? brandFrame(title, host, null) : "";
  }
}

type Tool = "select" | "text" | "image" | "line" | "shape" | "icon" | "pen" | "x" | "web";
type PenVariant = "pen" | "highlighter" | "eraser";
// Ids of visible, unlocked elements in `to` that are new or changed compared with `from`
// (elements are updated immutably, so reference equality is enough). Null if none.
function changedIds(from: El[], to: El[]): string[] | null {
  const prev = new Set(from);
  const ids = to.filter((e) => !prev.has(e) && !e.hidden && !e.locked).map((e) => e.id);
  return ids.length ? ids : null;
}
const ERASER_CURSOR =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Ccircle cx='10' cy='10' r='8' fill='%23ffffff55' stroke='%23b42318' stroke-width='2'/%3E%3C/svg%3E\") 10 10, crosshair";
const THEME_BG = { dark: "#151915", light: "#f7f6f1" };
// The document converter (UI, pdf.js, writers) is only fetched once a document is involved.
const loadDocNodes = () => import("./docnodes");
const DocChrome = lazy(loadDocNodes);
// Creator tools (Screen Frame, Grid & Slide, Multi Crop, Watermark, Palette) load once an image is on the board.
const CreatorChrome = lazy(() => import("./creator"));
const isDocFile = (f: File) => !f.type.startsWith("image/") && !!docKind(f);

async function readImage(file: File): Promise<{ src: string; view?: string; w: number; h: number; file: ImgFile }> {
  const raw = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  const img = new Image();
  img.src = raw;
  await img.decode();
  const w = img.naturalWidth || 300, h = img.naturalHeight || 200;
  // Always keep the original bytes: every tool processes them and sizes are compared against
  // them. Huge photos also get a small copy that is only used to draw the card on the board.
  let view: string | undefined;
  if (file.type !== "image/svg+xml" && file.type !== "image/gif" && (w > 4096 || h > 4096 || file.size > 8_000_000)) {
    const s = Math.min(1, 2048 / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * s));
    c.height = Math.max(1, Math.round(h * s));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    view = c.toDataURL(file.type === "image/png" ? "image/png" : "image/webp", 0.85);
  }
  return { src: raw, view, w, h, file: { name: file.name || "image", mime: file.type || dataUrlMime(raw), size: file.size, pw: w, ph: h } };
}
type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const HANDLES: Record<Handle, [number, number]> = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
};
const CURSORS: Record<Handle, string> = {
  nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize",
  n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize",
};

const SWATCHES = ["#151915", "#ffffff", "#3e5a3a", "#87a874", "#ffe17c", "#e9b949", "#8c4a33", "#3f5a73", "#b42318"];

type Style = {
  stroke: string;
  fill: string;
  strokeWidth: number;
  radius: number;
  fontFamily: string;
  fontWeight: number;
  arrowStart: boolean;
  arrowEnd: boolean;
};

type Drag =
  | { kind: "pan"; sx: number; sy: number; vx: number; vy: number }
  | { kind: "pinch"; mid: Pt; dist: number; view: View }
  | { kind: "move"; start: Pt; orig: El[]; ids: Set<string>; before: El[] }
  | { kind: "marquee"; start: Pt; base: string[] }
  | { kind: "resize"; handle: Handle; frame: Frame; orig: El[]; ids: Set<string>; before: El[] }
  | { kind: "rotate"; c: Pt; a0: number; rot0: number; single: boolean; orig: El[]; ids: Set<string>; before: El[] }
  | { kind: "endpoint"; id: string; which: 1 | 2; before: El[] }
  | { kind: "create"; id: string; start: Pt; before: El[] }
  | { kind: "pen"; id: string; pts: number[]; before: El[] }
  | { kind: "erase"; last: Pt; before: El[] };

const deg = (r: number) => (r * 180) / Math.PI;
const snapAngle = (from: Pt, to: Pt, step: number): Pt => {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const a = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step;
  return { x: from.x + Math.cos(a) * len, y: from.y + Math.sin(a) * len };
};
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);

function selectionFrame(sel: El[]): Frame | null {
  if (!sel.length) return null;
  if (sel.length === 1) {
    const e = sel[0];
    if (e.type === "line") return null;
    return { x: e.x, y: e.y, w: e.w, h: e.h, rotation: e.rotation };
  }
  const b = unionBounds(sel)!;
  return { ...b, rotation: 0 };
}

import { takeHandoff } from "./handoff";

export function Editor() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [elements, _setEls] = useState<El[]>([]);
  const elRef = useRef<El[]>([]);
  const setEls = useCallback((next: El[]) => {
    elRef.current = next;
    _setEls(next);
  }, []);
  const [selected, _setSel] = useState<string[]>([]);
  const selRef = useRef<string[]>([]);
  const setSel = useCallback((next: string[]) => {
    selRef.current = next;
    _setSel(next);
  }, []);
  const [view, _setView] = useState<View>({ x: window.innerWidth / 2, y: window.innerHeight / 2, zoom: 1 });
  const viewRef = useRef(view);
  const setView = useCallback((v: View) => {
    viewRef.current = v;
    _setView(v);
  }, []);
  const [tool, _setTool] = useState<Tool>("select");
  const toolRef = useRef<Tool>("select");
  const setTool = useCallback((t: Tool) => {
    toolRef.current = t;
    _setTool(t);
  }, []);
  const [shapeKind, setShapeKind] = useState<ShapeKind>("rect");
  const shapeKindRef = useRef(shapeKind);
  shapeKindRef.current = shapeKind;
  const [style, setStyle] = useState<Style>({
    stroke: "#151915", fill: "none", strokeWidth: 3, radius: 8, fontFamily: "Satoshi", fontWeight: 400, arrowStart: false, arrowEnd: true,
  });
  const styleRef = useRef(style);
  styleRef.current = style;
  const [penVariant, setPenVariant] = useState<PenVariant>("pen");
  const penVariantRef = useRef(penVariant);
  penVariantRef.current = penVariant;
  const [theme, setTheme] = useState<"dark" | "light">(() => (localStorage.getItem("dotboard-theme-v2") === "dark" ? "dark" : "light"));
  useEffect(() => {
    localStorage.setItem("dotboard-theme-v2", theme);
    // Keep the default ink readable on the chosen canvas.
    setStyle((s) =>
      theme === "light" && s.stroke === "#f7f6f1" ? { ...s, stroke: "#151915" } : theme === "dark" && s.stroke === "#151915" ? { ...s, stroke: "#f7f6f1" } : s,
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
  const [convBusy, setConvBusy] = useState<Set<string>>(() => new Set());
  const [compareId, setCompareId] = useState<string | null>(null);
  const modalOpen = projectsOpen || exportOpen || !!compareId;
  const fileRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [fileOver, setFileOver] = useState(false);
  const erasing = useRef<Set<string> | null>(null);
  const [toast, setToast] = useState<{ text: string; error: boolean; sticky?: boolean } | null>(null);
  // Errors stay on screen until dismissed; info messages fade on their own.
  const showError = (text: string) => setToast({ text, error: true });
  /** A progress message that stays up until `done` settles (unless something else replaced it). */
  const showProgress = (text: string, done: Promise<unknown>) => {
    const t = { text, error: false, sticky: true };
    setToast(t);
    done.finally(() => setToast((cur) => (cur === t ? null : cur)));
  };
  useEffect(() => {
    if (!toast || toast.error || toast.sticky) return;
    const t = setTimeout(() => setToast(null), Math.max(3000, toast.text.length * 70));
    return () => clearTimeout(t);
  }, [toast]);

  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [editingId, _setEditing] = useState<string | null>(null);
  const editingRef = useRef<string | null>(null);
  const editBefore = useRef<El[] | null>(null);
  const setEditing = (id: string | null) => {
    editingRef.current = id;
    _setEditing(id);
  };
  const [spaceDown, setSpaceDown] = useState(false);
  const spaceRef = useRef(false);
  const dragRef = useRef<Drag | null>(null);
  const [dragKind, setDragKind] = useState<Drag["kind"] | null>(null);
  const clipboard = useRef<El[]>([]);
  const [hasClip, setHasClip] = useState(false);
  const middleAt = useRef(0);
  const touches = useRef(new Map<number, Pt>());

  // ---------- history ----------
  const past = useRef<El[][]>([]);
  const future = useRef<El[][]>([]);
  const lastCommit = useRef<{ key: string; t: number } | null>(null);
  const [, setHistTick] = useState(0);
  const commit = useCallback((before: El[], key?: string) => {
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
    const cur = elRef.current;
    setEls(prev);
    setSel(changedIds(cur, prev) ?? selRef.current.filter((id) => prev.some((e) => e.id === id)));
    lastCommit.current = null;
    setHistTick((n) => n + 1);
  }, [setEls, setSel]);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(elRef.current);
    const cur = elRef.current;
    setEls(next);
    // Re-select what the redo brought back or changed, so Delete etc. act on it right away.
    setSel(changedIds(cur, next) ?? selRef.current.filter((id) => next.some((e) => e.id === id)));
    lastCommit.current = null;
    setHistTick((n) => n + 1);
  }, [setEls, setSel]);

  // ---------- persistence ----------
  const projectId = useRef<string | null>(null);
  const [projectName, setProjectName] = useState("Untitled board");
  const [saveState, setSaveState] = useState<"loading" | "saving" | "saved" | "error">("loading");
  const loadProject = useCallback(
    (p: Project | null) => {
      projectId.current = p?.id ?? uid();
      setProjectName(p?.name ?? "Untitled board");
      // Older boards stored website captures as one group; they now load as separate pieces.
      setEls((p?.elements ?? []).map((e) => {
        if (!e.groupId) return e;
        const { groupId: _g, ...rest } = e;
        return rest as El;
      }));
      setView(p?.view ?? { x: window.innerWidth / 2, y: window.innerHeight / 2, zoom: 1 });
      setSel([]);
      past.current = [];
      future.current = [];
      lastCommit.current = null;
      setHistTick((n) => n + 1);
    },
    [setEls, setView, setSel],
  );
  const flushSave = async () => {
    if (!projectId.current) return;
    await db().projects.put({
      id: projectId.current, name: projectName, elements: elRef.current, view: viewRef.current, updatedAt: Date.now(),
    });
  };
  const switchProject = async (p: Project | null) => {
    if (editingRef.current) finishEditing();
    await flushSave().catch(() => {});
    loadProject(p);
    setProjectsOpen(false);
  };
  useEffect(() => {
    let alive = true;
    db()
      .projects.orderBy("updatedAt")
      .last()
      .then((p) => {
        if (!alive) return;
        loadProject(p ?? null);
        setSaveState("saved");
      })
      .catch(() => {
        projectId.current = uid();
        setSaveState("error");
      });
    return () => {
      alive = false;
    };
  }, [setEls, setView]);
  useEffect(() => {
    if (saveState === "loading" || !projectId.current) return;
    setSaveState((s) => (s === "error" ? s : "saving"));
    const t = setTimeout(() => {
      db()
        .projects.put({ id: projectId.current!, name: projectName, elements, view, updatedAt: Date.now() })
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("error"));
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements, view, projectName]);

  // Load every font/weight used by text on the board (also restores fonts after reload).
  useEffect(() => {
    for (const e of elements) if (e.type === "text") ensureFont(e.fontFamily, e.fontWeight ?? 400);
  }, [elements]);

  // Re-measure text once web fonts arrive.
  useEffect(() => {
    const remeasure = () => {
      const els = elRef.current;
      if (!els.some((e) => e.type === "text")) return;
      setEls(
        els.map((e) => {
          if (e.type !== "text") return e;
          const m = measureText(e.text, e.fontSize, e.fontFamily, e.fontWeight);
          return m.w === e.w && m.h === e.h ? e : { ...e, w: m.w, h: m.h };
        }),
      );
    };
    document.fonts?.addEventListener("loadingdone", remeasure);
    document.fonts?.ready.then(remeasure);
    return () => document.fonts?.removeEventListener("loadingdone", remeasure);
  }, [setEls, saveState === "loading"]);

  // ---------- coordinates & zoom ----------
  const toWorld = (cx: number, cy: number): Pt => {
    const r = svgRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (cx - r.left - v.x) / v.zoom, y: (cy - r.top - v.y) / v.zoom };
  };
  const zoomAt = useCallback(
    (factor: number, sx?: number, sy?: number) => {
      const v = viewRef.current;
      const px = sx ?? window.innerWidth / 2;
      const py = sy ?? window.innerHeight / 2;
      const z = Math.min(20, Math.max(0.05, v.zoom * factor));
      const wx = (px - v.x) / v.zoom;
      const wy = (py - v.y) / v.zoom;
      setView({ zoom: z, x: px - wx * z, y: py - wy * z });
    },
    [setView],
  );
  const fitView = useCallback(() => {
    const b = unionBounds(elRef.current);
    const W = window.innerWidth, H = window.innerHeight;
    if (!b) return setView({ x: W / 2, y: H / 2, zoom: 1 });
    const pad = 100;
    const z = Math.min(4, Math.max(0.05, Math.min((W - pad * 2) / Math.max(b.w, 1), (H - pad * 2) / Math.max(b.h, 1))));
    setView({ zoom: z, x: W / 2 - (b.x + b.w / 2) * z, y: H / 2 - (b.y + b.h / 2) * z });
  }, [setView]);

  useEffect(() => {
    const svg = svgRef.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0025) * (e.ctrlKey && !e.metaKey ? 2 : 1)), e.clientX, e.clientY);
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

  // ---------- element ops ----------
  const patchEls = (before: El[], changed: El[]) => {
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
  const cloneEls = (src: El[], offset: number) => {
    return src.map((e) => {
      const { groupId: _g, ...rest } = { ...moveEl(e, offset, offset), id: uid() } as El;
      return rest as El;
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
    // Replace any stale link on the system clipboard so the next Ctrl+V pastes these
    // elements instead of capturing an old URL.
    navigator.clipboard?.writeText("").catch(() => {});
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

  const viewCenter = (): Pt => {
    const v = viewRef.current;
    return { x: (window.innerWidth / 2 - v.x) / v.zoom, y: (window.innerHeight / 2 - v.y) / v.zoom };
  };
  /** Slide new (not yet added) cards right, into the empty space beside existing content. Returns true if they moved. */
  const clearOfContent = (added: El[]) => {
    const z = viewRef.current.zoom;
    const pad = 60 / z;
    const others = elRef.current.filter((e) => !e.hidden);
    let moved = false;
    for (let i = 0; i < 200; i++) {
      const gb = unionBounds(added)!;
      const hits = others.filter((o) => intersects(bounds(o), { x: gb.x - pad, y: gb.y - pad, w: gb.w + 2 * pad, h: gb.h + 2 * pad }));
      if (!hits.length) break;
      const hb = unionBounds(hits)!;
      const dx = hb.x + hb.w + 110 / z - gb.x;
      for (const e of added) (e as { x: number }).x += dx;
      moved = true;
    }
    return moved;
  };
  /** Zoom out / pan if new cards aren't fully on screen. */
  const showNew = (added: El[]) => {
    const narrow = window.innerWidth < 640;
    const gb = unionBounds(added)!;
    const v = viewRef.current;
    const W = window.innerWidth, H = window.innerHeight;
    const fitW = narrow ? W - 160 : W - 300, fitH = H - 260;
    const sx = gb.x * v.zoom + v.x, sy = gb.y * v.zoom + v.y;
    const off = sx < 0 || sy < 60 || sx + gb.w * v.zoom > W - 90 || sy + gb.h * v.zoom > H - 60;
    if (off || gb.w * v.zoom > fitW || gb.h * v.zoom > fitH) {
      const zz = Math.max(0.05, Math.min(v.zoom, fitW / gb.w, fitH / gb.h));
      const cx = narrow ? (W - 140) / 2 + 8 : W / 2;
      setView({ zoom: zz, x: cx - (gb.x + gb.w / 2) * zz, y: H / 2 + 20 - (gb.y + gb.h / 2) * zz });
    }
  };
  const addImages = async (files: File[], at?: Pt) => {
    const z = viewRef.current.zoom;
    // Phones: the tool rail covers the right edge, so centre the image in the space left of it,
    // keeping the converter button (right of the image) clear of the rail.
    const narrow = window.innerWidth < 640;
    const usable = narrow ? window.innerWidth - 140 : window.innerWidth;
    let c = at ?? viewCenter();
    if (!at && narrow) {
      const v = viewRef.current;
      c = { x: ((window.innerWidth - 140) / 2 + 8 - v.x) / v.zoom, y: c.y };
    }
    const added: ImageEl[] = [];
    const nImg = files.filter((f) => f.type.startsWith("image/")).length;
    // Several images: each fits a box sized so a row of them fits on screen.
    const nCols = narrow ? 2 : Math.min(nImg, 4);
    const box = nImg > 1
      ? Math.max(120, Math.min(320, ((narrow ? window.innerWidth - 160 : window.innerWidth - 300) - 96 * (nCols - 1)) / nCols))
      : Math.min(480, usable * (narrow ? 0.85 : 0.55));
    for (const f of files) {
      try {
        const img = await readImage(f);
        const s = Math.min(1, box / z / Math.max(img.w, img.h));
        const w = img.w * s, h = img.h * s;
        added.push({ id: uid(), type: "image", src: img.src, ...(img.view ? { view: img.view, viewOf: img.src.length } : {}), file: img.file, x: c.x - w / 2, y: c.y - h / 2, w, h, rotation: 0, name: f.name.replace(/\.[^.]+$/, "") || undefined });
      } catch {
        showError(`Couldn't read ${f.name}`);
      }
    }
    if (!added.length) return added;
    if (added.length > 1) {
      // Side by side in rows, with room for each card's label (above) and its buttons (right).
      const cols = nCols;
      const gx = 96 / z, gy = 70 / z;
      const rows: ImageEl[][] = [];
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
    // Don't land on top of what's already on the board: slide right into the empty space beside it.
    const moved = added.length > 1 || !at ? clearOfContent(added) : false;
    if (added.length > 1 || moved) showNew(added);
    const before = elRef.current;
    setEls([...before, ...added]);
    setSel(added.map((a) => a.id));
    setTool("select");
    commit(before);
    return added;
  };
  const addIcon = (ic: PickedIcon) => {
    const c = viewCenter();
    const size = 96 / viewRef.current.zoom;
    const el: IconEl = { id: uid(), type: "icon", ...ic, color: styleRef.current.stroke, x: c.x - size / 2, y: c.y - size / 2, w: size, h: size, rotation: 0 };
    if (clearOfContent([el])) showNew([el]);
    const before = elRef.current;
    setEls([...before, el]);
    setSel([el.id]);
    commit(before);
  };
  const captureX = async (input: string) => {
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
      const z = viewRef.current.zoom;
      const w = layout.cw / z, h = layout.ch / z;
      // Same placement as website captures: beside existing content, never on top of it.
      const existing = unionBounds(elRef.current.filter((e) => !e.hidden));
      const x = existing ? existing.x + existing.w + 120 / z : c.x - w / 2;
      const y = existing ? existing.y : c.y - h / 2;
      const el: XCardEl = { id: uid(), type: "xcard", data: res, layout, x, y, w, h, rotation: 0 };
      if (existing) {
        // Bring the new card into view at the current zoom.
        const W = window.innerWidth, H = window.innerHeight;
        setView({ zoom: z, x: W / 2 - (x + w / 2) * z, y: Math.max(100, H / 2 - (h * z) / 2) - y * z });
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
  // YouTube links: the thumbnail (largest size the video publishes) lands as an image node.
  // Fetched by the browser straight from i.ytimg.com; YouTube pages themselves block server capture.
  const captureYouTube = async (id: string) => {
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
  const captureWeb = async (input: string) => {
    const ytId = parseYouTubeId(input, false);
    if (ytId) return captureYouTube(ytId);
    if (webBusy) return false;
    setWebBusy(true);
    try {
      let res: Awaited<ReturnType<typeof captureWebsite>>;
      try {
        res = await Promise.race([
          captureWebsite({ data: { url: input } }),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 30_000)),
        ]);
      } catch {
        showError("That site took too long to capture (it's very heavy or slow). Try again, or try a lighter page.");
        return false;
      }
      if ("error" in res) {
        showError(res.error);
        return false;
      }
      await document.fonts?.load(`700 24px "Satoshi"`).catch(() => {});
      const base = { rotation: 0 } as const;
      const GAP = 40;
      const FRAME_W = 640;
      const FRAME_H = (FRAME_W * FRAME.h) / FRAME.w;
      const c = viewCenter();
      // The OG image, cover-cropped to 16:9; sites without one get a branded card instead.
      const ogSrc = res.og ? await ogFrame(res.og.src) : null;
      const frameSrc = ogSrc ?? (await brandFrame(res.title, res.host, res.icons[0]?.src ?? null));
      const meta = layoutMeta(res.title, res.description);
      const colW = Math.max(meta.cw, ICONS_SIZE.cw);
      const colH = meta.ch + GAP + ICONS_SIZE.ch;
      const totalW = FRAME_W + GAP + colW + GAP + HTML_SIZE.cw;
      // Place beside existing content so the capture never lands on top of it.
      const existing = unionBounds(elRef.current.filter((e) => !e.hidden));
      const x0 = existing ? existing.x + existing.w + 120 : c.x - totalW / 2;
      const y0 = existing ? existing.y : c.y - Math.max(FRAME_H, colH, HTML_SIZE.ch) / 2;
      const added: El[] = [];
      let x = x0;
      if (frameSrc) {
        added.push({ ...base, id: uid(), type: "image", src: frameSrc, x, y: y0, w: FRAME_W, h: FRAME_H, name: `${ogSrc ? "OG image" : "Site card"} · ${res.host}` } satisfies ImageEl);
        x += FRAME_W + GAP;
      }
      let y = y0;
      added.push({
        ...base, id: uid(), type: "webmeta", url: res.url, host: res.host, favicon: res.icons[0]?.src ?? null,
        titleLines: meta.titleLines, descLines: meta.descLines, cw: meta.cw, ch: meta.ch, x, y, w: meta.cw, h: meta.ch,
      } satisfies WebMetaEl);
      y += meta.ch + GAP;
      added.push({ ...base, id: uid(), type: "webicons", host: res.host, icons: res.icons, ...ICONS_SIZE, x, y, w: ICONS_SIZE.cw, h: ICONS_SIZE.ch } satisfies WebIconsEl);
      x += colW + GAP;
      added.push({ ...base, id: uid(), type: "webhtml", url: res.url, host: res.host, html: res.html, ...HTML_SIZE, x, y: y0, w: HTML_SIZE.cw, h: HTML_SIZE.ch } satisfies WebHtmlEl);
      const before = elRef.current;
      setEls([...before, ...added]);
      setSel([added[0].id]);
      setTool("select");
      commit(before);
      // Frame the new capture.
      const b = unionBounds(added)!;
      const W = window.innerWidth, H = window.innerHeight;
      const z = Math.min(1, Math.max(0.05, Math.min((W - 200) / b.w, (H - 200) / b.h)));
      setView({ zoom: z, x: W / 2 - (b.x + b.w / 2) * z, y: H / 2 - (b.y + b.h / 2) * z });
      return true;
    } catch {
      showError("Couldn't place that capture on the board — try again");
      return false;
    } finally {
      setWebBusy(false);
    }
  };
  // ---------- image converter nodes ----------
  const findImg = (id: string) => elRef.current.find((e): e is ImageEl => e.id === id && e.type === "image");
  const setBusy = (id: string, on: boolean) =>
    setConvBusy((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  const convertFrom = async (srcId: string, fmt: ImgFormat, quality?: number, opts?: { targetKB?: number | null; minKB?: number | null; maxKB?: number | null; exact?: ImgExact | null }) => {
    const src = findImg(srcId);
    if (!src) return;
    const F = FORMATS[fmt];
    const q = F.lossy && quality != null ? quality : F.q;
    setBusy(srcId, true);
    try {
      const conv: ImgConv = { from: srcId, fmt, quality: q, maxW: null, targetKB: opts?.targetKB ?? null, minKB: opts?.minKB ?? null, maxKB: opts?.maxKB ?? null, exact: opts?.exact ?? null };
      const out = await convertImage(src.src, convReq(conv));
      if (out.mime !== F.mime) throw new Error("unsupported");
      if (conv.targetKB || conv.minKB) conv.got = { q: out.quality ?? q, reached: !!out.reached };
      const cur = findImg(srcId) ?? src;
      const base = (cur.file?.name ?? cur.name ?? "image").replace(/\.[^.]+$/, "");
      const name = `${base}${conv.minKB ? `-min${conv.minKB}kb` : conv.targetKB ? `-${conv.targetKB}kb` : ""}.${F.ext}`;
      placeOutput(cur, out.w, out.h, (box) => ({
        id: uid(), type: "image", src: out.src, ...box, rotation: 0, name,
        file: { name, mime: out.mime, size: out.size, pw: out.w, ph: out.h },
        conv,
      }));
    } catch {
      showError(`Couldn't convert to ${F.label} in this browser`);
    } finally {
      setBusy(srcId, false);
    }
  };
  /** Add an output card next to `cur` (right on desktop, below on phones), select it and keep both in view. */
  const placeOutput = (cur: ImageEl, pw: number, ph: number, make: (b: { x: number; y: number; w: number; h: number }) => ImageEl) => {
    // Same on-board scale as the source (world units per pixel).
    const k = cur.w / (cur.file?.pw || pw);
    const w = pw * k, h = ph * k;
    const el = make({ ...outputSpot(cur, w, h), w, h });
    addOutputs(cur, [el]);
    return el;
  };
  /** Free spot for a w×h output next to `cur`: right on desktop, below on phones; stacks below earlier outputs. */
  const outputSpot = (cur: El, w: number, h: number) => {
    const cb = bounds(cur);
    const z = viewRef.current.zoom;
    // Desktop: to the right, with a gap wide enough for the wire and its label.
    // Phones: there's no room sideways, so the output goes below the source.
    const narrow = window.innerWidth < 640;
    const x = narrow ? cb.x : cb.x + cb.w + Math.max(320 / z, cb.w * 0.5);
    // Branches stack below earlier outputs; leave room for each card's label and controls.
    const padTop = 40 / z, padBottom = 150 / z;
    let y = narrow ? cb.y + cb.h + 110 / z : cb.y;
    const others = elRef.current.filter((e) => !e.hidden && e.id !== cur.id);
    for (let i = 0; i < 100; i++) {
      const hit = others.find((o) => intersects(bounds(o), { x, y: y - padTop, w, h: h + padTop + padBottom }));
      if (!hit) break;
      const hb = bounds(hit);
      // Stacked outputs get their wire into the top edge, with its label in the gap above: leave room
      // for that label clear of the card above and of this card's own chips (even after zoom-to-fit).
      y = hb.y + hb.h + padBottom + 140 / z;
    }
    return { x, y };
  };
  /** Add output cards in one undo step, select the first, and bring source + outputs into view if needed. */
  const addOutputs = (cur: El, outs: El[]) => {
    const before = elRef.current;
    setEls([...before, ...outs]);
    setSel([outs[0].id]);
    setTool("select");
    commit(before);
    const b = unionBounds([cur, ...outs])!;
    const ob = unionBounds(outs)!;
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
  // ---------- document converter nodes (all of it loads lazily) ----------
  const docApi: DocApi = {
    els: () => elRef.current,
    view: () => viewRef.current,
    add: (added, select) => {
      const before = elRef.current;
      setEls([...before, ...added]);
      setSel(select);
      setTool("select");
      commit(before);
      // Like captures: if the new cards landed off-screen (beside existing content), pan to them.
      const b = unionBounds(added);
      const v = viewRef.current;
      const W = window.innerWidth, H = window.innerHeight;
      if (b && (b.x * v.zoom + v.x < 0 || b.y * v.zoom + v.y < 60 || (b.x + b.w) * v.zoom + v.x > W - 80 || (b.y + b.h) * v.zoom + v.y > H - 60)) {
        const z = Math.min(v.zoom, Math.max(0.05, Math.min((W - 160) / b.w, (H - 260) / b.h)));
        setView({ zoom: z, x: W / 2 - (b.x + b.w / 2) * z, y: Math.max(100, H / 2 - (b.h * z) / 2) - b.y * z });
      }
    },
    patch: (id, patch) => setEls(elRef.current.map((e) => (e.id === id && e.type === "doc" ? { ...e, ...patch } : e))),
    update: (id, patch) => {
      const before = elRef.current;
      setEls(before.map((e) => (e.id === id && e.type === "doc" ? { ...e, ...patch } : e)));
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
    showProgress,
  };
  const creatorApi: CreatorApi = {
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
    showInfo: (text) => setToast({ text, error: false }),
  };
  // QR Studio: a code card in the middle of the view (no source image needed); its options open on the card.
  const addQr = () => {
    const v = viewRef.current;
    const at = { x: (window.innerWidth / 2 - v.x) / v.zoom, y: (window.innerHeight / 2 - v.y) / v.zoom };
    import("./creator")
      .then((m) => m.makeQrCard(at, v.zoom))
      .then((el) => {
        if (clearOfContent([el])) showNew([el]);
        const before = elRef.current;
        setEls([...before, el]);
        setSel([el.id]);
        setTool("select");
        commit(before);
      })
      .catch(() => showError("Couldn't load QR Studio — check your connection and try again"));
  };
  const addDocs = (files: File[], at?: Pt) => {
    loadDocNodes()
      .then((m) => m.addDocFiles(docApi, files, at))
      .catch(() => showError("Couldn't load the document converter — check your connection and try again"));
  };
  // A file dropped on the landing page: place it once the board has loaded, with its tool node wired.
  const handoffDone = useRef(false);
  useEffect(() => {
    if (saveState === "loading" || handoffDone.current) return;
    handoffDone.current = true;
    takeHandoff()
      .then(async (h) => {
        if (!h) return;
        const f = h.file;
        const files = h.files?.length ? h.files : [f];
        // Tool pages (/merge-pdf, /split-pdf, …): place the file(s) and run the page's tool.
        if (h.tool === "images-pdf") {
          const imgs = await addImages(files.filter((x) => x.type.startsWith("image/")));
          if (!imgs.length) return;
          const m = await loadDocNodes();
          await m.imagesToPdf(docApi, imgs[0].id, imgs.map((i) => i.id), true);
          return;
        }
        // /ocr-pdf: place the scanned PDF or image and run OCR (searchable PDF + text) in the chosen languages.
        if (h.tool === "ocr" || h.tool === "ocr-docx") {
          const want = h.tool === "ocr-docx" ? "docx" : "both";
          const m = await loadDocNodes();
          const langs = h.langs?.length ? h.langs : m.savedOcrLangs();
          if (f.type.startsWith("image/")) {
            const [img] = await addImages([f]);
            if (!img) return;
            setDocForce(true);
            await m.ocrDoc(docApi, img.id, langs, want);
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
            // Tool pages (e.g. /compress-pdf-100kb): place the PDF and run Compress PDF → target size,
            // or plain quality compression when no target was picked (/reduce-pdf-file-size "Best quality").
            const m = await loadDocNodes();
            const { added, ready } = await m.addDocFiles(docApi, [f]);
            await ready;
            if (added[0]) await m.compressPdf(docApi, added[0].id, h.quality ?? 0.7, h.targetKB ? h.targetKB * 1000 : undefined);
          } else if (isDocFile(f)) addDocs([f]);
          else showError(`Dotboard can't open ${f.name} yet`);
          return;
        }
        const [img] = await addImages([f]);
        if (!img) return;
        if (h.tool === "upscale") enhanceFrom(img.id, h.scale === 4 ? "up4" : "up2");
        else if (h.tool === "meta" || h.tool === "erase") setAutoFx({ id: img.id, tool: h.tool });
        else if ((h.tool === "compress" || h.tool === "convert") && h.fmt) await convertFrom(img.id, h.fmt, h.quality, { targetKB: h.targetKB, minKB: h.minKB, maxKB: h.maxKB, exact: h.exact });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveState]);
  // /remove-image-metadata: the creator chrome starts this tool on the image once it has loaded.
  const [autoFx, setAutoFx] = useState<{ id: string; tool: "meta" | "erase" } | null>(null);
  // OCR on an image card: the document chrome (mounted for it) opens its OCR menu on the image.
  const [docForce, setDocForce] = useState(false);
  const ocrImage = (id: string) => {
    setDocForce(true);
    loadDocNodes()
      .then((m) => m.requestOcr(id))
      .catch(() => showError("Couldn't load OCR — check your connection and try again"));
  };
  const imagesToPdf = (id: string) => {
    loadDocNodes()
      .then((m) => m.imagesToPdf(docApi, id, selRef.current))
      .catch(() => showError("Couldn't load the document converter — check your connection and try again"));
  };
  // ---------- image enhancer nodes ----------
  const [enhProg, setEnhProg] = useState<Map<string, EnhProgress>>(() => new Map());
  const setProg = (id: string, p: EnhProgress | null) =>
    setEnhProg((m) => {
      const n = new Map(m);
      if (p) n.set(id, p);
      else n.delete(id);
      return n;
    });
  const runEnhance = async (id: string) => {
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
          return { ...e, src: out.src, w: out.w * k, h: out.h * k, file: { ...e.file!, mime: out.mime, size: out.size, pw: out.w, ph: out.h }, enh: { ...e.enh, done: true } };
        }),
      );
      commit(before);
    } catch (err) {
      showError(`${ENH[kind].label} failed: ${(err as Error)?.message ?? "unknown error"}`);
    } finally {
      setProg(id, null);
    }
  };
  const enhanceFrom = (srcId: string, kind: EnhKind) => {
    const cur = findImg(srcId);
    if (!cur) return;
    const sw = cur.file?.pw ?? Math.round(cur.w), sh = cur.file?.ph ?? Math.round(cur.h);
    const limit = enhanceLimit(kind);
    if (sw * sh > limit) {
      const maxSide = Math.floor(Math.sqrt(limit * (sw / sh)));
      showError(`Too big for ${ENH[kind].label} on this device (max about ${maxSide}px wide). Convert it with a smaller max width first.`);
      return;
    }
    const s = ENH[kind].scale;
    const base = (cur.file?.name ?? cur.name ?? "image").replace(/\.[^.]+$/, "");
    const name = `${base}-${ENH[kind].suffix}.png`;
    // The card appears right away (showing the source, scaled) and fills in when the worker finishes.
    const el = placeOutput(cur, sw * s, sh * s, (box) => ({
      id: uid(), type: "image", src: cur.src, ...box, rotation: 0, name,
      file: { name, mime: "image/png", size: 0, pw: sw * s, ph: sh * s },
      enh: { from: srcId, kind, sw, sh, done: false },
    }));
    runEnhance(el.id);
  };
  const encSeq = useRef(new Map<string, number>());
  const encTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const runEncode = async (id: string) => {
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
          return { ...e, src: out.src, w: out.w * k, h: out.h * k, conv, file: { ...e.file!, mime: out.mime, size: out.size, pw: out.w, ph: out.h } };
        }),
      );
    } catch {
      showError(`Couldn't re-encode ${F.label}`);
    } finally {
      if (encSeq.current.get(id) === token) setBusy(id, false);
    }
  };
  const updateConv = (id: string, patch: Partial<ImgConv>) => {
    const before = elRef.current;
    const el = findImg(id);
    if (!el?.conv) return;
    setEls(before.map((e) => (e.id === id && e.type === "image" ? { ...e, conv: { ...e.conv!, ...patch } } : e)));
    commit(before, `conv-${id}`);
    clearTimeout(encTimers.current.get(id));
    encTimers.current.set(id, setTimeout(() => runEncode(id), 180));
  };
  const downloadImg = async (id: string) => {
    const el = findImg(id);
    if (!el) return;
    const url = URL.createObjectURL(await (await fetch(el.src)).blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = el.file?.name ?? "image";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  // ---------- image merger nodes ----------
  const mergeSigs = useRef(new Map<string, string>());
  const mergeTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const mergeInputs = (m: ImgMerge) => m.from.map((id) => findImg(id)).filter((e): e is ImageEl => !!e && !e.hidden);
  const mergeName = (m: ImgMerge, n: number) => `merged-${n}-images.${MERGE_FMT[m.fmt].ext}`;
  const mergeFrom = async (ids: string[]) => {
    const imgs = readingOrder(ids.map(findImg).filter((e): e is ImageEl => !!e));
    if (imgs.length < 2) return;
    const m = defaultMerge(imgs.map((e) => e.id));
    try {
      const out = await renderMerge(imgs, m, elRef.current.map((e) => e.id));
      const ub = unionBounds(imgs)!;
      const k = imgs[0].w / (imgs[0].file?.pw || out.w);
      const w = out.w * k, h = out.h * k;
      const anchor: ImageEl = { id: "__merge", type: "image", src: "", ...ub, rotation: 0 };
      const name = mergeName(m, imgs.length);
      const el: ImageEl = {
        id: uid(), type: "image", src: out.src, ...outputSpot(anchor, w, h), w, h, rotation: 0, name,
        file: { name, mime: out.mime, size: out.size, pw: out.w, ph: out.h }, merge: m,
      };
      mergeSigs.current.set(el.id, mergeSig(m, new Map(elRef.current.map((e) => [e.id, e]))));
      addOutputs(anchor, [el]);
    } catch (err) {
      showError(`Couldn't merge images: ${(err as Error)?.message || "unknown error"}`);
    }
  };
  const runMerge = async (id: string, sig: string) => {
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
        }),
      );
    } catch (err) {
      showError(`Couldn't update the merge: ${(err as Error)?.message || "unknown error"}`);
    } finally {
      if (mergeSigs.current.get(id) === sig) setBusy(id, false);
    }
  };
  // Re-render a merge whenever its options or inputs change (freestyle also follows input positions).
  useEffect(() => {
    const byId = new Map(elements.map((e) => [e.id, e]));
    for (const e of elements) {
      if (e.type !== "image" || !e.merge) continue;
      const sig = mergeSig(e.merge, byId);
      const prev = mergeSigs.current.get(e.id);
      if (prev === sig) continue;
      mergeSigs.current.set(e.id, sig);
      if (prev === undefined) continue; // loaded from storage: already rendered
      clearTimeout(mergeTimers.current.get(e.id));
      mergeTimers.current.set(e.id, setTimeout(() => runMerge(e.id, sig), 160));
    }
  }, [elements]);
  const updateMerge = (id: string, patch: Partial<ImgMerge>) => {
    const before = elRef.current;
    setEls(before.map((e) => (e.id === id && e.type === "image" && e.merge ? { ...e, merge: { ...e.merge, ...patch } } : e)));
    commit(before, `merge-${id}`);
  };

  const patchEl = (id: string, patch: Partial<El>) => {
    const before = elRef.current;
    setEls(before.map((e) => (e.id === id ? ({ ...e, ...patch } as El) : e)));
    if (patch.hidden || patch.locked) setSel(selRef.current.filter((s) => s !== id));
    commit(before);
  };
  const reorder = (id: string, to: number) => {
    const before = elRef.current;
    const el = before.find((e) => e.id === id);
    if (!el) return;
    const rest = before.filter((e) => e.id !== id);
    rest.splice(Math.max(0, Math.min(rest.length, to)), 0, el);
    setEls(rest);
    commit(before);
  };
  const stepOrder = (dir: 1 | -1) => {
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
  const eraseAt = (cx: number, cy: number) => {
    const set = erasing.current;
    if (!set) return;
    const r = 6;
    const hitIds = new Set<string>();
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
  const selectTool = (t: Tool) => {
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

  const applyStyle = (patch: Partial<Style>, key: string) => {
    setStyle((s) => ({ ...s, ...patch }));
    const ids = new Set(selRef.current);
    if (!ids.size) return;
    const before = elRef.current;
    const next = before.map((e): El => {
      if (!ids.has(e.id)) return e;
      if (e.type === "text") {
        const t: TextEl = { ...e };
        if (patch.stroke) t.color = patch.stroke;
        if (patch.fontFamily || patch.fontWeight !== undefined) {
          if (patch.fontFamily) t.fontFamily = patch.fontFamily;
          if (patch.fontWeight !== undefined) t.fontWeight = patch.fontWeight;
          const m = measureText(t.text, t.fontSize, t.fontFamily, t.fontWeight);
          t.w = m.w;
          t.h = m.h;
        }
        return t;
      }
      if (e.type === "line") {
        const { stroke, strokeWidth, arrowStart, arrowEnd } = patch;
        return { ...e, ...(stroke && { stroke }), ...(strokeWidth && { strokeWidth }), ...(arrowStart !== undefined && { arrowStart }), ...(arrowEnd !== undefined && { arrowEnd }) };
      }
      if (e.type === "pen") {
        const { stroke, strokeWidth } = patch;
        return { ...e, ...(stroke && { stroke }), ...(strokeWidth && { strokeWidth }) };
      }
      if (e.type === "icon") return patch.stroke ? { ...e, color: patch.stroke } : e;
      if (e.type === "image" || e.type === "xcard" || e.type === "webmeta" || e.type === "webicons" || e.type === "webhtml" || e.type === "doc") return e;
      const { stroke, strokeWidth, fill, radius } = patch;
      return { ...e, ...(stroke && { stroke }), ...(strokeWidth && { strokeWidth }), ...(fill && { fill }), ...(radius !== undefined && { radius }) };
    });
    setEls(next);
    commit(before, key);
  };

  // ---------- text editing ----------
  const startEditing = (id: string, before?: El[]) => {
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
    const el = elRef.current.find((e) => e.id === id) as TextEl | undefined;
    const wasThere = before.find((e) => e.id === id) as TextEl | undefined;
    if (el && !el.text.trim()) {
      setEls(elRef.current.filter((e) => e.id !== id));
      setSel([]);
      if (wasThere) commit(before);
      return;
    }
    if (el && (!wasThere || wasThere.text !== el.text)) commit(before);
  }, [commit, setEls, setSel]);
  const updateText = (id: string, text: string) => {
    setEls(
      elRef.current.map((e) => {
        if (e.id !== id || e.type !== "text") return e;
        const m = measureText(text, e.fontSize, e.fontFamily, e.fontWeight);
        return { ...e, text, w: m.w, h: m.h };
      }),
    );
  };

  // ---------- pointer handling ----------
  const beginDrag = (d: Drag) => {
    dragRef.current = d;
    setDragKind(d.kind);
  };
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current!;
    if (e.pointerType === "touch") {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size >= 2) {
        // Second finger: drop whatever the first finger started and pan/pinch instead.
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
    if (e.button === 1 || (e.button === 0 && spaceRef.current)) {
      e.preventDefault();
      svg.setPointerCapture(e.pointerId);
      const v = viewRef.current;
      beginDrag({ kind: "pan", sx: e.clientX, sy: e.clientY, vx: v.x, vy: v.y });
      return;
    }
    if (e.button !== 0) return;
    svg.setPointerCapture(e.pointerId);
    const target = e.target as Element;
    const handle = target.closest("[data-handle]")?.getAttribute("data-handle");
    const hitId = target.closest("[data-id]")?.getAttribute("data-id") ?? null;
    const els = elRef.current;
    const st = styleRef.current;
    const t = toolRef.current;

    if (t === "select") {
      const sel = els.filter((x) => selRef.current.includes(x.id));
      const ids = new Set(selRef.current);
      if (handle === "rotate") {
        const f = selectionFrame(sel)!;
        const c = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
        beginDrag({ kind: "rotate", c, a0: deg(Math.atan2(p.y - c.y, p.x - c.x)), rot0: f.rotation, single: sel.length === 1, orig: els, ids, before: els });
      } else if (handle === "p1" || handle === "p2") {
        beginDrag({ kind: "endpoint", id: sel[0].id, which: handle === "p1" ? 1 : 2, before: els });
      } else if (handle && handle in HANDLES) {
        beginDrag({ kind: "resize", handle: handle as Handle, frame: selectionFrame(sel)!, orig: els, ids, before: els });
      } else if (target.closest("[data-move]")) {
        beginDrag({ kind: "move", start: p, orig: els, ids, before: els });
      } else if (hitId) {
        let next = selRef.current;
        const grp = [hitId];
        if (e.shiftKey) next = next.includes(hitId) ? next.filter((i) => !grp.includes(i)) : [...new Set([...next, ...grp])];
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
      const el: ShapeEl = {
        id: uid(), type: "shape", kind: shapeKindRef.current, x: p.x, y: p.y, w: 1, h: 1, rotation: 0,
        stroke: st.stroke, fill: st.fill, strokeWidth: st.strokeWidth, radius: st.radius,
      };
      setEls([...els, el]);
      setSel([el.id]);
      beginDrag({ kind: "create", id: el.id, start: p, before: els });
    } else if (t === "line") {
      const el: LineEl = {
        id: uid(), type: "line", x1: p.x, y1: p.y, x2: p.x, y2: p.y,
        stroke: st.stroke, strokeWidth: st.strokeWidth, arrowStart: st.arrowStart, arrowEnd: st.arrowEnd,
      };
      setEls([...els, el]);
      setSel([el.id]);
      beginDrag({ kind: "create", id: el.id, start: p, before: els });
    } else if (t === "pen" && penVariantRef.current === "eraser") {
      erasing.current = new Set();
      setSel([]);
      beginDrag({ kind: "erase", last: { x: e.clientX, y: e.clientY }, before: els });
      eraseAt(e.clientX, e.clientY);
    } else if (t === "pen") {
      const id = uid();
      const pts = [p.x, p.y];
      const hl = penVariantRef.current === "highlighter";
      setEls([...els, penFromWorld({ id, type: "pen", rotation: 0, stroke: st.stroke, strokeWidth: hl ? Math.max(12, st.strokeWidth * 4) : st.strokeWidth, ...(hl && { variant: "highlighter" as const }) }, pts)]);
      setSel([]);
      beginDrag({ kind: "pen", id, pts, before: els });
    } else if (t === "text") {
      e.preventDefault(); // keep the mousedown from stealing focus from the new textarea
      const hit = hitId ? els.find((x) => x.id === hitId) : undefined;
      setTool("select");
      if (hit?.type === "text") {
        startEditing(hit.id);
        return;
      }
      const fontSize = Math.round(32 / Math.max(viewRef.current.zoom, 0.25));
      const m = measureText("", fontSize, st.fontFamily, st.fontWeight);
      const el: TextEl = {
        id: uid(), type: "text", text: "", fontSize, fontFamily: st.fontFamily, fontWeight: st.fontWeight, color: st.stroke,
        x: p.x, y: p.y - (fontSize * LINE_H) / 2, w: m.w, h: m.h, rotation: 0,
      };
      setEls([...els, el]);
      startEditing(el.id, els);
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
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
        // Keep the world point under the starting midpoint under the fingers.
        const r = svgRef.current!.getBoundingClientRect();
        const wx = (d.mid.x - r.left - v0.x) / v0.zoom, wy = (d.mid.y - r.top - v0.y) / v0.zoom;
        setView({ zoom, x: mid.x - r.left - wx * zoom, y: mid.y - r.top - wy * zoom });
        break;
      }
      case "pan":
        setView({ ...viewRef.current, x: d.vx + e.clientX - d.sx, y: d.vy + e.clientY - d.sy });
        break;
      case "move": {
        let dx = p.x - d.start.x, dy = p.y - d.start.y;
        if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
        setEls(d.orig.map((el) => (d.ids.has(el.id) ? moveEl(el, dx, dy) : el)));
        break;
      }
      case "marquee": {
        const r = { x: Math.min(d.start.x, p.x), y: Math.min(d.start.y, p.y), w: Math.abs(p.x - d.start.x), h: Math.abs(p.y - d.start.y) };
        setMarquee(r);
        const hits = elRef.current.filter((el) => !el.hidden && !el.locked && intersects(bounds(el), r)).map((el) => el.id);
        setSel([...new Set([...d.base, ...hits])]);
        break;
      }
      case "resize": {
        const f = d.frame;
        const [hx, hy] = HANDLES[d.handle];
        const c = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
        const q = rot(p, c, -f.rotation);
        const lp = { x1: q.x, y1: q.y };
        const ax = e.altKey ? c.x : c.x - (hx * f.w) / 2;
        const ay = e.altKey ? c.y : c.y - (hy * f.h) / 2;
        const hpx = c.x + (hx * f.w) / 2, hpy = c.y + (hy * f.h) / 2;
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
          }),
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
          }),
        );
        break;
      }
      case "erase": {
        const dist = Math.hypot(e.clientX - d.last.x, e.clientY - d.last.y);
        const steps = Math.max(1, Math.ceil(dist / 5));
        for (let i = 1; i <= steps; i++) eraseAt(d.last.x + ((e.clientX - d.last.x) * i) / steps, d.last.y + ((e.clientY - d.last.y) * i) / steps);
        d.last = { x: e.clientX, y: e.clientY };
        break;
      }
      case "pen": {
        const n = d.pts.length;
        if (Math.hypot(p.x - d.pts[n - 2], p.y - d.pts[n - 1]) < 1.5 / viewRef.current.zoom) return;
        d.pts.push(p.x, p.y);
        setEls(
          elRef.current.map((el) =>
            el.id === d.id && el.type === "pen"
              ? penFromWorld({ id: el.id, type: "pen", rotation: 0, stroke: el.stroke, strokeWidth: el.strokeWidth, variant: el.variant }, d.pts)
              : el,
          ),
        );
        break;
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    touches.current.delete(e.pointerId);
    const d = dragRef.current;
    // Lifting one finger of a pinch ends it; the remaining finger does nothing until lifted.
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
        setEls(elRef.current.map((x) => (x.id === el.id ? { ...el, x2: el.x1 + len } : x)));
      } else if (el.type === "shape" && el.w < 3 && el.h < 3) {
        const size = 120 / viewRef.current.zoom;
        setEls(elRef.current.map((x) => (x.id === el.id ? { ...el, x: d.start.x - size / 2, y: d.start.y - size / 2, w: size, h: size } : x)));
      }
      commit(d.before);
      setTool("select");
      setSel([el.id]);
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    // Pointer capture retargets the dblclick to the <svg>, so hit-test at the click point instead.
    const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => svgRef.current?.contains(n) && n.closest("[data-id]"));
    const id = (hit ?? (e.target as Element)).closest("[data-id]")?.getAttribute("data-id");
    const el = id && elRef.current.find((x) => x.id === id);
    if (el && el.type === "text") startEditing(el.id);
  };

  // ---------- keyboard ----------
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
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
        } else if (k === "v") return; // handled by the paste event (images from the system clipboard, else internal)
        else if (k === "=" || k === "+") zoomAt(1.2);
        else if (k === "-") zoomAt(1 / 1.2);
        else if (k === "0") zoomAt(1 / viewRef.current.zoom);
        else return;
        e.preventDefault();
        return;
      }
      if (e.altKey) return;
      if (k === "p") {
        // P toggles pen ↔ highlighter; it never lands on (or stays on) the eraser — that's E.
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
      const map: Record<string, Tool> = { v: "select", t: "text", l: "line", r: "shape", i: "image", o: "icon", x: "x", w: "web" };
      if (map[k]) {
        e.preventDefault(); // stop the key from typing into a panel input that autofocuses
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
        const step = (e.shiftKey ? 10 : 1);
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        const before = elRef.current;
        const ids = new Set(selRef.current);
        setEls(before.map((x) => (ids.has(x.id) ? moveEl(x, dx, dy) : x)));
        commit(before, "nudge");
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") {
        spaceRef.current = false;
        setSpaceDown(false);
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target) || modalOpen) return;
      // Linux fires a primary-selection paste on middle-click; that's a pan, not a paste.
      if (Date.now() - middleAt.current < 1000) {
        e.preventDefault();
        return;
      }
      const all = [...(e.clipboardData?.files ?? [])];
      const files = all.filter((f) => f.type.startsWith("image/"));
      const docs = all.filter(isDocFile);
      e.preventDefault();
      const txt = e.clipboardData?.getData("text/plain")?.trim() ?? "";
      if (docs.length) addDocs(docs);
      if (files.length) addImages(files);
      else if (docs.length) return;
      else if (parseYouTubeId(txt, false)) {
        showProgress("Getting the YouTube thumbnail…", captureYouTube(parseYouTubeId(txt, false)!));
      } else if (/^https?:\/\/(www\.|mobile\.)?(x|twitter|fxtwitter|fixupx|vxtwitter)\.com\/\S+$/i.test(txt)) {
        showProgress("Making a card from that X link…", captureX(txt));
      } else if (/^https?:\/\/[^\s/]+\.[^\s/]+\S*$/i.test(txt)) {
        showProgress(`Capturing ${txt.replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "")}… (up to ~25s)`, captureWeb(txt));
      } else paste();
    };
    const onMouse = (e: MouseEvent) => {
      if (e.button === 1) middleAt.current = Date.now();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("paste", onPaste);
    const MOUSE_EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "auxclick"] as const;
    MOUSE_EVENTS.forEach((n) => window.addEventListener(n, onMouse, true));
    return () => {
      MOUSE_EVENTS.forEach((n) => window.removeEventListener(n, onMouse, true));
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("paste", onPaste);
    };
  });

  // ---------- derived ----------
  const selEls = elements.filter((e) => selected.includes(e.id));
  const frame = editingId ? null : selectionFrame(selEls);
  const z = view.zoom;
  const toScreen = (p: Pt) => ({ x: p.x * z + view.x, y: p.y * z + view.y });
  let spacing = 24;
  while (spacing * z < 14) spacing *= 2;
  while (spacing * z > 48) spacing /= 2;
  const S = spacing * z;
  const editingEl = editingId ? (elements.find((e) => e.id === editingId) as TextEl | undefined) : undefined;
  const showResize = !!frame && !dragKind?.match(/move|marquee/);
  const singleText = selEls.length === 1 && selEls[0].type === "text";

  // panel context
  const ctxTypes = new Set<string>(selEls.length ? selEls.map((e) => e.type) : tool === "shape" ? ["shape"] : tool === "line" ? ["line"] : tool === "pen" && penVariant !== "eraser" ? ["pen"] : tool === "text" ? ["text"] : []);
  const NO_STYLE = new Set(["image", "xcard", "webmeta", "webicons", "webhtml", "doc"]);
  const hasColor = [...ctxTypes].some((t) => !NO_STYLE.has(t));
  const first = selEls.find((e) => !NO_STYLE.has(e.type)) as Exclude<El, ImageEl | XCardEl | WebMetaEl | WebIconsEl | WebHtmlEl | DocEl> | undefined;
  const cur = {
    stroke: first ? (first.type === "text" ? first.color : first.type === "icon" ? first.color : first.stroke) : style.stroke,
    fill: first?.type === "shape" ? first.fill : style.fill,
    strokeWidth: first && "strokeWidth" in first ? first.strokeWidth : style.strokeWidth,
    radius: first?.type === "shape" ? first.radius : style.radius,
    fontFamily: first?.type === "text" ? first.fontFamily : style.fontFamily,
    fontWeight: first?.type === "text" ? (first.fontWeight ?? 400) : style.fontWeight,
    arrowStart: first?.type === "line" ? first.arrowStart : style.arrowStart,
    arrowEnd: first?.type === "line" ? first.arrowEnd : style.arrowEnd,
  };
  const chain = useMemo(() => chainFromSelection(elements, selected), [elements, selected]);
  const SEL = theme === "light" ? "#3e5a3a" : "#b9cfa6";
  const ENH_WIRE = theme === "light" ? "#3f5a73" : "#b3c7da";
  const CONV_WIRE = theme === "light" ? "#e9b949" : "#ffe17c";
  const FX_WIRE = theme === "light" ? "#8c4a33" : "#e8b8a3";
  const DOC_WIRE = theme === "light" ? "#8a6a2f" : "#e3cf9f";
  const HANDLE_FILL = theme === "light" ? "#ffffff" : "#151915";
  const cursor =
    spaceDown || dragKind === "pan"
      ? dragKind === "pan" ? "grabbing" : "grab"
      : tool === "select" ? "default" : tool === "text" ? "text" : tool === "pen" && penVariant === "eraser" ? ERASER_CURSOR : "crosshair";

  return (
    <div
      // overflow-clip (not hidden): a long text box must never be able to scroll the whole editor sideways.
      className={`font-inter fixed inset-0 select-none overflow-clip bg-canvas text-fg ui-${theme}`}
      onScroll={(e) => {
        const n = e.currentTarget;
        if (n.scrollLeft || n.scrollTop) n.scrollTo(0, 0);
      }}
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        dragDepth.current++;
        setFileOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setFileOver(false);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        dragDepth.current = 0;
        setFileOver(false);
        const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        const docs = [...e.dataTransfer.files].filter(isDocFile);
        if (!files.length && !docs.length) return;
        e.preventDefault();
        if (docs.length) addDocs(docs, toWorld(e.clientX, e.clientY));
        if (files.length) addImages(files, toWorld(e.clientX, e.clientY));
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept={`image/*,${DOC_ACCEPT}`}
        multiple
        hidden
        onChange={(e) => {
          const all = [...(e.target.files ?? [])];
          e.target.value = "";
          const files = all.filter((f) => !isDocFile(f));
          const docs = all.filter(isDocFile);
          if (docs.length) addDocs(docs);
          if (files.length) addImages(files);
        }}
      />
      <svg
        ref={svgRef}
        className="absolute inset-0 h-full w-full touch-none"
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        onContextMenu={(e) => e.preventDefault()}
      >
        <defs>
          <pattern id="dots" width={S} height={S} patternUnits="userSpaceOnUse" x={(view.x % S) - S / 2} y={(view.y % S) - S / 2}>
            <circle cx={S / 2} cy={S / 2} r={Math.min(1.4, 0.8 + S / 60)} style={{ fill: "var(--ui-dot)" }} opacity={(theme === "light" ? 0.1 : 0.1) + Math.min(0.08, S / 500)} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
        <g transform={`translate(${view.x} ${view.y}) scale(${z})`}>
          {elements.map((el) =>
            el.hidden ? null : el.locked ? (
              <g key={el.id} pointerEvents="none">
                <ElementView el={el} light={theme === "light"} />
              </g>
            ) : (
              <ElementView key={el.id} el={el} hidden={el.id === editingId} light={theme === "light"} />
            ),
          )}
        </g>

        <Wires elements={elements} view={view} color={CONV_WIRE} enhColor={ENH_WIRE} fxColor={FX_WIRE} />

        {/* selection overlay (screen space) */}
        {selEls.length > 1 &&
          selEls.map((el) => {
            const b = bounds(el);
            const p = toScreen(b);
            return <rect key={el.id} x={p.x} y={p.y} width={b.w * z} height={b.h * z} fill="none" stroke={SEL} strokeOpacity={0.5} strokeDasharray="4 3" pointerEvents="none" />;
          })}
        {selEls.length === 1 && selEls[0].type === "line" && !editingId && (() => {
          const l = selEls[0];
          const a = toScreen({ x: l.x1, y: l.y1 }), b = toScreen({ x: l.x2, y: l.y2 });
          return (
            <g>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={SEL} strokeOpacity={0.5} strokeDasharray="4 3" pointerEvents="none" />
              {dragKind !== "move" && (
                <>
                  <circle data-handle="p1" cx={a.x} cy={a.y} r={6} fill={HANDLE_FILL} stroke={SEL} strokeWidth={2} style={{ cursor: "move" }} />
                  <circle data-handle="p2" cx={b.x} cy={b.y} r={6} fill={HANDLE_FILL} stroke={SEL} strokeWidth={2} style={{ cursor: "move" }} />
                </>
              )}
            </g>
          );
        })()}
        {frame && (() => {
          const c = toScreen({ x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 });
          const w = frame.w * z, h = frame.h * z;
          const handles = (Object.keys(HANDLES) as Handle[]).filter((k) => !singleText || k.length === 2);
          return (
            <g transform={`translate(${c.x} ${c.y}) rotate(${frame.rotation})`}>
              <rect
                x={-w / 2 - 4} y={-h / 2 - 4} width={w + 8} height={h + 8}
                fill={selEls.length > 1 ? "transparent" : "none"}
                data-move={selEls.length > 1 ? "" : undefined}
                stroke={SEL} strokeWidth={1.5}
                pointerEvents={selEls.length > 1 ? "all" : "none"}
                style={{ cursor: "move" }}
              />
              {showResize && (
                <>
                  <line x1={0} y1={-h / 2 - 4} x2={0} y2={-h / 2 - 26} stroke={SEL} strokeWidth={1.5} pointerEvents="none" />
                  <circle data-handle="rotate" cx={0} cy={-h / 2 - 30} r={6} fill={SEL} stroke={HANDLE_FILL} strokeWidth={1.5} style={{ cursor: "grab" }} />
                  {handles.map((k) => {
                    const [hx, hy] = HANDLES[k];
                    return (
                      <rect
                        key={k} data-handle={k}
                        x={hx * (w / 2 + 4) - 5} y={hy * (h / 2 + 4) - 5} width={10} height={10} rx={2}
                        fill={HANDLE_FILL} stroke={SEL} strokeWidth={1.5}
                        style={{ cursor: CURSORS[k] }}
                      />
                    );
                  })}
                </>
              )}
            </g>
          );
        })()}
        {marquee && (() => {
          const p = toScreen(marquee);
          return <rect x={p.x} y={p.y} width={marquee.w * z} height={marquee.h * z} fill={`${SEL}14`} stroke={SEL} strokeDasharray="4 3" pointerEvents="none" />;
        })()}
      </svg>

      <ConverterChrome
        elements={elements}
        selected={editingId ? [] : selected}
        view={view}
        busy={convBusy}
        dragging={dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan"}
        onConvert={convertFrom}
        onConv={updateConv}
        onDownload={downloadImg}
        onCompare={setCompareId}
        enhProgress={enhProg}
        onEnhance={enhanceFrom}
        onRetryEnhance={runEnhance}
        onToPdf={imagesToPdf}
        onOcr={ocrImage}
      />
      <MergeChrome
        elements={elements}
        selected={editingId ? [] : selected}
        view={view}
        dragging={dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan" || dragKind === "marquee"}
        busy={convBusy}
        onMerge={mergeFrom}
        onPatch={updateMerge}
        onDownload={downloadImg}
      />
      {elements.some((e) => e.type === "image") && (
        <Suspense fallback={null}>
          <CreatorChrome
            elements={elements}
            selected={editingId ? [] : selected}
            view={view}
            dragging={dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan" || dragKind === "marquee"}
            api={creatorApi}
            autoFx={autoFx}
            onAutoFx={() => setAutoFx(null)}
          />
        </Suspense>
      )}
      {(docForce || elements.some((e) => e.type === "doc" || (e.type === "image" && e.docPage))) && (
        <Suspense fallback={null}>
          <DocChrome
            elements={elements}
            selected={editingId ? [] : selected}
            view={view}
            dragging={dragKind === "move" || dragKind === "resize" || dragKind === "pinch" || dragKind === "pan"}
            color={DOC_WIRE}
            api={docApi}
          />
        </Suspense>
      )}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <BatchCards view={view} color={CONV_WIRE} />
        {chain && "steps" in chain && !editingId && dragKind !== "move" && dragKind !== "pan" && (() => {
          const leaf = elements.find((e) => e.id === chain.ids[chain.ids.length - 1]);
          if (!leaf) return null;
          const b = bounds(leaf);
          const p = toScreen(b);
          return (
            <button
              onClick={() => {
                setPipesOpen(true);
                setSaveAsk((n) => n + 1);
              }}
              title="Save this chain as a reusable pipeline"
              className="pointer-events-auto absolute flex h-7 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-panel/95 px-3 text-[12px] font-semibold text-fg shadow-soft hover:border-accent"
              style={{ left: p.x + (b.w * z) / 2, top: Math.max(64, p.y - 66) }}
            >
              <Workflow size={13} /> Save as pipeline
            </button>
          );
        })()}
      </div>
      {pipesOpen && (
        <div className={`absolute right-[76px] top-20 z-20 max-sm:inset-x-2 max-sm:bottom-[76px] max-sm:top-auto ${ctxTypes.size > 0 && !editingId ? "max-lg:top-44 max-sm:top-auto" : ""}`}>
          <PipelinesPanel
            chain={chain}
            saveAsk={saveAsk}
            onClose={() => setPipesOpen(false)}
            showError={showError}
            onRun={(p, files) => {
              const c = viewCenter();
              batchRuns.start(p, files, { x: c.x - 170 / viewRef.current.zoom, y: c.y - 200 / viewRef.current.zoom });
            }}
          />
        </div>
      )}

      {/* text editor overlay */}
      {editingEl && (() => {
        const p = toScreen(editingEl);
        return (
          <textarea
            autoFocus
            ref={(n) => {
              if (n && document.activeElement !== n) requestAnimationFrame(() => n.focus());
            }}
            wrap="off"
            spellCheck={false}
            value={editingEl.text}
            placeholder="Type…"
            onChange={(e) => updateText(editingEl.id, e.target.value)}
            onBlur={finishEditing}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") {
                e.preventDefault();
                finishEditing();
              }
            }}
            className="absolute resize-none overflow-hidden border-0 bg-transparent p-0 outline-none placeholder:text-fg/30"
            style={{
              left: p.x, top: p.y,
              width: editingEl.w * z + editingEl.fontSize * z, height: editingEl.h * z,
              font: `${editingEl.fontWeight ?? 400} ${editingEl.fontSize * z}px "${editingEl.fontFamily}", sans-serif`,
              lineHeight: LINE_H, color: editingEl.color, caretColor: SEL,
              transform: editingEl.rotation ? `rotate(${editingEl.rotation}deg)` : undefined,
              transformOrigin: `${(editingEl.w * z) / 2}px ${(editingEl.h * z) / 2}px`,
              whiteSpace: "pre",
            }}
          />
        );
      })()}

      {/* top row: brand + project · properties · layers/theme/export.
          One flex row so the properties bar only ever uses the space between the two boxes. */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start gap-2 sm:inset-x-4 sm:top-4 sm:gap-3 lg:flex-nowrap">
      {/* top-left: brand + project */}
      <div className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-1 rounded-2xl border border-line bg-panel/90 py-1 pl-2.5 pr-3 shadow-soft backdrop-blur ed-glass sm:gap-3 sm:px-4 sm:py-2">
        <Link to="/" aria-label="Dotboard home" className="text-fg max-[379px]:hidden">
          <Logo className="[&>span:last-child]:max-sm:hidden" />
        </Link>
        <span className="h-5 w-px bg-line max-sm:hidden" />
        <button onClick={() => setProjectsOpen(true)} title="Your boards" aria-label="Your boards" className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg sm:-mx-1 sm:h-auto sm:w-auto sm:p-1">
          <FolderOpen size={16} />
        </button>
        <div className="flex min-w-0 flex-col max-sm:leading-tight sm:flex-row sm:items-center sm:gap-3">
        <input
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="w-36 bg-transparent text-sm text-fg outline-none focus:text-accent max-sm:w-[76px]"
          aria-label="Board name"
        />
        {/* All labels share one grid cell, so the box is always as wide as the longest one and never jumps. */}
        <span className="inline-grid text-xs text-muted/80 max-sm:text-[10px]" aria-live="polite">
          {["Saving…", "Saved locally", "Not saved", "Loading…"].map((label) => {
            const cur = saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved locally" : saveState === "error" ? "Not saved" : "Loading…";
            return (
              <span key={label} className={`col-start-1 row-start-1 whitespace-nowrap ${cur === label ? "" : "invisible"}`} aria-hidden={cur !== label}>
                {label}
              </span>
            );
          })}
        </span>
        </div>
      </div>

      {/* top-center: properties */}
      <div className="order-last flex min-w-0 basis-full justify-center lg:order-none lg:flex-1 lg:basis-auto">
      {ctxTypes.size > 0 && !editingId && (
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl border border-line bg-panel/90 px-3 py-2 shadow-soft backdrop-blur ed-glass">
          {hasColor && (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  title={c}
                  onClick={() => applyStyle({ stroke: c }, "stroke")}
                  className={`h-7 w-7 rounded-full border sm:h-5 sm:w-5 ${cur.stroke === c ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : ""} border-fg/20`}
                  style={{ background: c }}
                />
              ))}
            </div>
          )}
          {(ctxTypes.has("shape") || ctxTypes.has("line") || ctxTypes.has("pen")) && (
            <label className="flex items-center gap-2 text-xs text-muted">
              Weight
              <input
                type="range" min={1} max={24} value={cur.strokeWidth}
                onChange={(e) => applyStyle({ strokeWidth: +e.target.value }, "sw")}
                className="w-20 accent-accent"
              />
            </label>
          )}
          {ctxTypes.has("shape") && (
            <>
              <div className="flex flex-wrap items-center justify-center gap-1 text-xs text-muted">
                Fill
                <button
                  onClick={() => applyStyle({ fill: "none" }, "fill")}
                  className={`ml-1 h-7 w-7 rounded-full border border-fg/30 sm:h-5 sm:w-5 bg-[linear-gradient(135deg,transparent_45%,#ff6b6b_45%,#ff6b6b_55%,transparent_55%)] ${cur.fill === "none" ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : ""}`}
                  title="Hollow"
                />
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    onClick={() => applyStyle({ fill: c }, "fill")}
                    className={`h-6 w-6 rounded border border-fg/20 sm:h-4 sm:w-4 ${cur.fill === c ? "ring-2 ring-accent ring-offset-1 ring-offset-panel" : ""}`}
                    style={{ background: c }}
                    title={`Fill ${c}`}
                  />
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                Radius
                <input
                  type="range" min={0} max={80} value={cur.radius}
                  onChange={(e) => applyStyle({ radius: +e.target.value }, "radius")}
                  className="w-16 accent-accent"
                />
              </label>
            </>
          )}
          {ctxTypes.has("line") && (
            <div className="flex items-center gap-1 text-xs text-muted">
              Arrows
              <PanelToggle on={cur.arrowStart} onClick={() => applyStyle({ arrowStart: !cur.arrowStart }, "as")}>←</PanelToggle>
              <PanelToggle on={cur.arrowEnd} onClick={() => applyStyle({ arrowEnd: !cur.arrowEnd }, "ae")}>→</PanelToggle>
            </div>
          )}
          {ctxTypes.has("text") && (
            <FontPicker
              family={cur.fontFamily}
              weight={cur.fontWeight}
              theme={theme}
              onFamily={(f) => {
                const w = nearestWeight(f.weights, cur.fontWeight);
                ensureFont(f.family, w);
                pushRecent(f.family);
                applyStyle({ fontFamily: f.family, fontWeight: w }, "font");
              }}
              onWeight={(w) => {
                ensureFont(cur.fontFamily, w);
                applyStyle({ fontWeight: w }, "fontw");
              }}
            />
          )}
          {selEls.length > 0 && (
            <div className="flex items-center gap-0.5">
              <button onClick={copySel} title="Copy (Ctrl C)" aria-label="Copy" className="rounded-lg p-3 sm:p-1 text-muted hover:bg-hover hover:text-fg">
                <Copy size={16} />
              </button>
              <button onClick={duplicate} title="Duplicate (Ctrl D)" aria-label="Duplicate" className="rounded-lg p-3 sm:p-1 text-muted hover:bg-hover hover:text-fg">
                <CopyPlus size={16} />
              </button>
              <button onClick={deleteSelected} title="Delete (Del)" aria-label="Delete" className="rounded-lg p-3 sm:p-1 text-muted hover:bg-hover hover:text-danger">
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
      )}
      </div>

      {/* top-right: layers, theme, export */}
      <div className="pointer-events-auto ml-auto flex shrink-0 items-center gap-0.5 rounded-2xl border border-line bg-panel/90 p-1 shadow-soft backdrop-blur ed-glass sm:gap-1">
        <IconBtn title="Pipelines (batch)" active={pipesOpen} onClick={() => setPipesOpen(!pipesOpen)}><Workflow size={16} /></IconBtn>
        <IconBtn title="Layers" active={layersOpen} onClick={() => setLayersOpen(!layersOpen)}><Layers size={16} /></IconBtn>
        <IconBtn title={theme === "dark" ? "Light theme" : "Dark theme"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </IconBtn>
        <button onClick={() => setExportOpen(true)} aria-label="Export" title="Export" className="flex items-center justify-center gap-1.5 rounded-xl bg-accent text-sm font-semibold text-on-accent hover:brightness-110 max-sm:h-10 max-sm:w-10 sm:ml-1 sm:px-3 sm:py-1.5">
          <Download size={15} /> <span className="max-sm:hidden">Export</span>
        </button>
      </div>
      </div>

      {/* right: tool rail */}
      <div className="absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-3 max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:translate-y-0 max-sm:flex-col max-sm:items-stretch max-sm:gap-2">
        {tool === "shape" && (
          <OptionRail>
            {([
              ["rect", Square, "Rectangle"], ["ellipse", Circle, "Ellipse"], ["triangle", Triangle, "Triangle"],
              ["diamond", Diamond, "Diamond"], ["star", Star, "Star"], ["hexagon", Hexagon, "Hexagon"],
            ] as const).map(([k, Icon, label]) => (
              <RailButton key={k} label={label} active={shapeKind === k} onClick={() => setShapeKind(k)}>
                <Icon size={18} />
              </RailButton>
            ))}
          </OptionRail>
        )}
        {iconOpen && (
          <IconPicker
            onClose={() => setIconOpen(false)}
            onPick={(ic) => {
              addIcon(ic);
              setTool("select");
            }}
          />
        )}
        {xOpen && <XCapturePanel busy={xBusy} onClose={() => setXOpen(false)} onSubmit={async (v) => (await captureX(v)) && setXOpen(false)} />}
        {webOpen && <WebCapturePanel busy={webBusy} onClose={() => setWebOpen(false)} onSubmit={async (v) => (await captureWeb(v)) && setWebOpen(false)} />}
        {tool === "pen" && !iconOpen && !xOpen && !webOpen && (
          <OptionRail>
            {([
              ["pen", Pen, "Pen"], ["highlighter", Highlighter, "Highlighter"], ["eraser", Eraser, "Eraser"],
            ] as const).map(([v, Icon, label]) => (
              <RailButton key={v} label={label} kbd={v === "eraser" ? "E" : undefined} active={penVariant === v} onClick={() => setPenVariant(v)}>
                <Icon size={18} />
              </RailButton>
            ))}
          </OptionRail>
        )}
        <div className="flex flex-col items-end gap-2 max-sm:flex-row max-sm:items-stretch">
        <button
          onClick={() => fileRef.current?.click()}
          title="Upload images, PDFs or documents (EPUB, DOCX, MD, HTML, TXT)"
          aria-label="Upload file"
          className="flex w-[54px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-black/5 bg-accent py-2 text-[10.5px] font-bold leading-none text-on-accent shadow-soft hover:brightness-110"
        >
          <Upload size={18} strokeWidth={2.5} />
          Upload
        </button>
        <div className="no-scrollbar flex flex-col items-end gap-1 rounded-2xl border border-line bg-panel/90 p-1.5 shadow-soft backdrop-blur ed-glass max-sm:min-w-0 max-sm:flex-1 max-sm:flex-row max-sm:items-center max-sm:overflow-x-auto">
          {([
            ["select", MousePointer2, "Select", "V"], ["text", Type, "Text", "T"], ["image", ImageIcon, "Image", "I"],
            ["line", Minus, "Line", "L"], ["shape", Shapes, "Shape", "R"], ["icon", Smile, "Icon", "O"], ["pen", PenTool, "Pen", "P"],
            ["x", XLogo, "X capture", "X"], ["web", Globe, "Website capture", "W"],
          ] as const).map(([t, Icon, label, key]) => (
            <RailButton
              key={t}
              label={label}
              kbd={key}
              active={t === "icon" ? iconOpen : t === "x" ? xOpen : t === "web" ? webOpen : tool === t}
              onClick={() => selectTool(t)}
            >
              <Icon size={18} className={t === "line" ? "-rotate-45" : ""} />
            </RailButton>
          ))}
          <RailButton label="QR Studio" onClick={addQr}>
            <QrCode size={18} />
          </RailButton>
        </div>
        </div>
      </div>

      {/* bottom-left: zoom + history */}
      <div className={`absolute bottom-4 left-4 flex items-center gap-2 max-sm:inset-x-3 max-sm:bottom-[76px] max-sm:justify-between ${tool === "shape" || tool === "pen" || iconOpen || xOpen || webOpen || layersOpen || pipesOpen ? "max-sm:hidden" : ""}`}>
        <div className="flex items-center rounded-2xl border border-line bg-panel/90 p-1 shadow-soft backdrop-blur ed-glass">
          <IconBtn title="Zoom out (Ctrl -)" onClick={() => zoomAt(1 / 1.2)}><ZoomOut size={16} /></IconBtn>
          <button onClick={() => zoomAt(1 / view.zoom)} title="Reset zoom (Ctrl 0)" className="h-10 w-12 text-center text-xs tabular-nums text-muted hover:text-fg sm:h-auto sm:w-14">
            {Math.round(view.zoom * 100)}%
          </button>
          <IconBtn title="Zoom in (Ctrl +)" onClick={() => zoomAt(1.2)}><ZoomIn size={16} /></IconBtn>
          <IconBtn title="Fit to view" onClick={fitView}><Maximize size={16} /></IconBtn>
        </div>
        <div className="flex items-center rounded-2xl border border-line bg-panel/90 p-1 shadow-soft backdrop-blur ed-glass">
          <IconBtn title="Undo (Ctrl Z)" disabled={!past.current.length} onClick={undo}><Undo2 size={16} /></IconBtn>
          <IconBtn title="Redo (Shift Ctrl Z)" disabled={!future.current.length} onClick={redo}><Redo2 size={16} /></IconBtn>
          <IconBtn title="Paste copied items (Ctrl V)" disabled={!hasClip} onClick={paste}><ClipboardPaste size={16} /></IconBtn>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-16 right-5 hidden text-xs text-muted/50 md:block">
        Space-drag to pan · Ctrl + scroll to zoom · drop or paste images
      </div>

      {layersOpen && (
        <div className={`absolute left-4 top-20 z-20 max-sm:inset-x-2 max-sm:bottom-[76px] max-sm:top-auto ${ctxTypes.size > 0 && !editingId ? "max-lg:top-44 max-sm:top-auto" : ""}`}>
          <LayersPanel
            elements={elements}
            selected={selected}
            onSelect={(id, add) => {
              const el = elRef.current.find((x) => x.id === id);
              if (!el || el.hidden || el.locked) return;
              setTool("select");
              setSel(add ? (selRef.current.includes(id) ? selRef.current.filter((x) => x !== id) : [...selRef.current, id]) : [id]);
            }}
            onPatch={patchEl}
            onReorder={reorder}
            onStep={stepOrder}
            onClose={() => setLayersOpen(false)}
          />
        </div>
      )}

      {projectsOpen && (
        <ProjectsDialog
          currentId={projectId.current}
          onClose={() => setProjectsOpen(false)}
          onNew={() => switchProject(null)}
          onOpen={(p) => (p.id === projectId.current ? setProjectsOpen(false) : switchProject(p))}
          onRenamed={(id, name) => id === projectId.current && setProjectName(name)}
          onDeleted={(id) => {
            if (id !== projectId.current) return;
            db().projects.orderBy("updatedAt").last().then((p) => loadProject(p ?? null));
          }}
        />
      )}
      {exportOpen && (
        <ExportDialog elements={elements} selected={selected} themeBg={THEME_BG[theme]} name={projectName} onClose={() => setExportOpen(false)} />
      )}
      {compareId && (() => {
        const after = elements.find((e): e is ImageEl => e.id === compareId && e.type === "image");
        const from = after?.conv?.from ?? after?.enh?.from;
        const before = from && elements.find((e): e is ImageEl => e.id === from && e.type === "image");
        return after && before ? <CompareView before={before} after={after} onClose={() => setCompareId(null)} /> : null;
      })()}
      {toast && (
        <div
          role={toast.error ? "alert" : "status"}
          className={`absolute bottom-20 left-1/2 z-30 flex max-w-[92vw] max-sm:bottom-[136px] -translate-x-1/2 items-start gap-3 rounded-xl border bg-panel px-4 py-2 text-sm text-fg shadow-soft sm:max-w-md ${toast.error ? "border-danger/60" : "border-line"}`}
        >
          <span>{toast.text}</span>
          {toast.error && (
            <button onClick={() => setToast(null)} aria-label="Dismiss" title="Dismiss" className="-mr-1 shrink-0 rounded-md p-0.5 text-muted hover:bg-hover hover:text-fg">
              <XIcon size={16} />
            </button>
          )}
        </div>
      )}
      {elements.length === 0 && saveState !== "loading" && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-[min(560px,calc(100vw-120px))] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center max-sm:w-[calc(100vw-32px)] max-sm:-translate-y-[60%]">
          {tool === "select" ? (
            <button
              onClick={() => fileRef.current?.click()}
              className="pointer-events-auto flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-accent/40 bg-panel/70 px-6 py-10 text-fg shadow-soft backdrop-blur transition-colors hover:border-accent hover:bg-panel/90 max-sm:py-7"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-on-accent shadow-soft">
                <Upload size={26} strokeWidth={2.5} />
              </span>
              <span className="font-serif-display text-2xl leading-tight sm:text-3xl">Drop images, PDFs or documents here, or click to upload</span>
              <span className="text-xs text-muted">JPG · PNG · WebP · AVIF · PDF · EPUB · DOCX · Markdown · HTML · TXT. Files stay on your device.</span>
            </button>
          ) : (
            <p className="font-serif-display text-5xl text-fg/20 sm:text-7xl">Start drawing</p>
          )}
          <p className="mt-3 text-sm text-muted/70 max-sm:hidden">Or pick a tool on the right — R shape · L line · T text · P pen · I image · O icon · X capture a post · W capture a website</p>
        </div>
      )}
      {fileOver && (
        <div className="pointer-events-none absolute inset-3 z-50 flex items-center justify-center rounded-3xl border-2 border-dashed border-accent bg-canvas/75 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 text-fg">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-on-accent shadow-soft">
              <Upload size={30} strokeWidth={2.5} />
            </span>
            <span className="font-serif-display text-5xl sm:text-6xl">Drop to add</span>
            <span className="text-sm text-muted">Images, PDFs and documents</span>
          </div>
        </div>
      )}
    </div>
  );
}

function XLogo({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size - 2} height={size - 2} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function XCapturePanel({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim() && !busy) onSubmit(v.trim());
      }}
      className="w-80 rounded-2xl border border-line bg-panel/95 p-3 shadow-soft backdrop-blur ed-glass max-sm:w-full"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-fg">
          <XLogo size={16} /> Capture from X
        </span>
        <button type="button" onClick={onClose} className="text-xs text-muted hover:text-fg">Close</button>
      </div>
      <input
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        placeholder="x.com/user/status/… or @handle"
        className="w-full rounded-xl border border-line bg-hover px-3 py-2 text-sm text-fg outline-none placeholder:text-muted/60 focus:border-accent"
      />
      <p className="mt-2 text-xs text-muted">Paste a post link for a post card, or a handle / profile link for an account card.</p>
      <button
        type="submit"
        disabled={busy || !v.trim()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
      >
        {busy ? <><Loader2 size={15} className="animate-spin" /> Capturing…</> : "Add card"}
      </button>
    </form>
  );
}

function WebCapturePanel({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim() && !busy) onSubmit(v.trim());
      }}
      className="w-80 rounded-2xl border border-line bg-panel/95 p-3 shadow-soft backdrop-blur ed-glass max-sm:w-full"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Globe size={16} /> Capture a website
        </span>
        <button type="button" onClick={onClose} className="text-xs text-muted hover:text-fg">Close</button>
      </div>
      <input
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        placeholder="https://example.com"
        className="w-full rounded-xl border border-line bg-hover px-3 py-2 text-sm text-fg outline-none placeholder:text-muted/60 focus:border-accent"
      />
      <p className="mt-2 text-xs text-muted">Adds the OG image in a 16:9 frame, title &amp; description, icons and the HTML source as separate pieces you can move on their own. YouTube links give the video's thumbnail instead.</p>
      <button
        type="submit"
        disabled={busy || !v.trim()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
      >
        {busy ? <><Loader2 size={15} className="animate-spin" /> Capturing… (up to ~25s)</> : "Capture"}
      </button>
    </form>
  );
}

function OptionRail({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-end gap-1 rounded-2xl border border-line bg-panel/90 p-1.5 shadow-soft backdrop-blur ed-glass max-sm:flex-row max-sm:justify-center">{children}</div>;
}

function RailButton({ label, kbd, active, disabled, onClick, children }: { label: string; kbd?: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`group flex h-10 min-w-10 shrink-0 items-center justify-end rounded-xl px-2.5 transition-colors max-sm:justify-center ${
        active ? "bg-accent text-on-accent" : disabled ? "text-muted/35" : "text-muted hover:bg-hover hover:text-fg"
      }`}
    >
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-200 group-hover:mr-2 group-hover:max-w-40 max-sm:hidden">
        {label}
        {kbd && <span className={`ml-2 rounded px-1 text-[10px] ${active ? "bg-white/20" : "bg-hover"}`}>{kbd}</span>}
      </span>
      {children}
    </button>
  );
}

function IconBtn({ title, onClick, disabled, active, children }: { title: string; onClick: () => void; disabled?: boolean; active?: boolean; children: ReactNode }) {
  return (
    <button title={title} aria-label={title} onClick={onClick} disabled={disabled} className={`flex h-10 w-10 items-center justify-center rounded-xl hover:bg-hover hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent sm:h-auto sm:w-auto sm:p-2 ${active ? "bg-accent-tint text-accent" : "text-muted"}`}>
      {children}
    </button>
  );
}

function PanelToggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className={`h-6 w-6 rounded-md text-sm ${on ? "bg-accent text-on-accent" : "bg-hover text-muted hover:text-fg"}`}>
      {children}
    </button>
  );
}
