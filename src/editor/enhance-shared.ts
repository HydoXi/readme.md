// Shared between the enhancer worker and the main thread.
import type { EnhKind } from "./model";

export const ORT_VERSION = "1.31.1";
/** Real-ESRGAN realesr-general-x4v3 (BSD-3), ONNX export with a fixed 128×128 input. */
export const ENH_MODEL = {
  url: "https://huggingface.co/tamnvcc/Real-ESRGAN-General-x4v3_float/resolve/main/onnx/model.onnx",
  bytes: 4876654,
};

export type EnhReq = { kind: EnhKind };
export type EnhStage = "download" | "init" | "run";
export type EnhMsg =
  | { id: number; stage: EnhStage; pct: number; ep?: string }
  | { id: number; done: true; blob: Blob; w: number; h: number; ms: number; ep?: string }
  | { id: number; error: string };
