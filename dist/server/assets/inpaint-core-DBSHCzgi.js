import { O as ORT_VERSION } from "./app-CA1fqWTA.js";
import "react/jsx-runtime";
import "react";
import "@tanstack/react-router";
import "lucide-react";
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
import "react-dom";
const MIGAN_MODEL = { path: "/models/migan_pipeline_v2.onnx", bytes: 28079181 };
let sessionP = null;
async function fetchModel(onProg) {
  const url = new URL(MIGAN_MODEL.path, self.location.origin).href;
  const cache = typeof caches !== "undefined" ? await caches.open("dotboard-models-v1").catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error("Couldn't download the AI model");
  const total = +(res.headers.get("content-length") ?? 0) || MIGAN_MODEL.bytes;
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onProg({ stage: "download", pct: Math.min(99, Math.round(got / total * 100)) });
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const p of parts) {
    buf.set(p, o);
    o += p.length;
  }
  await cache?.put(url, new Response(buf, { headers: { "content-type": "application/octet-stream" } })).catch(() => {
  });
  return buf;
}
function getSession(onProg) {
  return sessionP ??= (async () => {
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
  });
}
async function runMigan(rgb, mask, w, h, onProg) {
  const { ort, s } = await getSession(onProg);
  onProg({ stage: "run", pct: 0 });
  const res = await s.run({
    [s.inputNames[0]]: new ort.Tensor("uint8", rgb, [1, 3, h, w]),
    [s.inputNames[1]]: new ort.Tensor("uint8", mask, [1, 1, h, w])
  });
  const out = res[s.outputNames[0]];
  const data = await out.getData();
  if (out.dims[2] !== h || out.dims[3] !== w) throw new Error("Unexpected model output");
  return data;
}
export {
  MIGAN_MODEL,
  runMigan
};
