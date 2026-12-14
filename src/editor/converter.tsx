// Image converter nodes: labels, the yellow convert button, wires and output controls.
// Everything here is editor chrome drawn in screen space; it never ends up in exports.
import { ArrowRightLeft, Columns2, Download, Loader2, ImageUpscale, Cpu, RotateCcw, X as XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { EXACT_PRESETS, FORMATS, MIN_KBS, TARGET_KBS, availableFormats, exactPx, fmtLabel, fmtSize, savings } from "./convert";
import { ENH, ENH_ORDER, type EnhProgress, enhanceLimit } from "./enhance";
import { type El, type EnhKind, type ImageEl, type ImgConv, type ImgExact, type ImgFormat, type View, bounds } from "./model";

const GOLD = "var(--ui-img-tint)";
/** Convert button centre, in screen px right of the card's right edge (clear of the resize handle). */
const BTN_OFF = 26;
const MAX_WIDTHS = [3840, 2560, 1920, 1600, 1280, 1024, 800, 640, 480, 320];

type Node = ImageEl & { file: NonNullable<ImageEl["file"]> };
const isNode = (e: El): e is Node => e.type === "image" && !!e.file && !e.hidden;

function screenRect(el: El, v: View) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}

/** Enhance button centre, in screen px below the convert button. */
const ENH_DY = 40;
const startDy = (out: El) => (out.type === "image" && out.enh ? ENH_DY : out.type === "image" && out.fx ? ENH_DY * 2 : 0);

