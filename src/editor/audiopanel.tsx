// PDF to Audio panel on a document card: Listen (browser voices, page by page with the sentence highlighted)
// and Download (a WAV made on this device with a Piper voice).
import { ArrowLeft, Download, Loader2, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AUDIO_MAX_CHARS, audioJob, audioParts, cancelAudio, isHindi, makeAudio, sentences, subscribeAudio, voiceCached, type AudioPart } from "./audio";
import type { DocEl } from "./model";
import { PHONEMIZE_BYTES, TTS_VOICES, mb } from "./tts-shared";

const chip = (on: boolean) => `flex-1 rounded-lg px-1.5 py-1.5 text-[12px] font-medium ${on ? "bg-accent text-on-accent" : "border border-line text-fg hover:bg-hover"}`;
const RATES = [0.75, 1, 1.25, 1.5, 2];
const DL_RATES = [0.85, 1, 1.2];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const hasSpeech = () => typeof window !== "undefined" && "speechSynthesis" in window;

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (hasSpeech() ? speechSynthesis.getVoices() : []));
  useEffect(() => {
    if (!hasSpeech()) return;
    const f = () => setVoices(speechSynthesis.getVoices());
    f();
    speechSynthesis.addEventListener("voiceschanged", f);
    return () => speechSynthesis.removeEventListener("voiceschanged", f);
  }, []);
  return voices;
}

