import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { saveHandoff } from "~/editor/handoff";
import { SiteFooterScene } from "~/landing/SiteFooter";
import { SiteHeader } from "~/landing/SiteHeader";
import { Eyebrow, LANDING_HEAD_LINKS, PrimaryButton, fmtBytes, useReveal } from "~/landing/ui";
import {
  ArrowRight,
  Check,
  CloudOff,
  Code,
  Crop,
  Eraser,
  EyeOff,
  FileText,
  Frame,
  Gift,
  GraduationCap,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Link2,
  Package,
  Palette,
  PenLine,
  PenTool,
  Plus,
  QrCode,
  Wand2,
  ImageUpscale,
  Stamp,
  UserX,
  Zap,
  Workflow,
  Files,
  Laptop,
  Globe,
  Lock,
  Minimize2,
  Repeat,
  Upload,
} from "lucide-react";

export const Route = createFileRoute("/")({
  // Tool count comes from the tools list, read on the server so the 240 KB list stays out of the landing bundle.
  loader: () => getToolCount(),
  head: () => ({
    links: [
      // hero-hills is a below-the-fold image here, so the shared preload of it is dropped. The hero painting is
      // preloaded by React itself: its <img fetchPriority="high" srcSet> emits a responsive preload in <head>.
      ...LANDING_HEAD_LINKS.filter((l) => l.rel !== "preload"),
      { rel: "canonical", href: "https://2c5b6c06d4e80c3e3e532d264ac7af8f.conew.app/" },
    ],
  }),
  component: Home,
});

const getToolCount = createServerFn({ method: "GET" }).handler(async () => {
  const { TOOL_PAGES } = await import("~/landing/tool-pages");
  return { toolCount: TOOL_PAGES.length };
});

/** Hero illustration (owner's pick: painterly wildflower meadow), in three widths. */
const HERO_ART_SRC: [string, number][] = [
  ["/hero-meadow-640.webp", 640],
  ["/hero-meadow-1024.webp", 1024],
  ["/hero-meadow-1536.webp", 1536],
];
const HERO_SRCSET = HERO_ART_SRC.map(([src, w]) => `${src} ${w}w`).join(", ");

/** Open the landing page at the top: a reload would otherwise restore (and smooth-scroll to) the last position. */
function useOpenAtTop() {
  useLayoutEffect(() => {
    if (window.location.hash) return;
    const top = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    top();
    const raf = requestAnimationFrame(top);
    return () => cancelAnimationFrame(raf);
  }, []);
}

