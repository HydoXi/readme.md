/// <reference lib="webworker" />
// PDF to Audio worker: text → speech → WAV, all on this device.
// espeak-ng (WebAssembly) turns text into phoneme ids; a Piper VITS voice (ONNX, onnxruntime-web on WASM)
// turns them into 22.05 kHz audio, one sentence group at a time.
import * as ort from "onnxruntime-web/wasm";
import { ORT_VERSION } from "./enhance-shared";
import { PHONEMIZE_BASE, PHONEMIZE_BYTES, PIPER_HF, TTS_VOICES, type TtsMsg, type TtsReq } from "./tts-shared";
import { createPiperPhonemize } from "./vendor/piper-phonemize.js";

const post = (m: TtsMsg, t?: Transferable[]) => (self as unknown as Worker).postMessage(m, t ?? []);

ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
ort.env.logLevel = "error";

/** Fetch once, then serve from the Cache API. `onBytes` reports bytes received. */
async function cached(url: string, onBytes?: (n: number) => void): Promise<ArrayBuffer> {
  const cache = typeof caches !== "undefined" ? await caches.open("dotboard-tts-v1").catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) {
    const b = await hit.arrayBuffer();
    onBytes?.(b.byteLength);
    return b;
  }
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Couldn't download ${url.split("/").pop()}`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onBytes?.(got);
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  await cache?.put(url, new Response(out.slice(), { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
  return out.buffer;
}

type Phonemizer = { callMain: (args: string[]) => void };
let phonP: Promise<{ m: Phonemizer; out: string[] }> | null = null;
const sessions = new Map<string, Promise<{ s: ort.InferenceSession; cfg: VoiceCfg }>>();
type VoiceCfg = { audio: { sample_rate: number }; espeak: { voice: string }; inference: { noise_scale: number; length_scale: number; noise_w: number }; num_speakers?: number };

function loadPhonemizer(onBytes: (n: number) => void) {
  if (!phonP) {
    phonP = (async () => {
      let a = 0, b = 0;
      const [wasm, data] = await Promise.all([
        cached(`${PHONEMIZE_BASE}.wasm`, (n) => onBytes((a = n) + b)),
        cached(`${PHONEMIZE_BASE}.data`, (n) => onBytes(a + (b = n))),
      ]);
      const out: string[] = [];
      const m = (await createPiperPhonemize({
        print: (l: string) => out.push(l),
        printErr: (l: string) => console.warn("[tts] espeak:", l),
        wasmBinary: wasm,
        getPreloadedPackage: () => data,
        locateFile: (f: string) => f,
      })) as Phonemizer;
      return { m, out };
    })();
    phonP.catch(() => (phonP = null));
  }
  return phonP;
}

function loadVoice(id: string, onBytes: (n: number) => void) {
  let p = sessions.get(id);
  if (!p) {
    const v = TTS_VOICES.find((x) => x.id === id);
    if (!v) throw new Error("Unknown voice");
    p = (async () => {
      const cfg = JSON.parse(new TextDecoder().decode(await cached(`${PIPER_HF}/${v.path}.json`))) as VoiceCfg;
      const model = await cached(`${PIPER_HF}/${v.path}`, onBytes);
      post({ stage: "init", pct: 0 });
      const s = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ["wasm"] });
      return { s, cfg };
    })();
    p.catch(() => sessions.delete(id));
    sessions.set(id, p);
  }
  return p;
}

/** Text → phoneme id groups: one per sentence (Piper wraps each in 1 … 2), merged up to ~400 ids. */
function phonemize(ph: { m: Phonemizer; out: string[] }, voice: string, text: string): number[][] {
  ph.out.length = 0;
  try {
    ph.m.callMain(["-l", voice, "--input", JSON.stringify([{ text }]), "--espeak_data", "/espeak-ng-data"]);
  } catch (err) {
    // Emscripten throws an ExitStatus object on a normal exit; anything else is a real failure.
    if ((err as { name?: string })?.name !== "ExitStatus" || (err as { status?: number }).status) throw new Error(`the speech engine failed (${(err as Error)?.message || String(err)})`);
  }
  const groups: number[][] = [];
  for (const line of ph.out) {
    let ids: number[];
    try {
      ids = (JSON.parse(line) as { phoneme_ids: number[] }).phoneme_ids;
    } catch {
      continue;
    }
    let cur: number[] = [];
    let start = 0;
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] !== 2) continue;
      const sent = ids.slice(start, i + 1);
      start = i + 1;
      if (cur.length && cur.length + sent.length > 400) {
        groups.push(cur);
        cur = [];
      }
      cur = cur.concat(sent);
    }
    if (start < ids.length) cur = cur.concat(ids.slice(start));
    if (cur.length > 3) groups.push(cur);
  }
  return groups;
}

