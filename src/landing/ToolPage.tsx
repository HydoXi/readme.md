// Template for SEO tool pages (e.g. /compress-pdf-100kb). All copy comes from a ToolPageConfig and
// is server-rendered, so crawlers get the full text without running JS. The panel hands the file
// to /app through the landing handoff (IndexedDB, never uploaded) with the tool preset.
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, FileText, Image as ImageIcon, Lock, Plus, Upload, X } from "lucide-react";
import { useEffect, useState } from "react";
import { saveHandoff } from "~/editor/handoff";
import { SITE_URL, TOOL_PAGES, sizeLabel, type ToolPageConfig } from "./tool-pages";
import { SiteFooterScene } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { IncreasePanel } from "./IncreasePanel";
import { YoutubeThumbPanel } from "./YoutubeThumbPanel";
import { Eyebrow, HeroImage, LANDING_HEAD_LINKS, fmtBytes, useReveal } from "./ui";

/** Route `head` for a tool page: title, description, canonical, Open Graph and FAQPage JSON-LD. */
export function toolPageHead(cfg: ToolPageConfig) {
  const url = SITE_URL + cfg.path;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: cfg.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return {
    meta: [
      { title: cfg.title },
      { name: "description", content: cfg.description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Dotboard" },
      { property: "og:title", content: cfg.title },
      { property: "og:description", content: cfg.description },
      { property: "og:url", content: url },
      { property: "og:image", content: `${SITE_URL}/landing/hero-hills.png` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: cfg.title },
      { name: "twitter:description", content: cfg.description },
    ],
    links: [...LANDING_HEAD_LINKS, { rel: "canonical", href: url }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(faqLd) }],
  };
}

