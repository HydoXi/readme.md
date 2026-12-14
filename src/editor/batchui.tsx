// Pipelines panel (save / rename / delete / export / import / run) and the batch node cards on the canvas.
import { Check, Download, FileUp, FolderInput, Loader2, Pause, Pencil, Play, Plus, Square, Trash2, TriangleAlert, Upload, Workflow, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type BatchRun, type Chain, accepts, batchRuns, dropEntries, inputLabel, isSlow, parsePipeline, pipelineJson, pipelineName, saveBlob, stepLabel, zipFiles } from "./batch";
import { fmtSize } from "./convert";
import { DOC_ACCEPT } from "./doccard";
import { type Pipeline, type Pt, type View, db, uid } from "./model";

const btn = "flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-muted hover:bg-hover hover:text-fg disabled:opacity-40";

function StepChips({ p }: { p: { input: Pipeline["input"]; steps: Pipeline["steps"] } }) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-muted">
      <span className="rounded-md bg-hover px-1.5 py-0.5">{inputLabel(p.input)}</span>
      {p.steps.map((s, i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="text-muted/60">→</span>
          <span className={`rounded-md px-1.5 py-0.5 ${isSlow(s) ? "bg-ai-tint text-fg" : "bg-accent/20 text-fg"}`}>
            {stepLabel(s).replace(/^→ /, "")}
            {isSlow(s) && <span className="ml-1 text-[10px] text-muted">slow</span>}
          </span>
        </span>
      ))}
    </div>
  );
}

