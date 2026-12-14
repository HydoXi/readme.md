/// <reference lib="webworker" />
// Object remover worker (editor): runs MI-GAN off the main thread so the board stays responsive.
import { runMigan } from "./inpaint-core";

type Req = { id: number; rgb: Uint8Array; mask: Uint8Array; w: number; h: number };
const post = (m: unknown, t?: Transferable[]) => (self as unknown as Worker).postMessage(m, t ?? []);

// One job at a time, in order (a single model session).
let chain: Promise<void> = Promise.resolve();
self.onmessage = (e: MessageEvent<Req>) => {
  const { id, rgb, mask, w, h } = e.data;
  chain = chain.then(async () => {
    try {
      const out = new Uint8Array(await runMigan(rgb, mask, w, h, (p) => post({ id, ...p })));
      post({ id, done: true, out }, [out.buffer]);
    } catch (err) {
      post({ id, error: String((err as Error)?.message ?? err) });
    }
  });
};
