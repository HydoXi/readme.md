// PDF to Audio: a document card's text, page by page, read aloud with the browser's own voices
// (Web Speech API), or turned into a WAV file on this device with a Piper voice (tts.worker.ts).
import { dataUrlToBytes, pdfPageTexts } from "./docconvert";
import type { DocEl } from "./model";
import { TTS_VOICES, type TtsMsg, type TtsStage } from "./tts-shared";

export type AudioPart = { label: string; text: string };
const DEVANAGARI = /[\u0900-\u097F]/;
export const isHindi = (t: string) => DEVANAGARI.test(t);

/** Most characters made into one audio file (about an hour of speech). */
export const AUDIO_MAX_CHARS = 60_000;

const partsCache = new Map<string, { size: number; parts: AudioPart[] }>();
/** The card's text split for reading: one part per PDF page, ~1,500-character parts for other files. */
export async function audioParts(el: DocEl): Promise<AudioPart[]> {
  const hit = partsCache.get(el.id);
  if (hit && hit.size === el.file.size) return hit.parts;
  const bytes = await dataUrlToBytes(el.src);
  let parts: AudioPart[];
  if (el.file.kind === "pdf") {
    parts = (await pdfPageTexts(bytes)).map((text, i) => ({ label: `Page ${i + 1}`, text })).filter((p) => p.text.trim());
  } else {
    const { docText } = await import("./handwriting");
    const text = await docText(el.file.kind, bytes, el.file.name);
    parts = [];
    let cur = "";
    for (const para of text.split(/\n{2,}/)) {
      if (cur && cur.length + para.length > 1500) {
        parts.push({ label: `Part ${parts.length + 1}`, text: cur });
        cur = "";
      }
      cur = cur ? `${cur}\n\n${para}` : para;
    }
    if (cur.trim()) parts.push({ label: `Part ${parts.length + 1}`, text: cur });
  }
  partsCache.set(el.id, { size: el.file.size, parts });
  return parts;
}

/** Split text into sentences for reading aloud; long ones are cut at commas/spaces (some browsers stop after ~15 s). */
export function sentences(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  const re = /[^.!?।\n]+(?:[.!?।]+["'”’)\]]*|\n+|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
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

// ---------- downloadable audio (one job at a time, module level so it survives closing the panel) ----------
export type AudioJob = { card: string; voice: string; stage: TtsStage; pct: number; error?: string; done?: { seconds: number; ms: number; bytes: number; skipped: number } };
let job: AudioJob | null = null;
let worker: Worker | null = null;
const subs = new Set<() => void>();
const set = (j: AudioJob | null) => {
  job = j;
  subs.forEach((f) => f());
};
export const audioJob = () => job;
export const subscribeAudio = (f: () => void) => (subs.add(f), () => subs.delete(f));

/** Has this voice been downloaded before (it's in the cache)? */
export async function voiceCached(id: string) {
  const v = TTS_VOICES.find((x) => x.id === id);
  if (!v || typeof caches === "undefined") return false;
  const c = await caches.open("dotboard-tts-v1").catch(() => null);
  return !!(await c?.match(`https://huggingface.co/rhasspy/piper-voices/resolve/main/${v.path}`));
}

export function cancelAudio() {
  worker?.terminate();
  worker = null;
  set(null);
}

export function makeAudio(el: DocEl, voice: string, parts: AudioPart[], rate: number) {
  cancelAudio();
  let left = AUDIO_MAX_CHARS;
  const texts: string[] = [];
  for (const p of parts) {
    if (left <= 0) break;
    texts.push(p.text.slice(0, left));
    left -= p.text.length;
  }
  const w = new Worker(new URL("./tts.worker.ts", import.meta.url), { type: "module" });
  worker = w;
  set({ card: el.id, voice, stage: "download", pct: 0 });
  w.onmessage = (e: MessageEvent<TtsMsg>) => {
    if (worker !== w) return;
    const m = e.data;
    if ("error" in m) {
      set({ ...job!, error: m.error });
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
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
      set({ ...job!, stage: "speak", pct: 1, done: { seconds: m.seconds, ms: m.ms, bytes: blob.size, skipped: m.skipped } });
      w.terminate();
      worker = null;
    } else set({ ...job!, stage: m.stage, pct: m.pct });
  };
  w.onerror = (e) => {
    if (worker !== w) return;
    set({ ...job!, error: e.message || "the voice engine stopped." });
    w.terminate();
    worker = null;
  };
  w.onmessageerror = () => {
    if (worker !== w) return;
    set({ ...job!, error: "the voice engine sent back something unreadable." });
    w.terminate();
    worker = null;
  };
  w.postMessage({ voice, parts: texts, rate });
}
