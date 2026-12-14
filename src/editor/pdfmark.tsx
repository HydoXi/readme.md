// Watermark PDF panel on a PDF card: text or logo, 9-grid position or tiled, size, opacity, rotation, colour, pages.
import { ArrowLeft, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { MARK_POS } from "./fx-shared";
import type { DocEl, El, ImageEl, PdfMarkOpts } from "./model";
import { PDF_MARK_DEFAULT } from "./pdf-watermark";

// Last-used options survive closing the panel (and switching cards).
let last: PdfMarkOpts = PDF_MARK_DEFAULT;

const POS_LABEL: Record<string, string> = { tl: "top left", tc: "top centre", tr: "top right", ml: "middle left", mc: "centre", mr: "middle right", bl: "bottom left", bc: "bottom centre", br: "bottom right" };

export default function PdfMarkPanel({ el, elements, left, top, width, onBack, onRun }: {
  el: DocEl; elements: El[]; left: number; top: number; width: number; onBack: () => void; onRun: (o: PdfMarkOpts) => void;
}) {
  const [o, setO] = useState<PdfMarkOpts>(last);
  const [logoCard, setLogoCard] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);
  const P = (p: Partial<PdfMarkOpts>) => setO((v) => (last = { ...v, ...p }));
  const images = elements.filter((e): e is ImageEl => e.type === "image" && !e.hidden);
  const total = el.count?.unit === "page" ? el.count.n : 0;
  const row = "mt-2 flex items-center gap-2 text-[12px] text-fg";
  const chip = (on: boolean) => `flex-1 rounded-lg px-1.5 py-1.5 text-[12px] font-medium ${on ? "bg-accent text-on-accent" : "border border-line text-fg hover:bg-hover"}`;
  const slider = (label: string, value: number, min: number, max: number, set: (v: number) => void, fmt = (v: number) => String(v)) => (
    <label className={row}>
      <span className="w-16 shrink-0">{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="min-w-0 flex-1 accent-accent" />
      <span className="w-10 shrink-0 text-right tabular-nums text-muted">{fmt(value)}</span>
    </label>
  );
  const pickCard = (id: string) => {
    setLogoCard(id);
    const c = images.find((i) => i.id === id);
    if (c) P({ logoSrc: c.src, logoName: c.file?.name ?? c.name ?? "Image" });
  };
  const upload = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    const r = new FileReader();
    r.onload = () => {
      setLogoCard("");
      P({ logoSrc: String(r.result), logoName: f.name });
    };
    r.readAsDataURL(f);
  };
  const ready = o.kind === "text" ? !!o.text.trim() : !!o.logoSrc;
  return (
    <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel p-2.5 shadow-soft" style={{ left, top, width }} role="dialog" aria-label="Watermark PDF" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1 pb-1.5">
        <button aria-label="Back" onClick={onBack} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
          <ArrowLeft size={14} />
        </button>
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Watermark PDF</span>
      </div>
      <div className="flex gap-1.5">
        <button aria-pressed={o.kind === "text"} onClick={() => P({ kind: "text" })} className={chip(o.kind === "text")}>Text</button>
        <button aria-pressed={o.kind === "logo"} onClick={() => P({ kind: "logo" })} className={chip(o.kind === "logo")}>Logo / PNG</button>
      </div>
      {o.kind === "text" ? (
        <div className={row}>
          <input value={o.text} maxLength={80} onChange={(e) => P({ text: e.target.value })} aria-label="Watermark text" placeholder="CONFIDENTIAL"
            className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent" />
          <input type="color" value={o.color} onChange={(e) => P({ color: e.target.value })} aria-label="Text colour" title="Text colour" className="h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" />
        </div>
      ) : (
        <div className={row}>
          {images.length > 0 && (
            <select value={logoCard} onChange={(e) => pickCard(e.target.value)} aria-label="Logo from the board" className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none">
              <option value="">{o.logoSrc && !logoCard ? o.logoName ?? "Uploaded logo" : "Image on the board…"}</option>
              {images.map((l) => <option key={l.id} value={l.id}>{l.file?.name ?? l.name ?? "Image"}</option>)}
            </select>
          )}
          <button onClick={() => fileRef.current?.click()} className={`flex shrink-0 items-center gap-1 rounded-lg border border-line px-2 py-1 text-[12px] hover:bg-hover ${images.length ? "" : "flex-1 justify-center"}`}>
            <Upload size={13} /> {images.length ? "Upload" : o.logoSrc ? o.logoName ?? "Change logo" : "Upload PNG / JPG"}
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
        </div>
      )}
      {o.kind === "logo" && o.logoSrc && (
        <div className="mt-2 flex h-12 items-center justify-center rounded-lg bg-[repeating-conic-gradient(#ddd_0_25%,#f4f4f4_0_50%)] bg-[length:10px_10px]">
          <img src={o.logoSrc} alt="Logo preview" className="max-h-10 max-w-[80%] object-contain" />
        </div>
      )}
      <div className={row}>
        <span className="w-16 shrink-0">Position</span>
        <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-hover p-0.5">
          {MARK_POS.map((p) => (
            <button key={p} aria-label={`Position ${POS_LABEL[p]}`} title={POS_LABEL[p]} onClick={() => P({ pos: p })} className={`h-5 w-5 rounded ${o.pos === p ? "bg-accent" : "hover:bg-line"}`}>
              <span className={`mx-auto block h-1.5 w-1.5 rounded-full ${o.pos === p ? "bg-on-accent" : "bg-muted"}`} />
            </button>
          ))}
        </div>
        <button aria-pressed={o.pos === "tile"} onClick={() => P({ pos: "tile" })} className={`ml-auto rounded-lg px-2.5 py-1 text-[11px] font-medium ${o.pos === "tile" ? "bg-accent text-on-accent" : "bg-hover text-fg"}`}>Tile across page</button>
      </div>
      {slider("Size", o.size, 4, 90, (v) => P({ size: v }), (v) => `${v}%`)}
      {slider("Opacity", Math.round(o.opacity * 100), 5, 100, (v) => P({ opacity: v / 100 }), (v) => `${v}%`)}
      {slider("Rotation", o.rotation, -90, 90, (v) => P({ rotation: v }), (v) => `${v}°`)}
      {o.pos !== "tile" && slider("Margin", o.margin, 0, 20, (v) => P({ margin: v }), (v) => `${v}%`)}
      <label className={row}>
        <span className="w-16 shrink-0">Pages</span>
        <input value={o.pages} onChange={(e) => P({ pages: e.target.value })} placeholder={total > 1 ? `All (or 1-3, ${total})` : "All (or 1-3, 5)"} aria-label="Pages to watermark"
          className="min-w-0 flex-1 rounded-lg border border-line bg-transparent px-2 py-1 text-fg outline-none focus:border-accent" />
      </label>
      <p className="mt-2 text-[10.5px] leading-snug text-muted">
        Size is a share of the page width. Leave pages empty for every page{total ? ` (${total})` : ""}. Runs on this device; you get one new PDF.
      </p>
      <button disabled={!ready} onClick={() => onRun(o)} className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50">
        Add watermark
      </button>
    </div>
  );
}