export function PipelinesPanel({ chain, saveAsk, onRun, onClose, showError }: {
  chain: Chain | { error: string } | null;
  /** Bumped by the canvas "Save as pipeline" button: opens the save form. */
  saveAsk: number;
  onRun: (p: Pipeline, files: File[]) => void;
  onClose: () => void;
  showError: (msg: string) => void;
}) {
  const [list, setList] = useState<Pipeline[] | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const pickFor = useRef<Pipeline | null>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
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
  const run = (p: Pipeline, files: File[]) => {
    const ok = files.filter((f) => accepts(p, f));
    if (!ok.length) return showError(p.input === "image" ? "No images in what you dropped" : "No documents in what you dropped");
    if (ok.length < files.length) showError(`Skipped ${files.length - ok.length} file${files.length - ok.length === 1 ? "" : "s"} this pipeline can't take`);
    onRun(p, ok);
  };

  return (
    <div className="pointer-events-auto ed-glass flex max-h-[calc(100vh-7rem)] w-[340px] max-w-[92vw] flex-col rounded-2xl border border-line bg-panel/95 max-sm:max-h-[65vh] max-sm:w-full max-sm:max-w-none shadow-soft backdrop-blur ed-glass">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <span className="flex items-center gap-2 text-sm font-semibold text-fg"><Workflow size={16} /> Pipelines</span>
        <div className="flex items-center gap-1">
          <button className={btn} title="Import a pipeline (.json)" onClick={() => importRef.current?.click()}><Upload size={13} /> Import</button>
          <button onClick={onClose} aria-label="Close" title="Close" className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg"><X size={16} /></button>
        </div>
      </div>

      <div className="border-b border-line px-3 py-2.5">
        {saving !== null && valid ? (
          <form onSubmit={(e) => (e.preventDefault(), save())}>
            <label className="text-[11px] font-medium text-muted">Name this pipeline</label>
            <input
              autoFocus value={saving} onChange={(e) => setSaving(e.target.value)}
              onKeyDown={(e) => (e.stopPropagation(), e.key === "Escape" && setSaving(null))}
              className="mt-1 w-full rounded-xl border border-line bg-hover px-3 py-1.5 text-sm text-fg outline-none focus:border-accent"
            />
            <StepChips p={valid} />
            <div className="mt-2 flex gap-2">
              <button type="submit" disabled={!saving.trim()} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"><Check size={14} /> Save</button>
              <button type="button" onClick={() => setSaving(null)} className="rounded-xl border border-line px-3 text-sm text-fg hover:bg-hover">Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <button
              disabled={!valid}
              onClick={() => valid && setSaving(pipelineName(valid))}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-40"
            >
              <Plus size={14} /> Save selection as pipeline
            </button>
            <p className="mt-1.5 text-[11px] leading-snug text-muted">
              {valid ? <>Selected: {pipelineName(valid)}</> : chain && "error" in chain ? chain.error : "Select the last node of a converter chain (e.g. Image → WebP → AVIF), then save it as a reusable recipe."}
            </p>
          </>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {list === null ? (
          <div className="flex justify-center py-6 text-muted"><Loader2 size={16} className="animate-spin" /></div>
        ) : !list.length ? (
          <p className="px-2 py-5 text-center text-xs text-muted">No pipelines yet.</p>
        ) : (
          list.map((p) => (
            <div
              key={p.id}
              data-pipeline={p.id}
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                e.stopPropagation();
                setOver(p.id);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setOver(null);
                const read = dropEntries(e.dataTransfer);
                read().then((fs) => run(p, fs)).catch(() => showError("Couldn't read the dropped files"));
              }}
              className={`mb-1.5 rounded-xl border px-2.5 py-2 transition-colors ${over === p.id ? "border-accent bg-accent/10" : "border-dashed border-line"}`}
            >
              <div className="flex items-center gap-1">
                {renaming?.id === p.id ? (
                  <input
                    autoFocus value={renaming.name}
                    onChange={(e) => setRenaming({ id: p.id, name: e.target.value })}
                    onBlur={async () => {
                      if (renaming.name.trim()) await db().pipelines.update(p.id, { name: renaming.name.trim().slice(0, 80) });
                      setRenaming(null);
                      reload();
                    }}
                    onKeyDown={(e) => (e.stopPropagation(), e.key === "Enter" && (e.target as HTMLInputElement).blur(), e.key === "Escape" && setRenaming(null))}
                    className="min-w-0 flex-1 rounded-lg border border-accent bg-hover px-2 py-0.5 text-sm text-fg outline-none"
                  />
                ) : (
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg" title={p.name}>{p.name}</span>
                )}
                <button className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg" title="Rename" aria-label="Rename" onClick={() => setRenaming({ id: p.id, name: p.name })}><Pencil size={13} /></button>
                <button className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg" title="Export (.json)" aria-label="Export" onClick={() => saveBlob(pipelineJson(p), `${p.name.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "pipeline"}.json`)}><Download size={13} /></button>
                <button
                  className="rounded-md p-1 text-muted hover:bg-hover hover:text-danger" title="Delete" aria-label="Delete"
                  onClick={async () => {
                    if (!confirm(`Delete the pipeline "${p.name}"?`)) return;
                    await db().pipelines.delete(p.id);
                    reload();
                  }}
                ><Trash2 size={13} /></button>
              </div>
              <StepChips p={p} />
              <div className="mt-2 flex items-center gap-1">
                <span className="flex-1 text-[11px] text-muted/80">{over === p.id ? "Drop to run" : "Drop files or a folder here"}</span>
                <button className={btn} onClick={() => ((pickFor.current = p), filesRef.current?.click())}><FileUp size={13} /> Files</button>
                <button className={btn} onClick={() => ((pickFor.current = p), folderRef.current?.click())}><FolderInput size={13} /> Folder</button>
              </div>
            </div>
          ))
        )}
      </div>

      {[filesRef, folderRef].map((ref, i) => (
        <input
          key={i} ref={ref} type="file" multiple hidden
          accept={i === 0 ? `image/*,${DOC_ACCEPT}` : undefined}
          {...(i === 1 ? { webkitdirectory: "" } : {})}
          onChange={(e) => {
            const fs = [...(e.target.files ?? [])];
            e.target.value = "";
            if (pickFor.current && fs.length) run(pickFor.current, fs);
          }}
        />
      ))}
      <input
        ref={importRef} type="file" accept=".json,application/json" hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            await db().pipelines.put(await parsePipeline(f));
            reload();
          } catch (err) {
            showError((err as Error).message);
          }
        }}
      />
    </div>
  );
}

// ---------- batch node cards ----------
export function BatchCards({ view, color }: { view: View; color: string }) {
  const runs = useSyncExternalStore(batchRuns.subscribe, batchRuns.list, batchRuns.list);
  return (
    <>
      {runs.map((r) => (
        <BatchCard key={r.id} run={r} view={view} color={color} />
      ))}
    </>
  );
}

