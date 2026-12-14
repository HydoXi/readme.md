import { ChevronDown, Search, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type FontCat, type FontInfo, WEIGHT_NAMES, ensurePreview, getRecent, loadCatalog } from "./fonts";

const CATS: { id: FontCat | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sans", label: "Sans" },
  { id: "serif", label: "Serif" },
  { id: "display", label: "Display" },
  { id: "handwriting", label: "Handwriting" },
  { id: "mono", label: "Mono" },
];
const ROW = 36;

type Row = { kind: "head"; label: string } | { kind: "font"; f: FontInfo };

export function FontPicker({
  family,
  weight,
  theme,
  onFamily,
  onWeight,
}: {
  family: string;
  weight: number;
  theme: string;
  onFamily: (f: FontInfo) => void;
  onWeight: (w: number) => void;
}) {
  const [fonts, setFonts] = useState<FontInfo[] | null>(null);
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    loadCatalog().then(setFonts);
  }, []);
  const info = fonts?.find((f) => f.family === family);
  const weights = info?.weights ?? [400];

  return (
    <div className="flex items-center gap-1">
      <button
        ref={btnRef}
        onClick={() => setOpen((o) => !o)}
        className="flex max-w-44 items-center gap-1 rounded-lg border border-line bg-field px-2 py-1 text-xs text-fg outline-none hover:border-accent/60"
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Font"
      >
        <span className="truncate" style={{ fontFamily: `"${family}", sans-serif` }}>{family}</span>
        <ChevronDown size={12} className="shrink-0 text-muted" />
      </button>
      {weights.length > 1 && (
        <select
          value={weights.includes(weight) ? weight : 400}
          onChange={(e) => onWeight(+e.target.value)}
          className="rounded-lg border border-line bg-field px-1.5 py-1 text-xs text-fg outline-none"
          aria-label="Font weight"
          title="Font weight"
        >
          {weights.map((w) => (
            <option key={w} value={w}>
              {WEIGHT_NAMES[w] ?? w}
            </option>
          ))}
        </select>
      )}
      {open && (
        <Popover
          anchor={btnRef.current}
          fonts={fonts}
          family={family}
          theme={theme}
          onClose={() => setOpen(false)}
          onPick={(f) => {
            onFamily(f);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Popover({
  anchor,
  fonts,
  family,
  theme,
  onClose,
  onPick,
}: {
  anchor: HTMLElement | null;
  fonts: FontInfo[] | null;
  family: string;
  theme: string;
  onClose: () => void;
  onPick: (f: FontInfo) => void;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<FontCat | "all">("all");
  const [scroll, setScroll] = useState(0);
  const [pos, setPos] = useState({ left: 8, top: 60, width: 320, height: 420 });
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recent = useMemo(getRecent, []);

  useLayoutEffect(() => {
    const place = () => {
      const r = anchor?.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      const width = Math.min(320, vw - 16);
      const top = Math.min((r?.bottom ?? 56) + 6, vh - 260);
      const left = Math.max(8, Math.min((r?.left ?? 8), vw - width - 8));
      setPos({ left, top, width, height: Math.max(240, Math.min(440, vh - top - 8)) });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [anchor]);

  useEffect(() => {
    // Don't pop the phone keyboard over the list; focus search on desktop only.
    if (!window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus();
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!boxRef.current?.contains(t) && !anchor?.contains(t)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
    };
  }, [anchor, onClose]);

  const rows = useMemo<Row[]>(() => {
    if (!fonts) return [];
    const needle = q.trim().toLowerCase();
    const match = (f: FontInfo) => (cat === "all" || f.category === cat) && (!needle || f.family.toLowerCase().includes(needle));
    const hits = fonts.filter(match);
    if (needle) hits.sort((a, b) => +!a.family.toLowerCase().startsWith(needle) - +!b.family.toLowerCase().startsWith(needle));
    const out: Row[] = [];
    if (!needle) {
      const rec = recent.map((r) => fonts.find((f) => f.family === r)).filter((f): f is FontInfo => !!f && match(f));
      if (rec.length) {
        out.push({ kind: "head", label: "Recently used" });
        rec.forEach((f) => out.push({ kind: "font", f }));
        out.push({ kind: "head", label: cat === "all" ? "All fonts" : CATS.find((c) => c.id === cat)!.label });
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
    // Lazily fetch preview glyphs only for rows on screen (debounced while flinging).
    const t = setTimeout(() => visible.forEach((r) => r.kind === "font" && ensurePreview(r.f.family)), 80);
    return () => clearTimeout(t);
  }, [start, end, rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const firstFont = rows.find((r): r is Extract<Row, { kind: "font" }> => r.kind === "font");

  return createPortal(
    <div className={`ui-${theme}`}>
      <div
        ref={boxRef}
        role="dialog"
        aria-label="Choose a font"
        className="fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-line bg-panel text-fg shadow-soft"
        style={pos}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <Search size={14} className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && firstFont) onPick(firstFont.f);
              if (e.key === "Escape") onClose();
            }}
            placeholder={fonts ? `Search ${fonts.length.toLocaleString()} fonts` : "Loading fonts…"}
            className="min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-sm"
            aria-label="Search fonts"
          />
          <button onClick={onClose} aria-label="Close" className="rounded-md p-0.5 text-muted hover:bg-hover hover:text-fg">
            <X size={14} />
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b border-line px-2 py-1.5 [scrollbar-width:none]">
          {CATS.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`shrink-0 rounded-lg px-2 py-1 text-xs font-medium ${cat === c.id ? "bg-accent text-on-accent" : "text-muted hover:bg-hover hover:text-fg"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div ref={listRef} className="relative flex-1 overflow-y-auto overscroll-contain" onScroll={(e) => setScroll(e.currentTarget.scrollTop)} role="listbox">
          {fonts && !rows.length && <p className="p-4 text-center text-sm text-muted">No fonts match “{q}”.</p>}
          <div style={{ height: rows.length * ROW, position: "relative" }}>
            {visible.map((r, i) => {
              const top = (start + i) * ROW;
              if (r.kind === "head")
                return (
                  <p key={`h${start + i}`} className="absolute inset-x-0 flex items-end px-3 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted" style={{ top, height: ROW }}>
                    {r.label}
                  </p>
                );
              const active = r.f.family === family;
              return (
                <button
                  key={`${start + i}-${r.f.family}`}
                  role="option"
                  aria-selected={active}
                  onClick={() => onPick(r.f)}
                  className={`absolute inset-x-0 flex items-center justify-between gap-2 px-3 text-left hover:bg-hover ${active ? "text-accent" : "text-fg"}`}
                  style={{ top, height: ROW }}
                >
                  <span className="truncate text-[17px]" style={{ fontFamily: `"${r.f.family}", system-ui, sans-serif` }}>
                    {r.f.family}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted">{r.f.weights.length > 1 ? `${r.f.weights.length} weights` : ""}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