export default function AudioPanel({ el, left, top, width, onBack, onOcr }: { el: DocEl; left: number; top: number; width: number; onBack: () => void; onOcr: () => void }) {
  const [parts, setParts] = useState<AudioPart[] | null>(null);
  const [tab, setTab] = useState<"listen" | "download">("listen");
  useEffect(() => {
    let live = true;
    setParts(null);
    audioParts(el)
      .then((p) => live && setParts(p))
      .catch(() => live && setParts([]));
    return () => {
      live = false;
    };
  }, [el.id, el.file.size]);
  const hindi = useMemo(() => !!parts && isHindi(parts.slice(0, 3).map((p) => p.text).join(" ")), [parts]);

  return (
    <div
      className="pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2.5 shadow-soft"
      style={{ left, top, width }}
      role="dialog"
      aria-label="PDF to Audio"
      onWheel={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1 pb-1.5">
        <button aria-label="Back" onClick={onBack} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
          <ArrowLeft size={14} />
        </button>
        <span className="px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">{el.file.kind === "pdf" ? "PDF" : "Text"} to Audio</span>
      </div>
      {parts === null ? (
        <div className="flex h-24 items-center gap-2 rounded-lg border border-line px-2.5 text-[12px] text-muted">
          <Loader2 size={14} className="animate-spin" /> Reading the text…
        </div>
      ) : !parts.length ? (
        <div className="rounded-lg border border-line p-2.5 text-[12px] leading-snug text-fg">
          {el.file.kind === "pdf" ? "This PDF has no text layer (it's scanned), so there's nothing to read aloud yet. Run OCR first, then read the OCR text card." : "There's no text in this file to read aloud."}
          {el.file.kind === "pdf" && (
            <button onClick={onOcr} className="mt-2 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105">
              Run OCR
            </button>
          )}
        </div>
      ) : (
        <>
          {hindi ? (
            <p className="px-0.5 text-[11px] leading-snug text-muted">
              Hindi audio files aren't available yet: the open Hindi voices we found don't allow use in a public tool. You can still listen to Hindi with your device's own voice.
            </p>
          ) : (
            <div className="flex gap-1.5">
              <button aria-pressed={tab === "listen"} onClick={() => setTab("listen")} className={chip(tab === "listen")}>
                Listen
              </button>
              <button aria-pressed={tab === "download"} onClick={() => setTab("download")} className={chip(tab === "download")}>
                Download audio
              </button>
            </div>
          )}
          {tab === "listen" || hindi ? <Listen parts={parts} hindi={hindi} /> : <MakeFile el={el} parts={parts} hindi={hindi} />}
        </>
      )}
    </div>
  );
}

function Listen({ parts, hindi }: { parts: AudioPart[]; hindi: boolean }) {
  const voices = useVoices();
  const [pi, setPi] = useState(0);
  const [si, setSi] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [voiceURI, setVoiceURI] = useState("");
  const [err, setErr] = useState("");
  const token = useRef(0);
  const sents = useMemo(() => parts.map((p) => sentences(p.text)), [parts]);
  const mark = useRef<HTMLSpanElement>(null);

  // Voices for the text's language first; default to the first of those.
  const lang = hindi ? "hi" : "en";
  const sorted = useMemo(() => [...voices].sort((a, b) => Number(b.lang.toLowerCase().startsWith(lang)) - Number(a.lang.toLowerCase().startsWith(lang))), [voices, lang]);
  const match = sorted.filter((v) => v.lang.toLowerCase().startsWith(lang));
  useEffect(() => {
    if (!voiceURI && sorted.length) setVoiceURI((match.find((v) => v.default) ?? match[0] ?? sorted.find((v) => v.default) ?? sorted[0]).voiceURI);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted]);

  const stop = () => {
    token.current++;
    if (hasSpeech()) speechSynthesis.cancel();
    setPlaying(false);
  };
  useEffect(() => () => stop(), []);
  const box = useRef<HTMLDivElement>(null);
  // Keep the highlighted sentence in view inside the text box (not scrollIntoView, which can move the board).
  useEffect(() => {
    const b = box.current, m = mark.current;
    if (!b) return;
    if (!m) {
      b.scrollTop = 0;
      return;
    }
    const top = m.offsetTop; // the box is the span's offsetParent
    if (top < b.scrollTop || top + m.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTo({ top: Math.max(0, top - 24), behavior: "smooth" });
  }, [pi, si]);

  const speak = (p: number, s: number, r = rate, vu = voiceURI) => {
    if (!hasSpeech()) return;
    // Skip empty pages; stop after the last one.
    while (p < parts.length && s >= sents[p].length) {
      p++;
      s = 0;
    }
    if (p >= parts.length) {
      stop();
      setPi(0);
      setSi(0);
      return;
    }
    const t = ++token.current;
    speechSynthesis.cancel();
    const { start, end } = sents[p][s];
    const u = new SpeechSynthesisUtterance(parts[p].text.slice(start, end));
    const v = voices.find((x) => x.voiceURI === vu);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = hindi ? "hi-IN" : "en-US";
    u.rate = r;
    u.onend = () => token.current === t && speak(p, s + 1, r, vu);
    u.onerror = (e) => {
      if (token.current === t && e.error !== "interrupted" && e.error !== "canceled") {
        stop();
        setErr(
          e.error === "language-unavailable" || e.error === "voice-unavailable"
            ? `This voice isn't available on your device (${e.error}). Pick another voice.`
            : e.error === "not-allowed"
              ? "Your browser blocked speech. Press Play again."
              : `Your browser stopped reading (${e.error || "speech error"}). Try another voice or browser.`,
        );
      }
    };
    setErr("");
    setPi(p);
    setSi(s);
    setPlaying(true);
    speechSynthesis.speak(u);
  };
  const goPage = (p: number) => {
    const q = Math.max(0, Math.min(parts.length - 1, p));
    setErr("");
    if (playing) speak(q, 0);
    else {
      setPi(q);
      setSi(0);
    }
  };

  if (!hasSpeech())
    return <p className="mt-2 px-0.5 text-[12px] leading-snug text-fg">This browser can't read text aloud. Try Chrome, Edge or Safari{hindi ? "" : ", or use Download audio"}.</p>;

  const text = parts[pi].text;
  const cur = sents[pi][si];
  return (
    <>
      <div className="mt-2 flex items-center justify-between px-0.5 text-[12px] text-fg">
        <span className="font-medium">{parts[pi].label}</span>
        <span className="text-muted">
          {pi + 1} of {parts.length}
        </span>
      </div>
      <div ref={box} className="relative mt-1 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] leading-relaxed text-fg">
        {cur ? (
          <>
            {text.slice(0, cur.start)}
            <span ref={mark} className="rounded bg-accent/60 text-on-accent">
              {text.slice(cur.start, cur.end)}
            </span>
            {text.slice(cur.end)}
          </>
        ) : (
          text
        )}
      </div>
      <div className="mt-2 flex items-center justify-center gap-2">
        <button aria-label="Previous page" disabled={pi === 0} onClick={() => goPage(pi - 1)} className="rounded-lg border border-line p-2 text-fg hover:bg-hover disabled:opacity-40">
          <SkipBack size={15} />
        </button>
        <button
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => (playing ? stop() : speak(pi, si))}
          className="flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-on-accent hover:brightness-105"
        >
          {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? "Pause" : "Play"}
        </button>
        <button aria-label="Next page" disabled={pi >= parts.length - 1} onClick={() => goPage(pi + 1)} className="rounded-lg border border-line p-2 text-fg hover:bg-hover disabled:opacity-40">
          <SkipForward size={15} />
        </button>
      </div>
      <div className="mt-2 px-0.5 pb-1 text-[12px] text-fg">Speed</div>
      <div className="flex gap-1.5">
        {RATES.map((r) => (
          <button
            key={r}
            aria-pressed={rate === r}
            onClick={() => {
              setRate(r);
              if (playing) speak(pi, si, r);
            }}
            className={chip(rate === r)}
          >
            {r}×
          </button>
        ))}
      </div>
      <div className="mt-2 px-0.5 pb-1 text-[12px] text-fg">Voice</div>
      <select
        value={voiceURI}
        onChange={(e) => {
          setVoiceURI(e.target.value);
          if (playing) speak(pi, si, rate, e.target.value);
        }}
        className="w-full rounded-lg border border-line bg-panel px-2 py-1.5 text-[12.5px] text-fg outline-none focus:border-accent"
      >
        {!sorted.length && <option value="">Default voice</option>}
        {sorted.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name} ({v.lang}){v.localService ? "" : " · online"}
          </option>
        ))}
      </select>
      {err && (
        <p role="alert" className="mt-1.5 px-0.5 text-[12px] leading-snug text-warn">
          {err}
        </p>
      )}
      {hindi && !match.length && sorted.length > 0 && <p className="mt-1.5 px-0.5 text-[11px] leading-snug text-warn">This device has no Hindi voice, so the text will be read with the wrong accent or skipped. Add a Hindi voice in your device's speech settings, or try Chrome or Edge.</p>}
      <p className="mt-2 px-0.5 text-[11px] leading-snug text-muted">Uses your browser's built-in voices, so the choice depends on your device. Some online voices (e.g. Google voices in Chrome) send the text being read to that company's speech service; on-device voices don't.</p>
    </>
  );
}