function BatchCard({ run, view, color }: { run: BatchRun; view: View; color: string }) {
  useSyncExternalStore(run.subscribe, run.version, run.version);
  const drag = useRef<{ x: number; y: number; at: Pt } | null>(null);
  const left = run.at.x * view.zoom + view.x, top = run.at.y * view.zoom + view.y;
  if (left > window.innerWidth + 50 || top > window.innerHeight + 50 || left < -420 || top < -600) return null;
  const c = run.counts;
  const N = run.items.length;
  const pct = N ? (c.finished / N) * 100 : 0;
  const live = run.state === "running" || run.state === "paused";
  const pctSaved = c.inB ? Math.round((1 - c.outB / c.inB) * 100) : 0;
  return (
    <div
      className="pointer-events-auto absolute w-[340px] rounded-2xl border-2 bg-panel/95 text-fg shadow-soft backdrop-blur ed-glass"
      style={{ left, top, borderColor: color }}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      data-batch={run.id}
    >
      <div
        className="flex cursor-grab items-center gap-2 border-b border-line px-3 py-2 active:cursor-grabbing"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, at: run.at };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) batchRuns.move(run, { x: d.at.x + (e.clientX - d.x) / view.zoom, y: d.at.y + (e.clientY - d.y) / view.zoom });
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <Workflow size={15} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{run.pipeline.name}</div>
          <div className="text-[11px] text-muted">Batch · {run.workers} worker{run.workers === 1 ? "" : "s"}</div>
        </div>
        <button onClick={() => (!live || confirm("Stop this batch and close it?")) && batchRuns.close(run)} title="Close" aria-label="Close batch" className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg"><X size={15} /></button>
      </div>

      <div className="px-3 py-2.5">
        <div className="flex items-baseline justify-between text-[12px] tabular-nums">
          <span className="font-semibold">{c.finished}/{N}{run.state === "paused" ? " · paused" : run.state === "canceled" ? " · canceled" : run.state === "done" ? " · done" : ""}</span>
          {c.failed > 0 && <span className="flex items-center gap-1 text-danger"><TriangleAlert size={12} /> {c.failed} failed</span>}
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-hover" role="progressbar" aria-valuenow={c.finished} aria-valuemax={N}>
          <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, background: color }} />
        </div>
        <div className="mt-1.5 text-[12px] tabular-nums text-muted" data-batch-total>
          {c.done} file{c.done === 1 ? "" : "s"} · {fmtSize(c.inB)} → {fmtSize(c.outB)}
          {/* Only savings get a %: converters (PDF → images, → ZIP) grow files by design, and "+5000%" reads as an error. */}
          {c.inB > 0 && pctSaved > 0 && <span className="text-ok"> · −{pctSaved}%</span>}
        </div>

        <div className="mt-2 flex gap-1.5">
          {live && (
            <>
              <button onClick={() => (run.state === "paused" ? run.play() : run.pause())} className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[12px] font-medium hover:bg-hover">
                {run.state === "paused" ? <><Play size={12} /> Resume</> : <><Pause size={12} /> Pause</>}
              </button>
              <button onClick={() => run.cancel()} className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[12px] font-medium hover:bg-hover"><Square size={11} /> Cancel</button>
            </>
          )}
          <button
            disabled={!c.done || !!run.zipping}
            onClick={async () => saveBlob(await run.zip(), `${run.pipeline.name.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "batch"}.zip`)}
            className="ml-auto flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-semibold text-on-accent hover:brightness-105 disabled:opacity-40"
            style={{ background: color }}
          >
            {run.zipping ? <><Loader2 size={12} className="animate-spin" /> {run.zipping}</> : <><Download size={12} /> Download ZIP</>}
          </button>
        </div>
      </div>

      <div className="max-h-56 overflow-y-auto border-t border-line px-1.5 py-1">
        {run.items.map((it, i) => (
          <div key={i} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-[11px] hover:bg-hover">
            <span className="w-3 shrink-0">
              {it.status === "running" ? <Loader2 size={11} className="animate-spin" /> : it.status === "done" ? <Check size={11} className="text-ok" /> : it.status === "error" ? <TriangleAlert size={11} className="text-danger" /> : <span className="block h-1.5 w-1.5 rounded-full bg-muted/40" />}
            </span>
            <span className="min-w-0 flex-1 truncate" title={it.error ? `${it.name}: ${it.error}` : it.name}>{it.outName ?? it.name}</span>
            <span className="max-w-[55%] shrink-0 truncate tabular-nums text-muted">
              {it.status === "done" ? `${fmtSize(it.inSize)} → ${fmtSize((it.outs ?? []).reduce((a, o) => a + o.blob.size, 0) || it.out!.size)}` : it.status === "error" ? it.error : it.status === "running" ? it.step : it.status === "canceled" ? "canceled" : fmtSize(it.inSize)}
            </span>
            {it.status === "done" && (
              <button title="Download" aria-label={`Download ${it.outName}`} onClick={async () => (it.outs && it.outs.length > 1 ? saveBlob(await zipFiles(it.outs.map((o) => ({ ...o, name: o.name.split("/").pop()! }))), `${it.outName!.split("/").pop()!.replace(/ \(\d+ files\)$/, "")}.zip`) : saveBlob(it.out!, it.outName!.split("/").pop()!))} className="shrink-0 rounded p-0.5 text-muted hover:text-fg"><Download size={11} /></button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
