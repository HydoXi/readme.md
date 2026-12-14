/// <reference lib="webworker" />
// Image enhancer worker. Everything runs on-device:
// - AI upscale: Real-ESRGAN (realesr-general-x4v3, ONNX) through onnxruntime-web, WebGPU first, WASM fallback.
//   The model is fetched once from Hugging Face and kept in the Cache API.
// - Auto enhance: classical levels / white balance / light denoise / sharpen.
import * as ort from "onnxruntime-web/webgpu";
import { ENH_MODEL, ORT_VERSION, type EnhMsg, type EnhReq } from "./enhance-shared";

const post = (m: EnhMsg, t?: Transferable[]) => (self as unknown as Worker).postMessage(m, t ?? []);

ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
ort.env.logLevel = "error";

const TILE = 128; // the model's fixed input size
const PAD = 12; // overlap trimmed from each inner tile edge

let sessionP: Promise<{ s: ort.InferenceSession; ep: string }> | null = null;

async function fetchModel(id: number): Promise<ArrayBuffer> {
  const cache = typeof caches !== "undefined" ? await caches.open("dotboard-models-v1").catch(() => null) : null;
  const hit = await cache?.match(ENH_MODEL.url);
  if (hit) return hit.arrayBuffer();
  const res = await fetch(ENH_MODEL.url);
  if (!res.ok || !res.body) throw new Error("Couldn't download the AI model");
  const total = +(res.headers.get("content-length") ?? 0) || ENH_MODEL.bytes;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    post({ id, stage: "download", pct: Math.min(99, Math.round((got / total) * 100)) });
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const p of parts) {
    buf.set(p, o);
    o += p.length;
  }
  await cache?.put(ENH_MODEL.url, new Response(buf, { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
  return buf.buffer;
}

function getSession(id: number) {
  return (sessionP ??= (async () => {
    const model = new Uint8Array(await fetchModel(id));
    post({ id, stage: "init", pct: 0 });
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
    if (gpu && (await gpu.requestAdapter().catch(() => null))) {
      try {
        return { s: await ort.InferenceSession.create(model, { executionProviders: ["webgpu"] }), ep: "webgpu" };
      } catch {
        /* fall through to WASM */
      }
    }
    return { s: await ort.InferenceSession.create(model, { executionProviders: ["wasm"] }), ep: "wasm" };
  })().catch((e) => {
    sessionP = null;
    throw e;
  }));
}

function readPixels(bitmap: ImageBitmap) {
  const c = new OffscreenCanvas(bitmap.width, bitmap.height);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(bitmap, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

/** Real-ESRGAN 4× over overlapping 128px tiles. */
async function upscale4(id: number, img: ImageData): Promise<{ data: ImageData; ep: string }> {
  const { s, ep } = await getSession(id);
  const { width: W, height: H, data: src } = img;
  const OW = W * 4, OH = H * 4;
  const out = new ImageData(OW, OH);
  const od = out.data;
  const origins = (n: number) => {
    const xs: number[] = [];
    const step = TILE - 2 * PAD;
    for (let x = 0; ; x += step) {
      if (x + TILE >= n) {
        xs.push(Math.max(0, n - TILE));
        break;
      }
      xs.push(x);
    }
    return xs;
  };
  const xs = origins(W), ys = origins(H);
  const total = xs.length * ys.length;
  const input = new Float32Array(3 * TILE * TILE);
  const plane = TILE * TILE, oplane = plane * 16;
  let done = 0;
  post({ id, stage: "run", pct: 0, ep });
  for (const ty of ys) {
    for (const tx of xs) {
      // Fill the tile (edge-clamped when the image is smaller than a tile).
      for (let y = 0; y < TILE; y++) {
        const sy = Math.min(H - 1, ty + y);
        for (let x = 0; x < TILE; x++) {
          const sx = Math.min(W - 1, tx + x);
          const si = (sy * W + sx) * 4, ti = y * TILE + x;
          input[ti] = src[si] / 255;
          input[plane + ti] = src[si + 1] / 255;
          input[2 * plane + ti] = src[si + 2] / 255;
        }
      }
      const res = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, TILE, TILE]) });
      const o = (await res[s.outputNames[0]].getData()) as Float32Array;
      // Keep the tile centre; image borders keep their edge.
      const x0 = tx === 0 ? 0 : tx + PAD, x1 = Math.min(W, tx + TILE >= W ? W : tx + TILE - PAD);
      const y0 = ty === 0 ? 0 : ty + PAD, y1 = Math.min(H, ty + TILE >= H ? H : ty + TILE - PAD);
      const OT = TILE * 4;
      for (let y = y0 * 4; y < y1 * 4; y++) {
        const ly = y - ty * 4;
        for (let x = x0 * 4; x < x1 * 4; x++) {
          const lx = x - tx * 4, ti = ly * OT + lx, oi = (y * OW + x) * 4;
          od[oi] = o[ti] * 255 + 0.5;
          od[oi + 1] = o[oplane + ti] * 255 + 0.5;
          od[oi + 2] = o[2 * oplane + ti] * 255 + 0.5;
          od[oi + 3] = 255;
        }
      }
      done++;
      post({ id, stage: "run", pct: Math.round((done / total) * 100), ep });
    }
  }
  return { data: out, ep };
}

