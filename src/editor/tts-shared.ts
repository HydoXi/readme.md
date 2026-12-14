// PDF to Audio, shared between the TTS worker and the main thread.
// Downloadable audio is made on-device with Piper voices (VITS, ONNX) through onnxruntime-web.
// The phonemizer (espeak-ng compiled to WebAssembly) and the voice are fetched once and kept in the Cache API.

export const PIPER_HF = "https://huggingface.co/rhasspy/piper-voices/resolve/main";
export const PHONEMIZE_BASE = "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
/** espeak-ng data (18.1 MB) + its WebAssembly (0.6 MB), downloaded once for any voice. */
export const PHONEMIZE_BYTES = 18_077_249 + 635_212;

export type TtsVoice = { id: string; path: string; lang: "en" | "hi"; label: string; note: string; bytes: number };
/** Piper "medium" voices from rhasspy/piper-voices; each is about 63 MB.
 *  Only voices whose training data is public domain / CC0 (see specs/tts-licences.md). No Hindi voice qualifies yet,
 *  so Hindi text gets Listen only. */
export const TTS_VOICES: TtsVoice[] = [
  { id: "en_US-kristin-medium", path: "en/en_US/kristin/medium/en_US-kristin-medium.onnx", lang: "en", label: "English · female", note: "US accent", bytes: 63_531_379 },
  { id: "en_US-john-medium", path: "en/en_US/john/medium/en_US-john-medium.onnx", lang: "en", label: "English · male", note: "US accent", bytes: 63_531_379 },
];

export type TtsReq = { voice: string; parts: string[]; rate: number };
export type TtsStage = "download" | "init" | "speak";
export type TtsMsg =
  | { stage: TtsStage; pct: number; note?: string }
  | { done: true; wav: ArrayBuffer; seconds: number; ms: number; skipped: number }
  | { error: string };

export const mb = (bytes: number) => `${Math.round(bytes / 1e6)} MB`;