export function ToolPage({ cfg }: { cfg: ToolPageConfig }) {
  useReveal();
  const panel = cfg.panel;
  const defKB = panel.kind === "pdf-compress-target" || panel.kind === "image-target" ? panel.targetKB : 0;
  const [kb, setKb] = useState(defKB);
  // ?kb=200 links (Other sizes) preset the panel without JS-only URLs.
  useEffect(() => {
    const v = Number(new URLSearchParams(window.location.search).get("kb"));
    if (panel.kind === "pdf-compress-target" && panel.options.includes(v)) setKb(v);
    else if (panel.kind === "image-target" && v >= 1 && v <= 100000 && (panel.custom || panel.options.includes(v))) setKb(Math.round(v));
  }, [panel]);
  const related = (cfg.related ?? []).map((p) => TOOL_PAGES.find((t) => t.path === p)).filter((t): t is ToolPageConfig => !!t);
  // Name the group only when every related link belongs to it; mixed lists get a plain heading.
  const isImg = (t: ToolPageConfig) => t.category === "image" || t.category === "image-kb";
  const relatedHeading = related.length && related.every(isImg) ? "Related image tools" : related.length && related.every((t) => !isImg(t) && /pdf/i.test(t.path)) ? "Related PDF tools" : "Related tools";
  const pick = (v: number) => {
    setKb(v);
    window.history.replaceState(null, "", v === defKB ? cfg.path : `${cfg.path}?kb=${v}`);
    document.getElementById("tool")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <div className="lp font-inter min-h-screen overflow-x-clip bg-[#F7F6F1] text-[#151915] antialiased">
      <SiteHeader />
      <main>
        <section id="top" className="relative isolate overflow-hidden pt-24 pb-14 sm:pt-32 sm:pb-20">
          <div className="absolute inset-0 -z-10">
            <HeroImage />
            <div className="absolute inset-0 bg-[#F7F6F1]/25" />
            <div className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-[#F7F6F1]/85 via-[#F7F6F1]/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[#F7F6F1]" />
          </div>
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
              <Eyebrow className="!px-3 text-[11px] sm:text-xs">{cfg.eyebrow}</Eyebrow>
              <h1 className="font-serif-display mt-5 text-[2.75rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl lg:text-[4.75rem]">{cfg.h1}</h1>
              <p className="mt-4 max-w-[46rem] text-[15px] leading-relaxed text-[#151915]/75 sm:mt-5 sm:text-lg">{cfg.intro}</p>
            </div>
            <div id="tool" className="relative mx-auto mt-7 max-w-[760px] scroll-mt-24 sm:mt-9">
              {panel.kind === "pdf-compress-target" ? (
                <PdfTargetPanel options={panel.qualityMode ? [0, ...panel.options] : panel.options} kb={kb} setKb={setKb} />
              ) : panel.kind === "image-target" ? (
                <ImageTargetPanel panel={panel} kb={kb} setKb={setKb} />
              ) : panel.kind === "image-increase" ? (
                <IncreasePanel panel={panel} />
              ) : panel.kind === "youtube-thumb" ? (
                <YoutubeThumbPanel />
              ) : (
                <HandoffPanel panel={panel} />
              )}
              <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[13px] text-[#151915]/65">
                <Lock size={13} strokeWidth={2.2} /> {panel.kind === "youtube-thumb" ? "Runs in your browser. Nothing goes through our servers." : "Processed on your device. 0 bytes uploaded."}
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto flex max-w-3xl flex-col gap-14 px-5 pb-20 sm:gap-20 sm:px-8 sm:pb-28">
          {cfg.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24">
              <h2 id={`${s.id}-h`} className="font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl">
                {s.title}
              </h2>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base">
                  {p}
                </p>
              ))}
              {s.steps && (
                <ol className="mt-6 space-y-3">
                  {s.steps.map((t, i) => (
                    <li key={t} className="lp-glass flex gap-4 rounded-2xl p-4 sm:p-5">
                      <span className="font-serif-display text-4xl leading-none text-[#3E5A3A]">{i + 1}</span>
                      <span className="pt-1 text-[15px] leading-relaxed text-[#151915]/80">{t}</span>
                    </li>
                  ))}
                </ol>
              )}
              {s.bullets && (
                <ul className="mt-5 space-y-3">
                  {s.bullets.map((t) => (
                    <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E9B949]" />
                      {t}
                    </li>
                  ))}
                </ul>
              )}
              {s.sources && (
                <p className="mt-5 text-[13px] leading-relaxed text-[#151915]/60">
                  Source{s.sources.length > 1 ? "s" : ""}:{" "}
                  {s.sources.map((src, i) => (
                    <span key={src.href}>
                      {i > 0 && "; "}
                      <a href={src.href} target="_blank" rel="noopener noreferrer" className="text-[#3E5A3A] underline underline-offset-4">
                        {src.label}
                      </a>
                    </span>
                  ))}
                </p>
              )}
            </section>
          ))}

          {cfg.hub && <HubLinks cfg={cfg} />}

          {cfg.variants && (
            <section id="sizes" aria-labelledby="sizes-h" className="scroll-mt-24">
              <h2 id="sizes-h" className="font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl">
                {cfg.variants.title}
              </h2>
              {cfg.variants.intro && <p className="mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base">{cfg.variants.intro}</p>}
              <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                {cfg.variants.items.map((v) => (
                  <li key={v.targetKB}>
                    <a
                      href={v.path ?? `${cfg.path}?kb=${v.targetKB}`}
                      onClick={(e) => {
                        if (v.path) return;
                        e.preventDefault();
                        pick(v.targetKB);
                      }}
                      className="lp-card group flex h-full flex-col rounded-2xl p-5 transition hover:-translate-y-0.5"
                    >
                      <span className="text-[15px] font-semibold">{v.label}</span>
                      <span className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#151915]/65">{v.note}</span>
                      <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#3E5A3A]">
                        {v.path ? `Open ${sizeLabel(v.targetKB)} page` : `Set to ${sizeLabel(v.targetKB)}`} <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {related.length > 0 && (
            <section id="related" aria-labelledby="related-h" className="scroll-mt-24">
              <h2 id="related-h" className="font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl">
                {relatedHeading}
              </h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {related.map((r) => (
                  <li key={r.path}>
                    <a href={r.path} className="lp-card group flex h-full flex-col rounded-2xl p-5 transition hover:-translate-y-0.5">
                      <span className="text-[15px] font-semibold">{r.name}</span>
                      <span className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#151915]/65">{r.description.split(". ")[0]}.</span>
                      <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#3E5A3A]">
                        Open {r.name} <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="faq" aria-labelledby="faq-h" className="scroll-mt-24">
            <h2 id="faq-h" className="font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl">
              FAQ
            </h2>
            <div className="mt-6 space-y-3">
              {cfg.faqs.map((f, i) => (
                <details key={f.q} open={i === 0} className="lp-card group rounded-2xl px-5 py-1 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold sm:text-base">
                    <h3>{f.q}</h3>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F7F6F1] transition group-open:rotate-45">
                      <Plus size={16} />
                    </span>
                  </summary>
                  <p className="pb-5 text-[14px] leading-relaxed text-[#151915]/65 sm:text-[15px]">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooterScene />
    </div>
  );
}

/** Hub page links, grouped. Pages of the same category not listed in a group are added under "More". */
function HubLinks({ cfg }: { cfg: ToolPageConfig }) {
  const hub = cfg.hub!;
  const listed = new Set(hub.groups.flatMap((g) => g.items.map((i) => i.path)));
  const extra = TOOL_PAGES.filter((t) => t.category === cfg.category && t.path !== cfg.path && !listed.has(t.path));
  const groups = extra.length ? [...hub.groups, { title: "More", items: extra.map((t) => ({ path: t.path, line: t.blurb })) }] : hub.groups;
  return (
    <section id="all" aria-labelledby="all-h" className="scroll-mt-24">
      <h2 id="all-h" className="font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl">
        {hub.title}
      </h2>
      {hub.intro && <p className="mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base">{hub.intro}</p>}
      {groups.map((g) => (
        <div key={g.title} className="mt-8">
          <h3 className="text-[13px] font-semibold tracking-wide text-[#3E5A3A] uppercase">{g.title}</h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {g.items.map((i) => {
              const t = TOOL_PAGES.find((p) => p.path === i.path);
              if (!t) return null;
              return (
                <li key={i.path}>
                  <a href={i.path} className="lp-card group flex h-full items-start justify-between gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5">
                    <span>
                      <span className="block text-[15px] font-semibold">{t.name}</span>
                      <span className="mt-1 block text-[13px] leading-relaxed text-[#151915]/65">{i.line}</span>
                    </span>
                    <ArrowRight size={15} className="mt-1 shrink-0 text-[#3E5A3A] transition group-hover:translate-x-0.5" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function PdfTargetPanel({ options, kb, setKb }: { options: number[]; kb: number; setKb: (v: number) => void }) {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const target = kb * 1000;

  const take = (f: File | undefined) => {
    if (!f) return;
    if (!(f.type === "application/pdf" || /\.pdf$/i.test(f.name))) {
      setErr("Choose a PDF file.");
      return;
    }
    setErr(null);
    setFile(f);
  };
  const open = async () => {
    if (!file) {
      document.getElementById("pdf-input")?.click();
      return;
    }
    setBusy(true);
    try {
      // kb 0 = "Best quality": plain compression without a size target.
      await saveHandoff(kb ? { file, tool: "compress", targetKB: kb } : { file, tool: "compress", quality: 0.7 });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the PDF there instead.");
    }
  };

  return (
    <div className="lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5">
      <div className="rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3">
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
            id="pdf-input"
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={(e) => {
              take(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {file ? (
            <div className="flex w-full max-w-md items-center gap-3 text-left">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white">
                <FileText size={24} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{file.name}</p>
                <p className="text-[13px] text-[#151915]/60">
                  PDF · {fmtBytes(file.size)}
                  {kb > 0 && file.size <= target && ` · already under ${sizeLabel(kb)}`}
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
                Drop your PDF here, or <span className="text-[#3E5A3A] underline underline-offset-4">choose a file</span>
              </p>
              <p className="mt-1 text-xs text-[#151915]/55">It stays on your device</p>
            </>
          )}
        </label>

        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">Compress PDF</span>
            <ArrowRight size={14} className="text-[#151915]/40" />
            <span className={`inline-flex bg-[#151915]/[0.06] p-0.5 ${options.length > 5 ? "flex-wrap rounded-2xl" : "rounded-full"}`} role="radiogroup" aria-label="Target size">
              {options.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={kb === v}
                  onClick={() => setKb(v)}
                  className={`rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap transition ${kb === v ? "bg-white shadow-sm" : "text-[#151915]/60"}`}
                >
                  {v ? sizeLabel(v) : "Best quality"}
                </button>
              ))}
            </span>
          </div>
          <button
            type="button"
            onClick={open}
            disabled={busy}
            className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70"
          >
            {busy ? "Opening…" : "Compress in Dotboard"}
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

type ImageTargetCfg = Extract<ToolPageConfig["panel"], { kind: "image-target" }>;
/** Exact-size presets offered on image KB pages (same values as the editor's presets). */
const SIZE_PRESETS = [
  { id: "", label: "Keep shape" },
  { id: "sign", label: "Signature 140×60 px", exact: { w: 140, h: 60, unit: "px" as const, dpi: 300, preset: "sign" as const } },
  { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm" as const, dpi: 300, preset: "passport" as const } },
];

/** Image → exact KB panel: hands the photo to /app with the converter in target size mode. */
function ImageTargetPanel({ panel, kb, setKb }: { panel: ImageTargetCfg; kb: number; setKb: (v: number) => void }) {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const presets: { id: string; label: string; exact?: { w: number; h: number; unit: "px" | "cm" | "in"; dpi: number; preset?: "sign" | "passport" }; kb?: number }[] =
    panel.presets ?? SIZE_PRESETS;
  const [size, setSize] = useState<string>(panel.defaultSize ?? "");
  // Width × height in cm or inches at a chosen DPI (pages with `dims`).
  const [dims, setDims] = useState(() => {
    const d = panel.dims;
    const p = presets.find((x) => x.id === panel.defaultSize)?.exact;
    return { w: String(p?.w ?? d?.w ?? ""), h: String(p?.h ?? d?.h ?? ""), unit: (p && p.unit !== "px" ? p.unit : d?.unit) ?? "cm", dpi: d?.dpi ?? 300 };
  });
  const dimPx = (v: string) => {
    const n = parseFloat(v);
    return n > 0 ? Math.round((n / (dims.unit === "in" ? 1 : 2.54)) * dims.dpi) : 0;
  };
  const pickSize = (p: (typeof presets)[number]) => {
    setSize(p.id);
    if (panel.dims && p.exact && p.exact.unit !== "px") setDims((d) => ({ ...d, w: String(p.exact!.w), h: String(p.exact!.h), unit: p.exact!.unit as "cm" | "in" }));
    if (p.kb) {
      setCustom("");
      setKb(p.kb);
    }
  };
  const [custom, setCustom] = useState("");
  useEffect(() => {
    if (!panel.options.includes(kb)) setCustom(String(kb));
  }, [kb, panel.options]);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const take = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErr("Choose a photo or image file (JPG, PNG, WebP).");
      return;
    }
    setErr(null);
    setFile(f);
  };
  const open = async () => {
    if (!file) {
      document.getElementById("img-kb-input")?.click();
      return;
    }
    if (!(kb >= 1)) {
      setErr("Enter a target size in KB.");
      return;
    }
    let exact: { w: number; h: number; unit: "px" | "cm"; dpi: number; preset?: "sign" | "passport" } | undefined;
    if (panel.dims) {
      const pw = dimPx(dims.w), ph = dimPx(dims.h);
      if (!pw || !ph) {
        setErr(`Enter a width and height in ${dims.unit === "in" ? "inches" : "cm"}.`);
        return;
      }
      if (pw > 10000 || ph > 10000) {
        setErr("That's over 10,000 pixels on a side. Choose a lower DPI or a smaller size.");
        return;
      }
      // The editor works in cm; 1 in = 2.54 cm gives the same pixels.
      const f = dims.unit === "in" ? 2.54 : 1;
      exact = { w: parseFloat(dims.w) * f, h: parseFloat(dims.h) * f, unit: "cm", dpi: dims.dpi };
    } else {
      const e = presets.find((p) => p.id === size)?.exact;
      if (e) exact = e.unit === "in" ? { ...e, w: e.w * 2.54, h: e.h * 2.54, unit: "cm" } : (e as typeof exact);
    }
    setBusy(true);
    try {
      await saveHandoff({ file, tool: "compress", fmt: "jpeg", quality: 0.92, targetKB: kb, ...(exact ? { exact } : {}) });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the photo there instead.");
    }
  };
  const chip = (on: boolean) => `rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap transition ${on ? "bg-white shadow-sm" : "text-[#151915]/60"}`;

  return (
    <div className="lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5">
      <div className="rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3">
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
            id="img-kb-input"
            type="file"
            accept="image/*"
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
                  <ImageIcon size={24} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{file.name}</p>
                <p className="text-[13px] text-[#151915]/60">
                  {fmtBytes(file.size)}
                  {kb >= 1 && file.size <= kb * 1000 && ` · already under ${sizeLabel(kb)}`}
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
                Drop your photo here, or <span className="text-[#3E5A3A] underline underline-offset-4">choose a file</span>
              </p>
              <p className="mt-1 text-xs text-[#151915]/55">It stays on your device</p>
            </>
          )}
        </label>

        {panel.dims && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="font-medium text-[#151915]/75">Print size</span>
            <label className="inline-flex items-center gap-1">
              <span className="sr-only">Width</span>
              <input
                type="number"
                min={0.1}
                step={0.1}
                inputMode="decimal"
                placeholder="Width"
                value={dims.w}
                onChange={(e) => {
                  setSize("custom");
                  setDims({ ...dims, w: e.target.value });
                }}
                className="w-[72px] rounded-full border border-[#151915]/15 bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60"
              />
            </label>
            <span aria-hidden>×</span>
            <label className="inline-flex items-center gap-1">
              <span className="sr-only">Height</span>
              <input
                type="number"
                min={0.1}
                step={0.1}
                inputMode="decimal"
                placeholder="Height"
                value={dims.h}
                onChange={(e) => {
                  setSize("custom");
                  setDims({ ...dims, h: e.target.value });
                }}
                className="w-[72px] rounded-full border border-[#151915]/15 bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60"
              />
            </label>
            <span className="inline-flex rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Unit">
              {(["cm", "in"] as const).map((u) => (
                <button key={u} type="button" role="radio" aria-checked={dims.unit === u} onClick={() => setDims({ ...dims, unit: u })} className={chip(dims.unit === u)}>
                  {u === "cm" ? "cm" : "inch"}
                </button>
              ))}
            </span>
            <span className="font-medium text-[#151915]/75">at</span>
            <span className="inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="DPI">
              {panel.dims.dpis.map((v) => (
                <button key={v} type="button" role="radio" aria-checked={dims.dpi === v} onClick={() => setDims({ ...dims, dpi: v })} className={chip(dims.dpi === v)}>
                  {v} DPI
                </button>
              ))}
            </span>
            {dimPx(dims.w) > 0 && dimPx(dims.h) > 0 && (
              <span className="text-[#151915]/60">
                = {dimPx(dims.w)} × {dimPx(dims.h)} px
              </span>
            )}
          </div>
        )}
        {panel.sizes && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="font-medium text-[#151915]/75">{panel.dims ? "Presets" : "Size"}</span>
            <span className="inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Output size">
              {presets.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={size === p.id} onClick={() => pickSize(p)} className={chip(size === p.id)}>
                  {p.label}
                </button>
              ))}
            </span>
          </div>
        )}
        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">Resize to</span>
            <span className="inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Target size">
              {panel.options.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={kb === v && !custom}
                  onClick={() => {
                    setCustom("");
                    setKb(v);
                  }}
                  className={chip(kb === v && !custom)}
                >
                  {sizeLabel(v)}
                </button>
              ))}
            </span>
            {panel.custom && (
              <label className="inline-flex items-center gap-1.5">
                <span className="sr-only">Custom size in KB</span>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  inputMode="numeric"
                  placeholder="Custom"
                  value={custom}
                  onChange={(e) => {
                    setCustom(e.target.value);
                    const v = Math.round(+e.target.value);
                    if (v >= 1 && v <= 100000) setKb(v);
                    else if (!e.target.value) setKb(panel.targetKB);
                  }}
                  className={`w-[84px] rounded-full border bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60 ${custom ? "border-[#3E5A3A]/60" : "border-[#151915]/15"}`}
                />
                KB
              </label>
            )}
          </div>
          <button
            type="button"
            onClick={open}
            disabled={busy}
            className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70"
          >
            {busy ? "Opening…" : (panel.button ?? "Resize in Dotboard")}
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

type HandoffCfg = Extract<ToolPageConfig["panel"], { kind: "handoff" }>;
const ACCEPT = {
  pdf: { attr: ".pdf,application/pdf", ok: (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name), noun: "PDF", label: "PDF" },
  docx: {
    attr: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ok: (f: File) => /\.docx$/i.test(f.name),
    noun: "Word document (.docx)",
    label: "DOCX",
  },
  txt: { attr: ".txt,text/plain", ok: (f: File) => f.type === "text/plain" || /\.txt$/i.test(f.name), noun: "text file (.txt)", label: "TXT" },
  image: { attr: "image/*", ok: (f: File) => f.type.startsWith("image/"), noun: "image", label: "Image" },
  "pdf-image": {
    attr: ".pdf,application/pdf,image/*",
    ok: (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name) || f.type.startsWith("image/"),
    noun: "scanned PDF or image",
    label: "PDF or image",
  },
  "pdf-docx-txt": {
    attr: ".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.txt,text/plain",
    ok: (f: File) => f.type === "application/pdf" || /\.(pdf|docx|txt)$/i.test(f.name) || f.type === "text/plain",
    noun: "PDF, Word or text file",
    label: "PDF, DOCX or TXT",
  },
  png: { attr: ".png,image/png", ok: (f: File) => f.type === "image/png" || /\.png$/i.test(f.name), noun: "PNG image", label: "PNG" },
  jpg: { attr: ".jpg,.jpeg,image/jpeg", ok: (f: File) => f.type === "image/jpeg" || /\.jpe?g$/i.test(f.name), noun: "JPG image", label: "JPG" },
};
/** OCR languages offered on /ocr-pdf (tesseract codes). */
const OCR_LANGS = [
  { code: "eng", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "ben", label: "Bengali" },
  { code: "tam", label: "Tamil" },
  { code: "tha", label: "Thai" },
];

/** Panel for tool pages that hand file(s) to /app, where the matching tool runs on arrival. */
function HandoffPanel({ panel }: { panel: HandoffCfg }) {
  const navigate = useNavigate();
  const a = ACCEPT[panel.accept];
  const min = panel.minFiles ?? 1;
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [langs, setLangs] = useState<string[]>(["eng"]);
  const [scale, setScale] = useState<2 | 4>(2);
  const [typed, setTyped] = useState("");
  const inputId = `${panel.tool}-input`;

  const take = (list: FileList | null | undefined) => {
    const all = [...(list ?? [])];
    if (!all.length) return;
    const good = all.filter(a.ok);
    if (!good.length) {
      setErr(`Choose ${panel.multiple ? `${a.noun} files` : `a ${a.noun}`}.`);
      return;
    }
    setErr(good.length < all.length ? `Skipped ${all.length - good.length} file(s) that aren't ${a.label} files.` : null);
    setFiles((cur) => (panel.multiple ? [...cur, ...good] : [good[0]]));
  };
  const open = async () => {
    // Typed or pasted text travels as a .txt file when no file was chosen.
    const useTyped = panel.typeText && !files.length && typed.trim();
    if (useTyped) {
      setBusy(true);
      try {
        const f = new File([typed], "my-text.txt", { type: "text/plain" });
        await saveHandoff({ file: f, files: [f], tool: panel.tool });
        navigate({ to: "/app" });
      } catch {
        setBusy(false);
        setErr("This browser blocked local storage. Open Dotboard and paste the text there instead.");
      }
      return;
    }
    if (files.length < min) {
      if (files.length) setErr(`Add at least ${min} files.`);
      document.getElementById(inputId)?.click();
      return;
    }
    setBusy(true);
    try {
      const fmt = panel.fmt === "keep-jpeg" ? (files[0].type === "image/jpeg" ? "jpeg" : "webp") : panel.fmt;
      await saveHandoff({
        file: files[0],
        files,
        tool: panel.tool,
        ...(panel.langs ? { langs } : {}),
        ...(fmt ? { fmt } : {}),
        ...(panel.quality != null ? { quality: panel.quality } : {}),
        ...(panel.scales ? { scale } : {}),
      });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the files there instead.");
    }
  };
  const Icon = panel.accept === "image" || panel.accept === "png" || panel.accept === "jpg" ? ImageIcon : FileText;
  const total = files.reduce((n, f) => n + f.size, 0);

  return (
    <div className="lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5">
      <div className="rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            take(e.dataTransfer.files);
          }}
          className={`flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${
            over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"
          }`}
        >
          <input
            id={inputId}
            type="file"
            accept={a.attr}
            multiple={panel.multiple}
            className="sr-only"
            onChange={(e) => {
              take(e.target.files);
              e.target.value = "";
            }}
          />
          {files.length ? (
            <div className="flex w-full max-w-md flex-col gap-2 text-left">
              {files.slice(0, 4).map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#3E5A3A] text-white">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{f.name}</p>
                    <p className="text-[12px] text-[#151915]/60">
                      {a.label} · {fmtBytes(f.size)}
                    </p>
                  </div>
                  {panel.multiple && (
                    <button
                      type="button"
                      aria-label={`Remove ${f.name}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setFiles((cur) => cur.filter((_, j) => j !== i));
                      }}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#151915]/10 bg-white"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              ))}
              {files.length > 4 && <p className="text-[12px] text-[#151915]/60">+ {files.length - 4} more</p>}
              <p className="mt-1 text-[12px] text-[#151915]/60">
                {files.length > 1 ? `${files.length} files · ${fmtBytes(total)} · ` : ""}
                <span className="underline underline-offset-4">{panel.multiple ? "Add more" : "Change"}</span>
              </p>
            </div>
          ) : (
            <>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5">
                <Upload size={19} />
              </span>
              <p className="mt-3 text-[15px] font-medium">
                Drop {panel.multiple ? `your ${a.noun === "PDF" ? "PDFs" : "images"}` : `your ${a.noun}`} here, or{" "}
                <span className="text-[#3E5A3A] underline underline-offset-4">choose {panel.multiple ? "files" : "a file"}</span>
              </p>
              <p className="mt-1 text-xs text-[#151915]/55">{panel.multiple ? "They stay on your device" : "It stays on your device"}</p>
            </>
          )}
        </label>

        {panel.typeText && !files.length && (
          <div className="mt-2.5 px-1">
            <label htmlFor={`${inputId}-text`} className="text-[13px] font-medium text-[#151915]/75">
              Or type or paste your text
            </label>
            <textarea
              id={`${inputId}-text`}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              rows={3}
              placeholder="Write anything here: notes, a letter, a poem…"
              className="mt-1.5 w-full resize-y rounded-xl border border-[#151915]/15 bg-white px-3 py-2 text-[14px] outline-none focus:border-[#3E5A3A]/60"
            />
          </div>
        )}
        {panel.langs && (
          <div className="mt-2.5 px-1">
            <p className="text-[13px] font-medium text-[#151915]/75">Languages in the document</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="OCR languages">
              {OCR_LANGS.map((l) => {
                const on = langs.includes(l.code);
                return (
                  <button
                    key={l.code}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setLangs((cur) => (on ? (cur.length > 1 ? cur.filter((c) => c !== l.code) : cur) : [...cur, l.code].slice(-3)))}
                    className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition ${on ? "bg-[#151915] text-white" : "border border-[#151915]/15 bg-white text-[#151915]/80 hover:border-[#3E5A3A]/50"}`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70">
            <span className="rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold">{panel.chip}</span>
            {min > 1 && <span>{min}+ files</span>}
            {panel.scales && (
              <span className="inline-flex rounded-full bg-[#151915]/[0.06] p-0.5" role="radiogroup" aria-label="Upscale factor">
                {([2, 4] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={scale === v}
                    onClick={() => setScale(v)}
                    className={`rounded-full px-3 py-1 text-[13px] font-semibold transition ${scale === v ? "bg-white shadow-sm" : "text-[#151915]/60"}`}
                  >
                    {v}×
                  </button>
                ))}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={open}
            disabled={busy}
            className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70"
          >
            {busy ? "Opening…" : panel.button}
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