/** Separable 3×3 gaussian (1-2-1) over RGB. */
function blur3(d: Uint8ClampedArray, W: number, H: number): Float32Array {
  const t = new Float32Array(W * H * 3), o = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const l = Math.max(0, x - 1), r = Math.min(W - 1, x + 1);
      for (let c = 0; c < 3; c++)
        t[(y * W + x) * 3 + c] = (d[(y * W + l) * 4 + c] + 2 * d[(y * W + x) * 4 + c] + d[(y * W + r) * 4 + c]) / 4;
    }
  for (let y = 0; y < H; y++) {
    const u = Math.max(0, y - 1), dn = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++)
      for (let c = 0; c < 3; c++)
        o[(y * W + x) * 3 + c] = (t[(u * W + x) * 3 + c] + 2 * t[(y * W + x) * 3 + c] + t[(dn * W + x) * 3 + c]) / 4;
  }
  return o;
}

/** Auto levels + white balance (per-channel percentile stretch), light denoise, unsharp mask. */
function autoEnhance(img: ImageData): ImageData {
  const { width: W, height: H } = img;
  const d = new Uint8ClampedArray(img.data);
  const n = W * H;
  const lut: Uint8ClampedArray[] = [];
  for (let c = 0; c < 3; c++) {
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) hist[d[i * 4 + c]]++;
    const clip = n * 0.005;
    let lo = 0, hi = 255, acc = 0;
    for (; lo < 255 && (acc += hist[lo]) <= clip; lo++);
    acc = 0;
    for (; hi > 0 && (acc += hist[hi]) <= clip; hi--);
    lo = Math.min(lo, 48);
    hi = Math.max(hi, 190, lo + 32);
    const m = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) m[v] = ((v - lo) / (hi - lo)) * 255 + 0.5;
    lut.push(m);
  }
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = lut[c][d[i * 4 + c]];
  // Light, edge-aware denoise: only pull towards the local mean where the difference is small.
  const b = blur3(d, W, H);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) {
      const v = d[i * 4 + c], m = b[i * 3 + c], diff = m - v;
      if (Math.abs(diff) < 14) d[i * 4 + c] = v + diff * 0.45;
    }
  // Sharpen (unsharp mask).
  const b2 = blur3(d, W, H);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) {
      const v = d[i * 4 + c];
      d[i * 4 + c] = v + (v - b2[i * 3 + c]) * 0.7;
    }
  return new ImageData(d, W, H);
}

/** Bring alpha across from the source (bilinear-scaled) when it has any transparency. */
function carryAlpha(bitmap: ImageBitmap, src: ImageData, out: ImageData) {
  let any = false;
  for (let i = 3; i < src.data.length; i += 4) if (src.data[i] < 255) { any = true; break; }
  if (!any) return;
  const c = new OffscreenCanvas(out.width, out.height);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(bitmap, 0, 0, out.width, out.height);
  const a = g.getImageData(0, 0, out.width, out.height).data;
  for (let i = 3; i < a.length; i += 4) out.data[i] = a[i];
}

self.onmessage = async (e: MessageEvent<EnhReq & { id: number; bitmap: ImageBitmap }>) => {
  const { id, bitmap, kind } = e.data;
  const t0 = performance.now();
  try {
    const src = readPixels(bitmap);
    let result: ImageData, ep: string | undefined;
    if (kind === "auto") {
      result = autoEnhance(src);
    } else {
      ({ data: result, ep } = await upscale4(id, src));
      carryAlpha(bitmap, src, result);
    }
    let c = new OffscreenCanvas(result.width, result.height);
    c.getContext("2d")!.putImageData(result, 0, 0);
    if (kind === "up2") {
      const h = new OffscreenCanvas(src.width * 2, src.height * 2);
      const g = h.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(c, 0, 0, h.width, h.height);
      c = h;
    }
    const blob = await c.convertToBlob({ type: "image/png" });
    post({ id, done: true, blob, w: c.width, h: c.height, ms: Math.round(performance.now() - t0), ep });
  } catch (err) {
    post({ id, error: String((err as Error)?.message ?? err) });
  } finally {
    bitmap.close?.();
  }
};