function MakeFile({ el, parts, hindi }: { el: DocEl; parts: AudioPart[]; hindi: boolean }) {
  const job = useSyncExternalStore(subscribeAudio, audioJob, () => null);
  const [voice, setVoice] = useState(() => TTS_VOICES.find((v) => v.lang === (hindi ? "hi" : "en"))!.id);
  const [rate, setRate] = useState(1);
  const [cached, setCached] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    voiceCached(voice).then((c) => live && setCached(c));
    return () => {
      live = false;
    };
  }, [voice, job?.done]);
  const v = TTS_VOICES.find((x) => x.id === voice)!;
  const chars = parts.reduce((a, p) => a + p.text.length, 0);
  const mine = job && job.card === el.id ? job : null;
  const running = !!mine && !mine.error && !mine.done;
  const otherBusy = !!job && job.card !== el.id && !job.error && !job.done;
  const stageText = mine ? (mine.stage === "download" ? `Downloading the voice… ${Math.round(mine.pct * 100)}%` : mine.stage === "init" ? "Starting the voice…" : `Speaking… ${Math.round(mine.pct * 100)}%`) : "";

  return (
    <>
      <div className="mt-2 px-0.5 pb-1 text-[12px] text-fg">Voice</div>
      <div className="grid grid-cols-2 gap-1.5">
        {TTS_VOICES.map((x) => (
          <button key={x.id} aria-pressed={voice === x.id} disabled={running} onClick={() => setVoice(x.id)} className={`${chip(voice === x.id)} leading-tight`}>
            {x.label}
            <span className="block text-[10px] opacity-70">{x.note}</span>
          </button>
        ))}
      </div>
      {(v.lang === "hi") !== hindi && <p className="mt-1.5 px-0.5 text-[11px] leading-snug text-warn">This text looks {hindi ? "Hindi" : "English"}; a {v.lang === "hi" ? "Hindi" : "English"} voice will read it with the wrong accent.</p>}
      <div className="mt-2 px-0.5 pb-1 text-[12px] text-fg">Speed</div>
      <div className="flex gap-1.5">
        {DL_RATES.map((r) => (
          <button key={r} aria-pressed={rate === r} disabled={running} onClick={() => setRate(r)} className={chip(rate === r)}>
            {r === 0.85 ? "Slower" : r === 1 ? "Normal" : "Faster"}
          </button>
        ))}
      </div>
      <p className="mt-2 px-0.5 text-[11px] leading-snug text-muted">
        {cached
          ? "This voice is already on your device, so it starts straight away."
          : `First use downloads about ${mb(v.bytes + PHONEMIZE_BYTES)} (the voice is ${mb(v.bytes)}, the speech engine ${mb(PHONEMIZE_BYTES)}) and keeps it in your browser for next time.`}{" "}
        The audio is made on this device, roughly 2–3× faster than real time on a desktop computer and slower on phones. Saved as WAV (about 2.6 MB per minute).
        {chars > AUDIO_MAX_CHARS && ` Only the first ${AUDIO_MAX_CHARS.toLocaleString()} characters (about an hour) are made into one file.`}
      </p>
      {mine && !mine.error && !mine.done && (
        <div className="mt-2">
          <div className="flex items-center justify-between px-0.5 text-[12px] text-fg">
            <span className="flex items-center gap-1.5">
              <Loader2 size={13} className="animate-spin" /> {stageText}
            </span>
            <button aria-label="Cancel" onClick={cancelAudio} className="rounded p-0.5 text-muted hover:text-fg">
              <X size={13} />
            </button>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${Math.round(mine.pct * 100)}%` }} />
          </div>
        </div>
      )}
      {mine?.error && <p className="mt-2 px-0.5 text-[12px] leading-snug text-warn">Couldn't make the audio: {mine.error}</p>}
      {mine?.done && (
        <p className="mt-2 px-0.5 text-[12px] leading-snug text-fg">
          Saved {clock(mine.done.seconds)} of audio ({mb(mine.done.bytes)} WAV), made in {Math.max(1, Math.round(mine.done.ms / 1000))} s.
          {mine.done.skipped > 0 && <span className="text-warn"> {mine.done.skipped.toLocaleString()} characters couldn't be pronounced by this voice and were left out.</span>}
        </p>
      )}
      <button
        disabled={running || otherBusy}
        onClick={() => makeAudio(el, voice, parts, rate)}
        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
      >
        <Download size={14} /> {otherBusy ? "Another file is being made…" : "Make WAV file"}
      </button>
    </>
  );
}
