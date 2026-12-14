/// <reference lib="webworker" />
// Image converter worker: draws the decoded bitmap on an OffscreenCanvas and encodes it.
// Native encoding first; WebP/AVIF fall back to WASM codecs when the browser can't encode them.
import { encodeBitmap, type EncodeReq } from "./convert-core";

self.onmessage = async (e: MessageEvent<EncodeReq & { id: number; bitmap: ImageBitmap }>) => {
  const { id, bitmap, ...req } = e.data;
  try {
    const out = await encodeBitmap(bitmap, req, (w, h) => new OffscreenCanvas(w, h));
    (self as unknown as Worker).postMessage({ id, ...out });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String((err as Error)?.message ?? err) });
  } finally {
    bitmap.close?.();
  }
};
