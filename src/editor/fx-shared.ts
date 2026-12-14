// Creator tools: presets and labels shared by the editor, batch pipelines and the batch worker.
// Kept tiny on purpose: the renderer (creator-core) and the UI (creator) load lazily.
import type { FrameSize, FxSpec, FxTool, GridOpts, MarkPos } from "./model";

/** Tools in the create menu of an image card (QR Studio lives on the tool rail instead). */
export const FX_TOOLS: { k: Exclude<FxTool, "qr">; label: string; hint: string }[] = [
  { k: "frame", label: "Screen Frame", hint: "Background, window frame, social sizes" },
  { k: "grid", label: "Grid & Slide", hint: "Carousel slides or a profile grid" },
  { k: "crop", label: "Multi Crop", hint: "Every social size at once" },
  { k: "mark", label: "Watermark", hint: "Text or logo, placed or tiled" },
  { k: "palette", label: "Palette", hint: "Dominant colours + code exports" },
  { k: "icons", label: "Icon Pack", hint: "Favicon, app icons, manifest" },
  { k: "webset", label: "Web Image Set", hint: "Responsive widths + srcset" },
  { k: "meta", label: "Metadata Cleaner", hint: "Find and strip GPS, camera, date" },
  { k: "redact", label: "Screen Redact", hint: "Blur, pixelate or black out areas" },
  { k: "erase", label: "Object Remover", hint: "Paint over a person or object to remove it (AI)" },
];
export const FX_LABEL: Record<FxTool, string> = { ...Object.fromEntries(FX_TOOLS.map((t) => [t.k, t.label])), qr: "QR Studio" } as Record<FxTool, string>;
export const WEBSET_WIDTHS = [320, 640, 960, 1280, 1920];
/** Options without the values a render fills in (so they don't trigger another render). */
export function sigOpts(s: FxSpec): unknown {
  if (s.tool === "palette") return { count: s.o.count };
  if (s.tool === "meta") return {};
  if (s.tool === "erase") return s.o.strokes;
  if (s.tool === "qr") {
    const { ok: _ok, ...rest } = s.o;
    return rest;
  }
  return s.o;
}

export const FRAME_SIZES: Record<FrameSize, { label: string; w: number; h: number }> = {
  x: { label: "X post", w: 1600, h: 900 },
  linkedin: { label: "LinkedIn", w: 1200, h: 627 },
  ph: { label: "Product Hunt", w: 1270, h: 760 },
  square: { label: "Square", w: 1080, h: 1080 },
  original: { label: "Original", w: 0, h: 0 },
};
/** Gradient backgrounds: [angle in degrees, ...colour stops]. */
export const GRADIENTS: Record<string, { label: string; a: number; stops: string[] }> = {
  honey: { label: "Honey", a: 135, stops: ["#ffe17c", "#ff9f5a"] },
  lagoon: { label: "Lagoon", a: 135, stops: ["#3ec7e0", "#3a6cf4"] },
  meadow: { label: "Meadow", a: 135, stops: ["#a8e063", "#2fb380"] },
  orchid: { label: "Orchid", a: 135, stops: ["#f5a3d0", "#8e6cf0"] },
  ember: { label: "Ember", a: 120, stops: ["#ff7a59", "#e8336b"] },
  ink: { label: "Ink", a: 160, stops: ["#2b3a33", "#0d1210"] },
  dawn: { label: "Dawn", a: 180, stops: ["#fde2c8", "#f7b5b5", "#c9b6f2"] },
};

export const CROP_SIZES: { k: string; label: string; w: number; h: number }[] = [
  { k: "ig-post", label: "IG post", w: 1080, h: 1080 },
  { k: "ig-portrait", label: "IG portrait", w: 1080, h: 1350 },
  { k: "ig-story", label: "IG story", w: 1080, h: 1920 },
  { k: "x-post", label: "X post", w: 1600, h: 900 },
  { k: "x-header", label: "X header", w: 1500, h: 500 },
  { k: "li-post", label: "LinkedIn post", w: 1200, h: 627 },
  { k: "li-banner", label: "LinkedIn banner", w: 1584, h: 396 },
  { k: "yt-thumb", label: "YouTube thumbnail", w: 1280, h: 720 },
  { k: "fb-cover", label: "Facebook cover", w: 1640, h: 624 },
  { k: "og", label: "OG image", w: 1200, h: 630 },
];
export const MARK_POS: MarkPos[] = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];

export const gridCount = (o: GridOpts) => (o.mode === "carousel" ? o.slides : 3 * o.rows);

/** A short description of a creator step (pipeline chips, wire labels). */
export function fxLabel(s: FxSpec): string {
  switch (s.tool) {
    case "frame": return `Frame · ${FRAME_SIZES[s.o.size].label}`;
    case "grid": return s.o.mode === "carousel" ? `${s.o.slides} slides` : `Grid 3×${s.o.rows}`;
    case "crop": return `Multi Crop · ${s.o.sizes.length} size${s.o.sizes.length === 1 ? "" : "s"}`;
    case "mark": return `Watermark · ${s.o.kind === "text" ? `“${s.o.text.slice(0, 16)}”` : "logo"}${s.o.pos === "tile" ? " tiled" : ""}`;
    case "palette": return `Palette · ${s.o.count} colours`;
    case "icons": return "Icon Pack · 9 files";
    case "webset": return `Web set · ${s.o.widths.length} widths ${s.o.fmt === "jpeg" ? "JPG" : s.o.fmt.toUpperCase()}`;
    case "meta": return s.o.removed ? (s.o.removed.length ? `Removed: ${s.o.removed.join(", ")}` : "No metadata found") : "Strip metadata";
    case "redact": return `Redact · ${s.o.boxes.length} area${s.o.boxes.length === 1 ? "" : "s"}`;
    case "erase": {
      const n = s.o.strokes.filter((k) => !k.erase).length;
      return n ? `Remove · ${n} stroke${n === 1 ? "" : "s"}` : "Remove · paint the area";
    }
    case "qr": return `QR · ${s.o.kind === "url" ? "URL" : s.o.kind === "wifi" ? "Wi-Fi" : s.o.kind === "vcard" ? "vCard" : "text"}`;
  }
}
