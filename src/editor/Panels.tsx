import {
  AtSign,
  FileText,
  Code2,
  Globe,
  LayoutGrid,
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  GripVertical,
  ImageIcon,
  Lock,
  LockOpen,
  Minus,
  Pencil,
  PenTool,
  Search,
  Shapes,
  Smile,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ElementView } from "./ElementView";
import { type ExportBg, type ExportFormat, runExport } from "./exporter";
import { type LucideEntry, type MaterialStyle, loadLucide, loadMaterial, lucideIcon, materialIcon, materialUrl } from "./icons";
import { type El, type Project, db, elLabel, unionBounds } from "./model";

const panel = "ed-glass rounded-2xl border border-line bg-panel/95 shadow-soft backdrop-blur ed-glass";

// ---------------- Icon picker ----------------
export type PickedIcon = { set: "lucide" | "material"; icon: string; viewBox: string; body: string };

export function IconPicker({ onPick, onClose }: { onPick: (i: PickedIcon) => void; onClose: () => void }) {
  const [set, setSet] = useState<"lucide" | "material">("lucide");
  const [q, setQ] = useState("");
  const [lucide, setLucide] = useState<LucideEntry[] | null>(null);
  const [material, setMaterial] = useState<[string, string][] | null>(null);
  const [mStyle, setMStyle] = useState<MaterialStyle>("outlined");
  const [filled, setFilled] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const LIMIT = 240;

  useEffect(() => {
    if (set === "lucide" && !lucide) loadLucide().then(setLucide);
    if (set === "material" && !material) loadMaterial().then(setMaterial);
  }, [set, lucide, material]);

  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (set === "lucide") {
      if (!lucide) return [];
      const qq = query.replace(/\s+/g, "-");
      if (!qq) return lucide.slice(0, LIMIT);
      const hits = lucide.filter((e) => e.search.includes(qq));
      // Exact and prefix matches first.
      const rank = (e: LucideEntry) => (e.label === qq ? 0 : e.search.split(" ").some((s) => s === qq) ? 1 : e.label.startsWith(qq) ? 2 : 3);
      return hits.sort((a, b) => rank(a) - rank(b)).slice(0, LIMIT);
    }
    if (!material) return [];
    const qq = query.replace(/[\s-]+/g, "_");
    return material
      .filter(([n, tags]) => !query || n.includes(qq) || tags.toLowerCase().includes(query))
      .slice(0, LIMIT);
  }, [set, lucide, material, query]);

  const pick = async (key: string, run: () => Promise<{ viewBox: string; body: string }>) => {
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

  return (
    <div className={`${panel} flex h-[min(520px,80vh)] w-[min(360px,86vw)] flex-col p-3 max-sm:h-[min(440px,55vh)] max-sm:w-full`} onPointerDown={(e) => e.stopPropagation()}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex rounded-xl bg-hover p-0.5 text-xs">
          {(["lucide", "material"] as const).map((s) => (
            <button key={s} onClick={() => setSet(s)} className={`rounded-lg px-3 py-1.5 font-medium ${set === s ? "bg-accent text-on-accent" : "text-muted hover:text-fg"}`}>
              {s === "lucide" ? "Lucide" : "Material Symbols"}
            </button>
          ))}
        </div>
        <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg" aria-label="Close icons">
          <X size={16} />
        </button>
      </div>
      <label className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-field px-2.5 py-1.5">
        <Search size={14} className="text-muted" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons…" className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted/60" />
      </label>
      {set === "material" && (
        <div className="mb-2 flex items-center gap-1 text-xs">
          {(["outlined", "rounded", "sharp"] as const).map((s) => (
            <button key={s} onClick={() => setMStyle(s)} className={`rounded-lg px-2 py-1 capitalize ${mStyle === s ? "bg-accent text-on-accent" : "bg-hover text-muted hover:text-fg"}`}>
              {s}
            </button>
          ))}
          <button onClick={() => setFilled(!filled)} className={`ml-auto rounded-lg px-2 py-1 ${filled ? "bg-accent text-on-accent" : "bg-hover text-muted hover:text-fg"}`}>
            Filled
          </button>
        </div>
      )}
      {err && <p className="mb-2 text-xs text-danger">{err}</p>}
      <div className="grid flex-1 auto-rows-[44px] grid-cols-6 gap-1 overflow-y-auto pr-1">
        {(set === "lucide" && !lucide) || (set === "material" && !material) ? (
          <p className="col-span-6 p-4 text-center text-xs text-muted">Loading icons…</p>
        ) : results.length === 0 ? (
          <p className="col-span-6 p-4 text-center text-xs text-muted">No icons match “{q}”.</p>
        ) : set === "lucide" ? (
          (results as LucideEntry[]).map((e) => (
            <button
              key={e.name}
              title={e.label}
              disabled={!!busy}
              onClick={() => pick(e.label, () => lucideIcon(e))}
              className="flex items-center justify-center rounded-lg text-fg hover:bg-hover"
            >
              <e.Comp size={22} />
            </button>
          ))
        ) : (
          (results as [string, string][]).map(([n]) => (
            <button
              key={n}
              title={n.replace(/_/g, " ")}
              disabled={!!busy}
              onClick={() => pick(n, () => materialIcon(n, mStyle, filled))}
              className={`flex items-center justify-center rounded-lg hover:bg-hover ${busy === n ? "animate-pulse" : ""}`}
            >
              <span
                className="block h-6 w-6 bg-fg"
                style={{ mask: `url(${materialUrl(n, mStyle, filled)}) center/contain no-repeat`, WebkitMask: `url(${materialUrl(n, mStyle, filled)}) center/contain no-repeat` }}
              />
            </button>
          ))
        )}
      </div>
      <p className="mt-2 text-[11px] text-muted/70">
        {results.length >= LIMIT ? `Showing the first ${LIMIT} — search to narrow down.` : `${results.length} icons`}
      </p>
    </div>
  );
}