function wav(chunks: Float32Array[], rate: number) {
  const n = chunks.reduce((a, c) => a + c.length, 0);
  const v = new DataView(new ArrayBuffer(44 + n * 2));
  const s = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  s(8, "WAVE");
  s(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  s(36, "data");
  v.setUint32(40, n * 2, true);
  let o = 44;
  for (const c of chunks)
    for (let i = 0; i < c.length; i++, o += 2) {
      const x = Math.max(-1, Math.min(1, c[i]));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
  return v.buffer;
}

self.onmessage = async (e: MessageEvent<TtsReq>) => {
  const { voice, parts, rate } = e.data;
  const t0 = performance.now();
  try {
    const v = TTS_VOICES.find((x) => x.id === voice);
    if (!v) throw new Error("that voice isn't available.");
    const total = v.bytes + PHONEMIZE_BYTES;
    let pb = 0, vb = 0;
    const dl = () => post({ stage: "download", pct: Math.min(1, (pb + vb) / total) });
    const [ph, { s, cfg }] = await Promise.all([loadPhonemizer((n) => ((pb = n), dl())), loadVoice(voice, (n) => ((vb = n), dl()))]);
    post({ stage: "speak", pct: 0 });
    const sr = cfg.audio.sample_rate;
    const gap = new Float32Array(Math.round(sr * 0.35));
    const chunks: Float32Array[] = [];
    const totalChars = parts.reduce((a, p) => a + p.length, 0) || 1;
    let doneChars = 0;
    let spoken = 0; // samples of real speech (not the pauses between paragraphs)
    let skipped = 0; // characters in paragraphs the voice couldn't pronounce
    for (const part of parts) {
      for (const para of part.split(/\n{2,}/)) {
        const text = para.replace(/\s+/g, " ").trim();
        if (text) {
          const groups = phonemize(ph, cfg.espeak.voice, text);
          if (!groups.length) skipped += text.length;
          for (const ids of groups) {
            const feeds: Record<string, ort.Tensor> = {
              input: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
              input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
              scales: new ort.Tensor("float32", Float32Array.from([cfg.inference.noise_scale, cfg.inference.length_scale / rate, cfg.inference.noise_w]), [3]),
            };
            if ((cfg.num_speakers ?? 1) > 1) feeds.sid = new ort.Tensor("int64", BigInt64Array.from([0n]), [1]);
            const r = await s.run(feeds);
            const audio = new Float32Array((r.output.data as Float32Array).slice());
            spoken += audio.length;
            chunks.push(audio);
          }
          if (groups.length) chunks.push(gap);
        }
        doneChars += para.length + 2;
        post({ stage: "speak", pct: Math.min(1, doneChars / totalChars) });
      }
    }
    if (!spoken) {
      if (!skipped) throw new Error("there's no text to read.");
      throw new Error(
        "this voice couldn't pronounce any of the text, so no file was made. The text may be in a language this voice doesn't speak, or the PDF uses a font that hides the real letters (try OCR first).",
      );
    }
    // A clip with no sound at all means the voice produced nothing usable: say so rather than save a silent file.
    let peak = 0;
    for (const c of chunks) for (let i = 0; i < c.length && peak < 0.01; i++) peak = Math.max(peak, Math.abs(c[i]));
    if (peak < 0.01) throw new Error("the voice produced only silence, so no file was made.");
    const n = chunks.reduce((a, c) => a + c.length, 0);
    const out = wav(chunks, sr);
    post({ done: true, wav: out, seconds: n / sr, ms: performance.now() - t0, skipped }, [out]);
  } catch (err) {
    post({ error: (err as Error)?.message || String(err) });
  }
};