function Home() {
  useOpenAtTop();
  useReveal();
  return (
    <div className="lp font-inter min-h-screen overflow-x-clip bg-[#F7F6F1] text-[#151915] antialiased">
      <SiteHeader />
      <main>
        <Hero />
        <PrivacyStrip />
        <Bento />
        <FeatureSplit />
        <HowItWorks />
        <BuiltFor />
        <Faq />
      </main>
      <FinalCtaAndFooter />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function SectionHead({ eyebrow, title, sub, id }: { eyebrow: string; title: ReactNode; sub?: string; id?: string }) {
  return (
    <div className="lp-reveal mx-auto max-w-2xl text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="font-serif-display mt-5 text-[2.6rem] leading-[1.02] tracking-tight sm:text-6xl">
        {title}
      </h2>
      {sub && <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[#151915]/65 sm:text-base">{sub}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */

type HeroTool = "compress" | "convert" | "upscale" | "pdf" | "docs";
type OutFmt = "jpeg" | "png" | "webp" | "avif";

const HERO_TOOLS: { id: HeroTool; label: string; icon: ReactNode; accept: string; hint: string }[] = [
  { id: "compress", label: "Compress image", icon: <Minimize2 size={15} />, accept: "image/*", hint: "JPG, PNG, WebP or AVIF" },
  { id: "convert", label: "Convert image", icon: <Repeat size={15} />, accept: "image/*", hint: "JPG, PNG, WebP or AVIF" },
  { id: "upscale", label: "AI Upscale", icon: <ImageUpscale size={15} />, accept: "image/*", hint: "Any photo or illustration" },
  { id: "pdf", label: "PDF tools", icon: <Files size={15} />, accept: ".pdf,application/pdf", hint: "A PDF of any length" },
  {
    id: "docs",
    label: "Docs",
    icon: <FileText size={15} />,
    accept: ".pdf,.epub,.docx,.md,.markdown,.html,.htm,.txt",
    hint: "PDF, EPUB, DOCX, Markdown, HTML or TXT",
  },
];

const OUT_LABEL: Record<OutFmt, string> = { jpeg: "JPG", png: "PNG", webp: "WEBP", avif: "AVIF" };

function inLabel(f: File) {
  const t = f.type.split("/")[1] ?? "";
  if (t === "jpeg") return "JPG";
  if (t) return t.replace(/^svg\+xml$/, "svg").replace(/^vnd\..*$/, "").toUpperCase() || extOf(f);
  return extOf(f);
}
const extOf = (f: File) => (f.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "FILE").toUpperCase();

function Hero() {
  const { toolCount } = Route.useLoaderData();
  return (
    <section id="top" className="relative isolate overflow-hidden pb-12 sm:pb-14">
      {/* full-bleed painting: runs behind the header and the whole dropzone, fades to cream only below it */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[#F7F6F1]">
        <img
          src={HERO_ART_SRC[2][0]}
          srcSet={HERO_SRCSET}
          sizes="100vw"
          alt=""
          width={1536}
          height={1024}
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[50%_70%]"
        />
        {/* very soft left-edge wash for text legibility (no box) */}
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#F7F6F1]/70 via-[#F7F6F1]/35 to-transparent lg:w-[62%]" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#F7F6F1] sm:h-28" />
      </div>

      <div className="relative">
        <div className="relative mx-auto w-full max-w-6xl px-5 pt-28 pb-10 sm:px-8 sm:pt-36 lg:pt-40 lg:pb-14">
          <div className="lp-reveal relative max-w-xl">
            <Eyebrow className="!px-3 text-[11px] sm:text-xs">Free · No sign-up · Files never leave your device</Eyebrow>
            <h1 className="font-serif-display mt-5 text-[2.75rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl lg:text-[4.75rem]">
              Convert any file. <br />
              <em className="text-[#3E5A3A]">Upload nothing.</em>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#151915]/85 sm:mt-5 sm:text-lg">
              Images, PDFs, docs and AI upscaling, all in your browser on one node canvas.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="/tools"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#151915]/10 bg-white/85 px-6 py-3 text-[15px] font-medium text-[#151915] shadow-[0_10px_30px_-18px_rgba(21,25,21,0.45)] backdrop-blur transition hover:bg-white"
              >
                Browse all {toolCount} tools
              </a>
            </div>
          </div>

          <HeroFloats />
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-[760px] px-4 sm:px-8 lg:px-0">
        <TryPanel />
        <div className="mt-4 flex flex-col items-center gap-2 text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F6F1]/70 px-3 py-1 text-[13px] text-[#151915]/75 backdrop-blur">
            <Lock size={13} strokeWidth={2.2} /> Processed on your device. 0 bytes uploaded.
          </p>
          <a href="#features" className="text-[13px] font-medium text-[#3E5A3A] underline-offset-4 hover:underline">
            See all tools ↓
          </a>
        </div>
      </div>
    </section>
  );
}

function TryPanel() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [tool, setTool] = useState<HeroTool>("compress");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [fmt, setFmt] = useState<OutFmt>("webp");
  const [quality, setQuality] = useState(75);
  const [scale, setScale] = useState<2 | 4>(2);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const active = HERO_TOOLS.find((t) => t.id === tool)!;

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pickTool = (t: HeroTool) => {
    setTool(t);
    setErr(null);
    if (t === "compress" && fmt === "png") setFmt("webp");
    // A file that doesn't fit the new tool is dropped, so the panel never shows a mismatch.
    if (file) {
      const img = file.type.startsWith("image/");
      const isImgTool = t === "compress" || t === "convert" || t === "upscale";
      if (img !== isImgTool || (t === "pdf" && !/\.pdf$/i.test(file.name))) setFile(null);
    }
  };

  const take = (f: File | undefined) => {
    if (!f) return;
    setErr(null);
    const img = f.type.startsWith("image/");
    const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
    const doc = /\.(epub|docx|md|markdown|html?|txt)$/i.test(f.name);
    if (!img && !pdf && !doc) {
      setErr(`Dotboard can't open ${extOf(f)} files yet. Try an image, PDF or document.`);
      return;
    }
    if (img && (tool === "pdf" || tool === "docs")) setTool("compress");
    else if (pdf && (tool === "compress" || tool === "convert" || tool === "upscale")) setTool("pdf");
    else if (doc && tool !== "docs") setTool("docs");
    setFile(f);
  };

  const open = async () => {
    if (!file) {
      navigate({ to: "/app" });
      return;
    }
    setBusy(true);
    try {
      await saveHandoff({
        file,
        tool,
        fmt: tool === "compress" || tool === "convert" ? fmt : undefined,
        quality: tool === "compress" ? quality / 100 : undefined,
        scale: tool === "upscale" ? scale : undefined,
      });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the file there instead.");
    }
  };

  const fmtOptions: OutFmt[] = tool === "compress" ? ["webp", "jpeg", "avif"] : ["webp", "png", "jpeg", "avif"];
  const selectCls =
    "rounded-full border border-[#151915]/10 bg-white py-1.5 pr-7 pl-3 text-[13px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E5A3A]/40";
  const fromChip = (
    <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">{file ? inLabel(file) : "Image"}</span>
  );

  return (
    <div className="lp-reveal lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5">
      {/* tool tabs */}
      <div role="tablist" aria-label="Choose a tool" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2.5 [scrollbar-width:none] sm:justify-center">
        {HERO_TOOLS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tool === t.id}
            onClick={() => pickTool(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition ${
              tool === t.id ? "bg-[#151915] text-white shadow-[0_8px_20px_-10px_rgba(21,25,21,0.7)]" : "bg-white/70 text-[#151915]/75 hover:bg-white hover:text-[#151915]"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div key={tool} className="lp-pop rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3">
        {/* dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            take(e.dataTransfer.files[0]);
          }}
          className={`flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${
            over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={active.accept}
            className="sr-only"
            onChange={(e) => {
              take(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {file ? (
            <div className="flex w-full max-w-md items-center gap-3 text-left">
              {preview ? (
                <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#151915]/10" />
              ) : (
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white">
                  <FileText size={24} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{file.name}</p>
                <p className="text-[13px] text-[#151915]/60">
                  {inLabel(file)} · {fmtBytes(file.size)}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#151915]/10 bg-white px-3 py-1 text-xs font-medium">Change</span>
            </div>
          ) : (
            <>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5">
                <Upload size={19} />
              </span>
              <p className="mt-3 text-[15px] font-medium">
                Drop a file here, or <span className="text-[#3E5A3A] underline underline-offset-4">browse</span>
              </p>
              <p className="mt-1 text-xs text-[#151915]/55">{active.hint}</p>
            </>
          )}
        </label>

        {/* options + CTA */}
        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            {(tool === "compress" || tool === "convert") && (
              <>
                {fromChip}
                <ArrowRight size={14} className="text-[#151915]/40" />
                <select aria-label="Output format" value={fmt} onChange={(e) => setFmt(e.target.value as OutFmt)} className={selectCls}>
                  {fmtOptions.map((f) => (
                    <option key={f} value={f}>
                      {OUT_LABEL[f]}
                    </option>
                  ))}
                </select>
                {tool === "compress" && (
                  <label className="ml-1 flex items-center gap-2">
                    <span className="sr-only">Quality</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={quality}
                      onChange={(e) => setQuality(+e.target.value)}
                      className="w-24 accent-[#3E5A3A] sm:w-28"
                    />
                    <span className="w-14 tabular-nums">Q {quality}</span>
                  </label>
                )}
              </>
            )}
            {tool === "upscale" && (
              <>
                <span className="inline-flex rounded-full bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Upscale factor">
                  {([2, 4] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={scale === s}
                      onClick={() => setScale(s)}
                      className={`rounded-full px-3.5 py-1 text-[13px] font-semibold transition ${scale === s ? "bg-white shadow-sm" : "text-[#151915]/60"}`}
                    >
                      {s}×
                    </button>
                  ))}
                </span>
                <span>Real-ESRGAN, on your device</span>
              </>
            )}
            {tool === "pdf" && <span>Pages as cards: reorder, rotate, delete, merge, split, compress</span>}
            {tool === "docs" && <span>PDF ↔ EPUB, DOCX, Markdown, HTML, TXT</span>}
          </div>
          <button
            type="button"
            onClick={open}
            disabled={busy}
            className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70"
          >
            {busy ? "Opening…" : "Open in Dotboard"}
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5">
              <ArrowRight size={15} strokeWidth={2.2} />
            </span>
          </button>
        </div>
        {err && (
          <p role="alert" className="mt-2 px-1 text-[13px] text-[#9a3b2a]">
            {err}
          </p>
        )}
      </div>
    </div>
  );
}

function HeroFloats() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
      <div className="lp-glass lp-float absolute top-[56%] right-[12%] w-[220px] xl:right-[16%] rounded-2xl p-3 text-left" style={{ animationDuration: "12s" }}>
        <div className="flex items-center justify-between text-[12px] font-semibold">
          <span>photo.png</span>
          <span className="tabular-nums text-[#151915]/55">4.2 MB</span>
        </div>
        <div className="relative my-2 flex h-6 items-center">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 24" preserveAspectRatio="none">
            <path d="M0 12 H200" stroke="#E9B949" strokeWidth="3" fill="none" className="wire-flow" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="relative mx-auto rounded-full bg-[#ffe17c] px-2.5 py-0.5 text-xs font-semibold shadow-[0_6px_18px_-6px_rgba(200,150,20,0.6)]">−78%</span>
        </div>
        <div className="flex items-center justify-between text-[12px] font-semibold">
          <span>photo.webp</span>
          <span className="tabular-nums text-[#3E5A3A]">920 KB</span>
        </div>
      </div>
      <div className="lp-glass lp-float-b absolute top-[28%] right-8 flex items-center gap-3 rounded-2xl py-2.5 pr-4 pl-2.5" style={{ animationDuration: "14s" }}>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#3E5A3A] text-white">
          <ImageUpscale size={17} />
        </span>
        <div className="text-left">
          <p className="text-[13px] font-semibold leading-tight">AI Upscale 4×</p>
          <p className="text-[11px] text-[#151915]/55">on device</p>
        </div>
      </div>
    </div>
  );
}

function Port({ side }: { side: "l" | "r" | "t" | "b" }) {
  const pos = {
    l: "-left-[6px] top-1/2 -translate-y-1/2",
    r: "-right-[6px] top-1/2 -translate-y-1/2",
    t: "left-1/2 -top-[6px] -translate-x-1/2",
    b: "left-1/2 -bottom-[6px] -translate-x-1/2",
  }[side];
  return <span aria-hidden className={`absolute ${pos} h-3 w-3 rounded-full border-2 border-white bg-[#E9B949] shadow`} />;
}

function Thumb({ tone = "a" }: { tone?: "a" | "b" }) {
  return (
    <div
      aria-hidden
      className={`relative h-24 overflow-hidden rounded-xl sm:h-28 ${
        tone === "a" ? "bg-gradient-to-b from-[#cfe0e4] via-[#e8ecdf] to-[#a9c08e]" : "bg-gradient-to-b from-[#d6e4e6] via-[#eef0e6] to-[#b5c99c]"
      }`}
    >
      <div className="absolute right-4 top-3 h-5 w-5 rounded-full bg-[#fff6d6]" />
      <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
        <path d="M0 40 C40 20 70 30 100 34 S160 18 200 30 V60 H0Z" fill="#8fae78" opacity=".7" />
        <path d="M0 50 C50 34 90 46 130 42 S180 36 200 44 V60 H0Z" fill="#6f9260" />
      </svg>
    </div>
  );
}

function YellowWire({ vertical = false }: { vertical?: boolean }) {
  return (
    <div className={`relative flex items-center justify-center ${vertical ? "h-20 w-full" : "h-full min-w-[120px] flex-1"}`} aria-hidden>
      {vertical ? (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 20 80" preserveAspectRatio="none">
          <path d="M10 0 V80" stroke="#E9B949" strokeWidth="3" fill="none" className="wire-flow" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 40" preserveAspectRatio="none">
          <path d="M0 20 C70 20 130 20 200 20" stroke="#E9B949" strokeWidth="3" fill="none" className="wire-flow" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <span className="relative rounded-full bg-[#ffe17c] px-3 py-1 text-sm font-semibold text-[#151915] shadow-[0_6px_18px_-6px_rgba(200,150,20,0.6)] ring-4 ring-[#F7F6F1]/70">
        −78%
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PrivacyStrip() {
  const items = [
    { icon: <CloudOff size={18} />, label: "No uploads" },
    { icon: <UserX size={18} />, label: "No account needed" },
    { icon: <Zap size={18} />, label: "No waiting for uploads" },
    { icon: <Gift size={18} />, label: "Free core tools" },
  ];
  return (
    <section aria-label="Privacy facts" className="px-5 sm:px-8">
      <ul className="lp-reveal lp-card mx-auto grid max-w-5xl grid-cols-2 gap-y-4 rounded-3xl px-4 py-5 sm:px-8 md:grid-cols-4 md:divide-x md:divide-[#151915]/8">
        {items.map((i) => (
          <li key={i.label} className="flex items-center justify-center gap-2.5 px-2 text-[13px] font-medium sm:text-sm">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#3E5A3A]/10 text-[#3E5A3A]">{i.icon}</span>
            {i.label}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function BentoCard({
  icon,
  title,
  children,
  className = "",
  visual,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
  visual?: ReactNode;
}) {
  return (
    <article className={`lp-reveal lp-card group flex flex-col overflow-hidden rounded-3xl p-6 transition hover:-translate-y-0.5 ${className}`}>
      <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#151915]/8 bg-[#F7F6F1] text-[#3E5A3A]">{icon}</span>
      <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
      <div className="mt-1.5 text-[14px] leading-relaxed text-[#151915]/65">{children}</div>
      {visual && <div className="mt-6 flex-1">{visual}</div>}
    </article>
  );
}

function ConverterVisual() {
  return (
    <div className="relative h-full min-h-[170px] overflow-hidden rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4">
      <div className="lp-dots absolute inset-0 opacity-[0.09]" />
      <div className="relative flex flex-wrap gap-2">
        {["JPG", "PNG", "WebP", "AVIF"].map((f, i) => (
          <span
            key={f}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${i === 3 ? "bg-[#151915] text-white" : "border border-[#151915]/10 bg-white"}`}
          >
            {f}
          </span>
        ))}
      </div>
      <div className="relative mt-5 rounded-xl bg-white p-3.5 shadow-sm">
        <div className="flex justify-between text-xs">
          <span className="font-medium">Quality</span>
          <span className="tabular-nums text-[#151915]/60">72</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-[#151915]/8">
          <div className="relative h-full w-[72%] rounded-full bg-[#3E5A3A]">
            <span className="absolute -top-[5px] -right-2 h-4 w-4 rounded-full border-2 border-[#3E5A3A] bg-white" />
          </div>
        </div>
        <div className="mt-3.5 flex justify-between text-xs">
          <span className="font-medium">Resize</span>
          <span className="tabular-nums text-[#151915]/60">1920 px wide</span>
        </div>
      </div>
    </div>
  );
}

function PdfVisual() {
  return (
    <div className="relative flex min-h-[130px] items-end justify-center gap-2 overflow-hidden rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={`relative h-[92px] w-[66px] rounded-lg border border-[#151915]/10 bg-white p-2 shadow-sm ${i === 1 ? "-translate-y-2 rotate-[-6deg] ring-2 ring-[#E9B949]" : ""}`}
        >
          <div className="h-1.5 w-8 rounded bg-[#151915]/15" />
          <div className="mt-1.5 h-1 w-10 rounded bg-[#151915]/8" />
          <div className="mt-1 h-1 w-9 rounded bg-[#151915]/8" />
          <div className="mt-1 h-1 w-10 rounded bg-[#151915]/8" />
          <span className="absolute right-1.5 bottom-1 text-[10px] text-[#151915]/40">{i + 1}</span>
        </div>
      ))}
    </div>
  );
}

function ToolLinks({ links }: { links: [string, string][] }) {
  return (
    <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
      {links.map(([href, label]) => (
        <a key={href} href={href} className="inline-flex items-center gap-1 text-[13px] font-medium text-[#3E5A3A] hover:underline">
          {label} <ArrowRight size={13} />
        </a>
      ))}
    </span>
  );
}

const EXTRA_TOOLS: { icon: ReactNode; label: string }[] = [
  { icon: <Frame size={15} />, label: "Screen Frame" },
  { icon: <LayoutGrid size={15} />, label: "Grid & Slide" },
  { icon: <Crop size={15} />, label: "Multi Crop" },
  { icon: <Stamp size={15} />, label: "Watermark" },
  { icon: <Palette size={15} />, label: "Palette" },
  { icon: <Package size={15} />, label: "Icon Pack" },
  { icon: <Images size={15} />, label: "Web Image Set" },
  { icon: <Eraser size={15} />, label: "Metadata Cleaner" },
  { icon: <EyeOff size={15} />, label: "Screen Redact" },
  { icon: <Wand2 size={15} />, label: "Object Remover" },
  { icon: <QrCode size={15} />, label: "QR Studio" },
];

function Bento() {
  return (
    <section id="features" className="scroll-mt-24 px-5 pt-24 pb-10 sm:px-8 sm:pt-32">
      <SectionHead
        eyebrow="Features"
        title={
          <>
            Everything in <em className="text-[#3E5A3A]">one board</em>
          </>
        }
        sub="Each tool is a node. Drop files on the canvas, connect what you need, and watch the result appear next to the original."
      />

      <div className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
        <BentoCard
          className="lg:col-span-4"
          icon={<ImageIcon size={19} />}
          title="Image converter & compressor"
          visual={<ConverterVisual />}
        >
          JPG, PNG, WebP and AVIF with a quality slider and resize. A yellow wire between the cards shows how much you saved. Exact
          size for forms: hit a KB limit or a size in cm, like{" "}
          <a href="/resize-image-to-20kb" className="font-medium text-[#3E5A3A] underline decoration-[#3E5A3A]/30 underline-offset-2 hover:decoration-[#3E5A3A]">resize image to 20 KB</a>{" "}
          or a{" "}
          <a href="/signature-resize" className="font-medium text-[#3E5A3A] underline decoration-[#3E5A3A]/30 underline-offset-2 hover:decoration-[#3E5A3A]">signature resize</a>.
          <ToolLinks
            links={[
              ["/image-resizer-in-kb", "Image resizer in KB"],
              ["/compress-image", "Compress image"],
              ["/png-to-webp", "PNG to WebP"],
              ["/pan-card-photo-resizer", "PAN card photo"],
            ]}
          />
        </BentoCard>
        <BentoCard
          className="lg:col-span-2"
          icon={<ImageUpscale size={19} />}
          title="AI image enhancer"
          visual={
            <div className="relative grid h-full min-h-[150px] grid-cols-2 overflow-hidden rounded-2xl border border-[#151915]/6">
              <div className="bg-[linear-gradient(135deg,#b9cfa6_25%,#9fbc8a_25%,#9fbc8a_50%,#b9cfa6_50%,#b9cfa6_75%,#9fbc8a_75%)] bg-[length:22px_22px]" />
              <div className="bg-gradient-to-br from-[#cfe0c0] via-[#a9c493] to-[#87a874]" />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-3 py-1 text-xs font-semibold shadow">
                2× · 4×
              </span>
            </div>
          }
        >
          Real-ESRGAN 2× and 4× upscaling plus auto enhance, running free in your browser.
          <ToolLinks links={[["/ai-image-upscaler", "AI image upscaler"]]} />
        </BentoCard>
        <BentoCard
          className="lg:col-span-2"
          icon={<FileText size={19} />}
          title="Document converter"
          visual={
            <div className="flex min-h-[130px] flex-wrap content-center items-center justify-center gap-1.5 rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4">
              <span className="rounded-lg bg-[#151915] px-2.5 py-1 text-xs font-semibold text-white">PDF</span>
              <span className="text-[#E9B949]">⇄</span>
              {["EPUB", "DOCX", "MD", "HTML", "TXT"].map((f) => (
                <span key={f} className="rounded-lg border border-[#151915]/10 bg-white px-2.5 py-1 text-xs font-semibold">
                  {f}
                </span>
              ))}
              <span className="mt-1 w-full text-center text-[13px] text-[#151915]/60">বাংলা · हिन्दी · தமிழ் · ไทย · Latin</span>
            </div>
          }
        >
          PDF to and from EPUB, DOCX, Markdown, HTML, TXT and images. PDFs in Bengali, Hindi, Tamil, Thai and Latin scripts work too.
          <ToolLinks
            links={[
              ["/word-to-pdf", "Word to PDF"],
              ["/pdf-to-epub", "PDF to EPUB"],
              ["/ocr-pdf", "OCR PDF"],
              ["/pdf-to-audio", "PDF to Audio"],
            ]}
          />
        </BentoCard>
        <BentoCard className="lg:col-span-2" icon={<Files size={19} />} title="PDF toolkit" visual={<PdfVisual />}>
          Every page becomes a card. Reorder, rotate, delete, merge, split and compress. Exact size: get a PDF under the limit a form asks
          for, like <a href="/compress-pdf-100kb" className="font-medium text-[#3E5A3A] underline decoration-[#3E5A3A]/30 underline-offset-2 hover:decoration-[#3E5A3A]">compress PDF to 100 KB</a>.
          <ToolLinks links={[["/merge-pdf", "Merge PDF"], ["/split-pdf", "Split PDF"], ["/rotate-pdf", "Rotate PDF"]]} />
        </BentoCard>
        <BentoCard
          className="lg:col-span-2"
          icon={<Workflow size={19} />}
          title="Batch pipelines"
          visual={
            <div className="flex min-h-[130px] items-center justify-between gap-2 rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4">
              <div className="relative h-14 w-12 shrink-0">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="absolute h-11 w-9 rounded-md border border-[#151915]/10 bg-white shadow-sm" style={{ left: i * 5, top: i * 4 }} />
                ))}
              </div>
              <span className="h-[3px] flex-1 rounded bg-[#E9B949]" />
              <span className="shrink-0 rounded-xl bg-[#3E5A3A] px-3 py-2 text-xs font-semibold text-white">Recipe</span>
              <span className="h-[3px] flex-1 rounded bg-[#E9B949]" />
              <span className="shrink-0 rounded-xl border border-[#151915]/10 bg-white px-3 py-2 text-xs font-semibold">.zip</span>
            </div>
          }
        >
          Save any chain of nodes as a recipe, drop many files on it, and get back one ZIP.
        </BentoCard>
        <BentoCard className="lg:col-span-3" icon={<Link2 size={19} />} title="Capture">
          Paste a link to get its OG image in 16:9, page info, icons and HTML as separate pieces. X posts and accounts become styled cards.
        </BentoCard>
        <BentoCard className="md:col-span-2 lg:col-span-3" icon={<PenTool size={19} />} title="Design tools">
          Text, shapes, lines, icons, the pen and images on an infinite dot grid, then export what you made.
        </BentoCard>
      </div>

      <div className="lp-reveal mx-auto mt-12 max-w-5xl text-center">
        <p className="text-sm font-medium text-[#151915]/60">Plus creator and developer tools on the same board</p>
        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {EXTRA_TOOLS.map((t) => (
            <li
              key={t.label}
              className="inline-flex items-center gap-2 rounded-full border border-[#151915]/8 bg-white px-3.5 py-2 text-[13px] font-medium shadow-[0_1px_2px_rgba(21,25,21,0.04)]"
            >
              <span className="text-[#3E5A3A]">{t.icon}</span>
              {t.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function SplitRow({ reverse, eyebrow, title, body, points, visual }: { reverse?: boolean; eyebrow: string; title: ReactNode; body: string; points: string[]; visual: ReactNode }) {
  return (
    <div className={`mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16 ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`}>
      <div className="lp-reveal">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="font-serif-display mt-5 text-[2.5rem] leading-[1.02] tracking-tight sm:text-[3.4rem]">{title}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#151915]/65 sm:text-base">{body}</p>
        <ul className="mt-6 space-y-2.5">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-[15px]">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#3E5A3A] text-white">
                <Check size={12} strokeWidth={3} />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="lp-reveal">{visual}</div>
    </div>
  );
}

function SavingsVisual() {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-[#151915]/8 bg-gradient-to-br from-[#eef1e6] via-[#F7F6F1] to-[#f4efd9] p-5 sm:p-8">
      <div className="lp-dots absolute inset-0 opacity-[0.1]" />
      <div className="relative flex flex-col items-stretch gap-0 sm:flex-row sm:items-center">
        <div className="lp-card relative rounded-2xl p-3 sm:w-[42%]">
          <Thumb />
          <p className="mt-2.5 text-[13px] font-semibold">photo.png</p>
          <p className="text-xs text-[#151915]/55">4.2 MB</p>
          <Port side="r" />
        </div>
        <div className="relative hidden h-12 flex-1 sm:block">
          <YellowWire />
        </div>
        <div className="sm:hidden">
          <YellowWire vertical />
        </div>
        <div className="lp-card relative rounded-2xl p-3 sm:w-[42%]">
          <Thumb tone="b" />
          <p className="mt-2.5 text-[13px] font-semibold">photo.webp</p>
          <p className="text-xs text-[#151915]/55">920 KB</p>
          <Port side="l" />
        </div>
      </div>
      <div className="relative mt-6 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-white px-3 py-1.5 font-medium shadow-sm">Convert · WebP</span>
        <span className="rounded-full bg-white px-3 py-1.5 font-medium shadow-sm">Quality 80</span>
        <span className="rounded-full bg-[#151915] px-3 py-1.5 font-medium text-white">4.2 MB → 920 KB</span>
      </div>
    </div>
  );
}

function PrivacyVisual() {
  return (
    <div className="grid gap-4 sm:grid-cols-[1.25fr_1fr]">
      <div className="lp-card relative overflow-hidden rounded-[1.75rem] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Laptop size={16} className="text-[#3E5A3A]" /> This device
        </div>
        <div className="relative mt-4 h-[200px] overflow-hidden rounded-2xl bg-[#F7F6F1]">
          <div className="lp-dots absolute inset-0 opacity-[0.14]" />
          <div className="absolute top-5 left-4 w-[44%] rounded-xl bg-white p-2 shadow-sm">
            <div className="h-12 rounded-lg bg-gradient-to-b from-[#cfe0e4] to-[#a9c08e]" />
            <p className="mt-1.5 text-[11px] font-semibold">trip.jpg</p>
          </div>
          <div className="absolute right-4 bottom-5 w-[44%] rounded-xl bg-white p-2 shadow-sm">
            <div className="space-y-1 p-1">
              <div className="h-1.5 w-3/4 rounded bg-[#151915]/15" />
              <div className="h-1 w-full rounded bg-[#151915]/8" />
              <div className="h-1 w-5/6 rounded bg-[#151915]/8" />
            </div>
            <p className="mt-1 text-[11px] font-semibold">thesis.pdf</p>
          </div>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path d="M48 40 C62 42, 38 66, 52 70" stroke="#E9B949" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke" className="wire-flow" />
          </svg>
        </div>
        <p className="mt-3 text-xs text-[#151915]/55">Rendered and processed in this browser tab.</p>
      </div>
      <div className="lp-card flex flex-col rounded-[1.75rem] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Globe size={16} className="text-[#3E5A3A]" /> Network
        </div>
        <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#151915]/15 px-4 py-8 text-center">
          <span className="font-serif-display text-5xl leading-none">0 bytes</span>
          <span className="mt-2 text-sm text-[#151915]/60">of your files sent</span>
        </div>
        <p className="mt-3 text-xs text-[#151915]/55">No upload step, no server copy.</p>
      </div>
    </div>
  );
}

function FeatureSplit() {
  return (
    <section aria-label="Why Dotboard" className="space-y-24 px-5 py-20 sm:px-8 sm:py-28">
      <SplitRow
        eyebrow="Node canvas"
        title={
          <>
            Wire nodes, <em className="text-[#3E5A3A]">see the savings</em>
          </>
        }
        body="Connect a file to a converter and the result lands right beside it. The yellow wire between them tells you exactly how much smaller it got."
        points={["Change the quality and see the new size", "Resize and convert in the same step", "Compare the original and the result side by side"]}
        visual={<SavingsVisual />}
      />
      <SplitRow
        reverse
        eyebrow="Privacy"
        title={
          <>
            Private <em className="text-[#3E5A3A]">by design</em>
          </>
        }
        body="Dotboard does its work on your device. Your photos, PDFs and documents are read and written inside the browser, so there is nothing to upload and nothing stored on a server."
        points={["No upload queue, no waiting on a server", "No account, no sign-in", "The AI upscaler runs on your own hardware"]}
        visual={<PrivacyVisual />}
      />
    </section>
  );
}

/* ------------------------------------------------------------------ */

function HowItWorks() {
  const steps = [
    { n: "01", title: "Drop a file on the board", body: "Drag in images, PDFs or documents, or paste a link. Each one becomes a card on the dot grid." },
    { n: "02", title: "Connect a tool node", body: "Pull a wire to a converter, the upscaler, a PDF tool or a design tool. The result appears next to the original." },
    { n: "03", title: "Export or save as a recipe", body: "Download what you made, or save the chain as a recipe and run it on many files at once." },
  ];
  return (
    <section id="how" className="scroll-mt-24 px-3 sm:px-6">
      <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-5 py-20 sm:rounded-[2.5rem] sm:px-10 sm:py-24">
        <div className="absolute inset-0 -z-10">
          <picture>
            <source srcSet="/landing/hero-hills.avif" type="image/avif" />
            <source srcSet="/landing/hero-hills.webp" type="image/webp" />
            <img src="/landing/hero-hills.png" alt="" width={1536} height={1024} loading="lazy" className="h-full w-full scale-x-[-1] object-cover object-[50%_75%]" />
          </picture>
          <div className="absolute inset-0 bg-[#F7F6F1]/35" />
        </div>
        <SectionHead eyebrow="How it works" title="Three steps, one canvas" />
        <ol className="mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="lp-reveal lp-glass rounded-3xl p-6">
              <span className="font-serif-display text-5xl leading-none text-[#3E5A3A]">{s.n}</span>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#151915]/70">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function BuiltFor() {
  const who = [
    { icon: <Palette size={20} />, title: "Creators", body: "Shrink a set of photos for a post and add your watermark in the same pass." },
    { icon: <Code size={20} />, title: "Developers", body: "Make WebP and AVIF image sets, icon packs and a link's OG image for your site." },
    { icon: <PenLine size={20} />, title: "Bloggers", body: "Turn screenshots into light WebP files and frame them before they go in a post." },
    { icon: <GraduationCap size={20} />, title: "Students", body: "Convert a PDF to EPUB or Markdown, and merge or split lecture notes." },
  ];
  return (
    <section id="who" className="scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
      <SectionHead eyebrow="Who it's for" title={<>Built for people who <em className="text-[#3E5A3A]">ship files</em></>} sub="If you convert, compress or tidy up files every week, Dotboard keeps it fast and on your own device." />
      <div className="mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {who.map((w) => (
          <article key={w.title} className="lp-reveal lp-card rounded-3xl p-6">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#3E5A3A]/10 text-[#3E5A3A]">{w.icon}</span>
            <h3 className="font-serif-display mt-6 text-3xl leading-none">{w.title}</h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#151915]/65">{w.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const FAQS = [
  {
    q: "Are my files uploaded?",
    a: "No. Every file tool runs inside your browser tab, so your images, PDFs and documents stay on your device. The only tool that goes online is Capture, which fetches the public web page for a link you paste.",
  },
  {
    q: "Is it free?",
    a: "Yes. The core tools are free to use and you don't need an account.",
  },
  {
    q: "What formats does it handle?",
    a: "Images in JPG, PNG, WebP and AVIF. Documents as PDF, EPUB, DOCX, Markdown, HTML and TXT. PDFs in Bengali, Hindi, Tamil, Thai and Latin scripts are supported.",
  },
  {
    q: "Does the AI run on my device?",
    a: "Yes. The Real-ESRGAN upscaler runs in your browser using your own hardware, so your images aren't sent anywhere. Big 4× upscales are quicker on a laptop or desktop.",
  },
  {
    q: "Does it work on mobile?",
    a: "Yes, Dotboard opens in a modern mobile browser. Heavy jobs like large upscales or big batches run faster on a computer.",
  },
];

function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 px-5 pb-24 sm:px-8 sm:pb-32">
      <SectionHead eyebrow="FAQ" title="Questions, answered" />
      <div className="mx-auto mt-12 max-w-3xl space-y-3">
        {FAQS.map((f, i) => (
          <details key={f.q} open={i === 0} className="lp-reveal lp-card group rounded-2xl px-5 py-1 sm:px-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold sm:text-base">
              {f.q}
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F7F6F1] transition group-open:rotate-45">
                <Plus size={16} />
              </span>
            </summary>
            <p className="pb-5 text-[14px] leading-relaxed text-[#151915]/65 sm:text-[15px]">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const CHIPS = [
  { t: "PNG", c: "inline-flex left-[6%] top-[14%]", f: "lp-float" },
  { t: "WEBP", c: "left-[16%] top-[44%] hidden sm:inline-flex", f: "lp-float-b" },
  { t: "AVIF", c: "left-[4%] top-[66%] hidden md:inline-flex", f: "lp-float-c" },
  { t: "PDF", c: "inline-flex right-[7%] top-[12%]", f: "lp-float-b" },
  { t: "EPUB", c: "right-[15%] top-[42%] hidden sm:inline-flex", f: "lp-float" },
  { t: "DOCX", c: "right-[5%] top-[64%] hidden md:inline-flex", f: "lp-float-c" },
  { t: "JPG", c: "left-[30%] top-[6%] hidden lg:inline-flex", f: "lp-float-c" },
  { t: "MD", c: "right-[30%] top-[8%] hidden lg:inline-flex", f: "lp-float" },
];

function FinalCtaAndFooter() {
  return (
    <SiteFooterScene>
      <section aria-labelledby="cta-title" className="relative px-5 pt-24 pb-40 text-center sm:px-8 sm:pt-32 sm:pb-52">
        {CHIPS.map((c) => (
          <span key={c.t} aria-hidden className={`lp-glass absolute rounded-xl px-3 py-1.5 text-xs font-semibold tracking-wide ${c.c} ${c.f}`}>
            {c.t}
          </span>
        ))}
        <div className="lp-reveal relative mx-auto max-w-3xl">
          <Eyebrow>Free to start · No account</Eyebrow>
          <h2 id="cta-title" className="font-serif-display mt-6 text-[3rem] leading-[0.98] tracking-tight sm:text-7xl lg:text-[5.5rem]">
            Your files. Your device. <em className="text-[#3E5A3A]">Your board.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[15px] text-[#151915]/75 sm:text-base">Open the canvas and drop in your first file. Nothing to install.</p>
          <div className="mt-8 flex justify-center">
            <PrimaryButton className="!py-2.5 !pl-6 text-[15px]">Open Dotboard</PrimaryButton>
          </div>
        </div>
      </section>
    </SiteFooterScene>
  );
}
