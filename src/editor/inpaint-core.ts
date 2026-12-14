// Object remover model runner: MI-GAN (Picsart, MIT) "pipeline v2" ONNX export through onnxruntime-web (WASM).
// The pipeline takes the image (uint8 [1,3,H,W]) and a mask (uint8 [1,1,H,W], 255 = keep, 0 = fill),
// crops around the hole, inpaints at 512 px and pastes the result back. It runs wherever it is imported:
// the inpaint worker (editor) or the batch worker. Nothing leaves the device; the model is served by this
// site (lazy, on first use) and kept in the Cache API.
import { ORT_VERSION } from "./enhance-shared";

export const MIGAN_MODEL = { path: "/models/migan_pipeline_v2.onnx", bytes: 28_079_181 };
export type InpaintProgress = { stage: "download" | "init" | "run"; pct: number };

type Ort = typeof import("onnxruntime-web/webgpu");
let sessionP: Promise<{ ort: Ort; s: import("onnxruntime-web/webgpu").InferenceSession }> | null = null;

async function fetchModel(onProg: (p: InpaintProgress) => void): Promise<Uint8Array> {
  const url = new URL(MIGAN_MODEL.path, self.location.origin).href;
  const cache = typeof caches !== "undefined" ? await caches.open("dotboard-models-v1").catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error("Couldn't download the AI model");
  const total = +(res.headers.get("content-length") ?? 0) || MIGAN_MODEL.bytes;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onProg({ stage: "download", pct: Math.min(99, Math.round((got / total) * 100)) });
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const p of parts) {
    buf.set(p, o);
    o += p.length;
  }
  await cache?.put(url, new Response(buf, { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
  return buf;
}

function getSession(onProg: (p: InpaintProgress) => void) {
  return (sessionP ??= (async () => {
    const ort = await import("onnxruntime-web/webgpu");
    ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
    ort.env.logLevel = "error";
    const model = await fetchModel(onProg);
    onProg({ stage: "init", pct: 0 });
    const s = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    return { ort, s };
  })().catch((e) => {
    sessionP = null;
    throw e;
  }));
}

/** `rgb` = planar uint8 [3·w·h]; `mask` = uint8 [w·h], 255 = keep, 0 = fill. Returns planar uint8 RGB. */
export async function runMigan(rgb: Uint8Array, mask: Uint8Array, w: number, h: number, onProg: (p: InpaintProgress) => void): Promise<Uint8Array> {
  const { ort, s } = await getSession(onProg);
  onProg({ stage: "run", pct: 0 });
  const res = await s.run({
    [s.inputNames[0]]: new ort.Tensor("uint8", rgb, [1, 3, h, w]),
    [s.inputNames[1]]: new ort.Tensor("uint8", mask, [1, 1, h, w]),
  });
  const out = res[s.outputNames[0]];
  const data = (await out.getData()) as Uint8Array;
  if (out.dims[2] !== h || out.dims[3] !== w) throw new Error("Unexpected model output");
  return data;
}
