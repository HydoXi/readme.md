// Tool-page panel for making an image bigger: in KB (at least a minimum, at most a maximum), in pixels with a plain
// resize, or with the AI upscaler. The photo goes to /app through the handoff (IndexedDB, never uploaded).
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Image as ImageIcon, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { saveHandoff } from "~/editor/handoff";
import { sizeLabel, type ToolPageConfig } from "./tool-pages";
import { fmtBytes } from "./ui";

type Cfg = Extract<ToolPageConfig["panel"], { kind: "image-increase" }>;
type Mode = "kb" | "resize" | "ai";
const RESIZE = [1.5, 2, 3, 4];
const MAX_SIDE = 10000;

export function IncreasePanel({ panel }: { panel: Cfg }) {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [px, setPx] = useState<{ w: number; h: number } | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("kb");
  const [min, setMin] = useState(panel.minKB);
  const [custom, setCustom] = useState("");
  const [maxTxt, setMaxTxt] = useState(panel.maxKB ? String(panel.maxKB) : "");
  const [factor, setFactor] = useState(2);
  const [ai, setAi] = useState<2 | 4>(2);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setPreview(u);
    setPx(null);
    const img = new Image();
    img.onload = () => setPx({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const max = maxTxt ? Math.round(+maxTxt) : 0;
  const take = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErr("Choose a photo or image file (JPG, PNG, WebP).");
      return;
    }
    setErr(null);
    setFile(f);
  };
  const open = async () => {
    if (!file) {
      document.getElementById("img-up-input")?.click();
      return;
    }
    let h: Parameters<typeof saveHandoff>[0];
    if (mode === "kb") {
      if (!(min >= 1)) return setErr("Enter the smallest size your form accepts, in KB.");
      if (maxTxt && !(max * 1000 > min * 1024)) return setErr("The maximum must be bigger than the minimum.");
      h = { file, tool: "compress", fmt: "jpeg", quality: 0.9, minKB: min, ...(max ? { maxKB: max } : {}) };
    } else if (mode === "resize") {
      if (!px) return setErr("Still reading the image. Try again in a moment.");
      const w = Math.round(px.w * factor), hh = Math.round(px.h * factor);
      if (w > MAX_SIDE || hh > MAX_SIDE) return setErr(`That would be ${w} × ${hh} px, over ${MAX_SIDE.toLocaleString("en")} px on a side. Pick a smaller factor.`);
      const fmt = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpeg";
      h = { file, tool: "convert", fmt, quality: 0.92, exact: { w, h: hh, unit: "px", dpi: 300 } };
    } else h = { file, tool: "upscale", scale: ai };
    setBusy(true);
    try {
      await saveHandoff(h);
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the photo there instead.");
    }
  };
  const chip = (on: boolean) => `rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap transition ${on ? "bg-white shadow-sm" : "text-[#151915]/60"}`;
  const fieldCls = "rounded-full border bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60";
  const modes: [Mode, string][] = [["kb", "Increase KB"], ["resize", "Resize pixels"], ["ai", "AI upscale"]];
  const label = mode === "kb" ? (panel.button ?? "Increase in Dotboard") : mode === "resize" ? "Resize in Dotboard" : "Upscale in Dotboard";

  return (
    <div className="lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5">
      <div className="rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            take(e.dataTransfer.files[0]);
          }}
          className={`flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${
            over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"
          }`}
        >
          <input
            id="img-up-input"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              take(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {file ? (
            <div className="flex w-full max-w-md items-center gap-3 text-left">
              {preview ? (
                <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#151915]/10" />
              ) : (
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white">
                  <ImageIcon size={24} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{file.name}</p>
                <p className="text-[13px] text-[#151915]/60">
                  {fmtBytes(file.size)}
                  {px && ` · ${px.w} × ${px.h} px`}
                  {mode === "kb" && min >= 1 && file.size >= min * 1024 && (!max || file.size <= max * 1000) && ` · already ${sizeLabel(min)} or more`}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#151915]/10 bg-white px-3 py-1 text-xs font-medium">Change</span>
            </div>
          ) : (
            <>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5">
                <Upload size={19} />
              </span>
              <p className="mt-3 text-[15px] font-medium">
                Drop your photo here, or <span className="text-[#3E5A3A] underline underline-offset-4">choose a file</span>
              </p>
              <p className="mt-1 text-xs text-[#151915]/55">It stays on your device</p>
            </>
          )}
        </label>

        {panel.pixels && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="font-medium text-[#151915]/75">Make it bigger in</span>
            <span className="inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="What to increase">
              {modes.map(([m, l]) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={chip(mode === m)}>
                  {l}
                </button>
              ))}
            </span>
          </div>
        )}

        {mode === "kb" && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="font-medium text-[#151915]/75">At most</span>
            <label className="inline-flex items-center gap-1.5">
              <span className="sr-only">Maximum size in KB</span>
              <input
                type="number"
                min={1}
                max={100000}
                inputMode="numeric"
                placeholder="No limit"
                value={maxTxt}
                onChange={(e) => setMaxTxt(e.target.value)}
                className={`w-[96px] ${fieldCls} ${maxTxt && !(max * 1000 > min * 1024) ? "border-[#9a3b2a]/60" : "border-[#151915]/15"}`}
              />
              KB
            </label>
            <span className="text-[#151915]/55">The form's upper limit, if it has one.</span>
          </div>
        )}

        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            {mode === "kb" ? (
              <>
                <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">At least</span>
                <span className="inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Minimum size">
                  {panel.options.map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={min === v && !custom}
                      onClick={() => {
                        setCustom("");
                        setMin(v);
                      }}
                      className={chip(min === v && !custom)}
                    >
                      {sizeLabel(v)}
                    </button>
                  ))}
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span className="sr-only">Custom minimum in KB</span>
                  <input
                    type="number"
                    min={1}
                    max={20000}
                    inputMode="numeric"
                    placeholder="Custom"
                    value={custom}
                    onChange={(e) => {
                      setCustom(e.target.value);
                      const v = Math.round(+e.target.value);
                      if (v >= 1 && v <= 20000) setMin(v);
                      else if (!e.target.value) setMin(panel.minKB);
                    }}
                    className={`w-[84px] ${fieldCls} ${custom ? "border-[#3E5A3A]/60" : "border-[#151915]/15"}`}
                  />
                  KB
                </label>
              </>
            ) : mode === "resize" ? (
              <>
                <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">Resize</span>
                <span className="inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Resize factor">
                  {RESIZE.map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={factor === v} onClick={() => setFactor(v)} className={chip(factor === v)}>
                      {v}×
                    </button>
                  ))}
                </span>
                {px && (
                  <span className="text-[#151915]/60">
                    = {Math.round(px.w * factor)} × {Math.round(px.h * factor)} px
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">AI Upscale</span>
                <span className="inline-flex rounded-full bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Upscale factor">
                  {([2, 4] as const).map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={ai === v} onClick={() => setAi(v)} className={chip(ai === v)}>
                      {v}×
                    </button>
                  ))}
                </span>
                <span className="text-[#151915]/60">Source up to about 1 megapixel</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={open}
            disabled={busy}
            className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70"
          >
            {busy ? "Opening…" : label}
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5">
              <ArrowRight size={15} strokeWidth={2.2} />
            </span>
          </button>
        </div>
        {err && (
          <p role="alert" className="mt-2 px-1 text-[13px] text-[#9a3b2a]">
            {err}
          </p>
        )}
      </div>
    </div>
  );
}
