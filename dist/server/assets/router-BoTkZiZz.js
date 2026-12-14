import { jsx, jsxs, Fragment } from "react/jsx-runtime";
import { createRootRoute, Outlet, HeadContent, Scripts, Link, useNavigate, createFileRoute, lazyRouteComponent, createRouter } from "@tanstack/react-router";
import { ArrowRight, Laptop, Image as Image$1, Upload, Link2, AlertCircle, Loader2, PenLine, Download, Lock, Plus, FileText, X } from "lucide-react";
import { useEffect, useState } from "react";
import { s as sizeLabel, S as SITE_URL, T as TOOL_PAGES, Y as YOUTUBE_THUMBNAIL_DOWNLOADER, W as WORD_TO_PDF, a as TEXT_TO_PDF, b as SPLIT_PDF, c as SIGNATURE_RESIZE, R as ROTATE_PDF, d as RESIZE_PIC_50KB, e as RESIZE_IMAGE_50KB, f as RESIZE_IMAGE_20KB, g as RESIZE_IMAGE_100KB, h as RESIZE_IMAGE_IN_CM, i as REMOVE_PERSON_FROM_PHOTO, j as REMOVE_IMAGE_METADATA, k as REDUCE_PDF_FILE_SIZE, P as PNG_TO_WEBP, l as PIC_RESIZE_IN_KB, m as PHOTO_SIZE_INCREASE_IN_KB, n as PHOTO_SIZE_100KB, o as PHOTO_RESIZER_IN_KB, p as PHOTO_RESIZE_FOR_SSC, q as PHOTO_COMPRESSOR_100KB, r as PDF_TO_ZIP, t as PDF_TO_HANDWRITING, u as PDF_TO_EPUB, v as PDF_TO_AUDIO, w as PDF_SIZE_ANALYZER, x as PDF_FILE_RESIZER, y as PAN_CARD_PHOTO_RESIZER, O as OCR_PDF, M as MERGE_PDF, J as JPG_TO_PNG, z as JPEG_OPTIMIZER, A as JOIN_PDF_FILES, I as INCREASE_IMAGE_SIZE, B as IMAGES_TO_PDF, C as IMAGE_TO_WORD, D as IMAGE_RESIZER_IN_KB, F as FLATTEN_PDF_ONLINE, E as CONVERT_PHOTO_TO_PDF_FREE, G as COMPRESS_PDF_300KB, H as COMPRESS_PDF_200KB, K as COMPRESS_PDF_1MB, L as COMPRESS_PDF_100KB, N as COMPRESS_JPG_50KB, Q as COMPRESS_JPEG_50KB, U as COMPRESS_JPEG_500KB, V as COMPRESS_IMAGE, X as COMBINE_PDF_FILES_FREE, Z as CHANGE_IMAGE_SIZE_KB, _ as AI_IMAGE_UPSCALER, $ as ADD_WATERMARK_TO_PDF, a0 as ADD_PAGE_NUMBERS_TO_PDF, a1 as PHOTO_RESIZE_20KB } from "./tool-pages-DgMsmkar.js";
import { T as TSS_SERVER_FUNCTION, g as getServerFnById, c as createServerFn } from "../server.js";
const appCss = "/assets/app-sI3E9fhH.css";
const Route$U = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Dotboard — a node-based file toolbox that runs in your browser" },
      {
        name: "description",
        content: "Convert, compress, upscale, crop and clean images, convert documents and edit PDFs by wiring tools together on a dot grid. Everything runs in your browser — your files never leave your device."
      },
      { name: "theme-color", content: "#171e19" }
    ],
    // Ad review refuses a site with no favicon, so every site starts with one.
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Anton&display=swap" },
      {
        rel: "stylesheet",
        href: "https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap"
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" }
    ]
  }),
  notFoundComponent: () => /* @__PURE__ */ jsx("div", { children: "Page not found" }),
  component: RootComponent
});
function RootComponent() {
  return /* @__PURE__ */ jsx(RootDocument, { children: /* @__PURE__ */ jsx(Outlet, {}) });
}
function RootDocument({ children }) {
  return /* @__PURE__ */ jsxs("html", { lang: "en", children: [
    /* @__PURE__ */ jsx("head", { children: /* @__PURE__ */ jsx(HeadContent, {}) }),
    /* @__PURE__ */ jsxs("body", { children: [
      children,
      /* @__PURE__ */ jsx(Scripts, {})
    ] })
  ] });
}
const DB = "dotboard-handoff";
const STORE = "pending";
const KEY = "next";
function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function run(mode, fn) {
  return open().then(
    (db) => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    })
  );
}
const saveHandoff = (h) => run("readwrite", (s) => s.put({ ...h, at: Date.now() }, KEY));
async function takeHandoff() {
  const h = await run("readonly", (s) => s.get(KEY));
  if (!h) return null;
  await run("readwrite", (s) => s.delete(KEY));
  return Date.now() - h.at < 10 * 6e4 && h.file ? h : null;
}
const LANDING_HEAD_LINKS = [
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap"
  },
  { rel: "preload", as: "image", href: "/landing/hero-hills.avif", type: "image/avif" }
];
function useReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const els = Array.from(document.querySelectorAll(".lp-reveal"));
    if (!("IntersectionObserver" in window)) return;
    root.classList.add("lp-reveal-on");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      root.classList.remove("lp-reveal-on");
    };
  }, []);
}
function Logo({ className = "" }) {
  return /* @__PURE__ */ jsxs("span", { className: `inline-flex items-center gap-2 ${className}`, children: [
    /* @__PURE__ */ jsxs("span", { className: "grid h-7 w-7 grid-cols-2 place-items-center gap-[3px] rounded-lg bg-[#151915] p-[6px]", "aria-hidden": true, children: [
      /* @__PURE__ */ jsx("span", { className: "h-[5px] w-[5px] rounded-full bg-[#ffe17c]" }),
      /* @__PURE__ */ jsx("span", { className: "h-[5px] w-[5px] rounded-full bg-white/80" }),
      /* @__PURE__ */ jsx("span", { className: "h-[5px] w-[5px] rounded-full bg-white/80" }),
      /* @__PURE__ */ jsx("span", { className: "h-[5px] w-[5px] rounded-full bg-white/80" })
    ] }),
    /* @__PURE__ */ jsx("span", { className: "font-serif-display text-[1.6rem] leading-none tracking-tight", children: "Dotboard" })
  ] });
}
function PrimaryButton({ children, className = "" }) {
  return /* @__PURE__ */ jsxs(
    Link,
    {
      to: "/app",
      className: `group inline-flex items-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-sm font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] ${className}`,
      children: [
        children,
        /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15, strokeWidth: 2.2 }) })
      ]
    }
  );
}
function Eyebrow({ children, className = "" }) {
  return /* @__PURE__ */ jsxs(
    "span",
    {
      className: `inline-flex items-center gap-2 rounded-full border border-[#151915]/10 bg-white/70 px-3.5 py-1 text-xs font-medium text-[#3E5A3A] backdrop-blur ${className}`,
      children: [
        /* @__PURE__ */ jsx("span", { className: "h-1.5 w-1.5 rounded-full bg-[#E9B949]" }),
        children
      ]
    }
  );
}
function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  if (Math.round(n / 1024) < 1e3) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function HeroImage() {
  return /* @__PURE__ */ jsxs("picture", { children: [
    /* @__PURE__ */ jsx("source", { srcSet: "/landing/hero-hills.avif", type: "image/avif" }),
    /* @__PURE__ */ jsx("source", { srcSet: "/landing/hero-hills.webp", type: "image/webp" }),
    /* @__PURE__ */ jsx(
      "img",
      {
        src: "/landing/hero-hills.png",
        alt: "",
        width: 1536,
        height: 1024,
        fetchPriority: "high",
        className: "h-full w-full object-cover object-bottom"
      }
    )
  ] });
}
const TOOL_COUNT = 53;
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#3E5A3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F1]";
const GROUPS = [
  {
    title: "PDF",
    links: [
      { href: "/reduce-pdf-file-size", label: "Compress PDF" },
      { href: "/merge-pdf", label: "Merge PDF" },
      { href: "/split-pdf", label: "Split PDF" },
      { href: "/ocr-pdf", label: "OCR PDF" }
    ]
  },
  {
    title: "Images",
    links: [
      { href: "/compress-image", label: "Compress image" },
      { href: "/png-to-webp", label: "PNG to WebP" },
      { href: "/ai-image-upscaler", label: "AI image upscaler" },
      { href: "/remove-person-from-photo", label: "Remove person from photo" },
      {
        href: "/youtube-thumbnail-downloader",
        label: "YouTube thumbnail downloader"
      }
    ]
  },
  {
    title: "Size limits",
    links: [
      { href: "/image-resizer-in-kb", label: "Image resizer in KB" },
      { href: "/photo-size-100-kb", label: "Photo to 100 KB" },
      { href: "/signature-resize", label: "Signature resize" },
      { href: "/pan-card-photo-resizer", label: "PAN card photo resizer" }
    ]
  }
];
function SiteFooterScene({ children }) {
  return /* @__PURE__ */ jsxs("div", { className: "relative isolate overflow-hidden", children: [
    /* @__PURE__ */ jsxs("div", { "aria-hidden": true, className: "absolute inset-0 -z-10", children: [
      /* @__PURE__ */ jsxs("picture", { children: [
        /* @__PURE__ */ jsx("source", { srcSet: "/landing/footer-valley.avif", type: "image/avif" }),
        /* @__PURE__ */ jsx("source", { srcSet: "/landing/footer-valley.webp", type: "image/webp" }),
        /* @__PURE__ */ jsx(
          "img",
          {
            src: "/landing/footer-valley.png",
            alt: "",
            width: 1536,
            height: 1024,
            fetchPriority: "low",
            decoding: "async",
            className: "h-full w-full object-cover object-[50%_60%]"
          }
        )
      ] }),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#F7F6F1] via-[#F7F6F1]/70 to-transparent" })
    ] }),
    children ?? /* @__PURE__ */ jsx("div", { className: "h-28 sm:h-40" }),
    /* @__PURE__ */ jsx(SiteFooter, {})
  ] });
}
function SiteFooter() {
  return /* @__PURE__ */ jsx("footer", { className: "relative px-3 pb-3 sm:px-6 sm:pb-6", children: /* @__PURE__ */ jsxs("div", { className: "lp-glass mx-auto max-w-7xl rounded-[1.75rem] px-5 py-8 sm:px-10 sm:py-10 lg:px-14", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between lg:gap-16", children: [
      /* @__PURE__ */ jsxs("div", { className: "max-w-[20rem]", children: [
        /* @__PURE__ */ jsx(Logo, {}),
        /* @__PURE__ */ jsx("p", { className: "mt-3 text-sm leading-relaxed text-[#151915]/70", children: "A node-based creative toolbox that runs in your browser. Your files never leave your device." }),
        /* @__PURE__ */ jsxs("div", { className: "mt-5 flex flex-wrap items-center gap-x-5 gap-y-3", children: [
          /* @__PURE__ */ jsx(PrimaryButton, { className: FOCUS, children: "Open Dotboard" }),
          /* @__PURE__ */ jsxs(
            "a",
            {
              href: "/tools",
              className: `inline-flex min-h-11 items-center rounded text-sm font-medium text-[#151915] underline decoration-[#151915]/20 underline-offset-4 transition hover:text-[#3E5A3A] hover:decoration-[#3E5A3A] ${FOCUS}`,
              children: [
                "Browse all ",
                TOOL_COUNT,
                " tools →"
              ]
            }
          ),
          /* @__PURE__ */ jsx(
            "a",
            {
              href: "/#faq",
              className: `inline-flex min-h-11 items-center rounded text-sm text-[#151915]/60 transition hover:text-[#3E5A3A] ${FOCUS}`,
              children: "FAQ"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsx(
        "nav",
        {
          "aria-label": "Footer",
          className: "grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-12 lg:gap-x-16",
          children: GROUPS.map((g) => /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold tracking-wider text-[#151915]/50 uppercase", children: g.title }),
            /* @__PURE__ */ jsx("ul", { className: "mt-2 text-sm", children: g.links.map((l) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "a",
              {
                href: l.href,
                className: `flex min-h-11 items-center rounded py-1 leading-snug text-[#151915]/80 transition hover:text-[#3E5A3A] sm:min-h-0 sm:py-1.5 ${FOCUS}`,
                children: l.label
              }
            ) }, l.href)) })
          ] }, g.title))
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-8 flex flex-col gap-2 border-t border-[#151915]/10 pt-5 text-xs text-[#151915]/60 sm:flex-row sm:justify-between", children: [
      /* @__PURE__ */ jsx("span", { children: "© 2026 Dotboard" }),
      /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
        /* @__PURE__ */ jsx(Laptop, { size: 13 }),
        " Everything runs locally in your browser"
      ] })
    ] })
  ] }) });
}
const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/tools", label: "All tools" },
  { href: "/#how", label: "How it works" },
  { href: "/#who", label: "Who it's for" },
  { href: "/#faq", label: "FAQ" }
];
function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const THRESHOLD = 8;
    let last = Math.max(0, window.scrollY);
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY);
      setScrolled(y > 24);
      if (y <= 64) {
        setHidden(false);
        last = y;
        return;
      }
      const delta = y - last;
      if (Math.abs(delta) < THRESHOLD) return;
      setHidden(delta > 0);
      last = y;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return /* @__PURE__ */ jsx(
    "header",
    {
      onFocusCapture: () => setHidden(false),
      className: `fixed inset-x-0 top-0 z-50 border-b px-3 transition-[transform,background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-out will-change-transform motion-reduce:transition-none sm:px-6 ${hidden ? "-translate-y-full" : "translate-y-0"} ${scrolled ? "border-[#151915]/10 bg-[#F7F6F1]/90 shadow-[0_10px_30px_-22px_rgba(21,25,21,0.4)] backdrop-blur-xl backdrop-saturate-150" : "border-transparent bg-transparent"}`,
      children: /* @__PURE__ */ jsxs(
        "div",
        {
          className: `mx-auto flex max-w-6xl items-center justify-between gap-3 transition-[padding] duration-300 ${scrolled ? "py-2.5" : "py-4 sm:py-5"}`,
          children: [
            /* @__PURE__ */ jsx("a", { href: "/", "aria-label": "Dotboard home", className: "rounded-full", children: /* @__PURE__ */ jsx(Logo, {}) }),
            /* @__PURE__ */ jsx("nav", { "aria-label": "Main", className: "hidden items-center gap-1 lg:flex", children: NAV.map((n) => /* @__PURE__ */ jsx(
              "a",
              {
                href: n.href,
                className: "rounded-full px-4 py-1.5 text-sm font-medium text-[#151915]/80 transition hover:bg-white/50 hover:text-[#151915]",
                children: n.label
              },
              n.href
            )) }),
            /* @__PURE__ */ jsx(PrimaryButton, { className: "shrink-0 whitespace-nowrap !py-1.5 !pl-4 md:!py-2 md:!pl-5", children: "Open Dotboard" })
          ]
        }
      )
    }
  );
}
const RESIZE = [1.5, 2, 3, 4];
const MAX_SIDE = 1e4;
function IncreasePanel({ panel }) {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [px, setPx] = useState(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [mode, setMode] = useState("kb");
  const [min, setMin] = useState(panel.minKB);
  const [custom, setCustom] = useState("");
  const [maxTxt, setMaxTxt] = useState(panel.maxKB ? String(panel.maxKB) : "");
  const [factor, setFactor] = useState(2);
  const [ai, setAi] = useState(2);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setPreview(u);
    setPx(null);
    const img = new Image();
    img.onload = () => setPx({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const max = maxTxt ? Math.round(+maxTxt) : 0;
  const take = (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErr("Choose a photo or image file (JPG, PNG, WebP).");
      return;
    }
    setErr(null);
    setFile(f);
  };
  const open2 = async () => {
    if (!file) {
      document.getElementById("img-up-input")?.click();
      return;
    }
    let h;
    if (mode === "kb") {
      if (!(min >= 1)) return setErr("Enter the smallest size your form accepts, in KB.");
      if (maxTxt && !(max * 1e3 > min * 1024)) return setErr("The maximum must be bigger than the minimum.");
      h = { file, tool: "compress", fmt: "jpeg", quality: 0.9, minKB: min, ...max ? { maxKB: max } : {} };
    } else if (mode === "resize") {
      if (!px) return setErr("Still reading the image. Try again in a moment.");
      const w = Math.round(px.w * factor), hh = Math.round(px.h * factor);
      if (w > MAX_SIDE || hh > MAX_SIDE) return setErr(`That would be ${w} × ${hh} px, over ${MAX_SIDE.toLocaleString("en")} px on a side. Pick a smaller factor.`);
      const fmt = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpeg";
      h = { file, tool: "convert", fmt, quality: 0.92, exact: { w, h: hh, unit: "px", dpi: 300 } };
    } else h = { file, tool: "upscale", scale: ai };
    setBusy(true);
    try {
      await saveHandoff(h);
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the photo there instead.");
    }
  };
  const chip = (on) => `rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap transition ${on ? "bg-white shadow-sm" : "text-[#151915]/60"}`;
  const fieldCls = "rounded-full border bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60";
  const modes = [["kb", "Increase KB"], ["resize", "Resize pixels"], ["ai", "AI upscale"]];
  const label = mode === "kb" ? panel.button ?? "Increase in Dotboard" : mode === "resize" ? "Resize in Dotboard" : "Upscale in Dotboard";
  return /* @__PURE__ */ jsx("div", { className: "lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5", children: /* @__PURE__ */ jsxs("div", { className: "rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3", children: [
    /* @__PURE__ */ jsxs(
      "label",
      {
        onDragOver: (e) => {
          e.preventDefault();
          setOver(true);
        },
        onDragLeave: () => setOver(false),
        onDrop: (e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        },
        className: `flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"}`,
        children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              id: "img-up-input",
              type: "file",
              accept: "image/*",
              className: "sr-only",
              onChange: (e) => {
                take(e.target.files?.[0]);
                e.target.value = "";
              }
            }
          ),
          file ? /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-md items-center gap-3 text-left", children: [
            preview ? /* @__PURE__ */ jsx("img", { src: preview, alt: "", className: "h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#151915]/10" }) : /* @__PURE__ */ jsx("span", { className: "grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(Image$1, { size: 24 }) }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsx("p", { className: "truncate text-[15px] font-semibold", children: file.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-[13px] text-[#151915]/60", children: [
                fmtBytes(file.size),
                px && ` · ${px.w} × ${px.h} px`,
                mode === "kb" && min >= 1 && file.size >= min * 1024 && (!max || file.size <= max * 1e3) && ` · already ${sizeLabel(min)} or more`
              ] })
            ] }),
            /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-full border border-[#151915]/10 bg-white px-3 py-1 text-xs font-medium", children: "Change" })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5", children: /* @__PURE__ */ jsx(Upload, { size: 19 }) }),
            /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px] font-medium", children: [
              "Drop your photo here, or ",
              /* @__PURE__ */ jsx("span", { className: "text-[#3E5A3A] underline underline-offset-4", children: "choose a file" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-[#151915]/55", children: "It stays on your device" })
          ] })
        ]
      }
    ),
    panel.pixels && /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
      /* @__PURE__ */ jsx("span", { className: "font-medium text-[#151915]/75", children: "Make it bigger in" }),
      /* @__PURE__ */ jsx("span", { className: "inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "What to increase", children: modes.map(([m, l]) => /* @__PURE__ */ jsx("button", { type: "button", role: "radio", "aria-checked": mode === m, onClick: () => setMode(m), className: chip(mode === m), children: l }, m)) })
    ] }),
    mode === "kb" && /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
      /* @__PURE__ */ jsx("span", { className: "font-medium text-[#151915]/75", children: "At most" }),
      /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1.5", children: [
        /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Maximum size in KB" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            min: 1,
            max: 1e5,
            inputMode: "numeric",
            placeholder: "No limit",
            value: maxTxt,
            onChange: (e) => setMaxTxt(e.target.value),
            className: `w-[96px] ${fieldCls} ${maxTxt && !(max * 1e3 > min * 1024) ? "border-[#9a3b2a]/60" : "border-[#151915]/15"}`
          }
        ),
        "KB"
      ] }),
      /* @__PURE__ */ jsx("span", { className: "text-[#151915]/55", children: "The form's upper limit, if it has one." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between", children: [
      /* @__PURE__ */ jsx("div", { className: "flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: mode === "kb" ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: "At least" }),
        /* @__PURE__ */ jsx("span", { className: "inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Minimum size", children: panel.options.map((v) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": min === v && !custom,
            onClick: () => {
              setCustom("");
              setMin(v);
            },
            className: chip(min === v && !custom),
            children: sizeLabel(v)
          },
          v
        )) }),
        /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Custom minimum in KB" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              min: 1,
              max: 2e4,
              inputMode: "numeric",
              placeholder: "Custom",
              value: custom,
              onChange: (e) => {
                setCustom(e.target.value);
                const v = Math.round(+e.target.value);
                if (v >= 1 && v <= 2e4) setMin(v);
                else if (!e.target.value) setMin(panel.minKB);
              },
              className: `w-[84px] ${fieldCls} ${custom ? "border-[#3E5A3A]/60" : "border-[#151915]/15"}`
            }
          ),
          "KB"
        ] })
      ] }) : mode === "resize" ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: "Resize" }),
        /* @__PURE__ */ jsx("span", { className: "inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Resize factor", children: RESIZE.map((v) => /* @__PURE__ */ jsxs("button", { type: "button", role: "radio", "aria-checked": factor === v, onClick: () => setFactor(v), className: chip(factor === v), children: [
          v,
          "×"
        ] }, v)) }),
        px && /* @__PURE__ */ jsxs("span", { className: "text-[#151915]/60", children: [
          "= ",
          Math.round(px.w * factor),
          " × ",
          Math.round(px.h * factor),
          " px"
        ] })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: "AI Upscale" }),
        /* @__PURE__ */ jsx("span", { className: "inline-flex rounded-full bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Upscale factor", children: [2, 4].map((v) => /* @__PURE__ */ jsxs("button", { type: "button", role: "radio", "aria-checked": ai === v, onClick: () => setAi(v), className: chip(ai === v), children: [
          v,
          "×"
        ] }, v)) }),
        /* @__PURE__ */ jsx("span", { className: "text-[#151915]/60", children: "Source up to about 1 megapixel" })
      ] }) }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: open2,
          disabled: busy,
          className: "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70",
          children: [
            busy ? "Opening…" : label,
            /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15, strokeWidth: 2.2 }) })
          ]
        }
      )
    ] }),
    err && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-2 px-1 text-[13px] text-[#9a3b2a]", children: err })
  ] }) });
}
const YT_SIZES = [
  { key: "maxresdefault", label: "Max HD", w: 1280, h: 720 },
  { key: "sddefault", label: "SD", w: 640, h: 480 },
  { key: "hqdefault", label: "HQ", w: 480, h: 360 },
  { key: "mqdefault", label: "Medium", w: 320, h: 180 }
];
const ID_RE = /^[A-Za-z0-9_-]{11}$/;
function parseYouTubeId(input, allowBareId = true) {
  const s = input.trim();
  if (!s) return null;
  if (ID_RE.test(s)) return allowBareId ? s : null;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  let id = null;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") id = u.searchParams.get("v");
    else if (["shorts", "embed", "live", "v", "e"].includes(parts[0])) id = parts[1];
    else if (!parts.length) id = u.searchParams.get("v");
  }
  return id && ID_RE.test(id) ? id : null;
}
const ytThumbUrl = (id, s) => `https://i.ytimg.com/vi/${id}/${s.key}.jpg`;
async function fetchYouTubeThumb(id, want) {
  const order = want ? [want, ...YT_SIZES.filter((s) => s.key !== want.key)] : [...YT_SIZES];
  for (const s of order) {
    try {
      const res = await fetch(ytThumbUrl(id, s));
      if (!res.ok) continue;
      const blob = await res.blob();
      const bmp = await createImageBitmap(blob);
      const tiny = bmp.width <= 121;
      bmp.close();
      if (tiny) continue;
      return new File([blob], `youtube-${id}-${s.w}x${s.h}.jpg`, { type: "image/jpeg" });
    } catch {
    }
  }
  throw new Error("no thumbnail");
}
function YoutubeThumbPanel() {
  const [text, setText] = useState("");
  const [id, setId] = useState(null);
  const [err, setErr] = useState(null);
  const submit = (v) => {
    if (!v.trim()) {
      setId(null);
      setErr(null);
      return;
    }
    const got = parseYouTubeId(v);
    setId(got);
    setErr(got ? null : "That doesn't look like a YouTube video link. Paste a link like youtube.com/watch?v=… or youtu.be/…");
  };
  return /* @__PURE__ */ jsxs("div", { className: "lp-glass relative z-10 rounded-[1.75rem] p-3 text-left shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-4", children: [
    /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: (e) => {
          e.preventDefault();
          submit(text);
        },
        className: "flex flex-col gap-2.5 rounded-2xl border-2 border-dashed border-[#151915]/15 bg-[#F7F6F1]/70 p-2.5 transition focus-within:border-[#3E5A3A]/50 hover:border-[#3E5A3A]/40 sm:flex-row sm:items-center sm:p-3",
        children: [
          /* @__PURE__ */ jsxs("label", { className: "flex min-w-0 flex-1 items-center gap-3", children: [
            /* @__PURE__ */ jsx("span", { className: "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5", children: /* @__PURE__ */ jsx(Link2, { size: 18 }) }),
            /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Paste a YouTube link" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                inputMode: "url",
                autoComplete: "off",
                spellCheck: false,
                placeholder: "Paste a YouTube link",
                value: text,
                onChange: (e) => {
                  setText(e.target.value);
                  if (!e.target.value.trim()) submit("");
                },
                onPaste: (e) => {
                  const v = e.clipboardData.getData("text");
                  if (v) {
                    e.preventDefault();
                    setText(v.trim());
                    submit(v);
                  }
                },
                className: "min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none placeholder:text-[#151915]/45"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "submit",
              className: "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A]",
              children: [
                "Get thumbnails",
                /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15 }) })
              ]
            }
          )
        ]
      }
    ),
    err && /* @__PURE__ */ jsxs("p", { role: "alert", className: "mt-2.5 flex items-start gap-1.5 px-1 text-[13px] text-[#9a3b2a]", children: [
      /* @__PURE__ */ jsx(AlertCircle, { size: 14, className: "mt-0.5 shrink-0" }),
      " ",
      err
    ] }),
    id ? /* @__PURE__ */ jsx("ul", { className: "mt-3 grid grid-cols-1 items-stretch gap-3 sm:mt-4 sm:grid-cols-2", "aria-label": "Thumbnail sizes", children: YT_SIZES.map((s) => /* @__PURE__ */ jsx(Tile, { id, size: s }, `${id}-${s.key}`)) }) : !err && /* @__PURE__ */ jsx("p", { className: "mt-2.5 px-1 text-[13px] text-[#151915]/55", children: "Works with watch, youtu.be, Shorts, embed and live links, or a video ID." })
  ] });
}
function Tile({ id, size }) {
  const url = ytThumbUrl(id, size);
  const [state, setState] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.onload = () => live && setState(img.naturalWidth <= 121 ? "missing" : "ok");
    img.onerror = () => live && setState("missing");
    img.src = url;
    return () => {
      live = false;
    };
  }, [url]);
  const download = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = obj;
      a.download = `youtube-${id}-${size.w}x${size.h}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(obj), 1e3);
    } catch {
      setErr("Download failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);
  const openInEditor = async () => {
    setOpening(true);
    setErr(null);
    try {
      const file = await fetchYouTubeThumb(id, size);
      await saveHandoff({ file, tool: "place" });
      navigate({ to: "/app" });
    } catch {
      setErr("Couldn't open it in Dotboard. Check your connection and try again.");
      setOpening(false);
    }
  };
  const missing = state === "missing";
  return /* @__PURE__ */ jsxs("li", { className: `flex h-full flex-col overflow-hidden rounded-2xl border border-[#151915]/10 bg-white/90 text-left ${missing ? "opacity-60" : ""}`, children: [
    /* @__PURE__ */ jsxs("div", { className: "relative aspect-video w-full shrink-0 overflow-hidden bg-[#F7F6F1]", children: [
      state === "ok" && /* @__PURE__ */ jsx("img", { src: url, alt: `${size.label} thumbnail, ${size.w}×${size.h}`, className: "absolute inset-0 block h-full w-full object-cover" }),
      state === "loading" && /* @__PURE__ */ jsx("span", { className: "absolute inset-0 grid place-items-center text-[#151915]/40", children: /* @__PURE__ */ jsx(Loader2, { size: 20, className: "animate-spin" }) }),
      missing && /* @__PURE__ */ jsx("span", { className: "absolute inset-0 grid place-items-center px-4 text-center text-[13px] text-[#151915]/60", children: "Not available for this video" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-auto flex items-center justify-between gap-2 p-3 pl-3.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[14px] font-semibold", children: size.label }),
        /* @__PURE__ */ jsxs("p", { className: "text-[12px] text-[#151915]/60", children: [
          size.w,
          "×",
          size.h,
          " · JPG"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex shrink-0 items-center gap-1.5", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: openInEditor,
            disabled: state !== "ok" || opening,
            "aria-label": `Open ${size.label} ${size.w}×${size.h} in Dotboard`,
            title: "Open in Dotboard",
            className: "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#151915]/15 bg-white px-3 py-1.5 text-[13px] font-medium text-[#151915] transition hover:border-[#3E5A3A]/60 hover:text-[#3E5A3A] disabled:cursor-not-allowed disabled:opacity-40",
            children: [
              opening ? /* @__PURE__ */ jsx(Loader2, { size: 14, className: "animate-spin" }) : /* @__PURE__ */ jsx(PenLine, { size: 14 }),
              "Edit"
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: download,
            disabled: state !== "ok" || busy,
            "aria-label": `Download ${size.label} ${size.w}×${size.h}`,
            className: "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#151915] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[#3E5A3A] disabled:cursor-not-allowed disabled:bg-[#151915]/25",
            children: [
              busy ? /* @__PURE__ */ jsx(Loader2, { size: 14, className: "animate-spin" }) : /* @__PURE__ */ jsx(Download, { size: 14 }),
              "Download"
            ]
          }
        )
      ] })
    ] }),
    err && /* @__PURE__ */ jsx("p", { role: "alert", className: "px-3.5 pb-2.5 text-[12px] text-[#9a3b2a]", children: err })
  ] });
}
function toolPageHead(cfg) {
  const url = SITE_URL + cfg.path;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: cfg.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }))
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
      { name: "twitter:description", content: cfg.description }
    ],
    links: [...LANDING_HEAD_LINKS, { rel: "canonical", href: url }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(faqLd) }]
  };
}
function ToolPage({ cfg }) {
  useReveal();
  const panel = cfg.panel;
  const defKB = panel.kind === "pdf-compress-target" || panel.kind === "image-target" ? panel.targetKB : 0;
  const [kb, setKb] = useState(defKB);
  useEffect(() => {
    const v = Number(new URLSearchParams(window.location.search).get("kb"));
    if (panel.kind === "pdf-compress-target" && panel.options.includes(v)) setKb(v);
    else if (panel.kind === "image-target" && v >= 1 && v <= 1e5 && (panel.custom || panel.options.includes(v))) setKb(Math.round(v));
  }, [panel]);
  const related = (cfg.related ?? []).map((p) => TOOL_PAGES.find((t) => t.path === p)).filter((t) => !!t);
  const isImg = (t) => t.category === "image" || t.category === "image-kb";
  const relatedHeading = related.length && related.every(isImg) ? "Related image tools" : related.length && related.every((t) => !isImg(t) && /pdf/i.test(t.path)) ? "Related PDF tools" : "Related tools";
  const pick = (v) => {
    setKb(v);
    window.history.replaceState(null, "", v === defKB ? cfg.path : `${cfg.path}?kb=${v}`);
    document.getElementById("tool")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return /* @__PURE__ */ jsxs("div", { className: "lp font-inter min-h-screen overflow-x-clip bg-[#F7F6F1] text-[#151915] antialiased", children: [
    /* @__PURE__ */ jsx(SiteHeader, {}),
    /* @__PURE__ */ jsxs("main", { children: [
      /* @__PURE__ */ jsxs("section", { id: "top", className: "relative isolate overflow-hidden pt-24 pb-14 sm:pt-32 sm:pb-20", children: [
        /* @__PURE__ */ jsxs("div", { className: "absolute inset-0 -z-10", children: [
          /* @__PURE__ */ jsx(HeroImage, {}),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-[#F7F6F1]/25" }),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-[#F7F6F1]/85 via-[#F7F6F1]/40 to-transparent" }),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[#F7F6F1]" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mx-auto max-w-6xl px-4 sm:px-8", children: [
          /* @__PURE__ */ jsxs("div", { className: "mx-auto flex max-w-3xl flex-col items-center text-center", children: [
            /* @__PURE__ */ jsx(Eyebrow, { className: "!px-3 text-[11px] sm:text-xs", children: cfg.eyebrow }),
            /* @__PURE__ */ jsx("h1", { className: "font-serif-display mt-5 text-[2.75rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl lg:text-[4.75rem]", children: cfg.h1 }),
            /* @__PURE__ */ jsx("p", { className: "mt-4 max-w-[46rem] text-[15px] leading-relaxed text-[#151915]/75 sm:mt-5 sm:text-lg", children: cfg.intro })
          ] }),
          /* @__PURE__ */ jsxs("div", { id: "tool", className: "relative mx-auto mt-7 max-w-[760px] scroll-mt-24 sm:mt-9", children: [
            panel.kind === "pdf-compress-target" ? /* @__PURE__ */ jsx(PdfTargetPanel, { options: panel.qualityMode ? [0, ...panel.options] : panel.options, kb, setKb }) : panel.kind === "image-target" ? /* @__PURE__ */ jsx(ImageTargetPanel, { panel, kb, setKb }) : panel.kind === "image-increase" ? /* @__PURE__ */ jsx(IncreasePanel, { panel }) : panel.kind === "youtube-thumb" ? /* @__PURE__ */ jsx(YoutubeThumbPanel, {}) : /* @__PURE__ */ jsx(HandoffPanel, { panel }),
            /* @__PURE__ */ jsxs("p", { className: "mt-4 flex items-center justify-center gap-1.5 text-center text-[13px] text-[#151915]/65", children: [
              /* @__PURE__ */ jsx(Lock, { size: 13, strokeWidth: 2.2 }),
              " ",
              panel.kind === "youtube-thumb" ? "Runs in your browser. Nothing goes through our servers." : "Processed on your device. 0 bytes uploaded."
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mx-auto flex max-w-3xl flex-col gap-14 px-5 pb-20 sm:gap-20 sm:px-8 sm:pb-28", children: [
        cfg.sections.map((s) => /* @__PURE__ */ jsxs("section", { id: s.id, "aria-labelledby": `${s.id}-h`, className: "scroll-mt-24", children: [
          /* @__PURE__ */ jsx("h2", { id: `${s.id}-h`, className: "font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl", children: s.title }),
          s.paragraphs?.map((p) => /* @__PURE__ */ jsx("p", { className: "mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base", children: p }, p)),
          s.steps && /* @__PURE__ */ jsx("ol", { className: "mt-6 space-y-3", children: s.steps.map((t, i) => /* @__PURE__ */ jsxs("li", { className: "lp-glass flex gap-4 rounded-2xl p-4 sm:p-5", children: [
            /* @__PURE__ */ jsx("span", { className: "font-serif-display text-4xl leading-none text-[#3E5A3A]", children: i + 1 }),
            /* @__PURE__ */ jsx("span", { className: "pt-1 text-[15px] leading-relaxed text-[#151915]/80", children: t })
          ] }, t)) }),
          s.bullets && /* @__PURE__ */ jsx("ul", { className: "mt-5 space-y-3", children: s.bullets.map((t) => /* @__PURE__ */ jsxs("li", { className: "flex gap-3 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base", children: [
            /* @__PURE__ */ jsx("span", { className: "mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E9B949]" }),
            t
          ] }, t)) }),
          s.sources && /* @__PURE__ */ jsxs("p", { className: "mt-5 text-[13px] leading-relaxed text-[#151915]/60", children: [
            "Source",
            s.sources.length > 1 ? "s" : "",
            ":",
            " ",
            s.sources.map((src, i) => /* @__PURE__ */ jsxs("span", { children: [
              i > 0 && "; ",
              /* @__PURE__ */ jsx("a", { href: src.href, target: "_blank", rel: "noopener noreferrer", className: "text-[#3E5A3A] underline underline-offset-4", children: src.label })
            ] }, src.href))
          ] })
        ] }, s.id)),
        cfg.hub && /* @__PURE__ */ jsx(HubLinks, { cfg }),
        cfg.variants && /* @__PURE__ */ jsxs("section", { id: "sizes", "aria-labelledby": "sizes-h", className: "scroll-mt-24", children: [
          /* @__PURE__ */ jsx("h2", { id: "sizes-h", className: "font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl", children: cfg.variants.title }),
          cfg.variants.intro && /* @__PURE__ */ jsx("p", { className: "mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base", children: cfg.variants.intro }),
          /* @__PURE__ */ jsx("ul", { className: "mt-6 grid gap-3 sm:grid-cols-3", children: cfg.variants.items.map((v) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
            "a",
            {
              href: v.path ?? `${cfg.path}?kb=${v.targetKB}`,
              onClick: (e) => {
                if (v.path) return;
                e.preventDefault();
                pick(v.targetKB);
              },
              className: "lp-card group flex h-full flex-col rounded-2xl p-5 transition hover:-translate-y-0.5",
              children: [
                /* @__PURE__ */ jsx("span", { className: "text-[15px] font-semibold", children: v.label }),
                /* @__PURE__ */ jsx("span", { className: "mt-1.5 flex-1 text-[13px] leading-relaxed text-[#151915]/65", children: v.note }),
                /* @__PURE__ */ jsxs("span", { className: "mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#3E5A3A]", children: [
                  v.path ? `Open ${sizeLabel(v.targetKB)} page` : `Set to ${sizeLabel(v.targetKB)}`,
                  " ",
                  /* @__PURE__ */ jsx(ArrowRight, { size: 13, className: "transition group-hover:translate-x-0.5" })
                ] })
              ]
            }
          ) }, v.targetKB)) })
        ] }),
        related.length > 0 && /* @__PURE__ */ jsxs("section", { id: "related", "aria-labelledby": "related-h", className: "scroll-mt-24", children: [
          /* @__PURE__ */ jsx("h2", { id: "related-h", className: "font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl", children: relatedHeading }),
          /* @__PURE__ */ jsx("ul", { className: "mt-6 grid gap-3 sm:grid-cols-2", children: related.map((r) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", { href: r.path, className: "lp-card group flex h-full flex-col rounded-2xl p-5 transition hover:-translate-y-0.5", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[15px] font-semibold", children: r.name }),
            /* @__PURE__ */ jsxs("span", { className: "mt-1.5 flex-1 text-[13px] leading-relaxed text-[#151915]/65", children: [
              r.description.split(". ")[0],
              "."
            ] }),
            /* @__PURE__ */ jsxs("span", { className: "mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#3E5A3A]", children: [
              "Open ",
              r.name,
              " ",
              /* @__PURE__ */ jsx(ArrowRight, { size: 13, className: "transition group-hover:translate-x-0.5" })
            ] })
          ] }) }, r.path)) })
        ] }),
        /* @__PURE__ */ jsxs("section", { id: "faq", "aria-labelledby": "faq-h", className: "scroll-mt-24", children: [
          /* @__PURE__ */ jsx("h2", { id: "faq-h", className: "font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl", children: "FAQ" }),
          /* @__PURE__ */ jsx("div", { className: "mt-6 space-y-3", children: cfg.faqs.map((f, i) => /* @__PURE__ */ jsxs("details", { open: i === 0, className: "lp-card group rounded-2xl px-5 py-1 sm:px-6", children: [
            /* @__PURE__ */ jsxs("summary", { className: "flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold sm:text-base", children: [
              /* @__PURE__ */ jsx("h3", { children: f.q }),
              /* @__PURE__ */ jsx("span", { className: "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F7F6F1] transition group-open:rotate-45", children: /* @__PURE__ */ jsx(Plus, { size: 16 }) })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "pb-5 text-[14px] leading-relaxed text-[#151915]/65 sm:text-[15px]", children: f.a })
          ] }, f.q)) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx(SiteFooterScene, {})
  ] });
}
function HubLinks({ cfg }) {
  const hub = cfg.hub;
  const listed = new Set(hub.groups.flatMap((g) => g.items.map((i) => i.path)));
  const extra = TOOL_PAGES.filter((t) => t.category === cfg.category && t.path !== cfg.path && !listed.has(t.path));
  const groups = extra.length ? [...hub.groups, { title: "More", items: extra.map((t) => ({ path: t.path, line: t.blurb })) }] : hub.groups;
  return /* @__PURE__ */ jsxs("section", { id: "all", "aria-labelledby": "all-h", className: "scroll-mt-24", children: [
    /* @__PURE__ */ jsx("h2", { id: "all-h", className: "font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl", children: hub.title }),
    hub.intro && /* @__PURE__ */ jsx("p", { className: "mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-base", children: hub.intro }),
    groups.map((g) => /* @__PURE__ */ jsxs("div", { className: "mt-8", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-[13px] font-semibold tracking-wide text-[#3E5A3A] uppercase", children: g.title }),
      /* @__PURE__ */ jsx("ul", { className: "mt-3 grid gap-3 sm:grid-cols-2", children: g.items.map((i) => {
        const t = TOOL_PAGES.find((p) => p.path === i.path);
        if (!t) return null;
        return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", { href: i.path, className: "lp-card group flex h-full items-start justify-between gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5", children: [
          /* @__PURE__ */ jsxs("span", { children: [
            /* @__PURE__ */ jsx("span", { className: "block text-[15px] font-semibold", children: t.name }),
            /* @__PURE__ */ jsx("span", { className: "mt-1 block text-[13px] leading-relaxed text-[#151915]/65", children: i.line })
          ] }),
          /* @__PURE__ */ jsx(ArrowRight, { size: 15, className: "mt-1 shrink-0 text-[#3E5A3A] transition group-hover:translate-x-0.5" })
        ] }) }, i.path);
      }) })
    ] }, g.title))
  ] });
}
function PdfTargetPanel({ options, kb, setKb }) {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const target = kb * 1e3;
  const take = (f) => {
    if (!f) return;
    if (!(f.type === "application/pdf" || /\.pdf$/i.test(f.name))) {
      setErr("Choose a PDF file.");
      return;
    }
    setErr(null);
    setFile(f);
  };
  const open2 = async () => {
    if (!file) {
      document.getElementById("pdf-input")?.click();
      return;
    }
    setBusy(true);
    try {
      await saveHandoff(kb ? { file, tool: "compress", targetKB: kb } : { file, tool: "compress", quality: 0.7 });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the PDF there instead.");
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5", children: /* @__PURE__ */ jsxs("div", { className: "rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3", children: [
    /* @__PURE__ */ jsxs(
      "label",
      {
        onDragOver: (e) => {
          e.preventDefault();
          setOver(true);
        },
        onDragLeave: () => setOver(false),
        onDrop: (e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        },
        className: `flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"}`,
        children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              id: "pdf-input",
              type: "file",
              accept: ".pdf,application/pdf",
              className: "sr-only",
              onChange: (e) => {
                take(e.target.files?.[0]);
                e.target.value = "";
              }
            }
          ),
          file ? /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-md items-center gap-3 text-left", children: [
            /* @__PURE__ */ jsx("span", { className: "grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(FileText, { size: 24 }) }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsx("p", { className: "truncate text-[15px] font-semibold", children: file.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-[13px] text-[#151915]/60", children: [
                "PDF · ",
                fmtBytes(file.size),
                kb > 0 && file.size <= target && ` · already under ${sizeLabel(kb)}`
              ] })
            ] }),
            /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-full border border-[#151915]/10 bg-white px-3 py-1 text-xs font-medium", children: "Change" })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5", children: /* @__PURE__ */ jsx(Upload, { size: 19 }) }),
            /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px] font-medium", children: [
              "Drop your PDF here, or ",
              /* @__PURE__ */ jsx("span", { className: "text-[#3E5A3A] underline underline-offset-4", children: "choose a file" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-[#151915]/55", children: "It stays on your device" })
          ] })
        ]
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: "Compress PDF" }),
        /* @__PURE__ */ jsx(ArrowRight, { size: 14, className: "text-[#151915]/40" }),
        /* @__PURE__ */ jsx("span", { className: `inline-flex bg-[#151915]/[0.06] p-0.5 ${options.length > 5 ? "flex-wrap rounded-2xl" : "rounded-full"}`, role: "radiogroup", "aria-label": "Target size", children: options.map((v) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": kb === v,
            onClick: () => setKb(v),
            className: `rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap transition ${kb === v ? "bg-white shadow-sm" : "text-[#151915]/60"}`,
            children: v ? sizeLabel(v) : "Best quality"
          },
          v
        )) })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: open2,
          disabled: busy,
          className: "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70",
          children: [
            busy ? "Opening…" : "Compress in Dotboard",
            /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15, strokeWidth: 2.2 }) })
          ]
        }
      )
    ] }),
    err && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-2 px-1 text-[13px] text-[#9a3b2a]", children: err })
  ] }) });
}
const SIZE_PRESETS = [
  { id: "", label: "Keep shape" },
  { id: "sign", label: "Signature 140×60 px", exact: { w: 140, h: 60, unit: "px", dpi: 300, preset: "sign" } },
  { id: "passport", label: "Passport 3.5×4.5 cm", exact: { w: 3.5, h: 4.5, unit: "cm", dpi: 300, preset: "passport" } }
];
function ImageTargetPanel({ panel, kb, setKb }) {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const presets = panel.presets ?? SIZE_PRESETS;
  const [size, setSize] = useState(panel.defaultSize ?? "");
  const [dims, setDims] = useState(() => {
    const d = panel.dims;
    const p = presets.find((x) => x.id === panel.defaultSize)?.exact;
    return { w: String(p?.w ?? d?.w ?? ""), h: String(p?.h ?? d?.h ?? ""), unit: (p && p.unit !== "px" ? p.unit : d?.unit) ?? "cm", dpi: d?.dpi ?? 300 };
  });
  const dimPx = (v) => {
    const n = parseFloat(v);
    return n > 0 ? Math.round(n / (dims.unit === "in" ? 1 : 2.54) * dims.dpi) : 0;
  };
  const pickSize = (p) => {
    setSize(p.id);
    if (panel.dims && p.exact && p.exact.unit !== "px") setDims((d) => ({ ...d, w: String(p.exact.w), h: String(p.exact.h), unit: p.exact.unit }));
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
  const take = (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErr("Choose a photo or image file (JPG, PNG, WebP).");
      return;
    }
    setErr(null);
    setFile(f);
  };
  const open2 = async () => {
    if (!file) {
      document.getElementById("img-kb-input")?.click();
      return;
    }
    if (!(kb >= 1)) {
      setErr("Enter a target size in KB.");
      return;
    }
    let exact;
    if (panel.dims) {
      const pw = dimPx(dims.w), ph = dimPx(dims.h);
      if (!pw || !ph) {
        setErr(`Enter a width and height in ${dims.unit === "in" ? "inches" : "cm"}.`);
        return;
      }
      if (pw > 1e4 || ph > 1e4) {
        setErr("That's over 10,000 pixels on a side. Choose a lower DPI or a smaller size.");
        return;
      }
      const f = dims.unit === "in" ? 2.54 : 1;
      exact = { w: parseFloat(dims.w) * f, h: parseFloat(dims.h) * f, unit: "cm", dpi: dims.dpi };
    } else {
      const e = presets.find((p) => p.id === size)?.exact;
      if (e) exact = e.unit === "in" ? { ...e, w: e.w * 2.54, h: e.h * 2.54, unit: "cm" } : e;
    }
    setBusy(true);
    try {
      await saveHandoff({ file, tool: "compress", fmt: "jpeg", quality: 0.92, targetKB: kb, ...exact ? { exact } : {} });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the photo there instead.");
    }
  };
  const chip = (on) => `rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap transition ${on ? "bg-white shadow-sm" : "text-[#151915]/60"}`;
  return /* @__PURE__ */ jsx("div", { className: "lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5", children: /* @__PURE__ */ jsxs("div", { className: "rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3", children: [
    /* @__PURE__ */ jsxs(
      "label",
      {
        onDragOver: (e) => {
          e.preventDefault();
          setOver(true);
        },
        onDragLeave: () => setOver(false),
        onDrop: (e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        },
        className: `flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"}`,
        children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              id: "img-kb-input",
              type: "file",
              accept: "image/*",
              className: "sr-only",
              onChange: (e) => {
                take(e.target.files?.[0]);
                e.target.value = "";
              }
            }
          ),
          file ? /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-md items-center gap-3 text-left", children: [
            preview ? /* @__PURE__ */ jsx("img", { src: preview, alt: "", className: "h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#151915]/10" }) : /* @__PURE__ */ jsx("span", { className: "grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(Image$1, { size: 24 }) }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsx("p", { className: "truncate text-[15px] font-semibold", children: file.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-[13px] text-[#151915]/60", children: [
                fmtBytes(file.size),
                kb >= 1 && file.size <= kb * 1e3 && ` · already under ${sizeLabel(kb)}`
              ] })
            ] }),
            /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-full border border-[#151915]/10 bg-white px-3 py-1 text-xs font-medium", children: "Change" })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5", children: /* @__PURE__ */ jsx(Upload, { size: 19 }) }),
            /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px] font-medium", children: [
              "Drop your photo here, or ",
              /* @__PURE__ */ jsx("span", { className: "text-[#3E5A3A] underline underline-offset-4", children: "choose a file" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-[#151915]/55", children: "It stays on your device" })
          ] })
        ]
      }
    ),
    panel.dims && /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
      /* @__PURE__ */ jsx("span", { className: "font-medium text-[#151915]/75", children: "Print size" }),
      /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1", children: [
        /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Width" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            min: 0.1,
            step: 0.1,
            inputMode: "decimal",
            placeholder: "Width",
            value: dims.w,
            onChange: (e) => {
              setSize("custom");
              setDims({ ...dims, w: e.target.value });
            },
            className: "w-[72px] rounded-full border border-[#151915]/15 bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60"
          }
        )
      ] }),
      /* @__PURE__ */ jsx("span", { "aria-hidden": true, children: "×" }),
      /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1", children: [
        /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Height" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            min: 0.1,
            step: 0.1,
            inputMode: "decimal",
            placeholder: "Height",
            value: dims.h,
            onChange: (e) => {
              setSize("custom");
              setDims({ ...dims, h: e.target.value });
            },
            className: "w-[72px] rounded-full border border-[#151915]/15 bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60"
          }
        )
      ] }),
      /* @__PURE__ */ jsx("span", { className: "inline-flex rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Unit", children: ["cm", "in"].map((u) => /* @__PURE__ */ jsx("button", { type: "button", role: "radio", "aria-checked": dims.unit === u, onClick: () => setDims({ ...dims, unit: u }), className: chip(dims.unit === u), children: u === "cm" ? "cm" : "inch" }, u)) }),
      /* @__PURE__ */ jsx("span", { className: "font-medium text-[#151915]/75", children: "at" }),
      /* @__PURE__ */ jsx("span", { className: "inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "DPI", children: panel.dims.dpis.map((v) => /* @__PURE__ */ jsxs("button", { type: "button", role: "radio", "aria-checked": dims.dpi === v, onClick: () => setDims({ ...dims, dpi: v }), className: chip(dims.dpi === v), children: [
        v,
        " DPI"
      ] }, v)) }),
      dimPx(dims.w) > 0 && dimPx(dims.h) > 0 && /* @__PURE__ */ jsxs("span", { className: "text-[#151915]/60", children: [
        "= ",
        dimPx(dims.w),
        " × ",
        dimPx(dims.h),
        " px"
      ] })
    ] }),
    panel.sizes && /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
      /* @__PURE__ */ jsx("span", { className: "font-medium text-[#151915]/75", children: panel.dims ? "Presets" : "Size" }),
      /* @__PURE__ */ jsx("span", { className: "inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Output size", children: presets.map((p) => /* @__PURE__ */ jsx("button", { type: "button", role: "radio", "aria-checked": size === p.id, onClick: () => pickSize(p), className: chip(size === p.id), children: p.label }, p.id)) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: "Resize to" }),
        /* @__PURE__ */ jsx("span", { className: "inline-flex flex-wrap rounded-[1.1rem] bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Target size", children: panel.options.map((v) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": kb === v && !custom,
            onClick: () => {
              setCustom("");
              setKb(v);
            },
            className: chip(kb === v && !custom),
            children: sizeLabel(v)
          },
          v
        )) }),
        panel.custom && /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Custom size in KB" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              min: 1,
              max: 1e5,
              inputMode: "numeric",
              placeholder: "Custom",
              value: custom,
              onChange: (e) => {
                setCustom(e.target.value);
                const v = Math.round(+e.target.value);
                if (v >= 1 && v <= 1e5) setKb(v);
                else if (!e.target.value) setKb(panel.targetKB);
              },
              className: `w-[84px] rounded-full border bg-white px-3 py-1 text-[13px] font-semibold outline-none focus:border-[#3E5A3A]/60 ${custom ? "border-[#3E5A3A]/60" : "border-[#151915]/15"}`
            }
          ),
          "KB"
        ] })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: open2,
          disabled: busy,
          className: "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70",
          children: [
            busy ? "Opening…" : panel.button ?? "Resize in Dotboard",
            /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15, strokeWidth: 2.2 }) })
          ]
        }
      )
    ] }),
    err && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-2 px-1 text-[13px] text-[#9a3b2a]", children: err })
  ] }) });
}
const ACCEPT = {
  pdf: { attr: ".pdf,application/pdf", ok: (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name), noun: "PDF", label: "PDF" },
  docx: {
    attr: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ok: (f) => /\.docx$/i.test(f.name),
    noun: "Word document (.docx)",
    label: "DOCX"
  },
  txt: { attr: ".txt,text/plain", ok: (f) => f.type === "text/plain" || /\.txt$/i.test(f.name), noun: "text file (.txt)", label: "TXT" },
  image: { attr: "image/*", ok: (f) => f.type.startsWith("image/"), noun: "image", label: "Image" },
  "pdf-image": {
    attr: ".pdf,application/pdf,image/*",
    ok: (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name) || f.type.startsWith("image/"),
    noun: "scanned PDF or image",
    label: "PDF or image"
  },
  "pdf-docx-txt": {
    attr: ".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.txt,text/plain",
    ok: (f) => f.type === "application/pdf" || /\.(pdf|docx|txt)$/i.test(f.name) || f.type === "text/plain",
    noun: "PDF, Word or text file",
    label: "PDF, DOCX or TXT"
  },
  png: { attr: ".png,image/png", ok: (f) => f.type === "image/png" || /\.png$/i.test(f.name), noun: "PNG image", label: "PNG" },
  jpg: { attr: ".jpg,.jpeg,image/jpeg", ok: (f) => f.type === "image/jpeg" || /\.jpe?g$/i.test(f.name), noun: "JPG image", label: "JPG" }
};
const OCR_LANGS = [
  { code: "eng", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "ben", label: "Bengali" },
  { code: "tam", label: "Tamil" },
  { code: "tha", label: "Thai" }
];
function HandoffPanel({ panel }) {
  const navigate = useNavigate();
  const a = ACCEPT[panel.accept];
  const min = panel.minFiles ?? 1;
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [langs, setLangs] = useState(["eng"]);
  const [scale, setScale] = useState(2);
  const [typed, setTyped] = useState("");
  const inputId = `${panel.tool}-input`;
  const take = (list) => {
    const all = [...list ?? []];
    if (!all.length) return;
    const good = all.filter(a.ok);
    if (!good.length) {
      setErr(`Choose ${panel.multiple ? `${a.noun} files` : `a ${a.noun}`}.`);
      return;
    }
    setErr(good.length < all.length ? `Skipped ${all.length - good.length} file(s) that aren't ${a.label} files.` : null);
    setFiles((cur) => panel.multiple ? [...cur, ...good] : [good[0]]);
  };
  const open2 = async () => {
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
      const fmt = panel.fmt === "keep-jpeg" ? files[0].type === "image/jpeg" ? "jpeg" : "webp" : panel.fmt;
      await saveHandoff({
        file: files[0],
        files,
        tool: panel.tool,
        ...panel.langs ? { langs } : {},
        ...fmt ? { fmt } : {},
        ...panel.quality != null ? { quality: panel.quality } : {},
        ...panel.scales ? { scale } : {}
      });
      navigate({ to: "/app" });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the files there instead.");
    }
  };
  const Icon = panel.accept === "image" || panel.accept === "png" || panel.accept === "jpg" ? Image$1 : FileText;
  const total = files.reduce((n, f) => n + f.size, 0);
  return /* @__PURE__ */ jsx("div", { className: "lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5", children: /* @__PURE__ */ jsxs("div", { className: "rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3", children: [
    /* @__PURE__ */ jsxs(
      "label",
      {
        onDragOver: (e) => {
          e.preventDefault();
          setOver(true);
        },
        onDragLeave: () => setOver(false),
        onDrop: (e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        },
        className: `flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"}`,
        children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              id: inputId,
              type: "file",
              accept: a.attr,
              multiple: panel.multiple,
              className: "sr-only",
              onChange: (e) => {
                take(e.target.files);
                e.target.value = "";
              }
            }
          ),
          files.length ? /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-md flex-col gap-2 text-left", children: [
            files.slice(0, 4).map((f, i) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
              /* @__PURE__ */ jsx("span", { className: "grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(Icon, { size: 18 }) }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsx("p", { className: "truncate text-[14px] font-semibold", children: f.name }),
                /* @__PURE__ */ jsxs("p", { className: "text-[12px] text-[#151915]/60", children: [
                  a.label,
                  " · ",
                  fmtBytes(f.size)
                ] })
              ] }),
              panel.multiple && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  "aria-label": `Remove ${f.name}`,
                  onClick: (e) => {
                    e.preventDefault();
                    setFiles((cur) => cur.filter((_, j) => j !== i));
                  },
                  className: "grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#151915]/10 bg-white",
                  children: /* @__PURE__ */ jsx(X, { size: 13 })
                }
              )
            ] }, `${f.name}-${i}`)),
            files.length > 4 && /* @__PURE__ */ jsxs("p", { className: "text-[12px] text-[#151915]/60", children: [
              "+ ",
              files.length - 4,
              " more"
            ] }),
            /* @__PURE__ */ jsxs("p", { className: "mt-1 text-[12px] text-[#151915]/60", children: [
              files.length > 1 ? `${files.length} files · ${fmtBytes(total)} · ` : "",
              /* @__PURE__ */ jsx("span", { className: "underline underline-offset-4", children: panel.multiple ? "Add more" : "Change" })
            ] })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5", children: /* @__PURE__ */ jsx(Upload, { size: 19 }) }),
            /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px] font-medium", children: [
              "Drop ",
              panel.multiple ? `your ${a.noun === "PDF" ? "PDFs" : "images"}` : `your ${a.noun}`,
              " here, or",
              " ",
              /* @__PURE__ */ jsxs("span", { className: "text-[#3E5A3A] underline underline-offset-4", children: [
                "choose ",
                panel.multiple ? "files" : "a file"
              ] })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-[#151915]/55", children: panel.multiple ? "They stay on your device" : "It stays on your device" })
          ] })
        ]
      }
    ),
    panel.typeText && !files.length && /* @__PURE__ */ jsxs("div", { className: "mt-2.5 px-1", children: [
      /* @__PURE__ */ jsx("label", { htmlFor: `${inputId}-text`, className: "text-[13px] font-medium text-[#151915]/75", children: "Or type or paste your text" }),
      /* @__PURE__ */ jsx(
        "textarea",
        {
          id: `${inputId}-text`,
          value: typed,
          onChange: (e) => setTyped(e.target.value),
          rows: 3,
          placeholder: "Write anything here: notes, a letter, a poem…",
          className: "mt-1.5 w-full resize-y rounded-xl border border-[#151915]/15 bg-white px-3 py-2 text-[14px] outline-none focus:border-[#3E5A3A]/60"
        }
      )
    ] }),
    panel.langs && /* @__PURE__ */ jsxs("div", { className: "mt-2.5 px-1", children: [
      /* @__PURE__ */ jsx("p", { className: "text-[13px] font-medium text-[#151915]/75", children: "Languages in the document" }),
      /* @__PURE__ */ jsx("div", { className: "mt-1.5 flex flex-wrap gap-1.5", role: "group", "aria-label": "OCR languages", children: OCR_LANGS.map((l) => {
        const on = langs.includes(l.code);
        return /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-pressed": on,
            onClick: () => setLangs((cur) => on ? cur.length > 1 ? cur.filter((c) => c !== l.code) : cur : [...cur, l.code].slice(-3)),
            className: `rounded-full px-3 py-1.5 text-[13px] font-medium transition ${on ? "bg-[#151915] text-white" : "border border-[#151915]/15 bg-white text-[#151915]/80 hover:border-[#3E5A3A]/50"}`,
            children: l.label
          },
          l.code
        );
      }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: panel.chip }),
        min > 1 && /* @__PURE__ */ jsxs("span", { children: [
          min,
          "+ files"
        ] }),
        panel.scales && /* @__PURE__ */ jsx("span", { className: "inline-flex rounded-full bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Upscale factor", children: [2, 4].map((v) => /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": scale === v,
            onClick: () => setScale(v),
            className: `rounded-full px-3 py-1 text-[13px] font-semibold transition ${scale === v ? "bg-white shadow-sm" : "text-[#151915]/60"}`,
            children: [
              v,
              "×"
            ]
          },
          v
        )) })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: open2,
          disabled: busy,
          className: "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70",
          children: [
            busy ? "Opening…" : panel.button,
            /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15, strokeWidth: 2.2 }) })
          ]
        }
      )
    ] }),
    err && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-2 px-1 text-[13px] text-[#9a3b2a]", children: err })
  ] }) });
}
const $$splitComponentImporter$T = () => import("./youtube-thumbnail-downloader-D6D22NEZ.js");
const Route$T = createFileRoute("/youtube-thumbnail-downloader")({
  head: () => toolPageHead(YOUTUBE_THUMBNAIL_DOWNLOADER),
  component: lazyRouteComponent($$splitComponentImporter$T, "component")
});
const $$splitComponentImporter$S = () => import("./word-to-pdf-D_7CRRZM.js");
const Route$S = createFileRoute("/word-to-pdf")({
  head: () => toolPageHead(WORD_TO_PDF),
  component: lazyRouteComponent($$splitComponentImporter$S, "component")
});
const $$splitComponentImporter$R = () => import("./tools-CAtQFVVb.js");
const TITLE = "All Tools — Free PDF & Image Tools, No Upload | Dotboard";
const DESC = "Every free Dotboard tool in one place: compress PDFs to an exact size, merge, split, rotate, convert, OCR, turn text into handwriting or read it aloud, plus resizing images to an exact KB size, image compression, PNG to WebP, JPG to PNG, AI upscaling and metadata removal. Files never leave your device.";
const Route$R = createFileRoute("/tools")({
  head: () => ({
    meta: [{
      title: TITLE
    }, {
      name: "description",
      content: DESC
    }, {
      property: "og:type",
      content: "website"
    }, {
      property: "og:site_name",
      content: "Dotboard"
    }, {
      property: "og:title",
      content: TITLE
    }, {
      property: "og:description",
      content: DESC
    }, {
      property: "og:url",
      content: `${SITE_URL}/tools`
    }, {
      property: "og:image",
      content: `${SITE_URL}/landing/hero-hills.png`
    }, {
      name: "twitter:card",
      content: "summary_large_image"
    }],
    links: [...LANDING_HEAD_LINKS, {
      rel: "canonical",
      href: `${SITE_URL}/tools`
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$R, "component")
});
const $$splitComponentImporter$Q = () => import("./text-to-pdf-B1MoyTei.js");
const Route$Q = createFileRoute("/text-to-pdf")({
  head: () => toolPageHead(TEXT_TO_PDF),
  component: lazyRouteComponent($$splitComponentImporter$Q, "component")
});
const $$splitComponentImporter$P = () => import("./split-pdf-BQOFyMyG.js");
const Route$P = createFileRoute("/split-pdf")({
  head: () => toolPageHead(SPLIT_PDF),
  component: lazyRouteComponent($$splitComponentImporter$P, "component")
});
const $$splitComponentImporter$O = () => import("./signature-resize-C8sK_LkM.js");
const Route$O = createFileRoute("/signature-resize")({
  head: () => toolPageHead(SIGNATURE_RESIZE),
  component: lazyRouteComponent($$splitComponentImporter$O, "component")
});
const $$splitComponentImporter$N = () => import("./rotate-pdf-CJ6SJYBn.js");
const Route$N = createFileRoute("/rotate-pdf")({
  head: () => toolPageHead(ROTATE_PDF),
  component: lazyRouteComponent($$splitComponentImporter$N, "component")
});
const $$splitComponentImporter$M = () => import("./resize-pic-to-50kb-BBIhK4c9.js");
const Route$M = createFileRoute("/resize-pic-to-50kb")({
  head: () => toolPageHead(RESIZE_PIC_50KB),
  component: lazyRouteComponent($$splitComponentImporter$M, "component")
});
const $$splitComponentImporter$L = () => import("./resize-image-to-50kb-CQGuz3Z0.js");
const Route$L = createFileRoute("/resize-image-to-50kb")({
  head: () => toolPageHead(RESIZE_IMAGE_50KB),
  component: lazyRouteComponent($$splitComponentImporter$L, "component")
});
const $$splitComponentImporter$K = () => import("./resize-image-to-20kb-Bb7VGTTh.js");
const Route$K = createFileRoute("/resize-image-to-20kb")({
  head: () => toolPageHead(RESIZE_IMAGE_20KB),
  component: lazyRouteComponent($$splitComponentImporter$K, "component")
});
const $$splitComponentImporter$J = () => import("./resize-image-to-100kb-BI8aEnCP.js");
const Route$J = createFileRoute("/resize-image-to-100kb")({
  head: () => toolPageHead(RESIZE_IMAGE_100KB),
  component: lazyRouteComponent($$splitComponentImporter$J, "component")
});
const $$splitComponentImporter$I = () => import("./resize-image-in-cm-BRoVOu_r.js");
const Route$I = createFileRoute("/resize-image-in-cm")({
  head: () => toolPageHead(RESIZE_IMAGE_IN_CM),
  component: lazyRouteComponent($$splitComponentImporter$I, "component")
});
const $$splitComponentImporter$H = () => import("./remove-person-from-photo-C3tY1FMa.js");
const Route$H = createFileRoute("/remove-person-from-photo")({
  head: () => toolPageHead(REMOVE_PERSON_FROM_PHOTO),
  component: lazyRouteComponent($$splitComponentImporter$H, "component")
});
const $$splitComponentImporter$G = () => import("./remove-image-metadata-Dr-J4wL6.js");
const Route$G = createFileRoute("/remove-image-metadata")({
  head: () => toolPageHead(REMOVE_IMAGE_METADATA),
  component: lazyRouteComponent($$splitComponentImporter$G, "component")
});
const $$splitComponentImporter$F = () => import("./reduce-pdf-file-size-BcVGHP8S.js");
const Route$F = createFileRoute("/reduce-pdf-file-size")({
  head: () => toolPageHead(REDUCE_PDF_FILE_SIZE),
  component: lazyRouteComponent($$splitComponentImporter$F, "component")
});
const $$splitComponentImporter$E = () => import("./png-to-webp-CVttKJ8t.js");
const Route$E = createFileRoute("/png-to-webp")({
  head: () => toolPageHead(PNG_TO_WEBP),
  component: lazyRouteComponent($$splitComponentImporter$E, "component")
});
const $$splitComponentImporter$D = () => import("./pic-resize-in-kb-BML9PyzL.js");
const Route$D = createFileRoute("/pic-resize-in-kb")({
  head: () => toolPageHead(PIC_RESIZE_IN_KB),
  component: lazyRouteComponent($$splitComponentImporter$D, "component")
});
const $$splitComponentImporter$C = () => import("./photo-size-increase-in-kb-8ZQ_4jgZ.js");
const Route$C = createFileRoute("/photo-size-increase-in-kb")({
  head: () => toolPageHead(PHOTO_SIZE_INCREASE_IN_KB),
  component: lazyRouteComponent($$splitComponentImporter$C, "component")
});
const $$splitComponentImporter$B = () => import("./photo-size-100-kb-IlVPJhF7.js");
const Route$B = createFileRoute("/photo-size-100-kb")({
  head: () => toolPageHead(PHOTO_SIZE_100KB),
  component: lazyRouteComponent($$splitComponentImporter$B, "component")
});
const $$splitComponentImporter$A = () => import("./photo-resizer-in-kb-6SvKbaQ9.js");
const Route$A = createFileRoute("/photo-resizer-in-kb")({
  head: () => toolPageHead(PHOTO_RESIZER_IN_KB),
  component: lazyRouteComponent($$splitComponentImporter$A, "component")
});
const $$splitComponentImporter$z = () => import("./photo-resize-for-ssc-DJqdo6IJ.js");
const Route$z = createFileRoute("/photo-resize-for-ssc")({
  head: () => toolPageHead(PHOTO_RESIZE_FOR_SSC),
  component: lazyRouteComponent($$splitComponentImporter$z, "component")
});
const $$splitComponentImporter$y = () => import("./photo-compressor-to-100kb-BR2I5vE7.js");
const Route$y = createFileRoute("/photo-compressor-to-100kb")({
  head: () => toolPageHead(PHOTO_COMPRESSOR_100KB),
  component: lazyRouteComponent($$splitComponentImporter$y, "component")
});
const $$splitComponentImporter$x = () => import("./pdf-to-zip-5iUdUlAg.js");
const Route$x = createFileRoute("/pdf-to-zip")({
  head: () => toolPageHead(PDF_TO_ZIP),
  component: lazyRouteComponent($$splitComponentImporter$x, "component")
});
const $$splitComponentImporter$w = () => import("./pdf-to-handwriting-C6IglLHI.js");
const Route$w = createFileRoute("/pdf-to-handwriting")({
  head: () => toolPageHead(PDF_TO_HANDWRITING),
  component: lazyRouteComponent($$splitComponentImporter$w, "component")
});
const $$splitComponentImporter$v = () => import("./pdf-to-epub-D8pUQ58Q.js");
const Route$v = createFileRoute("/pdf-to-epub")({
  head: () => toolPageHead(PDF_TO_EPUB),
  component: lazyRouteComponent($$splitComponentImporter$v, "component")
});
const $$splitComponentImporter$u = () => import("./pdf-to-audio-DZO8Bujg.js");
const Route$u = createFileRoute("/pdf-to-audio")({
  head: () => toolPageHead(PDF_TO_AUDIO),
  component: lazyRouteComponent($$splitComponentImporter$u, "component")
});
const $$splitComponentImporter$t = () => import("./pdf-size-analyzer-BcPRHWzI.js");
const Route$t = createFileRoute("/pdf-size-analyzer")({
  head: () => toolPageHead(PDF_SIZE_ANALYZER),
  component: lazyRouteComponent($$splitComponentImporter$t, "component")
});
const $$splitComponentImporter$s = () => import("./pdf-file-resizer-CaybxDMQ.js");
const Route$s = createFileRoute("/pdf-file-resizer")({
  head: () => toolPageHead(PDF_FILE_RESIZER),
  component: lazyRouteComponent($$splitComponentImporter$s, "component")
});
const $$splitComponentImporter$r = () => import("./pan-card-photo-resizer-G2ytYPO4.js");
const Route$r = createFileRoute("/pan-card-photo-resizer")({
  head: () => toolPageHead(PAN_CARD_PHOTO_RESIZER),
  component: lazyRouteComponent($$splitComponentImporter$r, "component")
});
const $$splitComponentImporter$q = () => import("./ocr-pdf-BmoQGIdP.js");
const Route$q = createFileRoute("/ocr-pdf")({
  head: () => toolPageHead(OCR_PDF),
  component: lazyRouteComponent($$splitComponentImporter$q, "component")
});
const $$splitComponentImporter$p = () => import("./merge-pdf-ecjKThst.js");
const Route$p = createFileRoute("/merge-pdf")({
  head: () => toolPageHead(MERGE_PDF),
  component: lazyRouteComponent($$splitComponentImporter$p, "component")
});
const $$splitComponentImporter$o = () => import("./jpg-to-png-qe7apAID.js");
const Route$o = createFileRoute("/jpg-to-png")({
  head: () => toolPageHead(JPG_TO_PNG),
  component: lazyRouteComponent($$splitComponentImporter$o, "component")
});
const $$splitComponentImporter$n = () => import("./jpeg-optimizer-DzS1pP1Y.js");
const Route$n = createFileRoute("/jpeg-optimizer")({
  head: () => toolPageHead(JPEG_OPTIMIZER),
  component: lazyRouteComponent($$splitComponentImporter$n, "component")
});
const $$splitComponentImporter$m = () => import("./join-pdf-files-DBl0zdl_.js");
const Route$m = createFileRoute("/join-pdf-files")({
  head: () => toolPageHead(JOIN_PDF_FILES),
  component: lazyRouteComponent($$splitComponentImporter$m, "component")
});
const $$splitComponentImporter$l = () => import("./increase-image-size-Bp37PVwG.js");
const Route$l = createFileRoute("/increase-image-size")({
  head: () => toolPageHead(INCREASE_IMAGE_SIZE),
  component: lazyRouteComponent($$splitComponentImporter$l, "component")
});
const $$splitComponentImporter$k = () => import("./images-to-pdf-DbnWUGDX.js");
const Route$k = createFileRoute("/images-to-pdf")({
  head: () => toolPageHead(IMAGES_TO_PDF),
  component: lazyRouteComponent($$splitComponentImporter$k, "component")
});
const $$splitComponentImporter$j = () => import("./image-to-word-converter-CtBB8RNL.js");
const Route$j = createFileRoute("/image-to-word-converter")({
  head: () => toolPageHead(IMAGE_TO_WORD),
  component: lazyRouteComponent($$splitComponentImporter$j, "component")
});
const $$splitComponentImporter$i = () => import("./image-resizer-in-kb-Ds1yWLNb.js");
const Route$i = createFileRoute("/image-resizer-in-kb")({
  head: () => toolPageHead(IMAGE_RESIZER_IN_KB),
  component: lazyRouteComponent($$splitComponentImporter$i, "component")
});
const $$splitComponentImporter$h = () => import("./flatten-pdf-online-Bv6B2NLa.js");
const Route$h = createFileRoute("/flatten-pdf-online")({
  head: () => toolPageHead(FLATTEN_PDF_ONLINE),
  component: lazyRouteComponent($$splitComponentImporter$h, "component")
});
const $$splitComponentImporter$g = () => import("./convert-photo-to-pdf-free-9Qr1AFVF.js");
const Route$g = createFileRoute("/convert-photo-to-pdf-free")({
  head: () => toolPageHead(CONVERT_PHOTO_TO_PDF_FREE),
  component: lazyRouteComponent($$splitComponentImporter$g, "component")
});
const $$splitComponentImporter$f = () => import("./compress-pdf-300kb-CI4r2Hlx.js");
const Route$f = createFileRoute("/compress-pdf-300kb")({
  head: () => toolPageHead(COMPRESS_PDF_300KB),
  component: lazyRouteComponent($$splitComponentImporter$f, "component")
});
const $$splitComponentImporter$e = () => import("./compress-pdf-200kb-xm3NBjgY.js");
const Route$e = createFileRoute("/compress-pdf-200kb")({
  head: () => toolPageHead(COMPRESS_PDF_200KB),
  component: lazyRouteComponent($$splitComponentImporter$e, "component")
});
const $$splitComponentImporter$d = () => import("./compress-pdf-1mb-BqvPRIsU.js");
const Route$d = createFileRoute("/compress-pdf-1mb")({
  head: () => toolPageHead(COMPRESS_PDF_1MB),
  component: lazyRouteComponent($$splitComponentImporter$d, "component")
});
const $$splitComponentImporter$c = () => import("./compress-pdf-100kb-Dj1lROi5.js");
const Route$c = createFileRoute("/compress-pdf-100kb")({
  head: () => toolPageHead(COMPRESS_PDF_100KB),
  component: lazyRouteComponent($$splitComponentImporter$c, "component")
});
const $$splitComponentImporter$b = () => import("./compress-jpg-to-50kb-BdnDk9QM.js");
const Route$b = createFileRoute("/compress-jpg-to-50kb")({
  head: () => toolPageHead(COMPRESS_JPG_50KB),
  component: lazyRouteComponent($$splitComponentImporter$b, "component")
});
const $$splitComponentImporter$a = () => import("./compress-jpeg-to-50kb-BexfYSqx.js");
const Route$a = createFileRoute("/compress-jpeg-to-50kb")({
  head: () => toolPageHead(COMPRESS_JPEG_50KB),
  component: lazyRouteComponent($$splitComponentImporter$a, "component")
});
const $$splitComponentImporter$9 = () => import("./compress-jpeg-to-500kb-_8rCGXex.js");
const Route$9 = createFileRoute("/compress-jpeg-to-500kb")({
  head: () => toolPageHead(COMPRESS_JPEG_500KB),
  component: lazyRouteComponent($$splitComponentImporter$9, "component")
});
const $$splitComponentImporter$8 = () => import("./compress-image-BKY1yy2y.js");
const Route$8 = createFileRoute("/compress-image")({
  head: () => toolPageHead(COMPRESS_IMAGE),
  component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
const $$splitComponentImporter$7 = () => import("./combine-pdf-files-free-Cd-mhNM3.js");
const Route$7 = createFileRoute("/combine-pdf-files-free")({
  head: () => toolPageHead(COMBINE_PDF_FILES_FREE),
  component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
const $$splitComponentImporter$6 = () => import("./change-image-size-kb-BtjBjR2-.js");
const Route$6 = createFileRoute("/change-image-size-kb")({
  head: () => toolPageHead(CHANGE_IMAGE_SIZE_KB),
  component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
const $$splitComponentImporter$5 = () => import("./app-CA1fqWTA.js").then((n) => n.p);
const Route$5 = createFileRoute("/app")({
  head: () => ({
    meta: [{
      title: "Dotboard — editor"
    }],
    links: [LANDING_HEAD_LINKS[0]]
  }),
  component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
const $$splitComponentImporter$4 = () => import("./ai-image-upscaler-z6NWZDwg.js");
const Route$4 = createFileRoute("/ai-image-upscaler")({
  head: () => toolPageHead(AI_IMAGE_UPSCALER),
  component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
const $$splitComponentImporter$3 = () => import("./add-watermark-to-pdf-DKMWhmWH.js");
const Route$3 = createFileRoute("/add-watermark-to-pdf")({
  head: () => toolPageHead(ADD_WATERMARK_TO_PDF),
  component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
const $$splitComponentImporter$2 = () => import("./add-page-numbers-to-pdf-BhFuwq4O.js");
const Route$2 = createFileRoute("/add-page-numbers-to-pdf")({
  head: () => toolPageHead(ADD_PAGE_NUMBERS_TO_PDF),
  component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
const $$splitComponentImporter$1 = () => import("./20kb-photo-resize-Dz3eEU8Y.js");
const Route$1 = createFileRoute("/20kb-photo-resize")({
  head: () => toolPageHead(PHOTO_RESIZE_20KB),
  component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var createSsrRpc = (functionId) => {
  const url = "/_serverFn/" + functionId;
  const serverFnMeta = { id: functionId };
  const fn = async (...args) => {
    return (await getServerFnById(functionId))(...args);
  };
  return Object.assign(fn, {
    url,
    serverFnMeta,
    [TSS_SERVER_FUNCTION]: true
  });
};
const $$splitComponentImporter = () => import("./index-DI0Cvid_.js");
const Route = createFileRoute("/")({
  // Tool count comes from the tools list, read on the server so the 240 KB list stays out of the landing bundle.
  loader: () => getToolCount(),
  head: () => ({
    links: [
      // hero-hills is a below-the-fold image here, so the shared preload of it is dropped. The hero painting is
      // preloaded by React itself: its <img fetchPriority="high" srcSet> emits a responsive preload in <head>.
      ...LANDING_HEAD_LINKS.filter((l) => l.rel !== "preload"),
      {
        rel: "canonical",
        href: "https://2c5b6c06d4e80c3e3e532d264ac7af8f.conew.app/"
      }
    ]
  }),
  component: lazyRouteComponent($$splitComponentImporter, "component")
});
const getToolCount = createServerFn({
  method: "GET"
}).handler(createSsrRpc("eed323ebe9c0d8ad320dac10dbe9d88947b25b01385b921882ad7c63d0a96e77"));
const YoutubeThumbnailDownloaderRoute = Route$T.update({
  id: "/youtube-thumbnail-downloader",
  path: "/youtube-thumbnail-downloader",
  getParentRoute: () => Route$U
});
const WordToPdfRoute = Route$S.update({
  id: "/word-to-pdf",
  path: "/word-to-pdf",
  getParentRoute: () => Route$U
});
const ToolsRoute = Route$R.update({
  id: "/tools",
  path: "/tools",
  getParentRoute: () => Route$U
});
const TextToPdfRoute = Route$Q.update({
  id: "/text-to-pdf",
  path: "/text-to-pdf",
  getParentRoute: () => Route$U
});
const SplitPdfRoute = Route$P.update({
  id: "/split-pdf",
  path: "/split-pdf",
  getParentRoute: () => Route$U
});
const SignatureResizeRoute = Route$O.update({
  id: "/signature-resize",
  path: "/signature-resize",
  getParentRoute: () => Route$U
});
const RotatePdfRoute = Route$N.update({
  id: "/rotate-pdf",
  path: "/rotate-pdf",
  getParentRoute: () => Route$U
});
const ResizePicTo50kbRoute = Route$M.update({
  id: "/resize-pic-to-50kb",
  path: "/resize-pic-to-50kb",
  getParentRoute: () => Route$U
});
const ResizeImageTo50kbRoute = Route$L.update({
  id: "/resize-image-to-50kb",
  path: "/resize-image-to-50kb",
  getParentRoute: () => Route$U
});
const ResizeImageTo20kbRoute = Route$K.update({
  id: "/resize-image-to-20kb",
  path: "/resize-image-to-20kb",
  getParentRoute: () => Route$U
});
const ResizeImageTo100kbRoute = Route$J.update({
  id: "/resize-image-to-100kb",
  path: "/resize-image-to-100kb",
  getParentRoute: () => Route$U
});
const ResizeImageInCmRoute = Route$I.update({
  id: "/resize-image-in-cm",
  path: "/resize-image-in-cm",
  getParentRoute: () => Route$U
});
const RemovePersonFromPhotoRoute = Route$H.update({
  id: "/remove-person-from-photo",
  path: "/remove-person-from-photo",
  getParentRoute: () => Route$U
});
const RemoveImageMetadataRoute = Route$G.update({
  id: "/remove-image-metadata",
  path: "/remove-image-metadata",
  getParentRoute: () => Route$U
});
const ReducePdfFileSizeRoute = Route$F.update({
  id: "/reduce-pdf-file-size",
  path: "/reduce-pdf-file-size",
  getParentRoute: () => Route$U
});
const PngToWebpRoute = Route$E.update({
  id: "/png-to-webp",
  path: "/png-to-webp",
  getParentRoute: () => Route$U
});
const PicResizeInKbRoute = Route$D.update({
  id: "/pic-resize-in-kb",
  path: "/pic-resize-in-kb",
  getParentRoute: () => Route$U
});
const PhotoSizeIncreaseInKbRoute = Route$C.update({
  id: "/photo-size-increase-in-kb",
  path: "/photo-size-increase-in-kb",
  getParentRoute: () => Route$U
});
const PhotoSize100KbRoute = Route$B.update({
  id: "/photo-size-100-kb",
  path: "/photo-size-100-kb",
  getParentRoute: () => Route$U
});
const PhotoResizerInKbRoute = Route$A.update({
  id: "/photo-resizer-in-kb",
  path: "/photo-resizer-in-kb",
  getParentRoute: () => Route$U
});
const PhotoResizeForSscRoute = Route$z.update({
  id: "/photo-resize-for-ssc",
  path: "/photo-resize-for-ssc",
  getParentRoute: () => Route$U
});
const PhotoCompressorTo100kbRoute = Route$y.update({
  id: "/photo-compressor-to-100kb",
  path: "/photo-compressor-to-100kb",
  getParentRoute: () => Route$U
});
const PdfToZipRoute = Route$x.update({
  id: "/pdf-to-zip",
  path: "/pdf-to-zip",
  getParentRoute: () => Route$U
});
const PdfToHandwritingRoute = Route$w.update({
  id: "/pdf-to-handwriting",
  path: "/pdf-to-handwriting",
  getParentRoute: () => Route$U
});
const PdfToEpubRoute = Route$v.update({
  id: "/pdf-to-epub",
  path: "/pdf-to-epub",
  getParentRoute: () => Route$U
});
const PdfToAudioRoute = Route$u.update({
  id: "/pdf-to-audio",
  path: "/pdf-to-audio",
  getParentRoute: () => Route$U
});
const PdfSizeAnalyzerRoute = Route$t.update({
  id: "/pdf-size-analyzer",
  path: "/pdf-size-analyzer",
  getParentRoute: () => Route$U
});
const PdfFileResizerRoute = Route$s.update({
  id: "/pdf-file-resizer",
  path: "/pdf-file-resizer",
  getParentRoute: () => Route$U
});
const PanCardPhotoResizerRoute = Route$r.update({
  id: "/pan-card-photo-resizer",
  path: "/pan-card-photo-resizer",
  getParentRoute: () => Route$U
});
const OcrPdfRoute = Route$q.update({
  id: "/ocr-pdf",
  path: "/ocr-pdf",
  getParentRoute: () => Route$U
});
const MergePdfRoute = Route$p.update({
  id: "/merge-pdf",
  path: "/merge-pdf",
  getParentRoute: () => Route$U
});
const JpgToPngRoute = Route$o.update({
  id: "/jpg-to-png",
  path: "/jpg-to-png",
  getParentRoute: () => Route$U
});
const JpegOptimizerRoute = Route$n.update({
  id: "/jpeg-optimizer",
  path: "/jpeg-optimizer",
  getParentRoute: () => Route$U
});
const JoinPdfFilesRoute = Route$m.update({
  id: "/join-pdf-files",
  path: "/join-pdf-files",
  getParentRoute: () => Route$U
});
const IncreaseImageSizeRoute = Route$l.update({
  id: "/increase-image-size",
  path: "/increase-image-size",
  getParentRoute: () => Route$U
});
const ImagesToPdfRoute = Route$k.update({
  id: "/images-to-pdf",
  path: "/images-to-pdf",
  getParentRoute: () => Route$U
});
const ImageToWordConverterRoute = Route$j.update({
  id: "/image-to-word-converter",
  path: "/image-to-word-converter",
  getParentRoute: () => Route$U
});
const ImageResizerInKbRoute = Route$i.update({
  id: "/image-resizer-in-kb",
  path: "/image-resizer-in-kb",
  getParentRoute: () => Route$U
});
const FlattenPdfOnlineRoute = Route$h.update({
  id: "/flatten-pdf-online",
  path: "/flatten-pdf-online",
  getParentRoute: () => Route$U
});
const ConvertPhotoToPdfFreeRoute = Route$g.update({
  id: "/convert-photo-to-pdf-free",
  path: "/convert-photo-to-pdf-free",
  getParentRoute: () => Route$U
});
const CompressPdf300kbRoute = Route$f.update({
  id: "/compress-pdf-300kb",
  path: "/compress-pdf-300kb",
  getParentRoute: () => Route$U
});
const CompressPdf200kbRoute = Route$e.update({
  id: "/compress-pdf-200kb",
  path: "/compress-pdf-200kb",
  getParentRoute: () => Route$U
});
const CompressPdf1mbRoute = Route$d.update({
  id: "/compress-pdf-1mb",
  path: "/compress-pdf-1mb",
  getParentRoute: () => Route$U
});
const CompressPdf100kbRoute = Route$c.update({
  id: "/compress-pdf-100kb",
  path: "/compress-pdf-100kb",
  getParentRoute: () => Route$U
});
const CompressJpgTo50kbRoute = Route$b.update({
  id: "/compress-jpg-to-50kb",
  path: "/compress-jpg-to-50kb",
  getParentRoute: () => Route$U
});
const CompressJpegTo50kbRoute = Route$a.update({
  id: "/compress-jpeg-to-50kb",
  path: "/compress-jpeg-to-50kb",
  getParentRoute: () => Route$U
});
const CompressJpegTo500kbRoute = Route$9.update({
  id: "/compress-jpeg-to-500kb",
  path: "/compress-jpeg-to-500kb",
  getParentRoute: () => Route$U
});
const CompressImageRoute = Route$8.update({
  id: "/compress-image",
  path: "/compress-image",
  getParentRoute: () => Route$U
});
const CombinePdfFilesFreeRoute = Route$7.update({
  id: "/combine-pdf-files-free",
  path: "/combine-pdf-files-free",
  getParentRoute: () => Route$U
});
const ChangeImageSizeKbRoute = Route$6.update({
  id: "/change-image-size-kb",
  path: "/change-image-size-kb",
  getParentRoute: () => Route$U
});
const AppRoute = Route$5.update({
  id: "/app",
  path: "/app",
  getParentRoute: () => Route$U
});
const AiImageUpscalerRoute = Route$4.update({
  id: "/ai-image-upscaler",
  path: "/ai-image-upscaler",
  getParentRoute: () => Route$U
});
const AddWatermarkToPdfRoute = Route$3.update({
  id: "/add-watermark-to-pdf",
  path: "/add-watermark-to-pdf",
  getParentRoute: () => Route$U
});
const AddPageNumbersToPdfRoute = Route$2.update({
  id: "/add-page-numbers-to-pdf",
  path: "/add-page-numbers-to-pdf",
  getParentRoute: () => Route$U
});
const R20kbPhotoResizeRoute = Route$1.update({
  id: "/20kb-photo-resize",
  path: "/20kb-photo-resize",
  getParentRoute: () => Route$U
});
const IndexRoute = Route.update({
  id: "/",
  path: "/",
  getParentRoute: () => Route$U
});
const rootRouteChildren = {
  IndexRoute,
  R20kbPhotoResizeRoute,
  AddPageNumbersToPdfRoute,
  AddWatermarkToPdfRoute,
  AiImageUpscalerRoute,
  AppRoute,
  ChangeImageSizeKbRoute,
  CombinePdfFilesFreeRoute,
  CompressImageRoute,
  CompressJpegTo500kbRoute,
  CompressJpegTo50kbRoute,
  CompressJpgTo50kbRoute,
  CompressPdf100kbRoute,
  CompressPdf1mbRoute,
  CompressPdf200kbRoute,
  CompressPdf300kbRoute,
  ConvertPhotoToPdfFreeRoute,
  FlattenPdfOnlineRoute,
  ImageResizerInKbRoute,
  ImageToWordConverterRoute,
  ImagesToPdfRoute,
  IncreaseImageSizeRoute,
  JoinPdfFilesRoute,
  JpegOptimizerRoute,
  JpgToPngRoute,
  MergePdfRoute,
  OcrPdfRoute,
  PanCardPhotoResizerRoute,
  PdfFileResizerRoute,
  PdfSizeAnalyzerRoute,
  PdfToAudioRoute,
  PdfToEpubRoute,
  PdfToHandwritingRoute,
  PdfToZipRoute,
  PhotoCompressorTo100kbRoute,
  PhotoResizeForSscRoute,
  PhotoResizerInKbRoute,
  PhotoSize100KbRoute,
  PhotoSizeIncreaseInKbRoute,
  PicResizeInKbRoute,
  PngToWebpRoute,
  ReducePdfFileSizeRoute,
  RemoveImageMetadataRoute,
  RemovePersonFromPhotoRoute,
  ResizeImageInCmRoute,
  ResizeImageTo100kbRoute,
  ResizeImageTo20kbRoute,
  ResizeImageTo50kbRoute,
  ResizePicTo50kbRoute,
  RotatePdfRoute,
  SignatureResizeRoute,
  SplitPdfRoute,
  TextToPdfRoute,
  ToolsRoute,
  WordToPdfRoute,
  YoutubeThumbnailDownloaderRoute
};
const routeTree = Route$U._addFileChildren(rootRouteChildren)._addFileTypes();
function getRouter() {
  return createRouter({
    routeTree,
    defaultPreload: "intent",
    scrollRestoration: true,
    defaultNotFoundComponent: () => /* @__PURE__ */ jsx("p", { children: "Not found" })
  });
}
const router = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  getRouter
}, Symbol.toStringTag, { value: "Module" }));
export {
  Eyebrow as E,
  HeroImage as H,
  Logo as L,
  PrimaryButton as P,
  Route as R,
  SiteHeader as S,
  ToolPage as T,
  SiteFooterScene as a,
  fmtBytes as b,
  createSsrRpc as c,
  fetchYouTubeThumb as f,
  parseYouTubeId as p,
  router as r,
  saveHandoff as s,
  takeHandoff as t,
  useReveal as u
};
