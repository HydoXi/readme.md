import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { ArrowLeft, Loader2, SkipBack, Pause, Play, SkipForward, X, Download, ChevronLeft, ChevronRight, Upload, LayoutGrid, ArrowRightLeft, Combine, TriangleAlert, FileText, Scissors, RotateCw, Stamp, Droplet, PanelTopBottomDashed, Minimize2, FileArchive, ScanText, PenLine, AudioLines, ChartBar, Trash2 } from "lucide-react";
import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { M as MARK_POS, d as docCount, a as docSize, D as DOC_KINDS, b as docKind, u as unionBounds, i as intersects, c as bounds, e as uid, f as DOC_CH, g as DOC_CW } from "./app-CA1fqWTA.js";
import { dataUrlToBytes, pdfPageTexts, pdfPagePreview, readDoc, inspect, pdfJob, pdfPages, writeDoc, bytesToDataUrl, previewHtml, NoTextError, pdfThumbs, imagesDoc, pdfPageBlobs } from "./docconvert-CgNY0N06.js";
import { createPortal } from "react-dom";
import { PDF_MARK_DEFAULT } from "./pdf-watermark-Cjlu_fiW.js";
import { PDF_HF_DEFAULT, hfFill, hfDate, hfEmpty } from "./pdf-headfoot-C6xxf8SU.js";
import "@tanstack/react-router";
import "fflate";
import "dexie";
import "./router-BoTkZiZz.js";
import "./tool-pages-DgMsmkar.js";
import "../server.js";
import "node:async_hooks";
import "h3-v2";
import "@tanstack/router-core";
import "seroval";
import "@tanstack/history";
import "@tanstack/router-core/ssr/client";
import "@tanstack/router-core/ssr/server";
import "@tanstack/react-router/ssr/server";
const PHONEMIZE_BYTES = 18077249 + 635212;
const TTS_VOICES = [
  { id: "en_US-kristin-medium", path: "en/en_US/kristin/medium/en_US-kristin-medium.onnx", lang: "en", label: "English · female", note: "US accent", bytes: 63531379 },
  { id: "en_US-john-medium", path: "en/en_US/john/medium/en_US-john-medium.onnx", lang: "en", label: "English · male", note: "US accent", bytes: 63531379 }
];
const mb = (bytes) => `${Math.round(bytes / 1e6)} MB`;
const DEVANAGARI$1 = /[\u0900-\u097F]/;
const isHindi = (t) => DEVANAGARI$1.test(t);
const AUDIO_MAX_CHARS = 6e4;
const partsCache = /* @__PURE__ */ new Map();
async function audioParts(el) {
  const hit = partsCache.get(el.id);
  if (hit && hit.size === el.file.size) return hit.parts;
  const bytes = await dataUrlToBytes(el.src);
  let parts;
  if (el.file.kind === "pdf") {
    parts = (await pdfPageTexts(bytes)).map((text, i) => ({ label: `Page ${i + 1}`, text })).filter((p) => p.text.trim());
  } else {
    const { docText: docText2 } = await Promise.resolve().then(() => handwriting);
    const text = await docText2(el.file.kind, bytes, el.file.name);
    parts = [];
    let cur = "";
    for (const para of text.split(/\n{2,}/)) {
      if (cur && cur.length + para.length > 1500) {
        parts.push({ label: `Part ${parts.length + 1}`, text: cur });
        cur = "";
      }
      cur = cur ? `${cur}

${para}` : para;
    }
    if (cur.trim()) parts.push({ label: `Part ${parts.length + 1}`, text: cur });
  }
  partsCache.set(el.id, { size: el.file.size, parts });
  return parts;
}
function sentences(text) {
  const out = [];
  const re = /[^.!?।\n]+(?:[.!?।]+["'”’)\]]*|\n+|$)/g;
  let m;
  while (m = re.exec(text)) {
    if (!m[0]) {
      re.lastIndex++;
      continue;
    }
    let s = m.index;
    const e = m.index + m[0].length;
    while (e - s > 220) {
      const cut = text.lastIndexOf(", ", s + 220) > s + 60 ? text.lastIndexOf(", ", s + 220) + 1 : text.lastIndexOf(" ", s + 220) > s + 60 ? text.lastIndexOf(" ", s + 220) : s + 220;
      out.push({ start: s, end: cut });
      s = cut;
    }
    if (text.slice(s, e).trim()) out.push({ start: s, end: e });
  }
  return out;
}
let job = null;
let worker = null;
const subs$1 = /* @__PURE__ */ new Set();
const set = (j) => {
  job = j;
  subs$1.forEach((f) => f());
};
const audioJob = () => job;
const subscribeAudio = (f) => (subs$1.add(f), () => subs$1.delete(f));
async function voiceCached(id) {
  const v = TTS_VOICES.find((x) => x.id === id);
  if (!v || typeof caches === "undefined") return false;
  const c = await caches.open("dotboard-tts-v1").catch(() => null);
  return !!await c?.match(`https://huggingface.co/rhasspy/piper-voices/resolve/main/${v.path}`);
}
function cancelAudio() {
  worker?.terminate();
  worker = null;
  set(null);
}
function makeAudio(el, voice, parts, rate) {
  cancelAudio();
  let left = AUDIO_MAX_CHARS;
  const texts = [];
  for (const p of parts) {
    if (left <= 0) break;
    texts.push(p.text.slice(0, left));
    left -= p.text.length;
  }
  const w = new Worker(new URL("./tts.worker.ts", import.meta.url), { type: "module" });
  worker = w;
  set({ card: el.id, voice, stage: "download", pct: 0 });
  w.onmessage = (e) => {
    if (worker !== w) return;
    const m = e.data;
    if ("error" in m) {
      set({ ...job, error: m.error });
      w.terminate();
      worker = null;
    } else if ("done" in m) {
      const blob = new Blob([m.wav], { type: "audio/wav" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${el.file.name.replace(/\.[^.]+$/, "")}.wav`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
      set({ ...job, stage: "speak", pct: 1, done: { seconds: m.seconds, ms: m.ms, bytes: blob.size, skipped: m.skipped } });
      w.terminate();
      worker = null;
    } else set({ ...job, stage: m.stage, pct: m.pct });
  };
  w.onerror = (e) => {
    if (worker !== w) return;
    set({ ...job, error: e.message || "the voice engine stopped." });
    w.terminate();
    worker = null;
  };
  w.onmessageerror = () => {
    if (worker !== w) return;
    set({ ...job, error: "the voice engine sent back something unreadable." });
    w.terminate();
    worker = null;
  };
  w.postMessage({ voice, parts: texts, rate });
}
const chip = (on) => `flex-1 rounded-lg px-1.5 py-1.5 text-[12px] font-medium ${on ? "bg-accent text-on-accent" : "border border-line text-fg hover:bg-hover"}`;
const RATES = [0.75, 1, 1.25, 1.5, 2];
const DL_RATES = [0.85, 1, 1.2];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const hasSpeech = () => typeof window !== "undefined" && "speechSynthesis" in window;
function useVoices() {
  const [voices, setVoices] = useState(() => hasSpeech() ? speechSynthesis.getVoices() : []);
  useEffect(() => {
    if (!hasSpeech()) return;
    const f = () => setVoices(speechSynthesis.getVoices());
    f();
    speechSynthesis.addEventListener("voiceschanged", f);
    return () => speechSynthesis.removeEventListener("voiceschanged", f);
  }, []);
  return voices;
}
function AudioPanel({ el, left, top, width, onBack, onOcr }) {
  const [parts, setParts] = useState(null);
  const [tab, setTab] = useState("listen");
  useEffect(() => {
    let live = true;
    setParts(null);
    audioParts(el).then((p) => live && setParts(p)).catch(() => live && setParts([]));
    return () => {
      live = false;
    };
  }, [el.id, el.file.size]);
  const hindi = useMemo(() => !!parts && isHindi(parts.slice(0, 3).map((p) => p.text).join(" ")), [parts]);
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: "pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2.5 shadow-soft",
      style: { left, top, width },
      role: "dialog",
      "aria-label": "PDF to Audio",
      onWheel: (e) => e.stopPropagation(),
      onKeyDown: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 pb-1.5", children: [
          /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: onBack, className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
          /* @__PURE__ */ jsxs("span", { className: "px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: [
            el.file.kind === "pdf" ? "PDF" : "Text",
            " to Audio"
          ] })
        ] }),
        parts === null ? /* @__PURE__ */ jsxs("div", { className: "flex h-24 items-center gap-2 rounded-lg border border-line px-2.5 text-[12px] text-muted", children: [
          /* @__PURE__ */ jsx(Loader2, { size: 14, className: "animate-spin" }),
          " Reading the text…"
        ] }) : !parts.length ? /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-line p-2.5 text-[12px] leading-snug text-fg", children: [
          el.file.kind === "pdf" ? "This PDF has no text layer (it's scanned), so there's nothing to read aloud yet. Run OCR first, then read the OCR text card." : "There's no text in this file to read aloud.",
          el.file.kind === "pdf" && /* @__PURE__ */ jsx("button", { onClick: onOcr, className: "mt-2 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105", children: "Run OCR" })
        ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          hindi ? /* @__PURE__ */ jsx("p", { className: "px-0.5 text-[11px] leading-snug text-muted", children: "Hindi audio files aren't available yet: the open Hindi voices we found don't allow use in a public tool. You can still listen to Hindi with your device's own voice." }) : /* @__PURE__ */ jsxs("div", { className: "flex gap-1.5", children: [
            /* @__PURE__ */ jsx("button", { "aria-pressed": tab === "listen", onClick: () => setTab("listen"), className: chip(tab === "listen"), children: "Listen" }),
            /* @__PURE__ */ jsx("button", { "aria-pressed": tab === "download", onClick: () => setTab("download"), className: chip(tab === "download"), children: "Download audio" })
          ] }),
          tab === "listen" || hindi ? /* @__PURE__ */ jsx(Listen, { parts, hindi }) : /* @__PURE__ */ jsx(MakeFile, { el, parts, hindi })
        ] })
      ]
    }
  );
}
function Listen({ parts, hindi }) {
  const voices = useVoices();
  const [pi, setPi] = useState(0);
  const [si, setSi] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [voiceURI, setVoiceURI] = useState("");
  const [err, setErr] = useState("");
  const token = useRef(0);
  const sents = useMemo(() => parts.map((p) => sentences(p.text)), [parts]);
  const mark = useRef(null);
  const lang = hindi ? "hi" : "en";
  const sorted = useMemo(() => [...voices].sort((a, b) => Number(b.lang.toLowerCase().startsWith(lang)) - Number(a.lang.toLowerCase().startsWith(lang))), [voices, lang]);
  const match = sorted.filter((v) => v.lang.toLowerCase().startsWith(lang));
  useEffect(() => {
    if (!voiceURI && sorted.length) setVoiceURI((match.find((v) => v.default) ?? match[0] ?? sorted.find((v) => v.default) ?? sorted[0]).voiceURI);
  }, [sorted]);
  const stop = () => {
    token.current++;
    if (hasSpeech()) speechSynthesis.cancel();
    setPlaying(false);
  };
  useEffect(() => () => stop(), []);
  const box = useRef(null);
  useEffect(() => {
    const b = box.current, m = mark.current;
    if (!b) return;
    if (!m) {
      b.scrollTop = 0;
      return;
    }
    const top = m.offsetTop;
    if (top < b.scrollTop || top + m.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTo({ top: Math.max(0, top - 24), behavior: "smooth" });
  }, [pi, si]);
  const speak = (p, s, r = rate, vu = voiceURI) => {
    if (!hasSpeech()) return;
    while (p < parts.length && s >= sents[p].length) {
      p++;
      s = 0;
    }
    if (p >= parts.length) {
      stop();
      setPi(0);
      setSi(0);
      return;
    }
    const t = ++token.current;
    speechSynthesis.cancel();
    const { start, end } = sents[p][s];
    const u = new SpeechSynthesisUtterance(parts[p].text.slice(start, end));
    const v = voices.find((x) => x.voiceURI === vu);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = hindi ? "hi-IN" : "en-US";
    u.rate = r;
    u.onend = () => token.current === t && speak(p, s + 1, r, vu);
    u.onerror = (e) => {
      if (token.current === t && e.error !== "interrupted" && e.error !== "canceled") {
        stop();
        setErr(
          e.error === "language-unavailable" || e.error === "voice-unavailable" ? `This voice isn't available on your device (${e.error}). Pick another voice.` : e.error === "not-allowed" ? "Your browser blocked speech. Press Play again." : `Your browser stopped reading (${e.error || "speech error"}). Try another voice or browser.`
        );
      }
    };
    setErr("");
    setPi(p);
    setSi(s);
    setPlaying(true);
    speechSynthesis.speak(u);
  };
  const goPage = (p) => {
    const q = Math.max(0, Math.min(parts.length - 1, p));
    setErr("");
    if (playing) speak(q, 0);
    else {
      setPi(q);
      setSi(0);
    }
  };
  if (!hasSpeech())
    return /* @__PURE__ */ jsxs("p", { className: "mt-2 px-0.5 text-[12px] leading-snug text-fg", children: [
      "This browser can't read text aloud. Try Chrome, Edge or Safari",
      hindi ? "" : ", or use Download audio",
      "."
    ] });
  const text = parts[pi].text;
  const cur = sents[pi][si];
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("div", { className: "mt-2 flex items-center justify-between px-0.5 text-[12px] text-fg", children: [
      /* @__PURE__ */ jsx("span", { className: "font-medium", children: parts[pi].label }),
      /* @__PURE__ */ jsxs("span", { className: "text-muted", children: [
        pi + 1,
        " of ",
        parts.length
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { ref: box, className: "relative mt-1 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] leading-relaxed text-fg", children: cur ? /* @__PURE__ */ jsxs(Fragment, { children: [
      text.slice(0, cur.start),
      /* @__PURE__ */ jsx("span", { ref: mark, className: "rounded bg-accent/60 text-on-accent", children: text.slice(cur.start, cur.end) }),
      text.slice(cur.end)
    ] }) : text }),
    /* @__PURE__ */ jsxs("div", { className: "mt-2 flex items-center justify-center gap-2", children: [
      /* @__PURE__ */ jsx("button", { "aria-label": "Previous page", disabled: pi === 0, onClick: () => goPage(pi - 1), className: "rounded-lg border border-line p-2 text-fg hover:bg-hover disabled:opacity-40", children: /* @__PURE__ */ jsx(SkipBack, { size: 15 }) }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          "aria-label": playing ? "Pause" : "Play",
          onClick: () => playing ? stop() : speak(pi, si),
          className: "flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-on-accent hover:brightness-105",
          children: [
            playing ? /* @__PURE__ */ jsx(Pause, { size: 15 }) : /* @__PURE__ */ jsx(Play, { size: 15 }),
            " ",
            playing ? "Pause" : "Play"
          ]
        }
      ),
      /* @__PURE__ */ jsx("button", { "aria-label": "Next page", disabled: pi >= parts.length - 1, onClick: () => goPage(pi + 1), className: "rounded-lg border border-line p-2 text-fg hover:bg-hover disabled:opacity-40", children: /* @__PURE__ */ jsx(SkipForward, { size: 15 }) })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "mt-2 px-0.5 pb-1 text-[12px] text-fg", children: "Speed" }),
    /* @__PURE__ */ jsx("div", { className: "flex gap-1.5", children: RATES.map((r) => /* @__PURE__ */ jsxs(
      "button",
      {
        "aria-pressed": rate === r,
        onClick: () => {
          setRate(r);
          if (playing) speak(pi, si, r);
        },
        className: chip(rate === r),
        children: [
          r,
          "×"
        ]
      },
      r
    )) }),
    /* @__PURE__ */ jsx("div", { className: "mt-2 px-0.5 pb-1 text-[12px] text-fg", children: "Voice" }),
    /* @__PURE__ */ jsxs(
      "select",
      {
        value: voiceURI,
        onChange: (e) => {
          setVoiceURI(e.target.value);
          if (playing) speak(pi, si, rate, e.target.value);
        },
        className: "w-full rounded-lg border border-line bg-panel px-2 py-1.5 text-[12.5px] text-fg outline-none focus:border-accent",
        children: [
          !sorted.length && /* @__PURE__ */ jsx("option", { value: "", children: "Default voice" }),
          sorted.map((v) => /* @__PURE__ */ jsxs("option", { value: v.voiceURI, children: [
            v.name,
            " (",
            v.lang,
            ")",
            v.localService ? "" : " · online"
          ] }, v.voiceURI))
        ]
      }
    ),
    err && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-1.5 px-0.5 text-[12px] leading-snug text-warn", children: err }),
    hindi && !match.length && sorted.length > 0 && /* @__PURE__ */ jsx("p", { className: "mt-1.5 px-0.5 text-[11px] leading-snug text-warn", children: "This device has no Hindi voice, so the text will be read with the wrong accent or skipped. Add a Hindi voice in your device's speech settings, or try Chrome or Edge." }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 px-0.5 text-[11px] leading-snug text-muted", children: "Uses your browser's built-in voices, so the choice depends on your device. Some online voices (e.g. Google voices in Chrome) send the text being read to that company's speech service; on-device voices don't." })
  ] });
}
function MakeFile({ el, parts, hindi }) {
  const job2 = useSyncExternalStore(subscribeAudio, audioJob, () => null);
  const [voice, setVoice] = useState(() => TTS_VOICES.find((v2) => v2.lang === (hindi ? "hi" : "en")).id);
  const [rate, setRate] = useState(1);
  const [cached, setCached] = useState(null);
  useEffect(() => {
    let live = true;
    voiceCached(voice).then((c) => live && setCached(c));
    return () => {
      live = false;
    };
  }, [voice, job2?.done]);
  const v = TTS_VOICES.find((x) => x.id === voice);
  const chars = parts.reduce((a, p) => a + p.text.length, 0);
  const mine = job2 && job2.card === el.id ? job2 : null;
  const running = !!mine && !mine.error && !mine.done;
  const otherBusy = !!job2 && job2.card !== el.id && !job2.error && !job2.done;
  const stageText = mine ? mine.stage === "download" ? `Downloading the voice… ${Math.round(mine.pct * 100)}%` : mine.stage === "init" ? "Starting the voice…" : `Speaking… ${Math.round(mine.pct * 100)}%` : "";
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("div", { className: "mt-2 px-0.5 pb-1 text-[12px] text-fg", children: "Voice" }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-1.5", children: TTS_VOICES.map((x) => /* @__PURE__ */ jsxs("button", { "aria-pressed": voice === x.id, disabled: running, onClick: () => setVoice(x.id), className: `${chip(voice === x.id)} leading-tight`, children: [
      x.label,
      /* @__PURE__ */ jsx("span", { className: "block text-[10px] opacity-70", children: x.note })
    ] }, x.id)) }),
    v.lang === "hi" !== hindi && /* @__PURE__ */ jsxs("p", { className: "mt-1.5 px-0.5 text-[11px] leading-snug text-warn", children: [
      "This text looks ",
      hindi ? "Hindi" : "English",
      "; a ",
      v.lang === "hi" ? "Hindi" : "English",
      " voice will read it with the wrong accent."
    ] }),
    /* @__PURE__ */ jsx("div", { className: "mt-2 px-0.5 pb-1 text-[12px] text-fg", children: "Speed" }),
    /* @__PURE__ */ jsx("div", { className: "flex gap-1.5", children: DL_RATES.map((r) => /* @__PURE__ */ jsx("button", { "aria-pressed": rate === r, disabled: running, onClick: () => setRate(r), className: chip(rate === r), children: r === 0.85 ? "Slower" : r === 1 ? "Normal" : "Faster" }, r)) }),
    /* @__PURE__ */ jsxs("p", { className: "mt-2 px-0.5 text-[11px] leading-snug text-muted", children: [
      cached ? "This voice is already on your device, so it starts straight away." : `First use downloads about ${mb(v.bytes + PHONEMIZE_BYTES)} (the voice is ${mb(v.bytes)}, the speech engine ${mb(PHONEMIZE_BYTES)}) and keeps it in your browser for next time.`,
      " ",
      "The audio is made on this device, roughly 2–3× faster than real time on a desktop computer and slower on phones. Saved as WAV (about 2.6 MB per minute).",
      chars > AUDIO_MAX_CHARS && ` Only the first ${AUDIO_MAX_CHARS.toLocaleString()} characters (about an hour) are made into one file.`
    ] }),
    mine && !mine.error && !mine.done && /* @__PURE__ */ jsxs("div", { className: "mt-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between px-0.5 text-[12px] text-fg", children: [
        /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx(Loader2, { size: 13, className: "animate-spin" }),
          " ",
          stageText
        ] }),
        /* @__PURE__ */ jsx("button", { "aria-label": "Cancel", onClick: cancelAudio, className: "rounded p-0.5 text-muted hover:text-fg", children: /* @__PURE__ */ jsx(X, { size: 13 }) })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "mt-1 h-1.5 overflow-hidden rounded-full bg-line", children: /* @__PURE__ */ jsx("div", { className: "h-full bg-accent transition-[width]", style: { width: `${Math.round(mine.pct * 100)}%` } }) })
    ] }),
    mine?.error && /* @__PURE__ */ jsxs("p", { className: "mt-2 px-0.5 text-[12px] leading-snug text-warn", children: [
      "Couldn't make the audio: ",
      mine.error
    ] }),
    mine?.done && /* @__PURE__ */ jsxs("p", { className: "mt-2 px-0.5 text-[12px] leading-snug text-fg", children: [
      "Saved ",
      clock(mine.done.seconds),
      " of audio (",
      mb(mine.done.bytes),
      " WAV), made in ",
      Math.max(1, Math.round(mine.done.ms / 1e3)),
      " s.",
      mine.done.skipped > 0 && /* @__PURE__ */ jsxs("span", { className: "text-warn", children: [
        " ",
        mine.done.skipped.toLocaleString(),
        " characters couldn't be pronounced by this voice and were left out."
      ] })
    ] }),
    /* @__PURE__ */ jsxs(
      "button",
      {
        disabled: running || otherBusy,
        onClick: () => makeAudio(el, voice, parts, rate),
        className: "mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
        children: [
          /* @__PURE__ */ jsx(Download, { size: 14 }),
          " ",
          otherBusy ? "Another file is being made…" : "Make WAV file"
        ]
      }
    )
  ] });
}
const MAX_PAGES$1 = 50;
const clamp = (v) => Math.min(1, Math.max(0, v));
const countAreas = (a) => Object.values(a).reduce((n, r) => n + r.length, 0);
function OcrAreaPicker({ node, initial, onDone, onCancel }) {
  const isPdf2 = node.type === "doc";
  const [areas, setAreas] = useState(initial);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(1);
  const [url, setUrl] = useState(isPdf2 ? null : node.src);
  const [err, setErr] = useState("");
  const [draft, setDraftState] = useState(null);
  const draftRef = useRef(null);
  const setDraft = (d) => {
    draftRef.current = d;
    setDraftState(d);
  };
  const start = useRef(null);
  const box = useRef(null);
  const bytes = useRef(null);
  useEffect(() => {
    if (!isPdf2) return;
    let live = true;
    setUrl(null);
    (async () => {
      bytes.current ??= await dataUrlToBytes(node.src);
      const r = await pdfPagePreview(bytes.current, page + 1);
      if (!live) return;
      setTotal(Math.min(r.total, MAX_PAGES$1));
      setUrl(r.url);
    })().catch(() => live && setErr("Couldn't show this page"));
    return () => {
      live = false;
    };
  }, [isPdf2, node.src, page]);
  const rects = areas[page] ?? [];
  const setRects = (f) => setAreas((a) => {
    const next = f(a[page] ?? []);
    const o = { ...a };
    if (next.length) o[page] = next;
    else delete o[page];
    return o;
  });
  useEffect(() => {
    const onKey = (e) => {
      e.stopPropagation();
      if (e.key === "Escape") onCancel();
      else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        setRects((r) => r.slice(0, -1));
      } else if (e.key === "Enter") onDone(areas);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });
  const pos = (e) => {
    const b = box.current.getBoundingClientRect();
    return { x: clamp((e.clientX - b.left) / b.width), y: clamp((e.clientY - b.top) / b.height) };
  };
  const down = (e) => {
    if (start.current || e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    try {
      box.current.setPointerCapture(e.pointerId);
    } catch {
    }
    const p = pos(e);
    start.current = { ...p, id: e.pointerId };
    setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
  };
  const move = (e) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const p = pos(e);
    setDraft({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  };
  const up = (e) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    start.current = null;
    const d = draftRef.current;
    setDraft(null);
    const b = box.current.getBoundingClientRect();
    if (d && d.w * b.width >= 12 && d.h * b.height >= 12) setRects((r) => [...r, d]);
  };
  const cancelDraw = () => {
    start.current = null;
    setDraft(null);
  };
  const n = countAreas(areas);
  const btn = "rounded-lg border border-line px-2.5 py-1.5 text-[12px] text-fg hover:bg-hover disabled:opacity-40";
  return createPortal(
    /* @__PURE__ */ jsxs(
      "div",
      {
        className: "fixed inset-0 z-[1000] flex flex-col items-center bg-black/70 p-2 sm:p-4",
        role: "dialog",
        "aria-label": "Select areas to read",
        onPointerDown: (e) => e.stopPropagation(),
        onWheel: (e) => e.stopPropagation(),
        onContextMenu: (e) => e.preventDefault(),
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-[960px] flex-wrap items-center gap-2 rounded-t-2xl border border-line bg-panel px-3 py-2", children: [
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsx("div", { className: "text-[13px] font-semibold text-fg", children: "Select areas to read" }),
              /* @__PURE__ */ jsx("div", { className: "text-[11px] leading-snug text-muted", children: "Drag a box around each part you want (e.g. the article). They're read in the order you draw them; pages without boxes are read whole." })
            ] }),
            /* @__PURE__ */ jsx("button", { onClick: onCancel, "aria-label": "Cancel", className: "rounded-lg p-1.5 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(X, { size: 16 }) })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "flex min-h-0 w-full max-w-[960px] flex-1 items-center justify-center overflow-hidden border-x border-line bg-[#2a2a2e] p-2", children: url ? /* @__PURE__ */ jsxs(
            "div",
            {
              ref: box,
              className: "relative max-h-full max-w-full cursor-crosshair select-none",
              style: { touchAction: "none" },
              onPointerDown: down,
              onPointerMove: move,
              onPointerUp: up,
              onPointerCancel: cancelDraw,
              onLostPointerCapture: cancelDraw,
              children: [
                /* @__PURE__ */ jsx("img", { src: url, alt: "", draggable: false, className: "block max-h-[calc(100dvh-190px)] max-w-full object-contain" }),
                rects.map((r, i) => /* @__PURE__ */ jsxs("div", { className: "absolute border-2 border-accent bg-accent/15", style: { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }, children: [
                  /* @__PURE__ */ jsx("span", { className: "absolute -left-0.5 -top-0.5 rounded-br-md bg-accent px-1.5 text-[11px] font-semibold leading-5 text-on-accent", children: i + 1 }),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      "aria-label": `Remove area ${i + 1}`,
                      onPointerDown: (e) => e.stopPropagation(),
                      onClick: () => setRects((rs) => rs.filter((_, k) => k !== i)),
                      className: "absolute -right-0.5 -top-0.5 grid h-6 w-6 place-items-center rounded-bl-md bg-accent text-on-accent",
                      children: /* @__PURE__ */ jsx(X, { size: 13 })
                    }
                  )
                ] }, i)),
                draft && /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute border-2 border-dashed border-accent bg-accent/10", style: { left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%` } })
              ]
            }
          ) : /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 text-[12px] text-white/80", children: err || /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(Loader2, { size: 14, className: "animate-spin" }),
            " Loading page…"
          ] }) }) }),
          /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-[960px] flex-wrap items-center gap-1.5 rounded-b-2xl border border-line bg-panel px-3 py-2", children: [
            isPdf2 && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
              /* @__PURE__ */ jsx("button", { "aria-label": "Previous page", disabled: page <= 0, onClick: () => setPage((p) => p - 1), className: `${btn} px-1.5`, children: /* @__PURE__ */ jsx(ChevronLeft, { size: 14 }) }),
              /* @__PURE__ */ jsxs("span", { className: "min-w-[64px] text-center text-[12px] text-fg", children: [
                "Page ",
                page + 1,
                " / ",
                total
              ] }),
              /* @__PURE__ */ jsx("button", { "aria-label": "Next page", disabled: page >= total - 1, onClick: () => setPage((p) => p + 1), className: `${btn} px-1.5`, children: /* @__PURE__ */ jsx(ChevronRight, { size: 14 }) })
            ] }),
            /* @__PURE__ */ jsx("button", { disabled: !rects.length, onClick: () => setRects((r) => r.slice(0, -1)), className: btn, children: "Undo" }),
            /* @__PURE__ */ jsx("button", { disabled: !n, onClick: () => setAreas({}), className: btn, children: "Clear all" }),
            isPdf2 && total > 1 && /* @__PURE__ */ jsx(
              "button",
              {
                disabled: !rects.length,
                onClick: () => setAreas(() => Object.fromEntries(Array.from({ length: total }, (_, i) => [i, rects.map((r) => ({ ...r }))]))),
                className: btn,
                title: "Use this page's boxes on every page",
                children: "Same on all pages"
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "ml-auto text-[11px] text-muted", children: n ? `${n} area${n > 1 ? "s" : ""}` : "Whole page" }),
            /* @__PURE__ */ jsx("button", { onClick: () => onDone(areas), className: "rounded-xl bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent hover:brightness-105", children: "Done" })
          ] })
        ]
      }
    ),
    // Inside the editor's theme root, so the light/dark colours apply.
    document.querySelector(".ui-light, .ui-dark") ?? document.body
  );
}
const HAND_FONTS = [
  { id: "caveat", label: "Caveat", note: "quick pen", file: "Caveat.ttf", scale: 1 },
  { id: "indie", label: "Indie Flower", note: "rounded", file: "IndieFlower.ttf", scale: 0.74 },
  { id: "kalam", label: "Kalam", note: "Hindi + English", file: "Kalam.ttf", scale: 0.7 }
];
const HAND_INKS = { blue: "#1f3c94", black: "#232323" };
const MARGIN_MM = { narrow: 12, normal: 20, wide: 30 };
const SIZES_MM = { a4: [210, 297], letter: [215.9, 279.4] };
const HAND_MAX_PAGES = 60;
const DPI = 150;
const HAND_DEFAULT = { font: "caveat", ink: "blue", paper: "lined", size: "a4", jitter: 1, margin: "normal" };
const DEVANAGARI = /[\u0900-\u097F]/;
const handDefaultFor = (text) => ({ ...HAND_DEFAULT, font: DEVANAGARI.test(text) ? "kalam" : "caveat" });
const handLabel = (o) => [HAND_FONTS.find((f) => f.id === o.font)?.label, o.ink === "blue" ? "blue ink" : "black ink", `${o.paper} ${o.size === "a4" ? "A4" : "Letter"}`].join(" · ");
const runs = (b) => b.runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
function blockText(b) {
  if (b.t === "h" || b.t === "p" || b.t === "quote") return runs(b);
  if (b.t === "li") return `${"   ".repeat(b.depth)}${b.ordered ? `${b.n}.` : "•"} ${runs(b)}`;
  if (b.t === "pre") return b.text;
  if (b.t === "hr") return "";
  return null;
}
async function docText(kind, bytes, name) {
  if (kind === "txt") return new TextDecoder().decode(bytes);
  try {
    const doc = await readDoc(kind, bytes, name);
    const out = [];
    for (const ch of doc.chapters)
      for (const b of ch.blocks) {
        const t = blockText(b);
        if (t !== null) out.push(t);
      }
    return out.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  } catch {
    return "";
  }
}
const faces = /* @__PURE__ */ new Map();
function face(family, url) {
  let p = faces.get(family);
  if (!p) {
    p = new FontFace(family, `url(${url})`).load().then((f) => {
      document.fonts.add(f);
    });
    p.catch(() => faces.delete(family));
    faces.set(family, p);
  }
  return p;
}
const NOTO = [
  [/[\u0980-\u09FF]/, "DBH Noto Bengali", "/fonts/noto/NotoSansBengali-Regular.ttf"],
  [/[\u0B80-\u0BFF]/, "DBH Noto Tamil", "/fonts/noto/NotoSansTamil-Regular.ttf"],
  [/[\u0E00-\u0E7F]/, "DBH Noto Thai", "/fonts/noto/NotoSansThai-Regular.ttf"]
];
async function fontStack(font, text) {
  const f = HAND_FONTS.find((x) => x.id === font) ?? HAND_FONTS[0];
  const fams = [`DBH ${f.id}`];
  const loads = [face(fams[0], `/fonts/hand/${f.file}`)];
  if (f.id !== "kalam" && DEVANAGARI.test(text)) {
    fams.push("DBH kalam");
    loads.push(face("DBH kalam", "/fonts/hand/Kalam.ttf"));
  }
  for (const [re, fam, url] of NOTO)
    if (re.test(text)) {
      fams.push(fam);
      loads.push(face(fam, url).catch(() => {
      }));
    }
  await Promise.all(loads);
  return { css: fams.map((x) => `"${x}"`).join(", ") + ", cursive", scale: f.scale };
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const SIMPLE = /^[\u0000-\u024F\u2000-\u206F\u20A0-\u20CF]+$/;
const graphemes = (s) => {
  const Seg = Intl.Segmenter;
  return Seg ? Array.from(new Seg(void 0, { granularity: "grapheme" }).segment(s), (x) => x.segment) : Array.from(s);
};
async function renderHandwriting(text, o, onPage) {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").replace(/[^\S\n]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) throw new Error("there's no text to write");
  const { css, scale } = await fontStack(o.font, clean);
  const mm = DPI / 25.4;
  const [wmm, hmm] = SIZES_MM[o.size];
  const W = Math.round(wmm * mm), H = Math.round(hmm * mm);
  const pitch = 8.5 * mm;
  const margin = MARGIN_MM[o.margin] * mm;
  const fontPx = pitch * scale;
  const left = margin + (o.paper === "lined" ? 3.5 * mm : 0);
  const right = W - margin * 0.85;
  const top = Math.max(margin, 22 * mm) + pitch;
  const bottom = H - margin * 0.8;
  const perPage = Math.max(1, Math.floor((bottom - top) / pitch) + 1);
  const j = o.jitter;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const mainFont = `${fontPx}px ${css}`;
  const devaFont = `${pitch * (HAND_FONTS.find((f) => f.id === "kalam")?.scale ?? 0.7)}px "DBH kalam", ${css}`;
  const fontFor = (w) => o.font !== "kalam" && DEVANAGARI.test(w) ? devaFont : mainFont;
  ctx.font = mainFont;
  ctx.textBaseline = "alphabetic";
  const cache = /* @__PURE__ */ new Map();
  const measure = (s) => {
    let w = cache.get(s);
    if (w === void 0) {
      ctx.font = fontFor(s);
      w = SIMPLE.test(s) && j ? graphemes(s).reduce((a, c) => a + ctx.measureText(c).width, 0) : ctx.measureText(s).width;
      cache.set(s, w);
    }
    return w;
  };
  ctx.font = mainFont;
  const space = ctx.measureText(" ").width * 1.15;
  const lines = [];
  const maxW = right - left;
  for (const para of clean.split("\n")) {
    if (!para.trim()) {
      lines.push(null);
      continue;
    }
    const indent = para.match(/^ */)[0].length;
    let x = indent * space * 0.6;
    let cur = [];
    const flush = () => {
      lines.push({ words: cur });
      cur = [];
      x = 0;
    };
    for (let word of para.trim().split(/ +/)) {
      let w = measure(word);
      while (w > maxW) {
        const g = graphemes(word);
        let k = 1;
        while (k < g.length && measure(g.slice(0, k + 1).join("")) <= maxW - x) k++;
        if (x > 0 && measure(g.slice(0, k).join("")) > maxW - x) {
          flush();
          continue;
        }
        cur.push({ word: g.slice(0, k).join(""), x });
        flush();
        word = g.slice(k).join("");
        w = measure(word);
      }
      if (x > 0 && x + w > maxW) flush();
      cur.push({ word, x });
      x += w + space;
    }
    if (cur.length) flush();
  }
  const pages = [];
  let page = [];
  let truncated = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l === null && page.length === 0) continue;
    page.push(l);
    if (page.length === perPage) {
      pages.push(page);
      page = [];
      if (pages.length >= HAND_MAX_PAGES) {
        truncated = lines.slice(i + 1).some((x) => x);
        break;
      }
    }
  }
  if (page.some((l) => l)) pages.push(page);
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const ptW = wmm / 25.4 * 72, ptH = hmm / 25.4 * 72;
  const ink = HAND_INKS[o.ink];
  for (let p = 0; p < pages.length; p++) {
    onPage?.(p + 1);
    const r = rng(9173 + p * 7919 + clean.length);
    const sd = () => r() * 2 - 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = o.paper === "plain" ? "#ffffff" : "#fffefa";
    ctx.fillRect(0, 0, W, H);
    if (o.paper === "lined") {
      ctx.strokeStyle = "rgba(70,125,200,0.38)";
      ctx.lineWidth = 1.4;
      for (let y = top; y <= bottom + 1; y += pitch) {
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(W, Math.round(y) + 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(215,55,60,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(margin, 0);
      ctx.lineTo(margin, H);
      ctx.stroke();
    } else if (o.paper === "grid") {
      ctx.strokeStyle = "rgba(70,125,200,0.2)";
      ctx.lineWidth = 1;
      const g = pitch / 2;
      for (let y = top % g; y < H; y += g) {
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(W, Math.round(y) + 0.5);
        ctx.stroke();
      }
      for (let x = left % g; x < W; x += g) {
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, H);
        ctx.stroke();
      }
    }
    ctx.fillStyle = ink;
    pages[p].forEach((line, li) => {
      if (!line) return;
      const base = top + li * pitch - pitch * 0.12;
      const slope = sd() * 35e-4 * j;
      const lineDy = sd() * 0.06 * pitch * j;
      const lineDx = sd() * 0.25 * mm * j;
      let drift = 0;
      for (const pw of line.words) {
        drift += sd() * 0.04 * space * j;
        const wx = left + pw.x + lineDx + drift;
        const wy = base + lineDy + (wx - left) * slope + sd() * 0.035 * fontPx * j;
        ctx.font = fontFor(pw.word);
        ctx.globalAlpha = j ? 0.86 + r() * 0.12 : 0.95;
        if (!j || !SIMPLE.test(pw.word)) {
          ctx.setTransform(1, 0, 0, 1, wx, wy);
          if (j) ctx.rotate(sd() * 0.012 * j);
          ctx.fillText(pw.word, 0, 0);
          continue;
        }
        let cx = 0;
        for (const c of graphemes(pw.word)) {
          const cw = ctx.measureText(c).width;
          const s = 1 + sd() * 0.035 * j;
          ctx.setTransform(s, 0, 0, s, wx + cx, wy + sd() * 0.022 * fontPx * j);
          ctx.rotate(sd() * 0.035 * j);
          ctx.fillText(c, 0, 0);
          cx += cw + sd() * 0.02 * fontPx * j;
        }
      }
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    const blob = await new Promise((res, rej) => canvas.toBlob((b) => b ? res(b) : rej(new Error("couldn't draw the page")), "image/jpeg", 0.86));
    const img = await pdf.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    pdf.addPage([ptW, ptH]).drawImage(img, { x: 0, y: 0, width: ptW, height: ptH });
  }
  pdf.setTitle("Handwritten pages");
  pdf.setProducer("Dotboard");
  canvas.width = canvas.height = 0;
  return { pdf: await pdf.save(), pages: pages.length, truncated };
}
const handwriting = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  HAND_DEFAULT,
  HAND_FONTS,
  HAND_INKS,
  HAND_MAX_PAGES,
  docText,
  handDefaultFor,
  handLabel,
  renderHandwriting
}, Symbol.toStringTag, { value: "Module" }));
let last$1 = PDF_MARK_DEFAULT;
const POS_LABEL = { tl: "top left", tc: "top centre", tr: "top right", ml: "middle left", mc: "centre", mr: "middle right", bl: "bottom left", bc: "bottom centre", br: "bottom right" };
function PdfMarkPanel({ el, elements, left, top, width, onBack, onRun }) {
  const [o, setO] = useState(last$1);
  const [logoCard, setLogoCard] = useState("");
  const fileRef = useRef(null);
  const P = (p) => setO((v) => last$1 = { ...v, ...p });
  const images = elements.filter((e) => e.type === "image" && !e.hidden);
  const total = el.count?.unit === "page" ? el.count.n : 0;
  const row = "mt-2 flex items-center gap-2 text-[12px] text-fg";
  const chip2 = (on) => `flex-1 rounded-lg px-1.5 py-1.5 text-[12px] font-medium ${on ? "bg-accent text-on-accent" : "border border-line text-fg hover:bg-hover"}`;
  const slider = (label, value, min, max, set2, fmt = (v) => String(v)) => /* @__PURE__ */ jsxs("label", { className: row, children: [
    /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: label }),
    /* @__PURE__ */ jsx("input", { type: "range", min, max, value, onChange: (e) => set2(Number(e.target.value)), className: "min-w-0 flex-1 accent-accent" }),
    /* @__PURE__ */ jsx("span", { className: "w-10 shrink-0 text-right tabular-nums text-muted", children: fmt(value) })
  ] });
  const pickCard = (id) => {
    setLogoCard(id);
    const c = images.find((i) => i.id === id);
    if (c) P({ logoSrc: c.src, logoName: c.file?.name ?? c.name ?? "Image" });
  };
  const upload = (f) => {
    if (!f || !f.type.startsWith("image/")) return;
    const r = new FileReader();
    r.onload = () => {
      setLogoCard("");
      P({ logoSrc: String(r.result), logoName: f.name });
    };
    r.readAsDataURL(f);
  };
  const ready = o.kind === "text" ? !!o.text.trim() : !!o.logoSrc;
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel p-2.5 shadow-soft", style: { left, top, width }, role: "dialog", "aria-label": "Watermark PDF", onKeyDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 pb-1.5", children: [
      /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: onBack, className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
      /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-wide text-muted", children: "Watermark PDF" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-1.5", children: [
      /* @__PURE__ */ jsx("button", { "aria-pressed": o.kind === "text", onClick: () => P({ kind: "text" }), className: chip2(o.kind === "text"), children: "Text" }),
      /* @__PURE__ */ jsx("button", { "aria-pressed": o.kind === "logo", onClick: () => P({ kind: "logo" }), className: chip2(o.kind === "logo"), children: "Logo / PNG" })
    ] }),
    o.kind === "text" ? /* @__PURE__ */ jsxs("div", { className: row, children: [
      /* @__PURE__ */ jsx(
        "input",
        {
          value: o.text,
          maxLength: 80,
          onChange: (e) => P({ text: e.target.value }),
          "aria-label": "Watermark text",
          placeholder: "CONFIDENTIAL",
          className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent"
        }
      ),
      /* @__PURE__ */ jsx("input", { type: "color", value: o.color, onChange: (e) => P({ color: e.target.value }), "aria-label": "Text colour", title: "Text colour", className: "h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" })
    ] }) : /* @__PURE__ */ jsxs("div", { className: row, children: [
      images.length > 0 && /* @__PURE__ */ jsxs("select", { value: logoCard, onChange: (e) => pickCard(e.target.value), "aria-label": "Logo from the board", className: "min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none", children: [
        /* @__PURE__ */ jsx("option", { value: "", children: o.logoSrc && !logoCard ? o.logoName ?? "Uploaded logo" : "Image on the board…" }),
        images.map((l) => /* @__PURE__ */ jsx("option", { value: l.id, children: l.file?.name ?? l.name ?? "Image" }, l.id))
      ] }),
      /* @__PURE__ */ jsxs("button", { onClick: () => fileRef.current?.click(), className: `flex shrink-0 items-center gap-1 rounded-lg border border-line px-2 py-1 text-[12px] hover:bg-hover ${images.length ? "" : "flex-1 justify-center"}`, children: [
        /* @__PURE__ */ jsx(Upload, { size: 13 }),
        " ",
        images.length ? "Upload" : o.logoSrc ? o.logoName ?? "Change logo" : "Upload PNG / JPG"
      ] }),
      /* @__PURE__ */ jsx("input", { ref: fileRef, type: "file", accept: "image/png,image/jpeg,image/webp,image/svg+xml", className: "hidden", onChange: (e) => (upload(e.target.files?.[0]), e.target.value = "") })
    ] }),
    o.kind === "logo" && o.logoSrc && /* @__PURE__ */ jsx("div", { className: "mt-2 flex h-12 items-center justify-center rounded-lg bg-[repeating-conic-gradient(#ddd_0_25%,#f4f4f4_0_50%)] bg-[length:10px_10px]", children: /* @__PURE__ */ jsx("img", { src: o.logoSrc, alt: "Logo preview", className: "max-h-10 max-w-[80%] object-contain" }) }),
    /* @__PURE__ */ jsxs("div", { className: row, children: [
      /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Position" }),
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-0.5 rounded-lg bg-hover p-0.5", children: MARK_POS.map((p) => /* @__PURE__ */ jsx("button", { "aria-label": `Position ${POS_LABEL[p]}`, title: POS_LABEL[p], onClick: () => P({ pos: p }), className: `h-5 w-5 rounded ${o.pos === p ? "bg-accent" : "hover:bg-line"}`, children: /* @__PURE__ */ jsx("span", { className: `mx-auto block h-1.5 w-1.5 rounded-full ${o.pos === p ? "bg-on-accent" : "bg-muted"}` }) }, p)) }),
      /* @__PURE__ */ jsx("button", { "aria-pressed": o.pos === "tile", onClick: () => P({ pos: "tile" }), className: `ml-auto rounded-lg px-2.5 py-1 text-[11px] font-medium ${o.pos === "tile" ? "bg-accent text-on-accent" : "bg-hover text-fg"}`, children: "Tile across page" })
    ] }),
    slider("Size", o.size, 4, 90, (v) => P({ size: v }), (v) => `${v}%`),
    slider("Opacity", Math.round(o.opacity * 100), 5, 100, (v) => P({ opacity: v / 100 }), (v) => `${v}%`),
    slider("Rotation", o.rotation, -90, 90, (v) => P({ rotation: v }), (v) => `${v}°`),
    o.pos !== "tile" && slider("Margin", o.margin, 0, 20, (v) => P({ margin: v }), (v) => `${v}%`),
    /* @__PURE__ */ jsxs("label", { className: row, children: [
      /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Pages" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          value: o.pages,
          onChange: (e) => P({ pages: e.target.value }),
          placeholder: total > 1 ? `All (or 1-3, ${total})` : "All (or 1-3, 5)",
          "aria-label": "Pages to watermark",
          className: "min-w-0 flex-1 rounded-lg border border-line bg-transparent px-2 py-1 text-fg outline-none focus:border-accent"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[10.5px] leading-snug text-muted", children: [
      "Size is a share of the page width. Leave pages empty for every page",
      total ? ` (${total})` : "",
      ". Runs on this device; you get one new PDF."
    ] }),
    /* @__PURE__ */ jsx("button", { disabled: !ready, onClick: () => onRun(o), className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50", children: "Add watermark" })
  ] });
}
let last = PDF_HF_DEFAULT;
const SLOTS = ["Left", "Centre", "Right"];
const TOKENS = ["{page}", "{total}", "{date}"];
function PdfHfPanel({ el, left, top, width, onBack, onRun }) {
  const [o, setO] = useState(last);
  const P = (p) => setO((v) => last = { ...v, ...p });
  const total = el.count?.unit === "page" ? el.count.n : 0;
  const focus = useRef({ row: "footer", i: 1, input: null });
  const setSlot = (row, i, t) => {
    const next = [...o[row]];
    next[i] = t;
    P({ [row]: next });
  };
  const insert = (tok) => {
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
  const slots = (row, label) => /* @__PURE__ */ jsxs("div", { className: "mt-2", children: [
    /* @__PURE__ */ jsx("div", { className: "mb-1 text-[11px] font-medium text-muted", children: label }),
    /* @__PURE__ */ jsx("div", { className: "flex gap-1", children: SLOTS.map((s, i) => /* @__PURE__ */ jsx(
      "input",
      {
        value: o[row][i],
        maxLength: 120,
        placeholder: s,
        "aria-label": `${label} ${s.toLowerCase()}`,
        onFocus: (e) => focus.current = { row, i, input: e.currentTarget },
        onChange: (e) => setSlot(row, i, e.target.value),
        className: `${input} ${i === 1 ? "text-center" : i === 2 ? "text-right" : ""}`
      },
      s
    )) })
  ] });
  const slider = (label, value, min, max, set2, fmt) => /* @__PURE__ */ jsxs("label", { className: rowCls, children: [
    /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: label }),
    /* @__PURE__ */ jsx("input", { type: "range", min, max, value, onChange: (e) => set2(Number(e.target.value)), className: "min-w-0 flex-1 accent-accent" }),
    /* @__PURE__ */ jsx("span", { className: "w-12 shrink-0 text-right tabular-nums text-muted", children: fmt(value) })
  ] });
  const firstPage = Math.max(o.skipFirst ? 2 : 1, o.start);
  const sample = [...o.footer, ...o.header].find((t) => t.trim());
  const preview = sample ? hfFill(sample, firstPage, total || firstPage, hfDate()) : "";
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel p-2.5 shadow-soft", style: { left, top, width }, role: "dialog", "aria-label": "Header and footer", onKeyDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 pb-0.5", children: [
      /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: onBack, className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
      /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-wide text-muted", children: "Header & footer" })
    ] }),
    slots("header", "Header"),
    slots("footer", "Footer"),
    /* @__PURE__ */ jsxs("div", { className: "mt-2 flex items-center gap-1 text-[11px] text-muted", children: [
      /* @__PURE__ */ jsx("span", { className: "mr-0.5", children: "Insert" }),
      TOKENS.map((t) => /* @__PURE__ */ jsx("button", { onMouseDown: (e) => e.preventDefault(), onClick: () => insert(t), className: "rounded-md bg-hover px-1.5 py-0.5 font-mono text-[11px] text-fg hover:bg-line", children: t }, t))
    ] }),
    slider("Font size", o.size, 6, 24, (v) => P({ size: v }), (v) => `${v} pt`),
    slider("Margin", o.margin, 8, 72, (v) => P({ margin: v }), (v) => `${v} pt`),
    /* @__PURE__ */ jsxs("div", { className: rowCls, children: [
      /* @__PURE__ */ jsx("span", { className: "w-16 shrink-0", children: "Colour" }),
      /* @__PURE__ */ jsx("input", { type: "color", value: o.color, onChange: (e) => P({ color: e.target.value }), "aria-label": "Text colour", className: "h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" }),
      /* @__PURE__ */ jsxs("label", { className: "ml-auto flex items-center gap-1.5", children: [
        "Start page",
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            min: 1,
            max: total || void 0,
            value: o.start,
            onChange: (e) => P({ start: Math.max(1, Math.round(Number(e.target.value)) || 1) }),
            "aria-label": "Start page",
            className: "w-14 rounded-lg border border-line bg-transparent px-1.5 py-1 text-fg outline-none focus:border-accent"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("label", { className: `${rowCls} cursor-pointer`, children: [
      /* @__PURE__ */ jsxs("span", { className: "flex-1", children: [
        "Skip first page ",
        /* @__PURE__ */ jsx("span", { className: "text-muted", children: "(cover)" })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          role: "switch",
          "aria-checked": o.skipFirst,
          "aria-label": "Skip first page",
          onClick: () => P({ skipFirst: !o.skipFirst }),
          className: `relative h-5 w-9 shrink-0 rounded-full transition-colors ${o.skipFirst ? "bg-accent" : "bg-line"}`,
          children: /* @__PURE__ */ jsx("span", { className: `absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${o.skipFirst ? "left-[18px]" : "left-0.5"}` })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[10.5px] leading-snug text-muted", children: [
      preview ? /* @__PURE__ */ jsxs(Fragment, { children: [
        "Page ",
        firstPage,
        " will read “",
        preview.slice(0, 40),
        "”. "
      ] }) : null,
      "{page}",
      " is the page number",
      total ? `, {total} is ${total}` : "",
      ". Runs on this device; you get one new PDF."
    ] }),
    /* @__PURE__ */ jsx("button", { disabled: hfEmpty(o) || total > 0 && firstPage > total, onClick: () => onRun(o), className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50", children: "Add header & footer" })
  ] });
}
const busy = /* @__PURE__ */ new Map();
const subs = /* @__PURE__ */ new Set();
let snap = new Map(busy);
const emit = () => {
  snap = new Map(busy);
  subs.forEach((f) => f());
};
const setBusy = (id, text) => {
  if (text) busy.set(id, text);
  else busy.delete(id);
  emit();
};
const useBusy = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => snap, () => snap);
const statusFor = (id) => (s) => setBusy(id, s === "preparing" ? "Preparing converter…" : "Converting…");
const TARGETS = {
  pdf: ["epub", "txt", "md", "png"],
  epub: ["pdf", "txt", "md", "html"],
  docx: ["pdf", "html", "md", "txt"],
  md: ["pdf", "docx", "epub"],
  html: ["pdf", "docx", "epub"],
  txt: ["pdf", "docx", "epub"],
  zip: []
};
const T_LABEL = (t) => t === "png" ? "Images" : t === "md" ? "Markdown" : DOC_KINDS[t].label;
const T_EXT = (t) => t === "png" ? "png · one per page" : `.${DOC_KINDS[t].ext}`;
const MAX_PAGES = 60;
const baseName = (n) => n.replace(/\.[^.]+$/, "") || "document";
const cardSize = (api) => {
  const z = api.view().zoom;
  return { w: DOC_CW / z, h: DOC_CH / z };
};
const readFile = (f) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = rej;
  r.readAsDataURL(f);
});
async function addDocFiles(api, files, at) {
  const v = api.view();
  const c = at ?? { x: (window.innerWidth / 2 - v.x) / v.zoom, y: (window.innerHeight / 2 - v.y) / v.zoom };
  const { w, h } = cardSize(api);
  const gap = 32 / v.zoom;
  const n = files.filter((f) => docKind(f)).length;
  const visible = api.els().filter((e) => !e.hidden);
  const existing = unionBounds(visible);
  let x0 = c.x - w / 2, y0 = c.y - h / 2;
  const rowW = n * w + (n - 1) * gap;
  if (existing && (!at || visible.some((e) => intersects(bounds(e), { x: x0, y: y0, w: rowW, h })))) {
    x0 = existing.x + existing.w + 120 / v.zoom;
    y0 = existing.y;
  }
  const added = [];
  const ready = [];
  for (const f of files) {
    const kind = docKind(f);
    if (!kind) continue;
    try {
      const src = await readFile(f);
      added.push({
        id: uid(),
        type: "doc",
        src,
        rotation: 0,
        x: x0 + added.length * (w + gap),
        y: y0,
        w,
        h,
        file: { name: f.name || `document.${DOC_KINDS[kind].ext}`, mime: DOC_KINDS[kind].mime, size: f.size, kind }
      });
    } catch {
      api.showError(`Couldn't read ${f.name}`);
    }
  }
  if (!added.length) return { added, ready: Promise.resolve() };
  api.add(added, added.map((a) => a.id));
  for (const el of added) {
    if (el.file.kind !== "pdf" && el.file.kind !== "epub" && el.file.kind !== "docx") continue;
    setBusy(el.id, "Reading…");
    ready.push(
      inspect(el.file.kind, await dataUrlToBytes(el.src), statusFor(el.id)).then((facts) => api.patch(el.id, facts)).finally(() => setBusy(el.id, null))
    );
  }
  return { added, ready: Promise.allSettled(ready) };
}
const findDoc = (api, id) => api.els().find((e) => e.id === id && e.type === "doc");
async function convertDoc(api, id, target) {
  const src = findDoc(api, id);
  if (!src || busy.has(id)) return;
  const kind = src.file.kind;
  const status = statusFor(id);
  setBusy(id, "Converting…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    if (target === "png") {
      const { pages, total } = await pdfPages(bytes, MAX_PAGES, status, (i, n) => setBusy(id, `Rendering page ${i} of ${n}…`));
      const cur2 = findDoc(api, id) ?? src;
      const k = cur2.h / pages[0].h;
      const gw = pages[0].w * k, gh = pages[0].h * k, gap = 24 / api.view().zoom;
      const cols = Math.min(5, pages.length);
      const p0 = api.spot(cur2, cols * gw + (cols - 1) * gap, Math.ceil(pages.length / cols) * (gh + gap));
      const base = baseName(cur2.file.name);
      const out = pages.map((p2, i) => {
        const name2 = `${base}-p${i + 1}.png`;
        return {
          id: uid(),
          type: "image",
          src: p2.src,
          rotation: 0,
          name: name2,
          x: p0.x + i % cols * (gw + gap),
          y: p0.y + Math.floor(i / cols) * (gh + gap * 2.5),
          w: p2.w * k,
          h: p2.h * k,
          file: { name: name2, mime: "image/png", size: p2.size, pw: p2.w, ph: p2.h },
          docPage: { from: id, page: i + 1, of: pages.length }
        };
      });
      api.addOutputs(cur2, out);
      if (total > MAX_PAGES) api.showError(`Made images of the first ${MAX_PAGES} of ${total} pages`);
      return;
    }
    const doc = await readDoc(kind, bytes, src.file.name, status);
    if (!doc.chapters.some((c) => c.blocks.length)) throw new Error("No text or images found in this document");
    if (target === "epub" && !doc.cover && src.thumb && kind === "pdf") {
      const cb = await dataUrlToBytes(src.thumb);
      const img = new Image();
      img.src = src.thumb;
      await img.decode().catch(() => null);
      doc.images["cover"] = { bytes: cb, mime: "image/jpeg", w: img.naturalWidth || 400, h: img.naturalHeight || 560 };
      doc.cover = "cover";
    }
    setBusy(id, "Converting…");
    const outBytes = await writeDoc(doc, target, status);
    const F = DOC_KINDS[target];
    const facts = await inspect(target, outBytes);
    const outSrc = await bytesToDataUrl(outBytes, F.mime);
    const cur = findDoc(api, id) ?? src;
    const name = `${baseName(cur.file.name)}.${F.ext}`;
    const count = facts.count ?? (target === "epub" ? { n: doc.chapters.length, unit: "chapter" } : void 0);
    const p = api.spot(cur, cur.w, cur.h);
    const el = {
      id: uid(),
      type: "doc",
      src: outSrc,
      rotation: 0,
      x: p.x,
      y: p.y,
      w: cur.w,
      h: cur.h,
      file: { name, mime: F.mime, size: outBytes.length, kind: target },
      thumb: facts.thumb,
      count,
      preview: previewHtml(doc),
      conv: { from: id, fmt: target }
    };
    api.addOutputs(cur, [el]);
  } catch (err) {
    if (err instanceof NoTextError) {
      api.patch(id, { noText: true });
      api.showError("This PDF has no text layer (it's scanned). Try PDF → Images instead.");
    } else api.showError(`Couldn't convert to ${T_LABEL(target)}: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function imagesToPdf(api, id, selected, keepOrder = false) {
  const all = api.els();
  const clicked = all.find((e) => e.id === id && e.type === "image");
  if (!clicked) return;
  let imgs = selected.includes(id) ? all.filter((e) => selected.includes(e.id) && e.type === "image" && !e.hidden) : [clicked];
  imgs = keepOrder ? imgs.sort((a, b) => selected.indexOf(a.id) - selected.indexOf(b.id)) : imgs.sort((a, b) => Math.abs(a.y - b.y) > Math.min(a.h, b.h) / 2 ? a.y - b.y : a.x - b.x);
  const run = (async () => {
    const doc = await imagesDoc(imgs.map((i) => ({ src: i.src, name: i.file?.name ?? i.name ?? "image" })));
    const outBytes = await writeDoc(doc, "pdf");
    const facts = await inspect("pdf", outBytes);
    const name = imgs.length > 1 ? `${baseName(imgs[0].file?.name ?? "images")}-${imgs.length}-pages.pdf` : `${baseName(imgs[0].file?.name ?? imgs[0].name ?? "image")}.pdf`;
    const cur = all.find((e) => e.id === id) ?? clicked;
    const { w, h } = cardSize(api);
    const p = api.spot(cur, w, h);
    const el = {
      id: uid(),
      type: "doc",
      src: await bytesToDataUrl(outBytes, "application/pdf"),
      rotation: 0,
      x: p.x,
      y: p.y,
      w,
      h,
      file: { name, mime: "application/pdf", size: outBytes.length, kind: "pdf" },
      thumb: facts.thumb,
      count: facts.count,
      conv: { from: id, fmt: "pdf", srcIds: imgs.map((i) => i.id) }
    };
    api.addOutputs(cur, [el]);
  })();
  api.showProgress(imgs.length > 1 ? `Making a PDF from ${imgs.length} images…` : "Making a PDF…", run);
  try {
    await run;
  } catch (err) {
    api.showError(`Couldn't make the PDF: ${err?.message || "unknown error"}`);
  }
}
const pdfMime = DOC_KINDS.pdf.mime;
const readingOrder = (els) => [...els].sort((a, b) => Math.abs(a.y - b.y) > Math.min(a.h, b.h) / 2 ? a.y - b.y : a.x - b.x);
const isPdf = (e) => !!e && e.type === "doc" && e.file.kind === "pdf" && !e.hidden;
const pageCardsOf = (api, id) => api.els().filter((e) => isPdf(e) && e.pg?.from === id);
const familyName = (api, el) => baseName(el.pg && findDoc(api, el.pg.from)?.file.name || el.file.name.replace(/-p\d+\.pdf$/i, ".pdf"));
const pagesText = (g) => {
  const parts = [];
  for (let i = 0; i < g.length; ) {
    let j = i;
    while (j + 1 < g.length && g[j + 1] === g[j] + 1) j++;
    parts.push(j > i ? `${g[i] + 1}–${g[j] + 1}` : `${g[i] + 1}`);
    i = j + 1;
  }
  return `page${g.length === 1 ? "" : "s"} ${parts.join(", ")}`;
};
function parseRanges(text, total) {
  const groups = [];
  for (const raw of text.split(/[,;]+/)) {
    const tok = raw.trim().toLowerCase();
    if (!tok) continue;
    const m = tok.match(/^(\d+)(?:\s*[-–—]\s*(\d+|end)?)?$/);
    if (!m) throw new Error(`"${raw.trim()}" isn't a page or range like 1-3`);
    const a = Number(m[1]);
    const b = m[2] === void 0 ? tok.includes("-") || tok.includes("–") ? total : a : m[2] === "end" ? total : Number(m[2]);
    if (a < 1 || b < 1 || a > total || b > total) throw new Error(`"${raw.trim()}" is outside this PDF (it has ${total} page${total === 1 ? "" : "s"})`);
    const g = [];
    for (let p = a; a <= b ? p <= b : p >= b; p += a <= b ? 1 : -1) g.push(p - 1);
    groups.push(g);
  }
  if (!groups.length) throw new Error("Type pages or ranges, like 1-3, 4-10");
  return groups;
}
async function pdfCard(bytes, name, at, extra) {
  const facts = await inspect("pdf", bytes);
  return {
    id: uid(),
    type: "doc",
    src: await bytesToDataUrl(bytes, pdfMime),
    rotation: 0,
    ...at,
    file: { name, mime: pdfMime, size: bytes.length, kind: "pdf" },
    thumb: facts.thumb,
    count: facts.count,
    ...extra
  };
}
async function pageCount(el, bytes) {
  if (el.count?.unit === "page") return el.count.n;
  return (await inspect("pdf", bytes)).count?.n ?? 0;
}
async function expandPages(api, id) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  const existing = pageCardsOf(api, id);
  if (existing.length) {
    api.add([], existing.map((e) => e.id));
    api.showError("This PDF's pages are already on the board (selected)");
    return;
  }
  const status = statusFor(id);
  setBusy(id, "Reading pages…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const { thumbs, total } = await pdfThumbs(bytes, MAX_PAGES, status, (i, n) => setBusy(id, `Page ${i} of ${n}…`));
    setBusy(id, "Making page cards…");
    const { parts } = await pdfJob({ kind: "split", bytes, groups: thumbs.map((_, i) => [i]) }, status);
    const cur = findDoc(api, id) ?? src;
    const w = cur.w * 0.62, h = cur.h * 0.62, gap = 28 / api.view().zoom;
    const cols = Math.min(6, parts.length), rows = Math.ceil(parts.length / cols);
    const p0 = api.spot(cur, cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap * 1.6);
    const base = baseName(cur.file.name);
    const out = [];
    for (const [i, part] of parts.entries()) {
      out.push({
        id: uid(),
        type: "doc",
        src: await bytesToDataUrl(part, pdfMime),
        rotation: 0,
        x: p0.x + i % cols * (w + gap),
        y: p0.y + Math.floor(i / cols) * (h + gap * 1.6),
        w,
        h,
        file: { name: `${base}-p${i + 1}.pdf`, mime: pdfMime, size: part.length, kind: "pdf" },
        thumb: thumbs[i],
        count: { n: 1, unit: "page" },
        pg: { from: id, n: i + 1, of: total }
      });
    }
    api.addOutputs(cur, out);
    if (total > MAX_PAGES) api.showError(`Made cards for the first ${MAX_PAGES} of ${total} pages`);
  } catch (err) {
    api.showError(`Couldn't read the pages: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function rotatePage(api, id) {
  const el = findDoc(api, id);
  if (!el?.pg || busy.has(id)) return;
  setBusy(id, "Rotating…");
  try {
    const out = await pdfJob({ kind: "assemble", parts: [{ bytes: await dataUrlToBytes(el.src), rot: 90 }] }, statusFor(id));
    const facts = await inspect("pdf", out);
    api.update(id, { src: await bytesToDataUrl(out, pdfMime), file: { ...el.file, size: out.length }, thumb: facts.thumb ?? el.thumb, pg: { ...el.pg, rot: ((el.pg.rot ?? 0) + 90) % 360 } });
  } catch (err) {
    api.showError(`Couldn't rotate: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function rotatePdf(api, id, deg) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Rotating pages…");
  try {
    const out = await pdfJob({ kind: "assemble", parts: [{ bytes: await dataUrlToBytes(src.src), rot: deg }] }, statusFor(id));
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-rotated.pdf`;
    const el = await pdfCard(out, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "rotate", note: deg === 180 ? "180°" : `${deg}° clockwise`, srcSize: cur.file.size } });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't rotate the PDF: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function flattenPdfCard(api, id) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Flattening…");
  try {
    const r = await pdfJob({ kind: "flatten", bytes: await dataUrlToBytes(src.src) }, statusFor(id));
    if (!r.drawn && !r.fields && !r.dropped) {
      api.showError(r.xfa ? "This is an XFA form, which Dotboard can't flatten. Print it to PDF from Adobe Reader first" : "Nothing to flatten: this PDF has no form fields, comments or signatures");
      return;
    }
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-flattened.pdf`;
    const marks = r.drawn - Math.min(r.drawn, r.fields);
    const note = [r.fields ? plural(r.fields, "field") : "", marks ? plural(marks, "mark") : ""].filter(Boolean).join(" + ") || "annotations removed";
    const el = await pdfCard(r.bytes, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "flatten", note, srcSize: cur.file.size } });
    api.addOutputs(cur, [el]);
    if (r.sigFields) api.showError("Note: a digital signature isn't valid after flattening. Its visible stamp is kept");
  } catch (err) {
    api.showError(`Couldn't flatten the PDF: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function watermarkPdfCard(api, id, o) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Adding watermark…");
  try {
    const { watermarkPdf } = await import("./pdf-watermark-Cjlu_fiW.js");
    const r = await watermarkPdf(await dataUrlToBytes(src.src), o);
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-watermarked.pdf`;
    const what = o.kind === "text" ? `“${o.text.trim().slice(0, 18)}”` : "Logo";
    const note = `${what}${o.pos === "tile" ? " tiled" : ""} · ${r.marked === r.total ? `all ${plural(r.total, "page")}` : `${r.marked} of ${r.total} pages`}`;
    const el = await pdfCard(r.bytes, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "watermark", note, srcSize: cur.file.size, mark: o } });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't watermark the PDF: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function headFootPdfCard(api, id, o) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Adding header & footer…");
  try {
    const { headFootPdf } = await import("./pdf-headfoot-C6xxf8SU.js");
    const r = await headFootPdf(await dataUrlToBytes(src.src), o);
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-header-footer.pdf`;
    const rows = [o.header.some((t) => t.trim()) && "Header", o.footer.some((t) => t.trim()) && "footer"].filter(Boolean).join(" + ");
    const note = `${rows.charAt(0).toUpperCase() + rows.slice(1)} · ${r.done === r.total ? `all ${plural(r.total, "page")}` : `${r.done} of ${r.total} pages`}`;
    const el = await pdfCard(r.bytes, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "headfoot", note, srcSize: cur.file.size, hf: o } });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't add the header & footer: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
let headFootRequest = null;
function requestHeadFoot(id) {
  headFootRequest = id;
  emit();
}
let watermarkRequest = null;
function requestWatermark(id) {
  watermarkRequest = id;
  emit();
}
let flattenRequest = null;
function requestFlatten(id) {
  flattenRequest = id;
  emit();
}
let rotateRequest = null;
function requestRotate(id) {
  rotateRequest = id;
  emit();
}
async function mergePdfs(api, ids) {
  const inputs = readingOrder(api.els().filter((e) => isPdf(e) && ids.includes(e.id)));
  if (inputs.length < 2) return;
  const run = (async () => {
    const parts = await Promise.all(inputs.map(async (e) => ({ bytes: await dataUrlToBytes(e.src) })));
    const out = await pdfJob({ kind: "assemble", parts });
    const fam = new Set(inputs.map((e) => familyName(api, e)));
    const name = fam.size === 1 ? `${[...fam][0]}-edited.pdf` : `${familyName(api, inputs[0])}-merged.pdf`;
    const cur = inputs.reduce((a, b) => b.x + b.w > a.x + a.w ? b : a);
    const { w, h } = cardSize(api);
    const el = await pdfCard(out, name, { ...api.spot(cur, w, h), w, h }, {
      conv: { from: inputs[0].id, fmt: "pdf", op: "merge", srcIds: inputs.map((e) => e.id), srcSize: inputs.reduce((a, e) => a + e.file.size, 0) }
    });
    api.addOutputs(cur, [el]);
  })();
  api.showProgress(`Merging ${inputs.length} PDFs…`, run);
  try {
    await run;
  } catch (err) {
    api.showError(`Couldn't merge: ${err?.message || "unknown error"}`);
  }
}
async function splitPdf(api, id, mode, text) {
  const src = findDoc(api, id);
  if (!src || busy.has(id)) return false;
  const status = statusFor(id);
  setBusy(id, "Splitting…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const total = await pageCount(src, bytes);
    if (!total) throw new Error("Couldn't count this PDF's pages");
    let groups;
    if (mode === "every") {
      if (total < 2) throw new Error("This PDF has only one page");
      groups = Array.from({ length: Math.min(total, MAX_PAGES) }, (_, i) => [i]);
    } else {
      groups = parseRanges(text, total);
      if (mode === "extract") groups = [groups.flat()];
    }
    const { parts } = await pdfJob({ kind: "split", bytes, groups }, status);
    const cur = findDoc(api, id) ?? src;
    const { w, h } = cardSize(api);
    const gap = 28 / api.view().zoom;
    const cols = Math.min(5, parts.length), rows = Math.ceil(parts.length / cols);
    const p0 = api.spot(cur, cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap * 3);
    const base = baseName(cur.file.name);
    const out = [];
    for (const [i, part] of parts.entries()) {
      setBusy(id, `Part ${i + 1} of ${parts.length}…`);
      const g = groups[i];
      const tag = mode === "extract" ? "extract" : g.length === 1 ? `p${g[0] + 1}` : `p${g[0] + 1}-${g[g.length - 1] + 1}`;
      out.push(
        await pdfCard(part, `${base}-${tag}.pdf`, { x: p0.x + i % cols * (w + gap), y: p0.y + Math.floor(i / cols) * (h + gap * 3), w, h }, {
          conv: { from: id, fmt: "pdf", op: "split", note: pagesText(g) }
        })
      );
    }
    api.addOutputs(cur, out);
    if (mode === "every" && total > MAX_PAGES) api.showError(`Split off the first ${MAX_PAGES} of ${total} pages`);
    return true;
  } catch (err) {
    api.showError(`Couldn't split: ${err?.message || "unknown error"}`);
    return false;
  } finally {
    setBusy(id, null);
  }
}
const compressMaxPx = (q) => q >= 0.8 ? 2400 : q >= 0.6 ? 1800 : q >= 0.45 ? 1400 : 1e3;
const COMPRESS_TARGETS_KB = [100, 200, 500, 1e3];
const targetLabel = (bytes) => bytes >= 1e6 && bytes % 1e6 === 0 ? `${bytes / 1e6} MB` : `${Math.round(bytes / 1e3)} KB`;
const targetSettings = (t) => ({ quality: Math.round((0.82 - 0.67 * t) * 100) / 100, maxPx: Math.round(2400 * Math.pow(500 / 2400, t)) });
async function compressToTarget(bytes, target, onPass) {
  if (bytes.length <= target) return { bytes, fits: true, already: true, quality: 1, maxPx: 0, images: 0, changed: 0 };
  let pass = 0;
  let smallest = null;
  const attempt = async (t) => {
    const s = targetSettings(t);
    onPass?.(++pass);
    const r = await pdfJob({ kind: "compress", bytes, ...s });
    const out = r.bytes.length < bytes.length ? r.bytes : bytes;
    const res = { bytes: out, fits: out.length <= target, already: false, ...s, images: r.images, changed: r.changed };
    if (!smallest || out.length < smallest.bytes.length) smallest = res;
    return res;
  };
  const gentle = await attempt(0);
  if (gentle.fits) return gentle;
  let best = await attempt(1);
  if (!best.fits) return smallest;
  let lo = 0, hi = 1;
  for (let i = 0; i < 5; i++) {
    const mid = (lo + hi) / 2;
    const r = await attempt(mid);
    if (r.fits) {
      hi = mid;
      best = r;
    } else lo = mid;
  }
  return best;
}
async function compressPdf(api, id, quality, target) {
  const src = findDoc(api, id);
  if (!src || busy.has(id)) return;
  setBusy(id, target ? `Aiming for ${targetLabel(target)}…` : "Compressing…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    let out, note, q = quality;
    if (target) {
      const r = await compressToTarget(bytes, target, (n) => setBusy(id, `Aiming for ${targetLabel(target)} · pass ${n}…`));
      out = r.bytes;
      q = r.quality;
      note = r.already ? `already under ${targetLabel(target)}` : r.fits ? `under ${targetLabel(target)} · images ${Math.round(r.quality * 100)}%, ≤${r.maxPx} px` : `Smallest we could get: ${docSize(out.length)}`;
      if (!r.fits) api.showError(`Couldn't reach ${targetLabel(target)}. Smallest we could get: ${docSize(out.length)}${r.images ? "" : " (no images to shrink)"}`);
    } else {
      const res = await pdfJob({ kind: "compress", bytes, quality, maxPx: compressMaxPx(quality) }, (s) => setBusy(id, s === "preparing" ? "Preparing…" : "Compressing…"));
      const smaller = res.bytes.length < bytes.length;
      out = smaller ? res.bytes : bytes;
      note = !smaller ? "already compact, no savings" : res.changed ? `${res.changed} image${res.changed === 1 ? "" : "s"} shrunk` : res.images ? "images already compact" : "no images to shrink";
    }
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const el = await pdfCard(out, `${baseName(cur.file.name)}-compressed.pdf`, { ...p, w: cur.w, h: cur.h }, {
      conv: { from: id, fmt: "pdf", op: "compress", note, srcSize: bytes.length, q, ...target ? { target } : {} }
    });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't compress: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
const ZIP_MAX_PAGES = 100;
const ZIP_DPIS = [72, 150, 300];
const ZIP_DEFAULT = { fmt: "png", dpi: 150, quality: 0.85 };
const zipOptsLabel = (o) => `${o.fmt === "png" ? "PNG" : `JPG ${Math.round(o.quality * 100)}%`} · ${o.dpi} DPI`;
const pageName = (base, i, n, fmt) => `${base}-p${String(i + 1).padStart(String(n).length, "0")}.${fmt === "png" ? "png" : "jpg"}`;
async function pdfToZip(api, id, o, download = false) {
  const src = findDoc(api, id);
  if (!src || busy.has(id) || src.file.kind !== "pdf") return;
  setBusy(id, "Rendering pages…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const { pages, total } = await pdfPageBlobs(bytes, o, ZIP_MAX_PAGES, statusFor(id), (i, n) => setBusy(id, `Rendering page ${i} of ${n}…`));
    if (!pages.length) throw new Error("This PDF has no pages");
    const cur = findDoc(api, id) ?? src;
    const base = baseName(cur.file.name);
    const { zipFiles } = await import("./app-CA1fqWTA.js").then((n) => n.o);
    const zip = await zipFiles(pages.map((p, i) => ({ blob: p.blob, name: pageName(base, i, pages.length, o.fmt) })), (t) => setBusy(id, t));
    const zbytes = new Uint8Array(await zip.arrayBuffer());
    const pos = api.spot(cur, cur.w, cur.h);
    const el = {
      id: uid(),
      type: "doc",
      src: await bytesToDataUrl(zbytes, DOC_KINDS.zip.mime),
      rotation: 0,
      x: pos.x,
      y: pos.y,
      w: cur.w,
      h: cur.h,
      file: { name: `${base}-${o.fmt === "png" ? "png" : "jpg"}.zip`, mime: DOC_KINDS.zip.mime, size: zbytes.length, kind: "zip" },
      thumb: cur.thumb,
      count: { n: pages.length, unit: "image" },
      conv: { from: id, fmt: "zip", op: "zip", img: o, srcSize: bytes.length, note: total > pages.length ? `first ${pages.length} of ${total} pages` : void 0 }
    };
    api.addOutputs(cur, [el]);
    if (total > pages.length) api.showError(`Made images of the first ${pages.length} of ${total} pages`);
    if (download) await downloadDoc(el);
    return el;
  } catch (err) {
    api.showError(`Couldn't make the ZIP: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
const sizeReports = /* @__PURE__ */ new Map();
let sizeRequest = null;
function requestAnalyze(id) {
  sizeRequest = id;
  emit();
}
let audioRequest = null;
function requestAudio(id) {
  audioRequest = id;
  emit();
}
async function analyzeSize(api, id) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  const have = sizeReports.get(id);
  if (have && have.size === src.file.size) return;
  setBusy(id, "Analyzing size…");
  try {
    const r = await pdfJob({ kind: "analyze", bytes: await dataUrlToBytes(src.src) }, (s) => setBusy(id, s === "preparing" ? "Preparing…" : "Analyzing size…"));
    sizeReports.set(id, { size: src.file.size, r });
  } catch (err) {
    sizeReports.set(id, { size: src.file.size, err: err?.message || "unknown error" });
  } finally {
    setBusy(id, null);
  }
}
const SIZE_PARTS = [
  { k: "images", label: "Images", color: "#f59f00" },
  { k: "fonts", label: "Fonts", color: "#4c6ef5" },
  { k: "content", label: "Page content", color: "#12b886" },
  { k: "metadata", label: "Metadata", color: "#e64980" },
  { k: "other", label: "Other", color: "#adb5bd" }
];
const ANALYZE_TARGETS_KB = [100, 200, 500, 1e3, 2e3, 5e3];
function suggestTarget(r) {
  const reach = (r.total - r.parts.images + r.parts.images * 0.15) * 1.1;
  const under = ANALYZE_TARGETS_KB.map((kb) => kb * 1e3).filter((b) => b < r.total * 0.9);
  if (!under.length) return 0;
  return under.find((b) => b >= reach) ?? under[under.length - 1];
}
const pctOf = (n, r) => {
  if (!r.total || n <= 0) return 0;
  const p = Math.round(n / r.total * 100);
  return n < r.total ? Math.min(99, p) : 100;
};
const pctLabel = (n, r) => n > 0 && r.total && n / r.total < 5e-3 ? "<1%" : `${pctOf(n, r)}%`;
function sizeTips(r, target) {
  const p = (k) => pctOf(r.parts[k], r);
  const tips = [];
  if (r.images.count && p("images") >= 40)
    tips.push(`Images are ${p("images")}% of this PDF. Try Compress PDF → target size${target ? ` (${targetLabel(target)})` : ""}: it shrinks the images and leaves text sharp.`);
  else if (r.images.count && p("images") >= 15) tips.push(`Images are ${p("images")}%. Compress PDF can trim them, but expect a smaller saving.`);
  if (p("fonts") >= 25)
    tips.push(`Fonts are ${p("fonts")}%${r.fonts.files ? `, from ${plural(r.fonts.files, "embedded font file")}` : ""}. Compress PDF doesn't change fonts. If you made this PDF, export it again with fewer fonts or with "subset fonts" turned on.`);
  if (p("content") >= 40)
    tips.push(`Page content (text and drawings) is ${p("content")}%. Detailed vector drawings, charts or maps are heavy, and compressing images won't help much. Splitting the PDF or making images of busy pages can.`);
  if (p("metadata") >= 10) tips.push(`Metadata is ${p("metadata")}%. That's often edit history saved by the app that made the PDF.`);
  if (r.attachments >= r.total * 0.1) tips.push(`Files attached inside the PDF take ${docSize(r.attachments)} (in Other).`);
  if (!tips.length && r.total <= 1e5) tips.push("This PDF is already under 100 KB.");
  if (!tips.length) tips.push("No single part stands out. Compress PDF may still trim it a little.");
  return tips;
}
const OCR_LANG_KEY = "dotboard-ocr-langs";
const OCR_CODES = ["eng", "hin", "ben", "tam", "tha"];
const OCR_LANG_OPTS = [
  { code: "eng", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "ben", label: "Bengali" },
  { code: "tam", label: "Tamil" },
  { code: "tha", label: "Thai" }
];
function savedOcrLangs() {
  try {
    const v = JSON.parse(localStorage.getItem(OCR_LANG_KEY) ?? "[]");
    const ok = Array.isArray(v) ? v.filter((c) => OCR_CODES.includes(c)) : [];
    return ok.length ? ok : ["eng"];
  } catch {
    return ["eng"];
  }
}
const saveOcrLangs = (l) => {
  try {
    localStorage.setItem(OCR_LANG_KEY, JSON.stringify(l));
  } catch {
  }
};
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
let ocrRequest = null;
function requestOcr(id) {
  ocrRequest = id;
  emit();
}
async function ocrDoc(api, id, langs, want, areas = {}) {
  const src = api.els().find((e) => e.id === id && (e.type === "image" || e.type === "doc" && e.file.kind === "pdf"));
  if (!src || busy.has(id) || !langs.length) return;
  saveOcrLangs(langs);
  setBusy(id, "Starting OCR…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const { runOcr, langsLabel } = await import("./ocr-bH1Ljd-2.js");
    const input = src.type === "doc" ? { pdf: bytes } : { images: [new Blob([bytes], { type: src.file?.mime ?? "image/png" })] };
    const r = await runOcr(input, langs, want === "pdf" || want === "both", (m) => setBusy(id, m), areas);
    const cur = api.els().find((e) => e.id === id) ?? src;
    const name = src.type === "doc" ? src.file.name : src.file?.name ?? src.name ?? "image";
    const base = baseName(name);
    const { w, h } = cardSize(api);
    const nAreas = Object.values(areas).reduce((n, a) => n + a.length, 0);
    const note = r.fromText === r.pages ? `${plural(r.pages, "page")} · PDF's own text, no OCR needed` : `${plural(r.pages, "page")} · ${langsLabel(langs)}${r.fromText ? ` · ${r.fromText} from PDF text` : ""}${nAreas ? ` · ${plural(nAreas, "area")}` : ""}`;
    const out = [];
    const p = api.spot(cur, w, h);
    const gap = 40 / api.view().zoom;
    if (r.pdf) {
      const facts = await inspect("pdf", r.pdf).catch(() => ({}));
      out.push({
        id: uid(),
        type: "doc",
        src: await bytesToDataUrl(r.pdf, pdfMime),
        rotation: 0,
        x: p.x,
        y: p.y,
        w,
        h,
        file: { name: `${base}-ocr.pdf`, mime: pdfMime, size: r.pdf.length, kind: "pdf" },
        thumb: facts.thumb ?? (src.type === "doc" ? src.thumb : void 0),
        count: facts.count,
        conv: { from: id, fmt: "pdf", op: "ocr", langs, note, srcSize: bytes.length }
      });
    }
    if (want === "docx") {
      setBusy(id, "Writing the Word document…");
      const doc = await readDoc("txt", new TextEncoder().encode(r.text), `${base}.txt`);
      const db = await writeDoc(doc, "docx");
      out.push({
        id: uid(),
        type: "doc",
        src: await bytesToDataUrl(db, DOC_KINDS.docx.mime),
        rotation: 0,
        x: p.x,
        y: p.y,
        w,
        h,
        file: { name: `${base}.docx`, mime: DOC_KINDS.docx.mime, size: db.length, kind: "docx" },
        preview: previewHtml(doc),
        conv: { from: id, fmt: "docx", op: "ocr", langs, note, srcSize: bytes.length }
      });
    }
    if (want === "txt" || want === "both") {
      const tb = new TextEncoder().encode(r.text);
      const preview = r.text.split(/\n{2,}/).slice(0, 80).map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`).join("");
      out.push({
        id: uid(),
        type: "doc",
        src: await bytesToDataUrl(tb, DOC_KINDS.txt.mime),
        rotation: 0,
        x: p.x,
        y: p.y + (out.length ? h + gap : 0),
        w,
        h,
        file: { name: `${base}.txt`, mime: DOC_KINDS.txt.mime, size: tb.length, kind: "txt" },
        preview,
        conv: { from: id, fmt: "txt", op: "ocr", langs, note, srcSize: bytes.length }
      });
    }
    api.addOutputs(cur, out);
    if (r.total > r.pages) api.showError(`Read the first ${r.pages} of ${r.total} pages. Split the PDF to read the rest`);
    return out;
  } catch (err) {
    api.showError(`OCR failed: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
const handTexts = /* @__PURE__ */ new Map();
async function readHandText(api, id) {
  const src = findDoc(api, id);
  if (!src) return "";
  const hit = handTexts.get(id);
  if (hit && hit.size === src.file.size) return hit.text;
  const { docText: docText2 } = await Promise.resolve().then(() => handwriting);
  const text = await docText2(src.file.kind, await dataUrlToBytes(src.src), src.file.name);
  handTexts.set(id, { size: src.file.size, text });
  return text;
}
async function handwriteDoc(api, id, opts, text) {
  const src = findDoc(api, id);
  if (!src || busy.has(id) || src.file.kind === "zip") return;
  setBusy(id, "Reading text…");
  try {
    const t = text ?? await readHandText(api, id);
    if (!t.trim()) throw new Error(src.noText ? "this PDF has no text layer (it's scanned). Run OCR first, then write the OCR text" : "there's no text in this file");
    const hw = await Promise.resolve().then(() => handwriting);
    const o = opts ?? hw.handDefaultFor(t);
    setBusy(id, "Loading font…");
    const r = await hw.renderHandwriting(t, o, (i) => setBusy(id, `Writing page ${i}…`));
    const cur = findDoc(api, id) ?? src;
    const base = baseName(cur.file.name);
    const facts = await inspect("pdf", r.pdf).catch(() => ({}));
    const { w, h } = cardSize(api);
    const pos = api.spot(cur, w, h);
    const el = {
      id: uid(),
      type: "doc",
      src: await bytesToDataUrl(r.pdf, pdfMime),
      rotation: 0,
      x: pos.x,
      y: pos.y,
      w,
      h,
      file: { name: `${base}-handwritten.pdf`, mime: pdfMime, size: r.pdf.length, kind: "pdf" },
      thumb: facts.thumb,
      count: facts.count ?? { n: r.pages, unit: "page" },
      conv: { from: id, fmt: "pdf", op: "hand", hand: o, note: hw.handLabel(o), srcSize: src.file.size }
    };
    api.addOutputs(cur, [el]);
    if (r.truncated) api.showError(`Wrote the first ${r.pages} pages. Split the text to write the rest`);
    return el;
  } catch (err) {
    api.showError(`Couldn't write it by hand: ${err?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
async function downloadDoc(el) {
  const blob = new Blob([await dataUrlToBytes(el.src)], { type: el.file.mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = el.file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
const GOLD = "var(--ui-doc-tint)";
const BTN_OFF = 26;
function screenRect(el, v) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}
function wire(src, out, v) {
  return wireRect(screenRect(src, v), screenRect(out, v));
}
function wireRect(a, b) {
  if (b.x < a.x + a.w + BTN_OFF && b.y > a.y + a.h || b.y > a.y + a.h + 40) {
    const x02 = a.x + a.w / 2, y02 = a.y + a.h + 14;
    const x32 = b.x + Math.min(b.w / 2, 40), y32 = b.y - 34;
    const dy = Math.max(24, Math.abs(y32 - y02) / 2);
    return { d: `M${x02},${y02}C${x02},${y02 + dy} ${x32},${y32 - dy} ${x32},${y32}`, end: { x: x32, y: y32 }, mid: { x: (x02 + x32) / 2, y: (y02 + y32) / 2 }, vertical: true };
  }
  if (b.x - (a.x + a.w + BTN_OFF) > b.w * 1.5 && b.y < a.y + a.h && b.y + b.h > a.y) {
    const x02 = a.x + a.w * 0.3, y02 = a.y - 14;
    const x32 = b.x + Math.min(b.w / 2, 40), y32 = b.y - 14;
    const top = Math.min(y02, y32) - 30 - Math.min(40, Math.abs(x32 - x02) / 20);
    return { d: `M${x02},${y02}C${x02},${top} ${x32},${top} ${x32},${y32}`, end: { x: x32, y: y32 }, mid: { x: (x02 + x32) / 2, y: 0.75 * top + 0.25 * ((y02 + y32) / 2) }, vertical: false };
  }
  const x0 = a.x + a.w + BTN_OFF, y0 = a.y + a.h / 2;
  const x3 = b.x, y3 = b.y + b.h / 2;
  const dx = Math.max(40, Math.abs(x3 - x0) / 2);
  const x1 = x0 + dx, x2 = x3 - dx;
  return { d: `M${x0},${y0}C${x1},${y0} ${x2},${y3} ${x3},${y3}`, end: { x: x3, y: y3 }, mid: { x: (x0 + 3 * x1 + 3 * x2 + x3) / 8, y: (y0 + y3) / 2 }, vertical: false };
}
const kindLabel = (el) => el.type === "doc" ? DOC_KINDS[el.file.kind].label : "Image";
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function DocChrome({ elements, selected, view, dragging, color, api }) {
  const busyMap = useBusy();
  const [menu, setMenuRaw] = useState(null);
  const [mode, setMode] = useState("convert");
  const [zopts, setZopts] = useState(ZIP_DEFAULT);
  const [splitMode, setSplitMode] = useState("ranges");
  const [ranges, setRanges] = useState("");
  const [quality, setQuality] = useState(70);
  const [cmode, setCmode] = useState("quality");
  const [preset, setPreset] = useState(100);
  const [customKB, setCustomKB] = useState("150");
  const customVal = Math.round(Number(customKB));
  const targetBytes = preset === "custom" ? customVal >= 10 ? customVal * 1e3 : 0 : preset * 1e3;
  const setMenu = (id, m = "convert") => {
    setMenuRaw(id);
    setMode(m);
    setAreaPick(false);
  };
  const [ocrLangs, setOcrLangs] = useState(savedOcrLangs);
  const [ocrWant, setOcrWant] = useState("both");
  const [ocrAreas, setOcrAreas] = useState({ id: "", areas: {} });
  const [areaPick, setAreaPick] = useState(false);
  const ocrReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ocrRequest, () => null);
  useEffect(() => {
    if (!ocrReq) return;
    ocrRequest = null;
    setOcrLangs(savedOcrLangs());
    setMenu(ocrReq, "ocr");
  }, [ocrReq]);
  const sizeReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => sizeRequest, () => null);
  useEffect(() => {
    if (!sizeReq) return;
    sizeRequest = null;
    setMenu(sizeReq, "size");
  }, [sizeReq]);
  const audioReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => audioRequest, () => null);
  useEffect(() => {
    if (!audioReq) return;
    audioRequest = null;
    setMenu(audioReq, "audio");
  }, [audioReq]);
  const [rotDeg, setRotDeg] = useState(90);
  const rotateReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => rotateRequest, () => null);
  useEffect(() => {
    if (!rotateReq) return;
    rotateRequest = null;
    setMenu(rotateReq, "rotate");
  }, [rotateReq]);
  const flattenReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => flattenRequest, () => null);
  useEffect(() => {
    if (!flattenReq) return;
    flattenRequest = null;
    setMenu(flattenReq, "flatten");
  }, [flattenReq]);
  const markReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => watermarkRequest, () => null);
  useEffect(() => {
    if (!markReq) return;
    watermarkRequest = null;
    setMenu(markReq, "watermark");
  }, [markReq]);
  const hfReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => headFootRequest, () => null);
  useEffect(() => {
    if (!hfReq) return;
    headFootRequest = null;
    setMenu(hfReq, "headfoot");
  }, [hfReq]);
  useEffect(() => {
    if (menu && mode === "size") void analyzeSize(api, menu);
  }, [menu, mode, busyMap.has(menu ?? "")]);
  const [hopts, setHopts] = useState(HAND_DEFAULT);
  const [htext, setHtext] = useState(null);
  useEffect(() => {
    if (!menu || mode !== "hand") return;
    let live = true;
    setHtext(null);
    readHandText(api, menu).then((t) => {
      if (!live) return;
      setHtext(t);
      if (/[\u0900-\u097F]/.test(t)) setHopts((o) => ({ ...o, font: "kalam" }));
    }).catch(() => live && setHtext(""));
    return () => {
      live = false;
    };
  }, [menu, mode]);
  const [preview, setPreview] = useState(true);
  const byId = new Map(elements.map((e) => [e.id, e]));
  const docs = elements.filter((e) => e.type === "doc" && !e.hidden);
  const W = window.innerWidth, H = window.innerHeight;
  const menuDoc = menu ? docs.find((d) => d.id === menu) : void 0;
  const menuImg = menu && mode === "ocr" && !menuDoc ? elements.find((e) => e.id === menu && e.type === "image" && !e.hidden) : void 0;
  const menuNode = menuDoc;
  const single = selected.length === 1 ? docs.find((d) => d.id === selected[0]) : void 0;
  const selPdfs = docs.filter((d) => d.file.kind === "pdf" && selected.includes(d.id));
  const pageCount2 = /* @__PURE__ */ new Map();
  for (const d of docs) if (d.pg) pageCount2.set(d.pg.from, (pageCount2.get(d.pg.from) ?? 0) + 1);
  const links = [];
  const labelled = /* @__PURE__ */ new Set();
  for (const o of elements) {
    if (o.hidden) continue;
    if (o.type === "image" && o.docPage?.page === 1) {
      const src = byId.get(o.docPage.from);
      if (src && !src.hidden)
        links.push({ key: o.id, w: wire(src, o, view), label: { head: `${kindLabel(src)} → PNG`, lines: [plural(o.docPage.of, "page")] } });
    } else if (o.type === "doc" && o.pg) {
      const src = byId.get(o.pg.from);
      if (!src || src.hidden) continue;
      if (selected.includes(o.id)) links.push({ key: o.id, w: wire(src, o, view), faint: true });
      if (labelled.has(o.pg.from)) continue;
      labelled.add(o.pg.from);
      const pages = docs.filter((d) => d.pg?.from === o.pg.from);
      const rs = pages.map((d) => screenRect(d, view));
      const pad = 12;
      const x0 = Math.min(...rs.map((r) => r.x)) - pad, y0 = Math.min(...rs.map((r) => r.y)) - pad;
      const box = { x: x0, y: y0, w: Math.max(...rs.map((r) => r.x + r.w)) + pad - x0, h: Math.max(...rs.map((r) => r.y + r.h)) + pad - y0 };
      const n = pages.length;
      links.push({
        key: `grid-${o.pg.from}`,
        w: wireRect(screenRect(src, view), box),
        box,
        label: { head: "PDF → Pages", lines: [n === o.pg.of ? plural(n, "page") : `${n} of ${plural(o.pg.of, "page")}`] }
      });
    } else if (o.type === "doc" && o.conv) {
      const c = o.conv;
      if (c.op === "merge" && c.srcIds) {
        const srcs = c.srcIds.map((sid) => byId.get(sid)).filter((s) => !!s && !s.hidden);
        const dist = (s) => {
          const b = bounds(s);
          return Math.hypot(b.x - o.x, b.y - o.y);
        };
        const near = srcs.reduce((a, s) => !a || dist(s) < dist(a) ? s : a, void 0);
        for (const src2 of srcs) {
          links.push({
            key: `${o.id}-${src2.id}`,
            w: wire(src2, o, view),
            label: src2 === near ? { head: "Merge → PDF", lines: [[plural(c.srcIds.length, "input"), docCount(o.count)].filter(Boolean).join(" · "), docSize(o.file.size)] } : void 0
          });
        }
        continue;
      }
      if (c.op === "split") {
        const src2 = byId.get(c.from);
        if (!src2 || src2.hidden) continue;
        const parts = elements.filter((e) => e.type === "doc" && !e.hidden && e.conv?.op === "split" && e.conv.from === c.from);
        const first = parts[0] === o;
        const lines2 = parts.slice(0, 4).map((p) => `${p.conv?.note ?? ""} · ${docSize(p.file.size)}`);
        if (parts.length > 4) lines2.push(`+${parts.length - 4} more`);
        links.push({ key: o.id, w: wire(src2, o, view), label: first ? { head: `Split → ${plural(parts.length, "PDF")}`, lines: lines2 } : void 0 });
        continue;
      }
      const src = byId.get(c.from);
      if (!src || src.hidden) continue;
      let head, lines;
      if (c.op === "ocr") {
        const twin = elements.find((e) => e !== o && e.type === "doc" && !e.hidden && e.conv?.op === "ocr" && e.conv.from === c.from && e.conv.fmt !== c.fmt);
        if (twin && c.fmt === "txt") {
          links.push({ key: o.id, w: wire(src, o, view) });
          continue;
        }
        head = twin ? "OCR → PDF + Text" : `OCR → ${c.fmt === "pdf" ? "Searchable PDF" : c.fmt === "docx" ? "Word" : "Text"}`;
        lines = [c.note ?? "", twin ? `PDF ${docSize(o.file.size)} · TXT ${docSize(twin.file.size)}` : `${DOC_KINDS[c.fmt].label} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "flatten") {
        head = "Flatten PDF";
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "watermark") {
        head = "Watermark PDF";
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "headfoot") {
        head = "Header & footer";
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "rotate") {
        head = "Rotate PDF";
        lines = [`All pages ${c.note ?? ""}`, `${docCount(o.count)} · ${docSize(o.file.size)}`];
      } else if (c.op === "hand") {
        head = `${kindLabel(src)} → Handwriting`;
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "zip") {
        head = "PDF → ZIP";
        lines = [[plural(o.count?.n ?? 0, "image"), c.img ? zipOptsLabel(c.img) : ""].filter(Boolean).join(" · "), c.note ?? "", `ZIP · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "compress") {
        const before = c.srcSize ?? 0;
        const pct = before ? Math.round((1 - o.file.size / before) * 100) : 0;
        head = c.target ? `Compress PDF → ${targetLabel(c.target)}` : "Compress PDF";
        lines = [`${docSize(before)} → ${docSize(o.file.size)}${pct > 0 ? ` · −${pct}%` : ""}`, pct > 0 && pct < 10 && !c.target ? `${c.note} · small saving` : c.note ?? ""].filter(Boolean);
      } else if (c.srcIds && src.type === "image") {
        const total = c.srcIds.reduce((a, i) => {
          const e = byId.get(i);
          return a + (e?.type === "image" ? e.file?.size ?? 0 : 0);
        }, 0);
        head = `${c.srcIds.length > 1 ? "Images" : "Image"} → PDF`;
        lines = [`${plural(c.srcIds.length, "image")} · ${docSize(total)} → ${docSize(o.file.size)}`];
      } else {
        head = `${kindLabel(src)} → ${DOC_KINDS[c.fmt].label}`;
        const cnt = src.type === "doc" ? docCount(src.count) : "";
        lines = [[cnt, `${docSize(src.type === "doc" ? src.file.size : 0)} → ${docSize(o.file.size)}`].filter(Boolean).join(" · ")];
      }
      links.push({ key: o.id, w: wire(src, o, view), label: { head, lines } });
    }
  }
  const tools = menuNode?.file.kind === "pdf";
  const hasPages = !!menuNode && (pageCount2.get(menuNode.id) ?? 0) > 0;
  const runMenu = (f) => {
    setMenu(null);
    f();
  };
  const itemCls = "flex h-10 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent";
  const chip2 = (on) => `flex-1 rounded-lg px-1.5 py-1.5 text-[12px] font-medium ${on ? "bg-accent text-on-accent" : "border border-line text-fg hover:bg-hover"}`;
  return /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0 overflow-hidden", children: [
    /* @__PURE__ */ jsx("svg", { className: "absolute inset-0 h-full w-full", pointerEvents: "none", children: links.map(({ key, w, faint, box }) => /* @__PURE__ */ jsxs("g", { opacity: faint ? 0.55 : 1, children: [
      box && /* @__PURE__ */ jsx("rect", { x: box.x, y: box.y, width: box.w, height: box.h, rx: 14, fill: color, fillOpacity: 0.04, stroke: color, strokeOpacity: 0.45, strokeWidth: 1.5, strokeDasharray: "6 6" }),
      /* @__PURE__ */ jsx("path", { d: w.d, fill: "none", stroke: color, strokeOpacity: 0.25, strokeWidth: faint ? 4 : 6, strokeLinecap: "round" }),
      /* @__PURE__ */ jsx("path", { d: w.d, fill: "none", stroke: color, strokeWidth: faint ? 1.75 : 2.5, strokeLinecap: "round", className: "wire-flow" }),
      /* @__PURE__ */ jsx("circle", { cx: w.end.x, cy: w.end.y, r: faint ? 3.5 : 4.5, fill: color })
    ] }, key)) }),
    links.map(
      ({ key, w, label }) => label ? /* @__PURE__ */ jsxs(
        "div",
        {
          className: "absolute whitespace-nowrap rounded-xl border border-accent/50 bg-panel/95 px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg",
          style: { left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" },
          children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold", children: label.head }),
            label.lines.map((l, i) => /* @__PURE__ */ jsx("div", { children: l }, i))
          ]
        },
        key
      ) : null
    ),
    docs.map((el) => {
      const r = screenRect(el, view);
      if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200) return null;
      const b = busyMap.get(el.id);
      const showConvert = !el.locked && el.file.kind !== "zip" && (!el.pg || selected.includes(el.id));
      return /* @__PURE__ */ jsxs("div", { children: [
        r.w >= 56 && b && /* @__PURE__ */ jsxs("div", { className: "absolute flex items-center gap-1.5 whitespace-nowrap text-[11px] leading-5 text-muted", style: { left: r.x, top: r.y - 24 }, children: [
          /* @__PURE__ */ jsx(Loader2, { size: 12, className: "animate-spin text-hl-ink" }),
          /* @__PURE__ */ jsx("span", { className: "font-medium text-fg", children: b })
        ] }),
        el.file.kind === "pdf" && !el.pg && !el.locked && !b && r.w >= 70 && /* @__PURE__ */ jsxs(
          "button",
          {
            title: "Show this PDF's pages as cards",
            onClick: () => expandPages(api, el.id),
            className: "pointer-events-auto absolute flex h-6 items-center gap-1 rounded-full node-btn px-2 text-[11px] font-semibold text-doc hover:brightness-105",
            style: { left: r.x + r.w, top: r.y - 30, transform: "translateX(-100%)", background: GOLD },
            children: [
              /* @__PURE__ */ jsx(LayoutGrid, { size: 12, strokeWidth: 2.5 }),
              " Pages"
            ]
          }
        ),
        showConvert && /* @__PURE__ */ jsx(
          "button",
          {
            "aria-label": "Convert document",
            title: "Convert document",
            onClick: () => setMenu(menu === el.id ? null : el.id),
            disabled: !!b,
            className: "pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn text-doc transition-transform hover:scale-110 disabled:opacity-60 disabled:hover:scale-100",
            style: { left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2, background: GOLD },
            children: b ? /* @__PURE__ */ jsx(Loader2, { size: 15, className: "animate-spin" }) : /* @__PURE__ */ jsx(ArrowRightLeft, { size: 15, strokeWidth: 2.5 })
          }
        )
      ] }, el.id);
    }),
    elements.map((el) => {
      if (el.type !== "image" || el.hidden) return null;
      const b = busyMap.get(el.id);
      if (!b) return null;
      const r = screenRect(el, view);
      return /* @__PURE__ */ jsxs("div", { className: "absolute flex items-center gap-1.5 whitespace-nowrap text-[11px] leading-5 text-muted", style: { left: r.x, top: r.y - 24 }, children: [
        /* @__PURE__ */ jsx(Loader2, { size: 12, className: "animate-spin text-hl-ink" }),
        /* @__PURE__ */ jsx("span", { className: "font-medium text-fg", children: b })
      ] }, `busy-${el.id}`);
    }),
    selPdfs.length >= 2 && !dragging && (() => {
      const rs = selPdfs.map((d) => screenRect(d, view));
      const x0 = Math.min(...rs.map((r) => r.x)), x1 = Math.max(...rs.map((r) => r.x + r.w));
      const y0 = Math.min(...rs.map((r) => r.y));
      const left = Math.min(Math.max(90, (x0 + x1) / 2), W - 90);
      const top = Math.max(64, y0 - 84);
      return /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => mergePdfs(api, selPdfs.map((d) => d.id)),
          className: "pointer-events-auto absolute flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full node-btn px-3.5 py-1.5 text-sm font-semibold text-doc hover:brightness-105",
          style: { left, top, background: GOLD },
          children: [
            /* @__PURE__ */ jsx(Combine, { size: 15, strokeWidth: 2.5 }),
            " Merge ",
            selPdfs.length,
            " into PDF"
          ]
        }
      );
    })(),
    single && !dragging && !busyMap.has(single.id) && (() => {
      const el = single;
      const r = screenRect(el, view);
      const pw = Math.min(Math.max(r.w, 236), 300, W - 16);
      const left = Math.max(8, Math.min(
        r.x,
        W - pw - 84
        /* clear the right tool rail */
      ));
      const isPdf2 = el.file.kind === "pdf";
      const top = Math.min(r.y + r.h + 18, H - (preview && el.preview ? 330 : el.pg ? 150 : 110) - (isPdf2 ? el.pg ? 176 : 216 : 48));
      const K = DOC_KINDS[el.file.kind];
      const act = "flex items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm font-medium text-fg hover:border-accent hover:bg-accent hover:text-on-accent";
      return /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass", style: { left, top, width: pw }, children: [
        /* @__PURE__ */ jsxs("div", { className: "truncate tabular-nums", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-fg", children: el.pg ? `Page ${el.pg.n} of ${el.pg.of}` : K.label }),
          " · ",
          docSize(el.file.size),
          !el.pg && el.count && ` · ${docCount(el.count)}`,
          el.pg?.rot ? ` · rotated ${el.pg.rot}°` : ""
        ] }),
        el.noText && !el.pg && /* @__PURE__ */ jsxs("p", { className: "mt-1.5 flex gap-1.5 text-warn", children: [
          /* @__PURE__ */ jsx(TriangleAlert, { size: 13, className: "mt-px shrink-0" }),
          " This PDF has no text layer (it's scanned). Use OCR to make it searchable."
        ] }),
        preview && el.preview && /* @__PURE__ */ jsx(
          "div",
          {
            className: "doc-preview mt-2 max-h-[220px] overflow-auto rounded-xl bg-white p-3 text-[12px] leading-relaxed text-[#171e19] select-text [&_blockquote]:border-l-2 [&_blockquote]:pl-2 [&_blockquote]:italic [&_h1]:mb-1 [&_h1]:text-[15px] [&_h1]:font-bold [&_h2]:mb-1 [&_h2]:text-[13.5px] [&_h2]:font-bold [&_h3]:font-semibold [&_p]:mb-1.5 [&_pre]:overflow-x-auto [&_pre]:bg-[#f1f3f5] [&_pre]:p-1.5 [&_pre]:text-[10.5px] [&_.pv-img]:text-[#868e96]",
            onWheel: (e) => e.stopPropagation(),
            onPointerDown: (e) => e.stopPropagation(),
            dangerouslySetInnerHTML: { __html: el.preview }
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex gap-2", children: [
          /* @__PURE__ */ jsxs("button", { onClick: () => downloadDoc(el), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105", children: [
            /* @__PURE__ */ jsx(Download, { size: 14 }),
            " Download"
          ] }),
          el.preview && /* @__PURE__ */ jsxs("button", { onClick: () => setPreview(!preview), className: "flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm text-fg hover:bg-hover", children: [
            /* @__PURE__ */ jsx(FileText, { size: 14 }),
            " ",
            preview ? "Hide" : "Preview"
          ] })
        ] }),
        el.file.kind === "zip" && /* @__PURE__ */ jsxs("p", { className: "mt-1.5 text-[10.5px] leading-snug", children: [
          el.conv?.img ? `${zipOptsLabel(el.conv.img)} · ` : "",
          "one image per page. Save the chain as a pipeline to batch many PDFs."
        ] }),
        !el.locked && el.file.kind !== "zip" && /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("div", { className: "mt-2.5 text-[10.5px] font-medium uppercase tracking-wide text-muted", children: isPdf2 ? "PDF actions" : "Actions" }),
          /* @__PURE__ */ jsxs("div", { className: "mt-1.5 grid grid-cols-2 gap-2", children: [
            isPdf2 && !el.pg && /* @__PURE__ */ jsxs("button", { onClick: () => expandPages(api, el.id), title: "Show this PDF's pages as cards", className: act, children: [
              /* @__PURE__ */ jsx(LayoutGrid, { size: 14 }),
              " Pages"
            ] }),
            /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id), title: "Convert to another format", className: act, children: [
              /* @__PURE__ */ jsx(ArrowRightLeft, { size: 14 }),
              " Convert"
            ] }),
            isPdf2 && !el.pg && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "split"), title: "Split into several PDFs", className: act, children: [
              /* @__PURE__ */ jsx(Scissors, { size: 14 }),
              " Split"
            ] }),
            isPdf2 && !el.pg && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "rotate"), title: "Rotate every page of this PDF", className: act, children: [
              /* @__PURE__ */ jsx(RotateCw, { size: 14 }),
              " Rotate"
            ] }),
            isPdf2 && !el.pg && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "flatten"), title: "Bake form fields, comments and signatures into the pages", className: act, children: [
              /* @__PURE__ */ jsx(Stamp, { size: 14 }),
              " Flatten"
            ] }),
            isPdf2 && !el.pg && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "watermark"), title: "Stamp text or a logo on every page", className: act, children: [
              /* @__PURE__ */ jsx(Droplet, { size: 14 }),
              " Watermark"
            ] }),
            isPdf2 && !el.pg && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "headfoot"), title: "Add page numbers, a title or a date at the top and bottom of every page", className: `${act} col-span-2`, children: [
              /* @__PURE__ */ jsx(PanelTopBottomDashed, { size: 14 }),
              " Header & footer"
            ] }),
            isPdf2 && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "compress"), title: "Make the PDF smaller", className: act, children: [
              /* @__PURE__ */ jsx(Minimize2, { size: 14 }),
              " Compress"
            ] }),
            isPdf2 && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "zip"), title: "Every page as an image, in one ZIP", className: act, children: [
              /* @__PURE__ */ jsx(FileArchive, { size: 14 }),
              " To ZIP"
            ] }),
            isPdf2 && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "ocr"), title: "Read the text of a scanned PDF", className: act, children: [
              /* @__PURE__ */ jsx(ScanText, { size: 14 }),
              " OCR"
            ] }),
            /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "hand"), title: "Write the text in a handwriting font, as a PDF", className: act, children: [
              /* @__PURE__ */ jsx(PenLine, { size: 14 }),
              " Handwriting"
            ] }),
            /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "audio"), title: "Read the text aloud, or save it as an audio file", className: act, children: [
              /* @__PURE__ */ jsx(AudioLines, { size: 14 }),
              " Audio"
            ] }),
            isPdf2 && /* @__PURE__ */ jsxs("button", { onClick: () => setMenu(el.id, "size"), title: "See what makes this PDF heavy", className: `${act} col-span-2`, children: [
              /* @__PURE__ */ jsx(ChartBar, { size: 14 }),
              " Size analyzer"
            ] })
          ] }),
          isPdf2 && !el.pg && /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[10.5px] leading-snug", children: "Shift-click several PDFs to merge them." })
        ] }),
        el.pg && /* @__PURE__ */ jsxs("div", { className: "mt-2 flex gap-2", children: [
          /* @__PURE__ */ jsxs("button", { onClick: () => rotatePage(api, el.id), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm text-fg hover:bg-hover", children: [
            /* @__PURE__ */ jsx(RotateCw, { size: 14 }),
            " Rotate"
          ] }),
          /* @__PURE__ */ jsxs("button", { onClick: () => api.remove([el.id]), className: "flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm text-fg hover:bg-hover", children: [
            /* @__PURE__ */ jsx(Trash2, { size: 14 }),
            " Delete"
          ] })
        ] }),
        el.pg && /* @__PURE__ */ jsx("p", { className: "mt-2 text-[10.5px] leading-snug", children: "Drag pages to reorder, then select them and Merge." })
      ] });
    })(),
    mode === "ocr" && (menuNode || menuImg) && (() => {
      const node = menuNode ?? menuImg;
      const r = screenRect(node, view);
      const mw = 272, mh = 390;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), H - mh - 8);
      const toggle = (c) => setOcrLangs((l) => l.includes(c) ? l.filter((x) => x !== c) : [...l, c].slice(-3));
      const areas = ocrAreas.id === node.id ? ocrAreas.areas : {};
      const nAreas = countAreas(areas);
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        areaPick && /* @__PURE__ */ jsx(
          OcrAreaPicker,
          {
            node,
            initial: areas,
            onCancel: () => setAreaPick(false),
            onDone: (a) => {
              setOcrAreas({ id: node.id, areas: a });
              setAreaPick(false);
            }
          }
        ),
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel p-2.5 shadow-soft", style: { left, top, width: mw }, role: "dialog", "aria-label": "OCR", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 pb-1.5", children: [
            menuNode && /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: () => setMode("convert"), className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
            /* @__PURE__ */ jsx("span", { className: "px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: menuNode ? "OCR PDF" : "OCR image" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "px-0.5 pb-1 text-[12px] text-fg", children: "Languages on the page" }),
          /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: OCR_LANG_OPTS.map((l) => /* @__PURE__ */ jsx("button", { "aria-pressed": ocrLangs.includes(l.code), onClick: () => toggle(l.code), className: `${chip2(ocrLangs.includes(l.code))} flex-none px-2.5`, children: l.label }, l.code)) }),
          /* @__PURE__ */ jsx("div", { className: "mt-2.5 px-0.5 pb-1 text-[12px] text-fg", children: "Output" }),
          /* @__PURE__ */ jsxs("div", { className: "flex gap-1.5", children: [
            /* @__PURE__ */ jsx("button", { onClick: () => setOcrWant("pdf"), className: chip2(ocrWant === "pdf"), children: "Searchable PDF" }),
            /* @__PURE__ */ jsx("button", { onClick: () => setOcrWant("txt"), className: chip2(ocrWant === "txt"), children: "Text" }),
            /* @__PURE__ */ jsx("button", { onClick: () => setOcrWant("both"), className: chip2(ocrWant === "both"), children: "Both" }),
            /* @__PURE__ */ jsx("button", { onClick: () => setOcrWant("docx"), className: chip2(ocrWant === "docx"), children: "Word" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "mt-2.5 px-0.5 pb-1 text-[12px] text-fg", children: "Area to read" }),
          /* @__PURE__ */ jsxs("div", { className: "flex gap-1.5", children: [
            /* @__PURE__ */ jsx("button", { onClick: () => setOcrAreas({ id: node.id, areas: {} }), className: chip2(!nAreas), children: "Whole page" }),
            /* @__PURE__ */ jsx("button", { onClick: () => setAreaPick(true), className: chip2(nAreas > 0), children: nAreas ? `${nAreas} area${nAreas > 1 ? "s" : ""} · Edit` : "Select areas…" })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "mt-2 px-0.5 text-[11px] leading-snug text-muted", children: [
            "Pick up to 3. The first run downloads the OCR engine (about 4 MB) and each language (about 1–3 MB) once; your file stays on this device.",
            menuNode ? " Reads up to 50 pages, one at a time." : ""
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              disabled: !ocrLangs.length,
              onClick: () => runMenu(() => ocrDoc(api, node.id, ocrLangs, ocrWant, areas)),
              className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
              children: "Run OCR"
            }
          )
        ] })
      ] });
    })(),
    menuNode && mode === "size" && (() => {
      const r = screenRect(menuNode, view);
      const mw = 300, mh = 470;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
      const rec = sizeReports.get(menuNode.id);
      const rep = rec && rec.size === menuNode.file.size ? rec : void 0;
      const rp = rep?.r;
      const target = rp ? suggestTarget(rp) : 0;
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: "pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2.5 shadow-soft",
            style: { left, top, width: mw },
            role: "dialog",
            "aria-label": "PDF size analyzer",
            onWheel: (e) => e.stopPropagation(),
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 pb-1.5", children: [
                /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: () => setMode("convert"), className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
                /* @__PURE__ */ jsx("span", { className: "px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: "PDF size analyzer" })
              ] }),
              !rep && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 px-1 py-3 text-[12px] text-muted", children: [
                /* @__PURE__ */ jsx(Loader2, { size: 14, className: "animate-spin" }),
                " Reading what's inside…"
              ] }),
              rep?.err && /* @__PURE__ */ jsxs("p", { className: "px-1 py-2 text-[12px] text-warn", children: [
                "Couldn't analyze this PDF: ",
                rep.err
              ] }),
              rp && /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsxs("div", { className: "px-0.5 text-[12px] tabular-nums text-fg", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-semibold", children: docSize(rp.total) }),
                  " · ",
                  plural(rp.pages, "page")
                ] }),
                /* @__PURE__ */ jsx("div", { className: "mt-2 flex h-3 w-full overflow-hidden rounded-full bg-hover", role: "img", "aria-label": SIZE_PARTS.map((s) => `${s.label} ${pctLabel(rp.parts[s.k], rp)}`).join(", "), children: SIZE_PARTS.map((s) => rp.parts[s.k] > 0 ? /* @__PURE__ */ jsx("div", { style: { width: `${rp.parts[s.k] / rp.total * 100}%`, background: s.color } }, s.k) : null) }),
                /* @__PURE__ */ jsx("div", { className: "mt-2 space-y-0.5", children: SIZE_PARTS.map((s) => {
                  const extra = s.k === "images" ? rp.images.count ? ` · ${rp.images.count}` : " · none" : s.k === "fonts" ? rp.fonts.count ? ` · ${rp.fonts.count}${rp.fonts.files ? `, ${rp.fonts.files} embedded (${docSize(rp.fonts.fileBytes)})` : ", none embedded"}` : "" : s.k === "content" ? " · text & drawings" : "";
                  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 px-0.5 text-[12px] tabular-nums", children: [
                    /* @__PURE__ */ jsx("span", { className: "h-2.5 w-2.5 flex-none rounded-sm", style: { background: s.color } }),
                    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1 truncate text-fg", children: [
                      s.label,
                      /* @__PURE__ */ jsx("span", { className: "text-muted", children: extra })
                    ] }),
                    /* @__PURE__ */ jsx("span", { className: "text-muted", children: docSize(rp.parts[s.k]) }),
                    /* @__PURE__ */ jsx("span", { className: "w-9 text-right font-semibold text-fg", children: pctLabel(rp.parts[s.k], rp) })
                  ] }, s.k);
                }) }),
                rp.images.largest.length > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [
                  /* @__PURE__ */ jsx("div", { className: "mt-2.5 px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: "Largest images" }),
                  /* @__PURE__ */ jsx("div", { className: "mt-1 space-y-0.5", children: rp.images.largest.slice(0, 4).map((im, i) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 px-0.5 text-[12px] tabular-nums", children: [
                    /* @__PURE__ */ jsx("span", { className: "w-12 flex-none text-fg", children: im.page ? `Page ${im.page}` : "—" }),
                    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1 truncate text-muted", children: [
                      im.w && im.h ? `${im.w}×${im.h}` : "",
                      " ",
                      im.fmt
                    ] }),
                    /* @__PURE__ */ jsx("span", { className: "font-semibold text-fg", children: docSize(im.bytes) })
                  ] }, i)) })
                ] }),
                /* @__PURE__ */ jsx("div", { className: "mt-2.5 space-y-1.5", children: sizeTips(rp, target).map((t, i) => /* @__PURE__ */ jsx("p", { className: "rounded-lg bg-accent/15 px-2 py-1.5 text-[11.5px] leading-snug text-fg", children: t }, i)) }),
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    onClick: () => runMenu(() => target ? compressPdf(api, menuNode.id, 0.7, target) : compressPdf(api, menuNode.id, 0.7)),
                    className: "mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                    children: [
                      /* @__PURE__ */ jsx(Minimize2, { size: 14 }),
                      " ",
                      target ? `Compress to ${targetLabel(target)}` : "Compress PDF"
                    ]
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    onClick: () => {
                      setCmode("target");
                      setMode("compress");
                    },
                    className: "mt-1.5 w-full rounded-xl border border-line py-1.5 text-[12.5px] text-fg hover:bg-hover",
                    children: "Other sizes…"
                  }
                ),
                /* @__PURE__ */ jsx("p", { className: "mt-1.5 px-0.5 text-[10.5px] leading-snug text-muted", children: "Sizes are as stored in the file; small parts are estimated. Read on this device." })
              ] })
            ]
          }
        )
      ] });
    })(),
    menuNode && mode === "hand" && (() => {
      const r = screenRect(menuNode, view);
      const mw = 310, mh = 560;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
      const set2 = (p) => setHopts({ ...hopts, ...p });
      const row = (label, items) => /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "mt-2 px-0.5 pb-1 text-[12px] text-fg", children: label }),
        /* @__PURE__ */ jsx("div", { className: "flex gap-1.5", children: items.map(([t, on, f]) => /* @__PURE__ */ jsx("button", { "aria-pressed": on, onClick: f, className: chip2(on), children: t }, t)) })
      ] });
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: "pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2.5 shadow-soft",
            style: { left, top, width: mw },
            role: "dialog",
            "aria-label": "PDF to Handwriting",
            onWheel: (e) => e.stopPropagation(),
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 pb-1.5", children: [
                /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: () => setMode("convert"), className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
                /* @__PURE__ */ jsxs("span", { className: "px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: [
                  kindLabel(menuNode),
                  " to Handwriting"
                ] })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "px-0.5 pb-1 text-[12px] text-fg", children: "Text to write" }),
              htext === null ? /* @__PURE__ */ jsxs("div", { className: "flex h-24 items-center gap-2 rounded-lg border border-line px-2.5 text-[12px] text-muted", children: [
                /* @__PURE__ */ jsx(Loader2, { size: 14, className: "animate-spin" }),
                " Reading the text…"
              ] }) : /* @__PURE__ */ jsx(
                "textarea",
                {
                  value: htext,
                  onChange: (e) => setHtext(e.target.value),
                  onKeyDown: (e) => e.stopPropagation(),
                  rows: 5,
                  placeholder: menuNode.noText ? "This PDF is scanned, so it has no text to read. Type or paste the text here, or run OCR first." : "Type or paste text here",
                  className: "w-full resize-y rounded-lg border border-line bg-transparent px-2.5 py-1.5 text-[12.5px] leading-snug text-fg outline-none focus:border-accent"
                }
              ),
              /* @__PURE__ */ jsx("div", { className: "mt-1 px-0.5 pb-1 text-[12px] text-fg", children: "Font" }),
              /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-1.5", children: HAND_FONTS.map((f) => /* @__PURE__ */ jsxs("button", { "aria-pressed": hopts.font === f.id, onClick: () => set2({ font: f.id }), className: `${chip2(hopts.font === f.id)} leading-tight`, children: [
                f.label,
                /* @__PURE__ */ jsx("span", { className: "block text-[10px] opacity-70", children: f.note })
              ] }, f.id)) }),
              row("Ink", [
                ["Blue", hopts.ink === "blue", () => set2({ ink: "blue" })],
                ["Black", hopts.ink === "black", () => set2({ ink: "black" })]
              ]),
              row("Paper", [
                ["Lined", hopts.paper === "lined", () => set2({ paper: "lined" })],
                ["Plain", hopts.paper === "plain", () => set2({ paper: "plain" })],
                ["Grid", hopts.paper === "grid", () => set2({ paper: "grid" })]
              ]),
              row("Page size", [
                ["A4", hopts.size === "a4", () => set2({ size: "a4" })],
                ["Letter", hopts.size === "letter", () => set2({ size: "letter" })]
              ]),
              row("Natural wobble", [
                ["Neat", hopts.jitter === 0, () => set2({ jitter: 0 })],
                ["Slight", hopts.jitter === 1, () => set2({ jitter: 1 })],
                ["More", hopts.jitter === 2, () => set2({ jitter: 2 })]
              ]),
              row("Margins", [
                ["Narrow", hopts.margin === "narrow", () => set2({ margin: "narrow" })],
                ["Normal", hopts.margin === "normal", () => set2({ margin: "normal" })],
                ["Wide", hopts.margin === "wide", () => set2({ margin: "wide" })]
              ]),
              /* @__PURE__ */ jsx("p", { className: "mt-2 px-0.5 text-[11px] leading-snug text-muted", children: "Kalam also writes Hindi and other Devanagari text. Each page is drawn as an image, so the PDF can't be searched. Up to 60 pages; written on this device." }),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  disabled: !htext?.trim(),
                  onClick: () => runMenu(() => handwriteDoc(api, menuNode.id, hopts, htext ?? void 0)),
                  className: "mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
                  children: [
                    /* @__PURE__ */ jsx(PenLine, { size: 14 }),
                    " Write it out"
                  ]
                }
              )
            ]
          }
        )
      ] });
    })(),
    menuNode && mode === "audio" && (() => {
      const r = screenRect(menuNode, view);
      const mw = 330, mh = 560;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsx(AudioPanel, { el: menuNode, left, top, width: mw, onBack: () => setMode("convert"), onOcr: () => setMode("ocr") }, menuNode.id)
      ] });
    })(),
    menuNode && mode === "watermark" && (() => {
      const r = screenRect(menuNode, view);
      const mw = 300, mh = 470;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsx(PdfMarkPanel, { el: menuNode, elements, left, top, width: mw, onBack: () => setMode("convert"), onRun: (o) => runMenu(() => watermarkPdfCard(api, menuNode.id, o)) }, menuNode.id)
      ] });
    })(),
    menuNode && mode === "headfoot" && (() => {
      const r = screenRect(menuNode, view);
      const mw = 320, mh = 430;
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsx(PdfHfPanel, { el: menuNode, left, top, width: mw, onBack: () => setMode("convert"), onRun: (o) => runMenu(() => headFootPdfCard(api, menuNode.id, o)) }, menuNode.id)
      ] });
    })(),
    menuNode && mode !== "ocr" && mode !== "size" && mode !== "hand" && mode !== "audio" && mode !== "watermark" && mode !== "headfoot" && (() => {
      const r = screenRect(menuNode, view);
      const targets = TARGETS[menuNode.file.kind].filter((t) => !menuNode.noText || t === "png");
      const total = menuNode.count?.unit === "page" ? menuNode.count.n : 0;
      const mw = mode === "convert" ? 220 : 260;
      const mh = mode === "split" ? 250 : mode === "rotate" ? 190 : mode === "flatten" ? 200 : mode === "compress" ? cmode === "target" ? 280 : 245 : mode === "zip" ? zopts.fmt === "jpeg" ? 300 : 245 : 44 + (targets.length + (menuNode.noText ? 0 : 1)) * 40 + (menuNode.noText ? 52 : 0) + (tools && !menuNode.noText ? 34 : 0) + (tools ? 30 + (menuNode.pg ? 0 : 200) + 160 + (hasPages ? 40 : 0) : 0);
      const bx = r.x + r.w + BTN_OFF;
      const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
      const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), H - mh - 8);
      const back = (title) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 px-1 pb-1.5", children: [
        /* @__PURE__ */ jsx("button", { "aria-label": "Back", onClick: () => setMode("convert"), className: "rounded-lg p-1 text-muted hover:bg-hover hover:text-fg", children: /* @__PURE__ */ jsx(ArrowLeft, { size: 14 }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-wide text-muted", children: title })
      ] });
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "pointer-events-auto fixed inset-0", onPointerDown: () => setMenu(null) }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto absolute rounded-2xl border border-line bg-panel p-1.5 shadow-soft", style: { left, top, width: mw }, role: "menu", children: [
          mode === "convert" && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("div", { className: "px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted", children: "Convert to" }),
            menuNode.noText && /* @__PURE__ */ jsx("p", { className: "px-2 pb-1.5 text-[11px] leading-snug text-warn", children: "This PDF has no text layer (it's scanned). Run OCR to read its text." }),
            menuNode.noText && /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("ocr"), className: itemCls, children: [
              "OCR… ",
              /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "searchable PDF, .txt" })
            ] }),
            targets.map((t) => /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => runMenu(() => convertDoc(api, menuNode.id, t)), className: itemCls, children: [
              T_LABEL(t),
              /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: T_EXT(t) })
            ] }, t)),
            !menuNode.noText && /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("hand"), className: itemCls, children: [
              "Handwriting… ",
              /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "handwritten PDF" })
            ] }),
            !menuNode.noText && /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("audio"), className: itemCls, children: [
              "Audio… ",
              /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "listen, .wav" })
            ] }),
            tools && !menuNode.noText && /* @__PURE__ */ jsx("p", { className: "px-2 pb-0.5 pt-1 text-[10.5px] leading-snug text-muted", children: "Keeps text, headings and images, not the exact layout." }),
            tools && /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx("div", { className: "mt-1.5 border-t border-line px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide text-muted", children: "PDF tools" }),
              !menuNode.pg && /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => runMenu(() => expandPages(api, menuNode.id)), className: itemCls, children: [
                  "Pages ",
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "page cards" })
                ] }),
                /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("split"), className: itemCls, children: [
                  "Split… ",
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "pages, ranges" })
                ] }),
                /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("rotate"), className: itemCls, children: [
                  "Rotate all pages… ",
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "90°, 180°" })
                ] }),
                /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("flatten"), className: itemCls, children: [
                  "Flatten… ",
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "lock forms" })
                ] }),
                /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("watermark"), className: itemCls, children: [
                  "Watermark… ",
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "text, logo" })
                ] }),
                /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("headfoot"), className: itemCls, children: [
                  "Header & footer… ",
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "page numbers" })
                ] })
              ] }),
              /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("compress"), className: itemCls, children: [
                "Compress… ",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "smaller file" })
              ] }),
              /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("zip"), className: itemCls, children: [
                "PDF to ZIP… ",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "page images" })
              ] }),
              /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("size"), className: itemCls, children: [
                "Size analyzer… ",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "what's heavy" })
              ] }),
              !menuNode.noText && /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => setMode("ocr"), className: itemCls, children: [
                "OCR… ",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "scanned pages" })
              ] }),
              hasPages && /* @__PURE__ */ jsxs("button", { role: "menuitem", onClick: () => runMenu(() => mergePdfs(api, readingOrder(docs.filter((d) => d.pg?.from === menuNode.id)).map((d) => d.id))), className: itemCls, children: [
                "Rebuild from pages ",
                /* @__PURE__ */ jsx("span", { className: "text-[11px] opacity-60", children: "board order" })
              ] })
            ] })
          ] }),
          mode === "flatten" && /* @__PURE__ */ jsxs("div", { className: "p-1", children: [
            back("Flatten PDF"),
            /* @__PURE__ */ jsx("p", { className: "px-0.5 text-[11px] leading-snug text-muted", children: "Filled form fields, comments, highlights, stamps and drawn signatures become part of the page, so nobody can change them." }),
            /* @__PURE__ */ jsx("p", { className: "mt-1.5 px-0.5 text-[11px] leading-snug text-muted", children: "Links keep working. You get one new PDF; the original stays as it is." }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => runMenu(() => flattenPdfCard(api, menuNode.id)),
                className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                children: "Flatten PDF"
              }
            )
          ] }),
          mode === "rotate" && /* @__PURE__ */ jsxs("div", { className: "p-1", children: [
            back("Rotate all pages"),
            /* @__PURE__ */ jsx("div", { className: "flex gap-1.5", children: [90, 180, 270].map((d) => /* @__PURE__ */ jsxs("button", { "aria-pressed": rotDeg === d, onClick: () => setRotDeg(d), className: chip2(rotDeg === d), children: [
              d,
              "°"
            ] }, d)) }),
            /* @__PURE__ */ jsxs("p", { className: "mt-2 px-0.5 text-[11px] leading-snug text-muted", children: [
              rotDeg === 90 ? "A quarter turn clockwise." : rotDeg === 180 ? "Upside-down pages the right way up." : "A quarter turn counter-clockwise.",
              " ",
              total > 1 ? `All ${total} pages turn` : total === 1 ? "The page turns" : "Every page turns",
              ", and you get one new PDF."
            ] }),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => runMenu(() => rotatePdf(api, menuNode.id, rotDeg)),
                className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                children: [
                  "Rotate all pages ",
                  rotDeg,
                  "°"
                ]
              }
            )
          ] }),
          mode === "split" && /* @__PURE__ */ jsxs("div", { className: "p-1", children: [
            back("Split PDF"),
            /* @__PURE__ */ jsxs("div", { className: "flex gap-1.5", children: [
              /* @__PURE__ */ jsx("button", { onClick: () => setSplitMode("every"), className: chip2(splitMode === "every"), children: "Every page" }),
              /* @__PURE__ */ jsx("button", { onClick: () => setSplitMode("ranges"), className: chip2(splitMode === "ranges"), children: "Ranges" }),
              /* @__PURE__ */ jsx("button", { onClick: () => setSplitMode("extract"), className: chip2(splitMode === "extract"), children: "Extract" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "mt-2 px-0.5 text-[11px] leading-snug text-muted", children: splitMode === "every" ? `One PDF per page${total ? ` (${plural(Math.min(total, MAX_PAGES), "file")})` : ""}.` : splitMode === "ranges" ? "One PDF per range, e.g. 1-3, 4-10" : "One PDF with just these pages, e.g. 2, 5, 7-9" }),
            splitMode !== "every" && /* @__PURE__ */ jsx(
              "input",
              {
                autoFocus: true,
                value: ranges,
                onChange: (e) => setRanges(e.target.value),
                onKeyDown: (e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") runMenu(() => splitPdf(api, menuNode.id, splitMode, ranges));
                },
                placeholder: splitMode === "ranges" ? total > 3 ? `1-3, 4-${total}` : "1-3, 4-10" : "2, 5, 7-9",
                className: "mt-2 w-full rounded-lg border border-line bg-transparent px-2.5 py-1.5 text-sm text-fg outline-none focus:border-accent"
              }
            ),
            total > 0 && /* @__PURE__ */ jsxs("p", { className: "mt-1.5 px-0.5 text-[11px] text-muted", children: [
              "This PDF has ",
              plural(total, "page"),
              "."
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => runMenu(() => splitPdf(api, menuNode.id, splitMode, ranges)),
                className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                children: "Split"
              }
            )
          ] }),
          mode === "compress" && /* @__PURE__ */ jsxs("div", { className: "p-1", children: [
            back("Compress PDF"),
            /* @__PURE__ */ jsxs("div", { className: "mb-2 flex gap-1.5", children: [
              /* @__PURE__ */ jsx("button", { onClick: () => setCmode("quality"), className: chip2(cmode === "quality"), children: "Quality" }),
              /* @__PURE__ */ jsx("button", { onClick: () => setCmode("target"), className: chip2(cmode === "target"), children: "Target size" })
            ] }),
            cmode === "quality" ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsxs("label", { className: "flex items-center justify-between px-0.5 text-[12px] text-fg", children: [
                "Image quality ",
                /* @__PURE__ */ jsxs("span", { className: "tabular-nums font-semibold", children: [
                  quality,
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsx("input", { type: "range", min: 30, max: 90, step: 5, value: quality, onChange: (e) => setQuality(Number(e.target.value)), className: "mt-1.5 w-full accent-accent" }),
              /* @__PURE__ */ jsxs("p", { className: "mt-1.5 px-0.5 text-[11px] leading-snug text-muted", children: [
                "Images re-saved as JPEG, at most ",
                compressMaxPx(quality / 100),
                " px. Text and vectors are untouched, so text-only PDFs shrink very little."
              ] })
            ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-1.5", children: [
                COMPRESS_TARGETS_KB.map((kb) => /* @__PURE__ */ jsx("button", { onClick: () => setPreset(kb), className: chip2(preset === kb), children: targetLabel(kb * 1e3) }, kb)),
                /* @__PURE__ */ jsx("button", { onClick: () => setPreset("custom"), className: chip2(preset === "custom"), children: "Custom" })
              ] }),
              preset === "custom" && /* @__PURE__ */ jsxs("label", { className: "mt-2 flex items-center gap-2 text-[12px] text-fg", children: [
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    autoFocus: true,
                    inputMode: "numeric",
                    value: customKB,
                    onChange: (e) => setCustomKB(e.target.value.replace(/[^\d]/g, "")),
                    onKeyDown: (e) => {
                      e.stopPropagation();
                      if (e.key === "Enter" && targetBytes) runMenu(() => compressPdf(api, menuNode.id, 0.7, targetBytes));
                    },
                    className: "w-full rounded-lg border border-line bg-transparent px-2.5 py-1.5 text-sm text-fg outline-none focus:border-accent"
                  }
                ),
                "KB"
              ] }),
              /* @__PURE__ */ jsx("p", { className: "mt-1.5 px-0.5 text-[11px] leading-snug text-muted", children: menuNode.file.size <= targetBytes ? `This PDF is already under ${targetLabel(targetBytes)}.` : "Lowers image quality and size step by step until the PDF fits. Text-only PDFs may not get that small." })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                disabled: cmode === "target" && !targetBytes,
                onClick: () => runMenu(() => cmode === "target" ? compressPdf(api, menuNode.id, 0.7, targetBytes) : compressPdf(api, menuNode.id, quality / 100)),
                className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50",
                children: cmode === "target" && targetBytes ? `Compress to ${targetLabel(targetBytes)}` : "Compress"
              }
            )
          ] }),
          mode === "zip" && /* @__PURE__ */ jsxs("div", { className: "p-1", children: [
            back("PDF to ZIP"),
            /* @__PURE__ */ jsx("div", { className: "px-0.5 pb-1 text-[12px] text-fg", children: "Image format" }),
            /* @__PURE__ */ jsxs("div", { className: "flex gap-1.5", children: [
              /* @__PURE__ */ jsx("button", { onClick: () => setZopts({ ...zopts, fmt: "png" }), className: chip2(zopts.fmt === "png"), children: "PNG" }),
              /* @__PURE__ */ jsx("button", { onClick: () => setZopts({ ...zopts, fmt: "jpeg" }), className: chip2(zopts.fmt === "jpeg"), children: "JPG" })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "mt-2.5 px-0.5 pb-1 text-[12px] text-fg", children: "Resolution" }),
            /* @__PURE__ */ jsx("div", { className: "flex gap-1.5", children: ZIP_DPIS.map((d) => /* @__PURE__ */ jsxs("button", { onClick: () => setZopts({ ...zopts, dpi: d }), className: chip2(zopts.dpi === d), children: [
              d,
              " DPI"
            ] }, d)) }),
            zopts.fmt === "jpeg" && /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsxs("label", { className: "mt-2.5 flex items-center justify-between px-0.5 text-[12px] text-fg", children: [
                "JPG quality ",
                /* @__PURE__ */ jsxs("span", { className: "tabular-nums font-semibold", children: [
                  Math.round(zopts.quality * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsx("input", { type: "range", min: 40, max: 95, step: 5, value: Math.round(zopts.quality * 100), onChange: (e) => setZopts({ ...zopts, quality: Number(e.target.value) / 100 }), className: "mt-1.5 w-full accent-accent" })
            ] }),
            /* @__PURE__ */ jsxs("p", { className: "mt-1.5 px-0.5 text-[11px] leading-snug text-muted", children: [
              "One ",
              zopts.fmt === "png" ? "PNG" : "JPG",
              " per page",
              total ? ` (${plural(Math.min(total, ZIP_MAX_PAGES), "image")})` : "",
              ", in one ZIP. 150 DPI suits screens, 300 DPI suits print."
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => runMenu(() => pdfToZip(api, menuNode.id, zopts, true)),
                className: "mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105",
                children: "Make ZIP"
              }
            )
          ] })
        ] })
      ] });
    })()
  ] });
}
export {
  COMPRESS_TARGETS_KB,
  OCR_LANG_OPTS,
  TARGETS,
  ZIP_DEFAULT,
  ZIP_DPIS,
  ZIP_MAX_PAGES,
  addDocFiles,
  analyzeSize,
  compressMaxPx,
  compressPdf,
  compressToTarget,
  convertDoc,
  DocChrome as default,
  downloadDoc,
  expandPages,
  flattenPdfCard,
  handwriteDoc,
  headFootPdfCard,
  imagesToPdf,
  mergePdfs,
  ocrDoc,
  parseRanges,
  pdfToZip,
  readHandText,
  requestAnalyze,
  requestAudio,
  requestFlatten,
  requestHeadFoot,
  requestOcr,
  requestRotate,
  requestWatermark,
  rotatePage,
  rotatePdf,
  savedOcrLangs,
  splitPdf,
  targetLabel,
  watermarkPdfCard,
  zipOptsLabel
};
