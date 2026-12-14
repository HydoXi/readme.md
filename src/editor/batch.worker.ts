/// <reference lib="webworker" />
// Batch pipeline worker: runs a file through consecutive image steps (decode → resize → encode, or a creator tool, repeat).
// Re-encoding through a canvas also drops EXIF and other metadata. Creator tools can turn one file into several (slides, sizes).
import { encodeBitmap, type EncodeReq } from "./convert-core";
import { type Src, renderFx } from "./creator-core";
import type { FxSpec } from "./model";

type Part = { blob: Blob; suffix: string };
type Req = { id: number; part: Part; steps: (EncodeReq | { fx: FxSpec })[] };

const logos = new Map<string, Promise<Src>>();
const logoFor = (src: string) => {
  let p = logos.get(src);
  if (!p) {
    p = fetch(src).then((r) => r.blob()).then(createImageBitmap).then((b) => ({ img: b, w: b.width, h: b.height }));
    logos.set(src, p);
  }
  return p;
};
const canvas = (w: number, h: number) => new OffscreenCanvas(w, h);

self.onmessage = async (e: MessageEvent<Req>) => {
  const { id, part, steps } = e.data;
  try {
    let parts: Part[] = [part];
    for (const s of steps) {
      const next: Part[] = [];
      for (const p of parts) {
        const bmp = await createImageBitmap(p.blob);
        try {
          if ("fx" in s) {
            const logo = s.fx.tool === "mark" && s.fx.o.kind === "logo" && s.fx.o.logoSrc ? await logoFor(s.fx.o.logoSrc) : null;
            const outs = await renderFx({ img: bmp, w: bmp.width, h: bmp.height }, s.fx, { canvas, srcMime: p.blob.type, logo, srcBlob: p.blob });
            for (const o of outs) next.push({ blob: o.blob, suffix: outs.length > 1 || s.fx.tool === "webset" ? [p.suffix, o.key].filter(Boolean).join("-") : p.suffix });
          } else {
            const out = await encodeBitmap(bmp, s, canvas);
            next.push({ blob: out.blob, suffix: p.suffix });
          }
        } finally {
          bmp.close();
        }
      }
      parts = next;
    }
    (self as unknown as Worker).postMessage({ id, parts });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String((err as Error)?.message ?? err) });
  }
};