export function wire(src: El, out: El, v: View) {
  const a = screenRect(src, v), b = screenRect(out, v);
  const sdy = startDy(out);
  if (b.x < a.x + a.w + BTN_OFF && b.y > a.y + a.h) {
    // Output sits below the source (phone layout): wire runs bottom → top, ending above the card's label.
    const x0 = a.x + a.w / 2, y0 = a.y + a.h + 14;
    const x3 = b.x + Math.min(b.w / 2, 40), y3 = b.y - 34;
    const dy = Math.max(24, Math.abs(y3 - y0) / 2);
    return {
      d: `M${x0},${y0}C${x0},${y0 + dy} ${x3},${y3 - dy} ${x3},${y3}`,
      end: { x: x3, y: y3 },
      mid: { x: (x0 + x3) / 2, y: (y0 + y3) / 2 },
      vertical: true,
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
    vertical: false,
  };
}

/** Animated wires from each source to its outputs (inside the canvas <svg>): yellow for converter, violet for enhancer. */
export function Wires({ elements, view, color: gold, enhColor, fxColor }: { elements: El[]; view: View; color: string; enhColor: string; fxColor: string }) {
  const byId = new Map(elements.map((e) => [e.id, e]));
  return (
    <g pointerEvents="none">
      {elements.map((el) => {
        if (el.type === "image" && el.merge && !el.hidden) {
          // Merge output: one wire from every input.
          return (
            <g key={el.id}>
              {el.merge.from.map((id) => {
                const src = byId.get(id);
                if (!src || src.hidden) return null;
                const { d, end } = wire(src, el, view);
                return (
                  <g key={id}>
                    <path d={d} fill="none" stroke={gold} strokeOpacity={0.25} strokeWidth={6} strokeLinecap="round" />
                    <path d={d} fill="none" stroke={gold} strokeWidth={2.5} strokeLinecap="round" className="wire-flow" />
                    <circle cx={end.x} cy={end.y} r={4.5} fill={gold} />
                  </g>
                );
              })}
            </g>
          );
        }
        const from = isNode(el) ? (el.conv?.from ?? el.enh?.from ?? el.fx?.from) : undefined;
        if (!from) return null;
        const src = byId.get(from);
        if (!src || src.hidden) return null;
        const { d, end } = wire(src, el, view);
        const color = (el as ImageEl).enh ? enhColor : (el as ImageEl).fx ? fxColor : gold;
        return (
          <g key={el.id}>
            <path d={d} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={6} strokeLinecap="round" />
            <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" className="wire-flow" />
            <circle cx={end.x} cy={end.y} r={4.5} fill={color} />
          </g>
        );
      })}
    </g>
  );
}

export function ConverterChrome({
  elements, selected, view, busy, dragging, onConvert, onConv, onDownload, onCompare, enhProgress, onEnhance, onRetryEnhance, onToPdf, onOcr,
}: {
  elements: El[];
  selected: string[];
  view: View;
  busy: Set<string>;
  dragging: boolean;
  onConvert: (id: string, fmt: ImgFormat) => void;
  onConv: (id: string, patch: Partial<ImgConv>) => void;
  onDownload: (id: string) => void;
  onCompare: (id: string) => void;
  enhProgress: Map<string, EnhProgress>;
  onEnhance: (id: string, kind: EnhKind) => void;
  onRetryEnhance: (id: string) => void;
  /** Image card(s) → PDF document (handled by the lazily loaded document converter). */
  onToPdf: (id: string) => void;
  /** Image card → OCR (searchable PDF / text), handled by the document converter. */
  onOcr?: (id: string) => void;
}) {
  const [formats, setFormats] = useState<ImgFormat[]>(["jpeg", "png"]);
  const [menu, setMenu] = useState<string | null>(null);
  const [emenu, setEmenu] = useState<string | null>(null);
  useEffect(() => {
    availableFormats().then(setFormats);
  }, []);
  const nodes = elements.filter(isNode);
  if (!nodes.length) return null;
  const byId = new Map(elements.map((e) => [e.id, e]));
  const W = typeof window === "undefined" ? 1000 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const menuNode = menu ? nodes.find((n) => n.id === menu) : undefined;
  const emenuNode = emenu ? nodes.find((n) => n.id === emenu) : undefined;
  const single = selected.length === 1 ? nodes.find((n) => n.id === selected[0] && n.conv) : undefined;
  const singleEnh = selected.length === 1 ? nodes.find((n) => n.id === selected[0] && n.enh) : undefined;
  /** An enhancer output that isn't finished yet (running, or interrupted by a reload). */
  const pendingEnh = (n: Node) => !!n.enh && !n.enh.done;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {nodes.map((el) => {
        const r = screenRect(el, view);
        if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200) return null;
        const from = el.conv?.from ?? el.enh?.from;
        const src = from ? byId.get(from) : undefined;
        const srcNode = src && isNode(src) ? src : undefined;
        const isBusy = busy.has(el.id);
        const prog = enhProgress.get(el.id);
        const w = from && srcNode ? wire(srcNode, el, view) : null;
        return (
          <div key={el.id}>
            {/* filename · format · size */}
            {r.w >= 56 && (() => {
              // Narrow cards (tall crops, small widths): wrap onto two lines inside the card's width so neighbours never overlap.
              const narrowCard = r.w < 170;
              return (
                <div
                  className={`absolute flex text-[11px] leading-[18px] text-muted ${narrowCard ? "flex-col items-start" : "items-center gap-1.5 whitespace-nowrap"}`}
                  style={{ left: r.x, top: r.y - (narrowCard ? 40 : 24), width: narrowCard ? r.w : undefined, maxWidth: narrowCard ? r.w : Math.max(r.w, 150) }}
                >
                  <span className="min-w-0 max-w-full truncate font-medium text-fg">{el.file.name}</span>
                  <span className={`flex items-center gap-1.5 whitespace-nowrap ${narrowCard ? "max-w-full" : "shrink-0"}`}>
                    <span className="shrink-0 rounded bg-hover px-1 font-semibold text-fg/80">{fmtLabel(el.file.mime, el.file.name)}</span>
                    <span className="truncate tabular-nums">{isBusy && el.conv ? "Encoding…" : pendingEnh(el) ? `${el.file.pw}×${el.file.ph}` : fmtSize(el.file.size)}</span>
                  </span>
                </div>
              );
            })()}
            {/* enhancer progress over the new card */}
            {prog && (
              <div className="absolute flex items-center justify-center" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
                <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
                <div className="relative flex w-[min(80%,240px)] flex-col items-center gap-1.5 rounded-xl bg-panel/95 px-3 py-2.5 text-center text-[11px] text-muted shadow-soft">
                  <div className="flex items-center gap-1.5 font-medium text-fg">
                    <Loader2 size={13} className="animate-spin text-ai" />
                    <span className="tabular-nums">{prog.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-hover">
                    <div className="h-full rounded-full bg-ai transition-[width]" style={{ width: `${prog.pct}%` }} />
                  </div>
                  <div className="truncate">{prog.text}</div>
                </div>
              </div>
            )}
            {/* enhancer wire label */}
            {w && srcNode && el.enh && (
              <div
                className="absolute whitespace-nowrap rounded-xl border border-ai/40 bg-panel/95 px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg"
                style={{ left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" }}
              >
                <div className="font-semibold">{ENH[el.enh.kind].label}</div>
                <div>
                  {el.enh.sw}×{el.enh.sh} → {el.file.pw}×{el.file.ph}
                </div>
              </div>
            )}
            {/* wire label */}
            {w && srcNode && el.conv && (
              // Sits just above the wire's midpoint so the flowing wire stays visible.
              <div
                className="absolute whitespace-nowrap rounded-xl border border-hl bg-batch-tint px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg"
                style={{ left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" }}
              >
                <div className="font-semibold">
                  {fmtLabel(srcNode.file.mime, srcNode.file.name)} → {FORMATS[el.conv.fmt].label}
                  {el.conv.minKB ? ` · ≥ ${kbL(el.conv.minKB)}` : el.conv.targetKB ? ` · ≤ ${kbL(el.conv.targetKB)}` : ""}
                </div>
                <div>
                  {fmtSize(srcNode.file.size)} → {fmtSize(el.file.size)}{" "}
                  <span className={el.conv.minKB ? "" : el.file.size <= srcNode.file.size ? "text-hl-ink" : "text-danger"}>({savings(srcNode.file.size, el.file.size)})</span>
                </div>
              </div>
            )}
            {/* convert button */}
            {!el.locked && (
              <button
                aria-label="Convert image"
                title="Convert / compress"
                onClick={() => {
                  setEmenu(null);
                  setMenu(menu === el.id ? null : el.id);
                }}
                disabled={(isBusy && !el.conv) || pendingEnh(el)}
                className="pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn text-img transition-transform hover:scale-110 disabled:opacity-50 disabled:hover:scale-100"
                style={{ left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2, background: GOLD }}
              >
                {isBusy && !el.conv ? <Loader2 size={15} className="animate-spin" /> : <ArrowRightLeft size={15} strokeWidth={2.5} />}
              </button>
            )}
            {/* enhance button, just below the convert button */}
            {!el.locked && (
              <button
                aria-label="Enhance image"
                title="Enhance (AI upscale, auto enhance)"
                onClick={() => {
                  setMenu(null);
                  setEmenu(emenu === el.id ? null : el.id);
                }}
                disabled={pendingEnh(el)}
                className="pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn bg-ai-tint text-ai transition-transform hover:scale-110 disabled:opacity-50 disabled:hover:scale-100"
                style={{ left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2 + ENH_DY }}
              >
                <ImageUpscale size={15} strokeWidth={2.5} />
              </button>
            )}
          </div>
        );
      })}

      {/* output controls */}
      {single && !dragging && (() => {
        const el = single;
        const conv = el.conv!;
        const r = screenRect(el, view);
        const src = byId.get(conv.from);
        const srcNode = src && isNode(src) ? src : undefined;
        const F = FORMATS[conv.fmt];
        const pw = Math.min(Math.max(r.w, 236), 300, W - 16);
        const left = Math.max(8, Math.min(r.x, W - pw - 84 /* clear the right tool rail */));
        const top = Math.max(8, Math.min(Math.max(r.y + r.h + 18, r.y + r.h / 2 + ENH_DY * 2 + 22), H - 8 - (190 + (conv.targetKB || conv.minKB ? 90 : 0) + (conv.exact ? 60 : 0))));
        const widths = MAX_WIDTHS.filter((m) => m < (srcNode?.file.pw ?? 0));
        const cmode = conv.minKB ? "min" : conv.targetKB ? "max" : "q";
        return (
          <div
            className="pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass"
            style={{ left, top, width: pw }}
          >
            {srcNode ? (
              <>
                <div className="mb-2 flex rounded-lg bg-hover p-0.5" role="radiogroup" aria-label="Compress mode">
                  {([["Quality", "q"], ["Max size", "max"], ["Min size", "min"]] as const).map(([label, m]) => (
                    <button
                      key={label}
                      role="radio"
                      title={m === "max" ? "Make the file smaller than a size in KB" : m === "min" ? "Increase the file to at least a size in KB" : "Set the quality yourself"}
                      aria-checked={cmode === m}
                      onClick={() =>
                        onConv(el.id, m === "q" ? { targetKB: null, minKB: null, got: null } : m === "max" ? { targetKB: conv.targetKB || 50, minKB: null, got: null } : { targetKB: null, minKB: conv.minKB || 20, maxKB: conv.maxKB ?? 50, got: null })
                      }
                      className={`flex-1 rounded-md py-1 text-[11.5px] font-semibold ${cmode === m ? "bg-panel text-fg shadow-sm" : "text-muted hover:text-fg"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {conv.minKB ? (
                  <MinControls el={el} onConv={onConv} busy={busy.has(el.id)} />
                ) : conv.targetKB ? (
                  <TargetControls el={el} onConv={onConv} busy={busy.has(el.id)} />
                ) : F.lossy && (
                  <label className="flex items-center gap-2">
                    <span className="w-16 shrink-0">Quality</span>
                    <input
                      type="range" min={5} max={100} step={1}
                      value={Math.round(conv.quality * 100)}
                      onChange={(e) => onConv(el.id, { quality: +e.target.value / 100 })}
                      className="min-w-0 flex-1 accent-accent"
                    />
                    <span className="w-8 text-right tabular-nums text-fg">{Math.round(conv.quality * 100)}</span>
                  </label>
                )}
                <ExactControls el={el} onConv={onConv} />
                {!conv.exact && !conv.minKB && <label className="mt-2 flex items-center gap-2">
                  <span className="w-16 shrink-0">Max width</span>
                  <select
                    value={conv.maxW ?? ""}
                    onChange={(e) => onConv(el.id, { maxW: e.target.value ? +e.target.value : null })}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent"
                  >
                    <option value="">Original ({srcNode.file.pw}px)</option>
                    {widths.map((m) => (
                      <option key={m} value={m}>{m}px</option>
                    ))}
                  </select>
                </label>}
                <div className="mt-1.5 tabular-nums">
                  {el.file.pw}×{el.file.ph} · {fmtSize(el.file.size)}
                  {busy.has(el.id) && <Loader2 size={12} className="ml-1.5 inline animate-spin text-accent" />}
                </div>
              </>
            ) : (
              <p>Source image was deleted, so settings are locked.</p>
            )}
            <div className="mt-2.5 flex gap-2">
              <button
                onClick={() => onDownload(el.id)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
              >
                <Download size={14} /> Download
              </button>
              {srcNode && (
                <button
                  onClick={() => onCompare(el.id)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm text-fg hover:bg-hover"
                >
                  <Columns2 size={14} /> Compare
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* enhancer output controls */}
      {singleEnh && !dragging && (() => {
        const el = singleEnh;
        const enh = el.enh!;
        const r = screenRect(el, view);
        const src = byId.get(enh.from);
        const srcNode = src && isNode(src) ? src : undefined;
        const running = enhProgress.has(el.id);
        const pw = Math.min(Math.max(r.w, 236), 300, W - 16);
        const left = Math.max(8, Math.min(r.x, W - pw - 84 /* clear the right tool rail */));
        const top = Math.min(r.y + r.h + 18, H - 120);
        return (
          <div
            className="pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass"
            style={{ left, top, width: pw }}
          >
            <div className="tabular-nums">
              <span className="font-semibold text-fg">{ENH[enh.kind].label}</span> · {el.file.pw}×{el.file.ph}
              {enh.done && ` · ${fmtSize(el.file.size)}`}
            </div>
            {enh.done ? (
              <div className="mt-2.5 flex gap-2">
                <button
                  onClick={() => onDownload(el.id)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
                >
                  <Download size={14} /> Download PNG
                </button>
                {srcNode && (
                  <button
                    onClick={() => onCompare(el.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm text-fg hover:bg-hover"
                  >
                    <Columns2 size={14} /> Compare
                  </button>
                )}
              </div>
            ) : running ? (
              <p className="mt-1.5">Working on your device — you can keep editing.</p>
            ) : srcNode ? (
              <button
                onClick={() => onRetryEnhance(el.id)}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ai py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
              >
                <RotateCcw size={14} /> Not finished — run again
              </button>
            ) : (
              <p className="mt-1.5">Source image was deleted before this finished.</p>
            )}
          </div>
        );
      })()}

      {/* enhance menu */}
      {emenuNode && (() => {
        const r = screenRect(emenuNode, view);
        const mw = 196, mh = 44 + ENH_ORDER.length * 44;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 + ENH_DY - mh / 2), H - mh - 8);
        const px = emenuNode.file.pw * emenuNode.file.ph;
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setEmenu(null)} />
            <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel p-1.5 shadow-soft" style={{ left, top, width: mw }} role="menu">
              <div className="px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">Enhance</div>
              {ENH_ORDER.map((k) => {
                const tooBig = px > enhanceLimit(k);
                return (
                  <button
                    key={k}
                    role="menuitem"
                    onClick={() => {
                      setEmenu(null);
                      onEnhance(emenuNode.id, k);
                    }}
                    className="flex h-11 w-full flex-col items-start justify-center rounded-xl px-2.5 text-left text-sm text-fg hover:bg-ai-tint hover:text-ai"
                  >
                    <span className="flex items-center gap-1.5">{ENH[k].ai && <Cpu size={12} />}{ENH[k].label}</span>
                    <span className="text-[10.5px] leading-tight opacity-60">
                      {tooBig ? "Image too big for this device" : ENH[k].ai ? `${emenuNode.file.pw * ENH[k].scale}×${emenuNode.file.ph * ENH[k].scale} · Real-ESRGAN` : "Levels, color, denoise, sharpen"}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        );
      })()}

      {/* format menu */}
      {menuNode && (() => {
        const r = screenRect(menuNode, view);
        const nImgs = selected.includes(menuNode.id) ? nodes.filter((n) => selected.includes(n.id)).length : 1;
        const mw = 150, mh = 44 + (formats.length + (onOcr ? 2 : 1)) * 36 + 9;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), H - mh - 8);
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel p-1.5 shadow-soft" style={{ left, top, width: mw }} role="menu">
              <div className="px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">Convert to</div>
              {formats.map((f) => (
                <button
                  key={f}
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    onConvert(menuNode.id, f);
                  }}
                  className="flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent"
                >
                  {FORMATS[f].label}
                  <span className="text-[11px] opacity-60">.{FORMATS[f].ext}</span>
                </button>
              ))}
              <div className="mx-2 my-1 border-t border-line" />
              <button
                role="menuitem"
                onClick={() => {
                  setMenu(null);
                  onToPdf(menuNode.id);
                }}
                className="flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent"
              >
                PDF
                <span className="text-[11px] opacity-60">{nImgs > 1 ? `${nImgs} pages` : ".pdf"}</span>
              </button>
              {onOcr && (
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    onOcr(menuNode.id);
                  }}
                  className="flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent"
                >
                  OCR
                  <span className="text-[11px] opacity-60">text</span>
                </button>
              )}
            </div>
          </>
        );
      })()}
    </div>
  );
}

/** KB (1000 bytes), rounded down so a file under the target never reads as the target. */
const kb1 = (bytes: number) => (bytes < 100_000 ? `${(Math.floor(bytes / 100) / 10).toFixed(1)} KB` : bytes < 1_000_000 ? `${Math.floor(bytes / 1000)} KB` : `${(Math.floor(bytes / 10_000) / 100).toFixed(2)} MB`);
const kbL = (kb: number) => (kb >= 1000 && kb % 1000 === 0 ? `${kb / 1000} MB` : `${kb} KB`);

/** Target size mode: KB presets + custom, and an honest result line. */
function TargetControls({ el, onConv, busy }: { el: Node; onConv: (id: string, patch: Partial<ImgConv>) => void; busy: boolean }) {
  const conv = el.conv!;
  const kb = conv.targetKB!;
  const [custom, setCustom] = useState(TARGET_KBS.includes(kb) ? "" : String(kb));
  useEffect(() => {
    if (!TARGET_KBS.includes(kb)) setCustom(String(kb));
  }, [kb]);
  const got = conv.got;
  const target = kb * 1000;
  const fits = el.file.size <= target;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Target size">
        {TARGET_KBS.map((v) => (
          <button
            key={v}
            role="radio"
            aria-checked={kb === v}
            onClick={() => {
              setCustom("");
              onConv(el.id, { targetKB: v });
            }}
            className={`rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums ${kb === v ? "bg-accent text-on-accent" : "bg-hover text-fg hover:brightness-95"}`}
          >
            {v}
          </button>
        ))}
        <label className="flex items-center gap-1">
          <input
            type="number" min={1} max={100000} inputMode="numeric" placeholder="Other"
            aria-label="Custom target in KB"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              const v = Math.round(+e.target.value);
              if (v >= 1 && v <= 100000) onConv(el.id, { targetKB: v });
            }}
            className={`w-[62px] rounded-md border bg-hover px-1.5 py-0.5 text-[11.5px] text-fg outline-none focus:border-accent ${custom ? "border-accent" : "border-line"}`}
          />
          KB
        </label>
      </div>
      <p className={`mt-1.5 leading-snug ${!busy && got && !got.reached ? "text-danger" : ""}`} aria-live="polite">
        {busy ? (
          `Searching for ≤ ${kbL(kb)}…`
        ) : !got ? null : got.reached && fits ? (
          <>
            <span className="font-semibold text-fg">✓ {kb1(el.file.size)}</span> (≤ {kbL(kb)})
            {FORMATS[conv.fmt].lossy ? ` · quality ${Math.round(got.q * 100)}` : ""}
          </>
        ) : (
          <>
            Couldn't reach {kbL(kb)}. Smallest we could get: <span className="font-semibold">{kb1(el.file.size)}</span>.{" "}
            {conv.exact ? "Try a smaller pixel size or a bigger target." : conv.fmt === "png" ? "Try JPG or WebP." : "Try a bigger target."}
          </>
        )}
      </p>
    </div>
  );
}

/** Increase size mode: a minimum in KB (presets + custom), an optional maximum, and an honest result line. */
function MinControls({ el, onConv, busy }: { el: Node; onConv: (id: string, patch: Partial<ImgConv>) => void; busy: boolean }) {
  const conv = el.conv!;
  const min = conv.minKB!;
  const max = conv.maxKB ?? null;
  const [custom, setCustom] = useState(MIN_KBS.includes(min) ? "" : String(min));
  const [maxTxt, setMaxTxt] = useState(max ? String(max) : "");
  useEffect(() => {
    if (!MIN_KBS.includes(min)) setCustom(String(min));
  }, [min]);
  const got = conv.got;
  const range = max ? `${kbL(min)}–${kbL(max)}` : `≥ ${kbL(min)}`;
  const inRange = el.file.size >= min * 1024 && (!max || el.file.size <= max * 1000);
  const badMax = max != null && max * 1000 <= min * 1024;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Minimum size">
        <span className="mr-0.5">At least</span>
        {MIN_KBS.map((v) => (
          <button
            key={v}
            role="radio"
            aria-checked={min === v}
            onClick={() => {
              setCustom("");
              onConv(el.id, { minKB: v, ...(max && max * 1000 <= v * 1024 ? { maxKB: Math.ceil(v * 2.5) } : {}) });
            }}
            className={`rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums ${min === v ? "bg-accent text-on-accent" : "bg-hover text-fg hover:brightness-95"}`}
          >
            {v}
          </button>
        ))}
        <label className="flex items-center gap-1">
          <input
            type="number" min={1} max={20000} inputMode="numeric" placeholder="Other"
            aria-label="Custom minimum in KB"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              const v = Math.round(+e.target.value);
              if (v >= 1 && v <= 20000) onConv(el.id, { minKB: v });
            }}
            className={`w-[58px] rounded-md border bg-hover px-1.5 py-0.5 text-[11.5px] text-fg outline-none focus:border-accent ${custom ? "border-accent" : "border-line"}`}
          />
          KB
        </label>
      </div>
      <label className="mt-1.5 flex items-center gap-1">
        <span className="mr-0.5">At most</span>
        <input
          type="number" min={1} max={100000} inputMode="numeric" placeholder="No limit"
          aria-label="Maximum in KB"
          value={maxTxt}
          onChange={(e) => {
            setMaxTxt(e.target.value);
            const v = Math.round(+e.target.value);
            if (!e.target.value) onConv(el.id, { maxKB: null });
            else if (v >= 1 && v <= 100000) onConv(el.id, { maxKB: v });
          }}
          className={`w-[72px] rounded-md border bg-hover px-1.5 py-0.5 text-[11.5px] text-fg outline-none focus:border-accent ${badMax ? "border-danger" : "border-line"}`}
        />
        KB
      </label>
      <p className={`mt-1.5 leading-snug ${!busy && got && !(got.reached && inRange) ? "text-danger" : ""}`} aria-live="polite">
        {badMax ? (
          "The maximum must be bigger than the minimum."
        ) : busy ? (
          `Raising to ${range}…`
        ) : !got ? null : got.reached && inRange ? (
          <>
            <span className="font-semibold text-fg">✓ {kb1(el.file.size)}</span> ({range}){FORMATS[conv.fmt].lossy ? ` · quality ${Math.round(got.q * 100)}` : ""}
          </>
        ) : (
          <>
            Couldn't land in {range}. Closest: <span className="font-semibold">{kb1(el.file.size)}</span>.{" "}
            {el.file.size < min * 1024 ? (conv.exact ? "Turn off the exact pixel size, or pick a smaller minimum." : "Pick a smaller minimum.") : "Widen the range."}
          </>
        )}
      </p>
      <p className="mt-1 text-[10.5px] leading-snug">Higher quality and more pixels make the file bigger. They don't add detail.</p>
    </div>
  );
}

/** Number box that lets you clear and retype; only valid values reach the node. */
function NumField({ label, value, step, ok, onValue, className }: { label: string; value: number; step: number; ok: (v: number) => boolean; onValue: (v: number) => void; className: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (+text !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      type="number" step={step} aria-label={label} value={text}
      onChange={(e) => {
        setText(e.target.value);
        const v = +e.target.value;
        if (e.target.value !== "" && ok(v)) onValue(v);
      }}
      onBlur={() => setText(String(value))}
      className={className}
    />
  );
}

/** Optional exact output size (px, or cm at a DPI), with signature and passport presets. */
function ExactControls({ el, onConv }: { el: Node; onConv: (id: string, patch: Partial<ImgConv>) => void }) {
  const ex = el.conv!.exact;
  const mode = ex ? (ex.preset ?? "custom") : "";
  const set = (patch: Partial<ImgExact>) => ex && onConv(el.id, { exact: { ...ex, ...patch, preset: undefined } });
  const num = "w-[52px] rounded-md border border-line bg-hover px-1.5 py-0.5 text-[11.5px] tabular-nums text-fg outline-none focus:border-accent";
  const px = exactPx(ex);
  return (
    <div className="mt-2">
      <label className="flex items-center gap-2">
        <span className="w-16 shrink-0">Exact size</span>
        <select
          value={mode}
          onChange={(e) => {
            const v = e.target.value;
            const p = EXACT_PRESETS.find((x) => x.id === v);
            if (p) onConv(el.id, { exact: p.size });
            else if (v === "custom") onConv(el.id, { exact: { w: el.file.pw, h: el.file.ph, unit: "px", dpi: 300 } });
            else onConv(el.id, { exact: null });
          }}
          className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent"
        >
          <option value="">Off (keep shape)</option>
          {EXACT_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
          <option value="custom">Custom…</option>
        </select>
      </label>
      {ex && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1 tabular-nums">
          <NumField label="Width" value={ex.w} step={ex.unit === "cm" ? 0.1 : 1} ok={(v) => v > 0 && v <= 20000} onValue={(w) => set({ w })} className={num} />
          ×
          <NumField label="Height" value={ex.h} step={ex.unit === "cm" ? 0.1 : 1} ok={(v) => v > 0 && v <= 20000} onValue={(h) => set({ h })} className={num} />
          <select
            aria-label="Unit"
            value={ex.unit}
            onChange={(e) => {
              const unit = e.target.value as "px" | "cm";
              if (unit === ex.unit) return;
              // Keep the same physical size when switching units.
              const k = unit === "cm" ? 2.54 / ex.dpi : ex.dpi / 2.54;
              const r = (v: number) => (unit === "cm" ? Math.round(v * k * 100) / 100 : Math.round(v * k));
              set({ unit, w: r(ex.w), h: r(ex.h) });
            }}
            className="rounded-md border border-line bg-hover px-1 py-0.5 text-[11.5px] text-fg outline-none"
          >
            <option value="px">px</option>
            <option value="cm">cm</option>
          </select>
          {ex.unit === "cm" && (
            <label className="flex items-center gap-1">
              at
              <NumField label="DPI" value={ex.dpi} step={1} ok={(v) => v >= 72 && v <= 1200} onValue={(d) => set({ dpi: Math.round(d) })} className={num} />
              DPI
            </label>
          )}
          {px && ex.unit === "cm" && <span className="w-full text-[10.5px] opacity-70">= {px.w}×{px.h} px, centre-cropped to fit</span>}
          {px && ex.unit === "px" && <span className="w-full text-[10.5px] opacity-70">Centre-cropped to fit</span>}
        </div>
      )}
    </div>
  );
}

/** Before/after slider overlay. */
export function CompareView({ before, after, onClose }: { before: ImageEl; after: ImageEl; onClose: () => void }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const aspect = (after.file?.pw ?? after.w) / (after.file?.ph ?? after.h);
  const maxW = Math.min(window.innerWidth * 0.94, 1200);
  const maxH = window.innerHeight * 0.72;
  const w = Math.min(maxW, maxH * aspect), h = w / aspect;
  const move = (cx: number) => {
    const r = box.current!.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, ((cx - r.left) / r.width) * 100)));
  };
  const tag = (el: ImageEl) => `${fmtLabel(el.file?.mime ?? "", el.file?.name)} · ${el.file ? `${el.file.pw}×${el.file.ph} · ` : ""}${fmtSize(el.file?.size ?? 0)}`;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-3" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex items-center gap-3 text-sm text-white" style={{ width: w }}>
        <span className="font-semibold">Compare</span>
        <span className="truncate text-white/60">{after.file?.name}</span>
        <button onClick={onClose} aria-label="Close compare" className="ml-auto rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white">
          <XIcon size={18} />
        </button>
      </div>
      <div
        ref={box}
        className="relative touch-none select-none overflow-hidden rounded-xl bg-[repeating-conic-gradient(#2a2a2a_0_25%,#1f1f1f_0_50%)] bg-[length:20px_20px]"
        style={{ width: w, height: h, cursor: "ew-resize" }}
        onPointerDown={(e) => {
          drag.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e.clientX);
        }}
        onPointerMove={(e) => drag.current && move(e.clientX)}
        onPointerUp={() => (drag.current = false)}
        onPointerCancel={() => (drag.current = false)}
      >
        <img src={after.src} alt="After" draggable={false} className="absolute inset-0 h-full w-full object-fill" />
        <img src={before.src} alt="Before" draggable={false} className="absolute inset-0 h-full w-full object-fill" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent" style={{ left: `${pos}%` }}>
          <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent text-on-accent">
            <ArrowRightLeft size={14} strokeWidth={2.5} />
          </div>
        </div>
        <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white">Before · {tag(before)}</span>
        <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white">After · {tag(after)}</span>
      </div>
      <p className="text-xs text-white/50">Drag to compare</p>
    </div>
  );
}