// ---------------- Layers ----------------
const TYPE_ICON: Record<El["type"], typeof Type> = { text: Type, shape: Shapes, line: Minus, pen: PenTool, image: ImageIcon, icon: Smile, xcard: AtSign, webmeta: Globe, webicons: LayoutGrid, webhtml: Code2, doc: FileText };

export function LayersPanel(props: {
  elements: El[];
  selected: string[];
  onSelect: (id: string, additive: boolean) => void;
  onPatch: (id: string, patch: Partial<El>) => void;
  onReorder: (id: string, toIndex: number) => void;
  onStep: (dir: 1 | -1) => void;
  onClose: () => void;
}) {
  const { elements, selected } = props;
  const [renaming, setRenaming] = useState<string | null>(null);
  const layerCancel = useRef(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const rows = [...elements].reverse(); // top-most first
  return (
    <div className={`${panel} flex max-h-[min(560px,70vh)] w-64 flex-col p-2 max-sm:max-h-[60vh] max-sm:w-full`} onPointerDown={(e) => e.stopPropagation()}>
      <div className="mb-1 flex items-center justify-between px-1.5 py-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Layers</span>
        <div className="flex items-center gap-0.5">
          <SmallBtn title="Bring forward" disabled={!selected.length} onClick={() => props.onStep(1)}><ArrowUp size={14} /></SmallBtn>
          <SmallBtn title="Send backward" disabled={!selected.length} onClick={() => props.onStep(-1)}><ArrowDown size={14} /></SmallBtn>
          <SmallBtn title="Close layers" onClick={props.onClose}><X size={14} /></SmallBtn>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {rows.length === 0 && <p className="p-3 text-center text-xs text-muted">Nothing on the board yet.</p>}
        {rows.map((el, i) => {
          const Icon = TYPE_ICON[el.type];
          const sel = selected.includes(el.id);
          const targetIndex = elements.length - 1 - i;
          return (
            <div
              key={el.id}
              data-row={i}
              draggable={renaming !== el.id}
              onDragStart={(e) => {
                setDragId(el.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                setOverIdx(i);
              }}
              onDragEnd={() => {
                setDragId(null);
                setOverIdx(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && dragId !== el.id) props.onReorder(dragId, targetIndex);
                setDragId(null);
                setOverIdx(null);
              }}
              onClick={(e) => props.onSelect(el.id, e.shiftKey || e.metaKey || e.ctrlKey)}
              onDoubleClick={() => setRenaming(el.id)}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                sel ? "bg-accent/20 text-fg" : "text-muted hover:bg-hover hover:text-fg"
              } ${overIdx === i && dragId !== el.id ? "ring-1 ring-accent" : ""} ${el.hidden ? "opacity-50" : ""}`}
            >
              <span
                title="Drag to reorder"
                aria-label="Drag to reorder"
                className="-ml-1 hidden shrink-0 cursor-grab touch-none rounded p-1 text-muted/70 pointer-coarse:block"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => {
                  // Touch-friendly reorder: HTML5 drag-and-drop doesn't fire for touch.
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragId(el.id);
                }}
                onPointerMove={(e) => {
                  if (dragId !== el.id) return;
                  const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-row]");
                  setOverIdx(row ? Number(row.dataset.row) : null);
                }}
                onPointerUp={() => {
                  if (dragId === el.id && overIdx !== null && overIdx !== i) props.onReorder(el.id, elements.length - 1 - overIdx);
                  setDragId(null);
                  setOverIdx(null);
                }}
                onPointerCancel={() => {
                  setDragId(null);
                  setOverIdx(null);
                }}
              >
                <GripVertical size={14} />
              </span>
              <Icon size={14} className="shrink-0" />
              {renaming === el.id ? (
                <input
                  autoFocus
                  defaultValue={elLabel(el)}
                  onClick={(e) => e.stopPropagation()}
                  onFocus={() => (layerCancel.current = false)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    if (e.key === "Escape") {
                      layerCancel.current = true;
                      setRenaming(null);
                    }
                  }}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    const cancelled = layerCancel.current;
                    layerCancel.current = false;
                    // Only record an undo step when the name actually changed.
                    if (!cancelled && v !== elLabel(el) && (v || undefined) !== el.name) props.onPatch(el.id, { name: v || undefined });
                    setRenaming(null);
                  }}
                  className="min-w-0 flex-1 rounded bg-field px-1 text-fg outline-none ring-1 ring-accent"
                />
              ) : (
                <span className="min-w-0 flex-1 truncate">{elLabel(el)}</span>
              )}
              <button
                title={el.locked ? "Unlock" : "Lock"}
                onClick={(e) => {
                  e.stopPropagation();
                  props.onPatch(el.id, { locked: !el.locked });
                }}
                className={`rounded p-0.5 hover:text-fg pointer-coarse:p-1.5 ${el.locked ? "text-accent" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"}`}
              >
                {el.locked ? <Lock size={13} /> : <LockOpen size={13} />}
              </button>
              <button
                title={el.hidden ? "Show" : "Hide"}
                onClick={(e) => {
                  e.stopPropagation();
                  props.onPatch(el.id, { hidden: !el.hidden });
                }}
                className={`rounded p-0.5 hover:text-fg pointer-coarse:p-1.5 ${el.hidden ? "text-accent" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"}`}
              >
                {el.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
          );
        })}
      </div>
      <p className="px-1.5 pt-1 text-[11px] text-muted/70">Drag (or the grip on touch) to reorder · double-click to rename</p>
    </div>
  );
}

function SmallBtn({ title, onClick, disabled, children }: { title: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button title={title} aria-label={title} onClick={onClick} disabled={disabled} className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg disabled:opacity-30">
      {children}
    </button>
  );
}

// ---------------- Projects ----------------
function Thumb({ els }: { els: El[] }) {
  const vis = els.filter((e) => !e.hidden);
  const b = unionBounds(vis);
  if (!b) return <div className="flex h-full items-center justify-center text-xs text-muted/60">Empty</div>;
  const pad = Math.max(b.w, b.h) * 0.08 + 8;
  return (
    <svg className="h-full w-full" viewBox={`${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`} preserveAspectRatio="xMidYMid meet">
      {vis.map((el) => (
        <ElementView key={el.id} el={el} exporting />
      ))}
    </svg>
  );
}

export function ProjectsDialog(props: {
  currentId: string | null;
  onOpen: (p: Project) => void;
  onNew: () => void;
  onDeleted: (id: string) => void;
  onRenamed: (id: string, name: string) => void;
  onClose: () => void;
}) {
  const [list, setList] = useState<Project[] | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const refresh = () => db().projects.orderBy("updatedAt").reverse().toArray().then(setList);
  useEffect(() => {
    refresh();
  }, []);
  const renameCancel = useRef(false);
  const rename = async (p: Project, name: string) => {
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
  const del = async (p: Project) => {
    await db().projects.delete(p.id);
    setConfirmDel(null);
    props.onDeleted(p.id);
    refresh();
  };
  const fmt = (t: number) => new Date(t).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <Modal title="Your boards" onClose={props.onClose} wide>
      <p className="-mt-2 mb-4 text-sm text-muted">Saved in this browser only. Nothing is uploaded.</p>
      <div className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3">
        <button onClick={props.onNew} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-muted hover:border-accent hover:text-accent">
          <FilePlus2 size={24} />
          <span className="text-sm font-medium">New board</span>
        </button>
        {list?.map((p) => (
          <div key={p.id} className={`group flex flex-col overflow-hidden rounded-xl border bg-field ${p.id === props.currentId ? "border-accent" : "border-line"}`}>
            <button onClick={() => props.onOpen(p)} className="h-28 bg-canvas p-2" title="Open board">
              <Thumb els={p.elements ?? []} />
            </button>
            <div className="flex items-center gap-1 px-3 py-2">
              <div className="min-w-0 flex-1">
                {renaming === p.id ? (
                  <input
                    autoFocus
                    defaultValue={p.name}
                    data-own-escape
                    onFocus={() => (renameCancel.current = false)}
                    onKeyDown={(e) => {
                      // Enter commits through blur, so the name is written exactly once.
                      if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        renameCancel.current = true;
                        setRenaming(null);
                      }
                    }}
                    onBlur={(e) => {
                      if (renameCancel.current) {
                        renameCancel.current = false;
                        return;
                      }
                      rename(p, e.target.value);
                    }}
                    className="w-full rounded bg-panel px-1 text-sm text-fg outline-none ring-1 ring-accent"
                  />
                ) : (
                  <p className="truncate text-sm font-medium text-fg">{p.name}</p>
                )}
                <p className="text-[11px] text-muted/80">
                  {p.id === props.currentId ? "Open now · " : ""}
                  {fmt(p.updatedAt)} · {(p.elements ?? []).length} items
                </p>
              </div>
              {confirmDel === p.id ? (
                <>
                  <button onClick={() => del(p)} className="rounded-md bg-danger px-2 py-1 text-xs font-medium text-on-accent">Delete</button>
                  <button onClick={() => setConfirmDel(null)} className="rounded-md px-1.5 py-1 text-xs text-muted hover:text-fg">Keep</button>
                </>
              ) : (
                <>
                  <SmallBtn title="Rename" onClick={() => setRenaming(p.id)}><Pencil size={14} /></SmallBtn>
                  <SmallBtn title="Delete" onClick={() => setConfirmDel(p.id)}><Trash2 size={14} /></SmallBtn>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ---------------- Export ----------------
export function ExportDialog(props: { elements: El[]; selected: string[]; themeBg: string; name: string; onClose: () => void }) {
  const [format, setFormat] = useState<ExportFormat>("png");
  const [bg, setBg] = useState<ExportBg>("theme");
  const [scale, setScale] = useState(2);
  const [onlySel, setOnlySel] = useState(props.selected.length > 0);
  const [state, setState] = useState<{ busy?: boolean; msg?: string; err?: boolean }>({});
  const els = onlySel ? props.elements.filter((e) => props.selected.includes(e.id)) : props.elements;
  const visible = els.filter((e) => !e.hidden);
  const go = async () => {
    setState({ busy: true });
    try {
      await runExport({ els: visible, format, bg, themeBg: props.themeBg, scale, name: props.name });
      setState({ msg: format === "clipboard" ? "Copied to the clipboard as PNG." : "Export downloaded." });
    } catch (e) {
      setState({ err: true, msg: format === "clipboard" ? "The browser blocked clipboard access. Try PNG download instead." : `Export failed: ${(e as Error).message}` });
    }
  };
  const bgSwatch: Record<ExportBg, string> = {
    theme: props.themeBg,
    transparent: "repeating-conic-gradient(#888 0 25%, #ccc 0 50%) 0 0/8px 8px",
    white: "#ffffff",
    black: "#000000",
  };
  return (
    <Modal title="Export" onClose={props.onClose}>
      <div className="space-y-4">
        <Field label="Format">
          {(["png", "webp", "svg", "clipboard"] as const).map((f) => (
            <Chip key={f} on={format === f} onClick={() => setFormat(f)}>
              {f === "clipboard" ? <span className="flex items-center gap-1"><Copy size={12} /> Clipboard</span> : f.toUpperCase()}
            </Chip>
          ))}
        </Field>
        <Field label="Background">
          {(["theme", "transparent", "white", "black"] as const).map((b) => (
            <Chip key={b} on={bg === b} onClick={() => setBg(b)}>
              <span className="flex items-center gap-1.5 capitalize">
                <span className="h-3 w-3 rounded-full border border-fg/30" style={{ background: bgSwatch[b] }} />
                {b}
              </span>
            </Chip>
          ))}
        </Field>
        {format !== "svg" && (
          <Field label="Scale">
            {[1, 2, 3].map((s) => (
              <Chip key={s} on={scale === s} onClick={() => setScale(s)}>{s}×</Chip>
            ))}
          </Field>
        )}
        {props.selected.length > 0 && (
          <Field label="Content">
            <Chip on={onlySel} onClick={() => setOnlySel(true)}>Selection ({props.selected.length})</Chip>
            <Chip on={!onlySel} onClick={() => setOnlySel(false)}>Whole board</Chip>
          </Field>
        )}
        <p className="text-xs text-muted">Fonts and images are embedded, so the file looks the same anywhere.</p>
        <button
          onClick={go}
          disabled={state.busy || !visible.length}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
        >
          {format === "clipboard" ? <Copy size={16} /> : <Download size={16} />}
          {state.busy ? "Exporting…" : !visible.length ? "Nothing to export" : format === "clipboard" ? "Copy PNG" : `Download ${format.toUpperCase()}`}
        </button>
        {state.msg && <p className={`text-center text-xs ${state.err ? "text-danger" : "text-accent"}`}>{state.msg}</p>}
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-lg px-3 py-1.5 text-sm ${on ? "bg-accent text-on-accent" : "bg-hover text-fg hover:ring-1 hover:ring-line"}`}>
      {children}
    </button>
  );
}

export function Modal({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Inputs that handle Escape themselves (e.g. renaming a board) only cancel their edit.
        if ((e.target as HTMLElement | null)?.closest?.("[data-own-escape]")) return;
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#151915]/35 p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`${panel} w-full ${wide ? "max-w-3xl" : "max-w-sm"} p-5`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif-display text-3xl leading-none tracking-tight text-fg">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
