// Header & footer panel on a PDF card: left / centre / right text per row with {page} {total} {date}, size, colour, margin, start page.
import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import type { DocEl, PdfHfOpts } from "./model";
import { PDF_HF_DEFAULT, hfDate, hfEmpty, hfFill } from "./pdf-headfoot";

// Last-used options survive closing the panel (and switching cards).
let last: PdfHfOpts = PDF_HF_DEFAULT;

const SLOTS = ["Left", "Centre", "Right"] as const;
const TOKENS = ["{page}", "{total}", "{date}"] as const;

export default function PdfHfPanel({ el, left, top, width, onBack, onRun }: {
  el: DocEl; left: number; top: number; width: number; onBack: () => void; onRun: (o: PdfHfOpts) => void;
}) {
  const [o, setO] = useState<PdfHfOpts>(last);
  const P = (p: Partial<PdfHfOpts>) => setO((v) => (last = { ...v, ...p }));
  const total = el.count?.unit === "page" ? el.count.n : 0;
  // The slot a token chip inserts into: the last one focused, at its caret.
  const focus = useRef<{ row: "header" | "footer"; i: number; input: HTMLInputElement | null }>({ row: "footer", i: 1, input: null });
  const setSlot = (row: "header" | "footer", i: number, t: string) => {
    const next = [...o[row]] as [string, string, string];
    next[i] = t;
    P({ [row]: next } as Partial<PdfHfOpts>);
  };
  const insert = (tok: string) => {
    const f = focus.current;
    const cur = o[f.row][f.i];
    const at = f.input && document.activeElement === f.input ? f.input.selectionStart ?? cur.length : cur.length;
    setSlot(f.row, f.i, (cur.slice(0, at) + tok + cur.slice(at)).slice(0, 120));
    requestAnimationFrame(() => {
      f.input?.focus();
      f.input?.setSelectionRange(at + tok.length, at + tok.length);
    });
  };
  const rowCls = "mt-2 flex items-center gap-2 text-[12px] text-fg";
  const input = "min-w-0 flex-1 rounded-lg border border-line bg-transparent px-1.5 py-1 text-[12px] text-fg outline-none focus:border-accent";
  const slots = (row: "header" | "footer", label: string) => (
    <div className="mt-2">
      <div className="mb-1 text-[11px] font-medium text-muted">{label}</div>
      <div className="flex gap-1">
        {SLOTS.map((s, i) => (
          <input key={s} value={o[row][i]} maxLength={120} placeholder={s} aria-label={`${label} ${s.toLowerCase()}`}
            onFocus={(e) => (focus.current = { row, i, input: e.currentTarget })}
            onChange={(e) => setSlot(row, i, e.target.value)}
            className={`${input} ${i === 1 ? "text-center" : i === 2 ? "text-right" : ""}`} />
        ))}
      </div>
    </div>
  );
  const slider = (label: string, value: number, min: number, max: number, set: (v: number) => void, fmt: (v: number) => string) => (
    <label className={rowCls}>
      <span className="w-16 shrink-0">{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="min-w-0 flex-1 accent-accent" />
      <span className="w-12 shrink-0 text-right tabular-nums text-muted">{fmt(value)}</span>
    </label>
  );
  const firstPage = Math.max(o.skipFirst ? 2 : 1, o.start);
  const sample = [...o.footer, ...o.header].find((t) => t.trim());
  const preview = sample ? hfFill(sample, firstPage, total || firstPage, hfDate()) : "";
  return (
    <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel p-2.5 shadow-soft" style={{ left, top, width }} role="dialog" aria-label="Header and footer" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1 pb-0.5">
        <button aria-label="Back" onClick={onBack} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
          <ArrowLeft size={14} />
        </button>
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Header & footer</span>
      </div>
      {slots("header", "Header")}
      {slots("footer", "Footer")}
      <div className="mt-2 flex items-center gap-1 text-[11px] text-muted">
        <span className="mr-0.5">Insert</span>
        {TOKENS.map((t) => (
          <button key={t} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(t)} className="rounded-md bg-hover px-1.5 py-0.5 font-mono text-[11px] text-fg hover:bg-line">{t}</button>
        ))}
      </div>
      {slider("Font size", o.size, 6, 24, (v) => P({ size: v }), (v) => `${v} pt`)}
      {slider("Margin", o.margin, 8, 72, (v) => P({ margin: v }), (v) => `${v} pt`)}
      <div className={rowCls}>
        <span className="w-16 shrink-0">Colour</span>
        <input type="color" value={o.color} onChange={(e) => P({ color: e.target.value })} aria-label="Text colour" className="h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" />
        <label className="ml-auto flex items-center gap-1.5">
          Start page
          <input type="number" min={1} max={total || undefined} value={o.start} onChange={(e) => P({ start: Math.max(1, Math.round(Number(e.target.value)) || 1) })} aria-label="Start page"
            className="w-14 rounded-lg border border-line bg-transparent px-1.5 py-1 text-fg outline-none focus:border-accent" />
        </label>
      </div>
      <label className={`${rowCls} cursor-pointer`}>
        <span className="flex-1">Skip first page <span className="text-muted">(cover)</span></span>
        <button role="switch" aria-checked={o.skipFirst} aria-label="Skip first page" onClick={() => P({ skipFirst: !o.skipFirst })}
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${o.skipFirst ? "bg-accent" : "bg-line"}`}>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${o.skipFirst ? "left-[18px]" : "left-0.5"}`} />
        </button>
      </label>
      <p className="mt-2 text-[10.5px] leading-snug text-muted">
        {preview ? <>Page {firstPage} will read “{preview.slice(0, 40)}”. </> : null}
        {"{page}"} is the page number{total ? `, {total} is ${total}` : ""}. Runs on this device; you get one new PDF.
      </p>
      <button disabled={hfEmpty(o) || (total > 0 && firstPage > total)} onClick={() => onRun(o)} className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50">
        Add header & footer
      </button>
    </div>
  );
}
