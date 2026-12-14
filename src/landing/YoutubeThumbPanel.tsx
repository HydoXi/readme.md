// YouTube thumbnail downloader panel: parse a link client-side, preview each published size,
// download via fetch → blob (i.ytimg.com sends access-control-allow-origin: *). Nothing is uploaded.
import { useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Download, Link2, Loader2, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { saveHandoff } from "~/editor/handoff";
import { fetchYouTubeThumb, parseYouTubeId, YT_SIZES as SIZES, ytThumbUrl as thumbUrl, type YtSize as Size } from "~/editor/youtube";

export { parseYouTubeId };

type TileState = "loading" | "ok" | "missing";

export function YoutubeThumbPanel() {
  const [text, setText] = useState("");
  const [id, setId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = (v: string) => {
    if (!v.trim()) {
      setId(null);
      setErr(null);
      return;
    }
    const got = parseYouTubeId(v);
    setId(got);
    setErr(got ? null : "That doesn't look like a YouTube video link. Paste a link like youtube.com/watch?v=… or youtu.be/…");
  };

  return (
    <div className="lp-glass relative z-10 rounded-[1.75rem] p-3 text-left shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(text);
          }}
          className="flex flex-col gap-2.5 rounded-2xl border-2 border-dashed border-[#151915]/15 bg-[#F7F6F1]/70 p-2.5 transition focus-within:border-[#3E5A3A]/50 hover:border-[#3E5A3A]/40 sm:flex-row sm:items-center sm:p-3"
        >
          <label className="flex min-w-0 flex-1 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5">
              <Link2 size={18} />
            </span>
            <span className="sr-only">Paste a YouTube link</span>
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste a YouTube link"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (!e.target.value.trim()) submit("");
              }}
              onPaste={(e) => {
                const v = e.clipboardData.getData("text");
                if (v) {
                  e.preventDefault();
                  setText(v.trim());
                  submit(v);
                }
              }}
              className="min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none placeholder:text-[#151915]/45"
            />
          </label>
          <button
            type="submit"
            className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A]"
          >
            Get thumbnails
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5">
              <ArrowRight size={15} />
            </span>
          </button>
        </form>
        {err && (
          <p role="alert" className="mt-2.5 flex items-start gap-1.5 px-1 text-[13px] text-[#9a3b2a]">
            <AlertCircle size={14} className="mt-0.5 shrink-0" /> {err}
          </p>
        )}
        {id ? (
          <ul className="mt-3 grid grid-cols-1 items-stretch gap-3 sm:mt-4 sm:grid-cols-2" aria-label="Thumbnail sizes">
            {SIZES.map((s) => (
              <Tile key={`${id}-${s.key}`} id={id} size={s} />
            ))}
          </ul>
        ) : (
          !err && <p className="mt-2.5 px-1 text-[13px] text-[#151915]/55">Works with watch, youtu.be, Shorts, embed and live links, or a video ID.</p>
        )}
    </div>
  );
}

function Tile({ id, size }: { id: string; size: Size }) {
  const url = thumbUrl(id, size);
  const [state, setState] = useState<TileState>("loading");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Probe: YouTube answers missing sizes with a 120×90 grey placeholder.
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.onload = () => live && setState(img.naturalWidth <= 121 ? "missing" : "ok");
    img.onerror = () => live && setState("missing");
    img.src = url;
    return () => {
      live = false;
    };
  }, [url]);

  const download = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = obj;
      a.download = `youtube-${id}-${size.w}x${size.h}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(obj), 1000);
    } catch {
      setErr("Download failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);
  const openInEditor = async () => {
    setOpening(true);
    setErr(null);
    try {
      const file = await fetchYouTubeThumb(id, size);
      await saveHandoff({ file, tool: "place" });
      navigate({ to: "/app" });
    } catch {
      setErr("Couldn't open it in Dotboard. Check your connection and try again.");
      setOpening(false);
    }
  };

  const missing = state === "missing";
  return (
    <li className={`flex h-full flex-col overflow-hidden rounded-2xl border border-[#151915]/10 bg-white/90 text-left ${missing ? "opacity-60" : ""}`}>
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-[#F7F6F1]">
        {state === "ok" && <img src={url} alt={`${size.label} thumbnail, ${size.w}×${size.h}`} className="absolute inset-0 block h-full w-full object-cover" />}
        {state === "loading" && (
          <span className="absolute inset-0 grid place-items-center text-[#151915]/40">
            <Loader2 size={20} className="animate-spin" />
          </span>
        )}
        {missing && <span className="absolute inset-0 grid place-items-center px-4 text-center text-[13px] text-[#151915]/60">Not available for this video</span>}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 p-3 pl-3.5">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold">{size.label}</p>
          <p className="text-[12px] text-[#151915]/60">
            {size.w}×{size.h} · JPG
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={openInEditor}
          disabled={state !== "ok" || opening}
          aria-label={`Open ${size.label} ${size.w}×${size.h} in Dotboard`}
          title="Open in Dotboard"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#151915]/15 bg-white px-3 py-1.5 text-[13px] font-medium text-[#151915] transition hover:border-[#3E5A3A]/60 hover:text-[#3E5A3A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {opening ? <Loader2 size={14} className="animate-spin" /> : <PenLine size={14} />}
          Edit
        </button>
        <button
          type="button"
          onClick={download}
          disabled={state !== "ok" || busy}
          aria-label={`Download ${size.label} ${size.w}×${size.h}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#151915] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[#3E5A3A] disabled:cursor-not-allowed disabled:bg-[#151915]/25"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          Download
        </button>
        </div>
      </div>
      {err && (
        <p role="alert" className="px-3.5 pb-2.5 text-[12px] text-[#9a3b2a]">
          {err}
        </p>
      )}
    </li>
  );
}
