import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useNavigate } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState, useEffect } from "react";
import { u as useReveal, S as SiteHeader, R as Route, E as Eyebrow, a as SiteFooterScene, P as PrimaryButton, b as fmtBytes, s as saveHandoff } from "./router-BoTkZiZz.js";
import { Lock, Image, ImageUpscale, FileText, Files, Workflow, Link2, PenTool, Plus, Upload, ArrowRight, CloudOff, UserX, Zap, Gift, Frame, LayoutGrid, Crop, Stamp, Palette, Package, Images, Eraser, EyeOff, Wand2, QrCode, Check, Laptop, Globe, Code, PenLine, GraduationCap, Minimize2, Repeat } from "lucide-react";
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
const HERO_ART_SRC = [["/hero-meadow-640.webp", 640], ["/hero-meadow-1024.webp", 1024], ["/hero-meadow-1536.webp", 1536]];
const HERO_SRCSET = HERO_ART_SRC.map(([src, w]) => `${src} ${w}w`).join(", ");
function useOpenAtTop() {
  useLayoutEffect(() => {
    if (window.location.hash) return;
    const top = () => window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant"
    });
    top();
    const raf = requestAnimationFrame(top);
    return () => cancelAnimationFrame(raf);
  }, []);
}
function Home() {
  useOpenAtTop();
  useReveal();
  return /* @__PURE__ */ jsxs("div", { className: "lp font-inter min-h-screen overflow-x-clip bg-[#F7F6F1] text-[#151915] antialiased", children: [
    /* @__PURE__ */ jsx(SiteHeader, {}),
    /* @__PURE__ */ jsxs("main", { children: [
      /* @__PURE__ */ jsx(Hero, {}),
      /* @__PURE__ */ jsx(PrivacyStrip, {}),
      /* @__PURE__ */ jsx(Bento, {}),
      /* @__PURE__ */ jsx(FeatureSplit, {}),
      /* @__PURE__ */ jsx(HowItWorks, {}),
      /* @__PURE__ */ jsx(BuiltFor, {}),
      /* @__PURE__ */ jsx(Faq, {})
    ] }),
    /* @__PURE__ */ jsx(FinalCtaAndFooter, {})
  ] });
}
function SectionHead({
  eyebrow,
  title,
  sub,
  id
}) {
  return /* @__PURE__ */ jsxs("div", { className: "lp-reveal mx-auto max-w-2xl text-center", children: [
    /* @__PURE__ */ jsx(Eyebrow, { children: eyebrow }),
    /* @__PURE__ */ jsx("h2", { id, className: "font-serif-display mt-5 text-[2.6rem] leading-[1.02] tracking-tight sm:text-6xl", children: title }),
    sub && /* @__PURE__ */ jsx("p", { className: "mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[#151915]/65 sm:text-base", children: sub })
  ] });
}
const HERO_TOOLS = [{
  id: "compress",
  label: "Compress image",
  icon: /* @__PURE__ */ jsx(Minimize2, { size: 15 }),
  accept: "image/*",
  hint: "JPG, PNG, WebP or AVIF"
}, {
  id: "convert",
  label: "Convert image",
  icon: /* @__PURE__ */ jsx(Repeat, { size: 15 }),
  accept: "image/*",
  hint: "JPG, PNG, WebP or AVIF"
}, {
  id: "upscale",
  label: "AI Upscale",
  icon: /* @__PURE__ */ jsx(ImageUpscale, { size: 15 }),
  accept: "image/*",
  hint: "Any photo or illustration"
}, {
  id: "pdf",
  label: "PDF tools",
  icon: /* @__PURE__ */ jsx(Files, { size: 15 }),
  accept: ".pdf,application/pdf",
  hint: "A PDF of any length"
}, {
  id: "docs",
  label: "Docs",
  icon: /* @__PURE__ */ jsx(FileText, { size: 15 }),
  accept: ".pdf,.epub,.docx,.md,.markdown,.html,.htm,.txt",
  hint: "PDF, EPUB, DOCX, Markdown, HTML or TXT"
}];
const OUT_LABEL = {
  jpeg: "JPG",
  png: "PNG",
  webp: "WEBP",
  avif: "AVIF"
};
function inLabel(f) {
  const t = f.type.split("/")[1] ?? "";
  if (t === "jpeg") return "JPG";
  if (t) return t.replace(/^svg\+xml$/, "svg").replace(/^vnd\..*$/, "").toUpperCase() || extOf(f);
  return extOf(f);
}
const extOf = (f) => (f.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "FILE").toUpperCase();
function Hero() {
  const {
    toolCount
  } = Route.useLoaderData();
  return /* @__PURE__ */ jsxs("section", { id: "top", className: "relative isolate overflow-hidden pb-12 sm:pb-14", children: [
    /* @__PURE__ */ jsxs("div", { "aria-hidden": true, className: "absolute inset-0 -z-10 bg-[#F7F6F1]", children: [
      /* @__PURE__ */ jsx("img", { src: HERO_ART_SRC[2][0], srcSet: HERO_SRCSET, sizes: "100vw", alt: "", width: 1536, height: 1024, decoding: "async", fetchPriority: "high", className: "absolute inset-0 h-full w-full object-cover object-[50%_70%]" }),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#F7F6F1]/70 via-[#F7F6F1]/35 to-transparent lg:w-[62%]" }),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#F7F6F1] sm:h-28" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "relative", children: /* @__PURE__ */ jsxs("div", { className: "relative mx-auto w-full max-w-6xl px-5 pt-28 pb-10 sm:px-8 sm:pt-36 lg:pt-40 lg:pb-14", children: [
      /* @__PURE__ */ jsxs("div", { className: "lp-reveal relative max-w-xl", children: [
        /* @__PURE__ */ jsx(Eyebrow, { className: "!px-3 text-[11px] sm:text-xs", children: "Free · No sign-up · Files never leave your device" }),
        /* @__PURE__ */ jsxs("h1", { className: "font-serif-display mt-5 text-[2.75rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl lg:text-[4.75rem]", children: [
          "Convert any file. ",
          /* @__PURE__ */ jsx("br", {}),
          /* @__PURE__ */ jsx("em", { className: "text-[#3E5A3A]", children: "Upload nothing." })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-4 max-w-md text-[15px] leading-relaxed text-[#151915]/85 sm:mt-5 sm:text-lg", children: "Images, PDFs, docs and AI upscaling, all in your browser on one node canvas." }),
        /* @__PURE__ */ jsx("div", { className: "mt-7 flex flex-col gap-3 sm:flex-row sm:items-center", children: /* @__PURE__ */ jsxs("a", { href: "/tools", className: "inline-flex items-center justify-center gap-2 rounded-full border border-[#151915]/10 bg-white/85 px-6 py-3 text-[15px] font-medium text-[#151915] shadow-[0_10px_30px_-18px_rgba(21,25,21,0.45)] backdrop-blur transition hover:bg-white", children: [
          "Browse all ",
          toolCount,
          " tools"
        ] }) })
      ] }),
      /* @__PURE__ */ jsx(HeroFloats, {})
    ] }) }),
    /* @__PURE__ */ jsxs("div", { className: "relative z-10 mx-auto max-w-[760px] px-4 sm:px-8 lg:px-0", children: [
      /* @__PURE__ */ jsx(TryPanel, {}),
      /* @__PURE__ */ jsxs("div", { className: "mt-4 flex flex-col items-center gap-2 text-center", children: [
        /* @__PURE__ */ jsxs("p", { className: "inline-flex items-center gap-1.5 rounded-full bg-[#F7F6F1]/70 px-3 py-1 text-[13px] text-[#151915]/75 backdrop-blur", children: [
          /* @__PURE__ */ jsx(Lock, { size: 13, strokeWidth: 2.2 }),
          " Processed on your device. 0 bytes uploaded."
        ] }),
        /* @__PURE__ */ jsx("a", { href: "#features", className: "text-[13px] font-medium text-[#3E5A3A] underline-offset-4 hover:underline", children: "See all tools ↓" })
      ] })
    ] })
  ] });
}
function TryPanel() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [tool, setTool] = useState("compress");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);
  const [fmt, setFmt] = useState("webp");
  const [quality, setQuality] = useState(75);
  const [scale, setScale] = useState(2);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const active = HERO_TOOLS.find((t) => t.id === tool);
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const pickTool = (t) => {
    setTool(t);
    setErr(null);
    if (t === "compress" && fmt === "png") setFmt("webp");
    if (file) {
      const img = file.type.startsWith("image/");
      const isImgTool = t === "compress" || t === "convert" || t === "upscale";
      if (img !== isImgTool || t === "pdf" && !/\.pdf$/i.test(file.name)) setFile(null);
    }
  };
  const take = (f) => {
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
      navigate({
        to: "/app"
      });
      return;
    }
    setBusy(true);
    try {
      await saveHandoff({
        file,
        tool,
        fmt: tool === "compress" || tool === "convert" ? fmt : void 0,
        quality: tool === "compress" ? quality / 100 : void 0,
        scale: tool === "upscale" ? scale : void 0
      });
      navigate({
        to: "/app"
      });
    } catch {
      setBusy(false);
      setErr("This browser blocked local storage. Open Dotboard and drop the file there instead.");
    }
  };
  const fmtOptions = tool === "compress" ? ["webp", "jpeg", "avif"] : ["webp", "png", "jpeg", "avif"];
  const selectCls = "rounded-full border border-[#151915]/10 bg-white py-1.5 pr-7 pl-3 text-[13px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E5A3A]/40";
  const fromChip = /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915]/[0.06] px-3 py-1.5 text-[13px] font-semibold", children: file ? inLabel(file) : "Image" });
  return /* @__PURE__ */ jsxs("div", { className: "lp-reveal lp-glass relative z-10 rounded-[1.75rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(21,25,21,0.45)] sm:p-3.5", children: [
    /* @__PURE__ */ jsx("div", { role: "tablist", "aria-label": "Choose a tool", className: "-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2.5 [scrollbar-width:none] sm:justify-center", children: HERO_TOOLS.map((t) => /* @__PURE__ */ jsxs("button", { role: "tab", type: "button", "aria-selected": tool === t.id, onClick: () => pickTool(t.id), className: `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition ${tool === t.id ? "bg-[#151915] text-white shadow-[0_8px_20px_-10px_rgba(21,25,21,0.7)]" : "bg-white/70 text-[#151915]/75 hover:bg-white hover:text-[#151915]"}`, children: [
      t.icon,
      t.label
    ] }, t.id)) }),
    /* @__PURE__ */ jsxs("div", { className: "lp-pop rounded-[1.35rem] bg-white/80 p-2.5 sm:p-3", children: [
      /* @__PURE__ */ jsxs("label", { onDragOver: (e) => {
        e.preventDefault();
        setOver(true);
      }, onDragLeave: () => setOver(false), onDrop: (e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files[0]);
      }, className: `flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition sm:min-h-[160px] ${over ? "border-[#E9B949] bg-[#ffe17c]/20" : "border-[#151915]/15 bg-[#F7F6F1]/70 hover:border-[#3E5A3A]/40"}`, children: [
        /* @__PURE__ */ jsx("input", { ref: inputRef, type: "file", accept: active.accept, className: "sr-only", onChange: (e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        } }),
        file ? /* @__PURE__ */ jsxs("div", { className: "flex w-full max-w-md items-center gap-3 text-left", children: [
          preview ? /* @__PURE__ */ jsx("img", { src: preview, alt: "", className: "h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#151915]/10" }) : /* @__PURE__ */ jsx("span", { className: "grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(FileText, { size: 24 }) }),
          /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsx("p", { className: "truncate text-[15px] font-semibold", children: file.name }),
            /* @__PURE__ */ jsxs("p", { className: "text-[13px] text-[#151915]/60", children: [
              inLabel(file),
              " · ",
              fmtBytes(file.size)
            ] })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-full border border-[#151915]/10 bg-white px-3 py-1 text-xs font-medium", children: "Change" })
        ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 place-items-center rounded-full bg-white text-[#3E5A3A] shadow-sm ring-1 ring-[#151915]/5", children: /* @__PURE__ */ jsx(Upload, { size: 19 }) }),
          /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px] font-medium", children: [
            "Drop a file here, or ",
            /* @__PURE__ */ jsx("span", { className: "text-[#3E5A3A] underline underline-offset-4", children: "browse" })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-[#151915]/55", children: active.hint })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex min-h-[38px] flex-wrap items-center gap-2 px-1 text-[13px] text-[#151915]/70", children: [
          (tool === "compress" || tool === "convert") && /* @__PURE__ */ jsxs(Fragment, { children: [
            fromChip,
            /* @__PURE__ */ jsx(ArrowRight, { size: 14, className: "text-[#151915]/40" }),
            /* @__PURE__ */ jsx("select", { "aria-label": "Output format", value: fmt, onChange: (e) => setFmt(e.target.value), className: selectCls, children: fmtOptions.map((f) => /* @__PURE__ */ jsx("option", { value: f, children: OUT_LABEL[f] }, f)) }),
            tool === "compress" && /* @__PURE__ */ jsxs("label", { className: "ml-1 flex items-center gap-2", children: [
              /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Quality" }),
              /* @__PURE__ */ jsx("input", { type: "range", min: 10, max: 100, step: 5, value: quality, onChange: (e) => setQuality(+e.target.value), className: "w-24 accent-[#3E5A3A] sm:w-28" }),
              /* @__PURE__ */ jsxs("span", { className: "w-14 tabular-nums", children: [
                "Q ",
                quality
              ] })
            ] })
          ] }),
          tool === "upscale" && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("span", { className: "inline-flex rounded-full bg-[#151915]/[0.06] p-0.5", role: "radiogroup", "aria-label": "Upscale factor", children: [2, 4].map((s) => /* @__PURE__ */ jsxs("button", { type: "button", role: "radio", "aria-checked": scale === s, onClick: () => setScale(s), className: `rounded-full px-3.5 py-1 text-[13px] font-semibold transition ${scale === s ? "bg-white shadow-sm" : "text-[#151915]/60"}`, children: [
              s,
              "×"
            ] }, s)) }),
            /* @__PURE__ */ jsx("span", { children: "Real-ESRGAN, on your device" })
          ] }),
          tool === "pdf" && /* @__PURE__ */ jsx("span", { children: "Pages as cards: reorder, rotate, delete, merge, split, compress" }),
          tool === "docs" && /* @__PURE__ */ jsx("span", { children: "PDF ↔ EPUB, DOCX, Markdown, HTML, TXT" })
        ] }),
        /* @__PURE__ */ jsxs("button", { type: "button", onClick: open, disabled: busy, className: "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-[15px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] disabled:opacity-70", children: [
          busy ? "Opening…" : "Open in Dotboard",
          /* @__PURE__ */ jsx("span", { className: "grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5", children: /* @__PURE__ */ jsx(ArrowRight, { size: 15, strokeWidth: 2.2 }) })
        ] })
      ] }),
      err && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-2 px-1 text-[13px] text-[#9a3b2a]", children: err })
    ] }, tool)
  ] });
}
function HeroFloats() {
  return /* @__PURE__ */ jsxs("div", { "aria-hidden": true, className: "pointer-events-none absolute inset-0 hidden lg:block", children: [
    /* @__PURE__ */ jsxs("div", { className: "lp-glass lp-float absolute top-[56%] right-[12%] w-[220px] xl:right-[16%] rounded-2xl p-3 text-left", style: {
      animationDuration: "12s"
    }, children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-[12px] font-semibold", children: [
        /* @__PURE__ */ jsx("span", { children: "photo.png" }),
        /* @__PURE__ */ jsx("span", { className: "tabular-nums text-[#151915]/55", children: "4.2 MB" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "relative my-2 flex h-6 items-center", children: [
        /* @__PURE__ */ jsx("svg", { className: "absolute inset-0 h-full w-full", viewBox: "0 0 200 24", preserveAspectRatio: "none", children: /* @__PURE__ */ jsx("path", { d: "M0 12 H200", stroke: "#E9B949", strokeWidth: "3", fill: "none", className: "wire-flow", vectorEffect: "non-scaling-stroke" }) }),
        /* @__PURE__ */ jsx("span", { className: "relative mx-auto rounded-full bg-[#ffe17c] px-2.5 py-0.5 text-xs font-semibold shadow-[0_6px_18px_-6px_rgba(200,150,20,0.6)]", children: "−78%" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-[12px] font-semibold", children: [
        /* @__PURE__ */ jsx("span", { children: "photo.webp" }),
        /* @__PURE__ */ jsx("span", { className: "tabular-nums text-[#3E5A3A]", children: "920 KB" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "lp-glass lp-float-b absolute top-[28%] right-8 flex items-center gap-3 rounded-2xl py-2.5 pr-4 pl-2.5", style: {
      animationDuration: "14s"
    }, children: [
      /* @__PURE__ */ jsx("span", { className: "grid h-9 w-9 place-items-center rounded-xl bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(ImageUpscale, { size: 17 }) }),
      /* @__PURE__ */ jsxs("div", { className: "text-left", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[13px] font-semibold leading-tight", children: "AI Upscale 4×" }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#151915]/55", children: "on device" })
      ] })
    ] })
  ] });
}
function Port({
  side
}) {
  const pos = {
    l: "-left-[6px] top-1/2 -translate-y-1/2",
    r: "-right-[6px] top-1/2 -translate-y-1/2",
    t: "left-1/2 -top-[6px] -translate-x-1/2",
    b: "left-1/2 -bottom-[6px] -translate-x-1/2"
  }[side];
  return /* @__PURE__ */ jsx("span", { "aria-hidden": true, className: `absolute ${pos} h-3 w-3 rounded-full border-2 border-white bg-[#E9B949] shadow` });
}
function Thumb({
  tone = "a"
}) {
  return /* @__PURE__ */ jsxs("div", { "aria-hidden": true, className: `relative h-24 overflow-hidden rounded-xl sm:h-28 ${tone === "a" ? "bg-gradient-to-b from-[#cfe0e4] via-[#e8ecdf] to-[#a9c08e]" : "bg-gradient-to-b from-[#d6e4e6] via-[#eef0e6] to-[#b5c99c]"}`, children: [
    /* @__PURE__ */ jsx("div", { className: "absolute right-4 top-3 h-5 w-5 rounded-full bg-[#fff6d6]" }),
    /* @__PURE__ */ jsxs("svg", { viewBox: "0 0 200 60", preserveAspectRatio: "none", className: "absolute inset-x-0 bottom-0 h-1/2 w-full", children: [
      /* @__PURE__ */ jsx("path", { d: "M0 40 C40 20 70 30 100 34 S160 18 200 30 V60 H0Z", fill: "#8fae78", opacity: ".7" }),
      /* @__PURE__ */ jsx("path", { d: "M0 50 C50 34 90 46 130 42 S180 36 200 44 V60 H0Z", fill: "#6f9260" })
    ] })
  ] });
}
function YellowWire({
  vertical = false
}) {
  return /* @__PURE__ */ jsxs("div", { className: `relative flex items-center justify-center ${vertical ? "h-20 w-full" : "h-full min-w-[120px] flex-1"}`, "aria-hidden": true, children: [
    vertical ? /* @__PURE__ */ jsx("svg", { className: "absolute inset-0 h-full w-full", viewBox: "0 0 20 80", preserveAspectRatio: "none", children: /* @__PURE__ */ jsx("path", { d: "M10 0 V80", stroke: "#E9B949", strokeWidth: "3", fill: "none", className: "wire-flow", vectorEffect: "non-scaling-stroke" }) }) : /* @__PURE__ */ jsx("svg", { className: "absolute inset-0 h-full w-full", viewBox: "0 0 200 40", preserveAspectRatio: "none", children: /* @__PURE__ */ jsx("path", { d: "M0 20 C70 20 130 20 200 20", stroke: "#E9B949", strokeWidth: "3", fill: "none", className: "wire-flow", vectorEffect: "non-scaling-stroke" }) }),
    /* @__PURE__ */ jsx("span", { className: "relative rounded-full bg-[#ffe17c] px-3 py-1 text-sm font-semibold text-[#151915] shadow-[0_6px_18px_-6px_rgba(200,150,20,0.6)] ring-4 ring-[#F7F6F1]/70", children: "−78%" })
  ] });
}
function PrivacyStrip() {
  const items = [{
    icon: /* @__PURE__ */ jsx(CloudOff, { size: 18 }),
    label: "No uploads"
  }, {
    icon: /* @__PURE__ */ jsx(UserX, { size: 18 }),
    label: "No account needed"
  }, {
    icon: /* @__PURE__ */ jsx(Zap, { size: 18 }),
    label: "No waiting for uploads"
  }, {
    icon: /* @__PURE__ */ jsx(Gift, { size: 18 }),
    label: "Free core tools"
  }];
  return /* @__PURE__ */ jsx("section", { "aria-label": "Privacy facts", className: "px-5 sm:px-8", children: /* @__PURE__ */ jsx("ul", { className: "lp-reveal lp-card mx-auto grid max-w-5xl grid-cols-2 gap-y-4 rounded-3xl px-4 py-5 sm:px-8 md:grid-cols-4 md:divide-x md:divide-[#151915]/8", children: items.map((i) => /* @__PURE__ */ jsxs("li", { className: "flex items-center justify-center gap-2.5 px-2 text-[13px] font-medium sm:text-sm", children: [
    /* @__PURE__ */ jsx("span", { className: "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#3E5A3A]/10 text-[#3E5A3A]", children: i.icon }),
    i.label
  ] }, i.label)) }) });
}
function BentoCard({
  icon,
  title,
  children,
  className = "",
  visual
}) {
  return /* @__PURE__ */ jsxs("article", { className: `lp-reveal lp-card group flex flex-col overflow-hidden rounded-3xl p-6 transition hover:-translate-y-0.5 ${className}`, children: [
    /* @__PURE__ */ jsx("span", { className: "grid h-10 w-10 place-items-center rounded-xl border border-[#151915]/8 bg-[#F7F6F1] text-[#3E5A3A]", children: icon }),
    /* @__PURE__ */ jsx("h3", { className: "mt-5 text-lg font-semibold tracking-tight", children: title }),
    /* @__PURE__ */ jsx("div", { className: "mt-1.5 text-[14px] leading-relaxed text-[#151915]/65", children }),
    visual && /* @__PURE__ */ jsx("div", { className: "mt-6 flex-1", children: visual })
  ] });
}
function ConverterVisual() {
  return /* @__PURE__ */ jsxs("div", { className: "relative h-full min-h-[170px] overflow-hidden rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4", children: [
    /* @__PURE__ */ jsx("div", { className: "lp-dots absolute inset-0 opacity-[0.09]" }),
    /* @__PURE__ */ jsx("div", { className: "relative flex flex-wrap gap-2", children: ["JPG", "PNG", "WebP", "AVIF"].map((f, i) => /* @__PURE__ */ jsx("span", { className: `rounded-full px-3 py-1 text-xs font-semibold ${i === 3 ? "bg-[#151915] text-white" : "border border-[#151915]/10 bg-white"}`, children: f }, f)) }),
    /* @__PURE__ */ jsxs("div", { className: "relative mt-5 rounded-xl bg-white p-3.5 shadow-sm", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex justify-between text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-medium", children: "Quality" }),
        /* @__PURE__ */ jsx("span", { className: "tabular-nums text-[#151915]/60", children: "72" })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "mt-2 h-1.5 rounded-full bg-[#151915]/8", children: /* @__PURE__ */ jsx("div", { className: "relative h-full w-[72%] rounded-full bg-[#3E5A3A]", children: /* @__PURE__ */ jsx("span", { className: "absolute -top-[5px] -right-2 h-4 w-4 rounded-full border-2 border-[#3E5A3A] bg-white" }) }) }),
      /* @__PURE__ */ jsxs("div", { className: "mt-3.5 flex justify-between text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-medium", children: "Resize" }),
        /* @__PURE__ */ jsx("span", { className: "tabular-nums text-[#151915]/60", children: "1920 px wide" })
      ] })
    ] })
  ] });
}
function PdfVisual() {
  return /* @__PURE__ */ jsx("div", { className: "relative flex min-h-[130px] items-end justify-center gap-2 overflow-hidden rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4", children: [0, 1, 2, 3].map((i) => /* @__PURE__ */ jsxs("div", { className: `relative h-[92px] w-[66px] rounded-lg border border-[#151915]/10 bg-white p-2 shadow-sm ${i === 1 ? "-translate-y-2 rotate-[-6deg] ring-2 ring-[#E9B949]" : ""}`, children: [
    /* @__PURE__ */ jsx("div", { className: "h-1.5 w-8 rounded bg-[#151915]/15" }),
    /* @__PURE__ */ jsx("div", { className: "mt-1.5 h-1 w-10 rounded bg-[#151915]/8" }),
    /* @__PURE__ */ jsx("div", { className: "mt-1 h-1 w-9 rounded bg-[#151915]/8" }),
    /* @__PURE__ */ jsx("div", { className: "mt-1 h-1 w-10 rounded bg-[#151915]/8" }),
    /* @__PURE__ */ jsx("span", { className: "absolute right-1.5 bottom-1 text-[10px] text-[#151915]/40", children: i + 1 })
  ] }, i)) });
}
function ToolLinks({
  links
}) {
  return /* @__PURE__ */ jsx("span", { className: "mt-3 flex flex-wrap gap-x-4 gap-y-1.5", children: links.map(([href, label]) => /* @__PURE__ */ jsxs("a", { href, className: "inline-flex items-center gap-1 text-[13px] font-medium text-[#3E5A3A] hover:underline", children: [
    label,
    " ",
    /* @__PURE__ */ jsx(ArrowRight, { size: 13 })
  ] }, href)) });
}
const EXTRA_TOOLS = [{
  icon: /* @__PURE__ */ jsx(Frame, { size: 15 }),
  label: "Screen Frame"
}, {
  icon: /* @__PURE__ */ jsx(LayoutGrid, { size: 15 }),
  label: "Grid & Slide"
}, {
  icon: /* @__PURE__ */ jsx(Crop, { size: 15 }),
  label: "Multi Crop"
}, {
  icon: /* @__PURE__ */ jsx(Stamp, { size: 15 }),
  label: "Watermark"
}, {
  icon: /* @__PURE__ */ jsx(Palette, { size: 15 }),
  label: "Palette"
}, {
  icon: /* @__PURE__ */ jsx(Package, { size: 15 }),
  label: "Icon Pack"
}, {
  icon: /* @__PURE__ */ jsx(Images, { size: 15 }),
  label: "Web Image Set"
}, {
  icon: /* @__PURE__ */ jsx(Eraser, { size: 15 }),
  label: "Metadata Cleaner"
}, {
  icon: /* @__PURE__ */ jsx(EyeOff, { size: 15 }),
  label: "Screen Redact"
}, {
  icon: /* @__PURE__ */ jsx(Wand2, { size: 15 }),
  label: "Object Remover"
}, {
  icon: /* @__PURE__ */ jsx(QrCode, { size: 15 }),
  label: "QR Studio"
}];
function Bento() {
  return /* @__PURE__ */ jsxs("section", { id: "features", className: "scroll-mt-24 px-5 pt-24 pb-10 sm:px-8 sm:pt-32", children: [
    /* @__PURE__ */ jsx(SectionHead, { eyebrow: "Features", title: /* @__PURE__ */ jsxs(Fragment, { children: [
      "Everything in ",
      /* @__PURE__ */ jsx("em", { className: "text-[#3E5A3A]", children: "one board" })
    ] }), sub: "Each tool is a node. Drop files on the canvas, connect what you need, and watch the result appear next to the original." }),
    /* @__PURE__ */ jsxs("div", { className: "mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6", children: [
      /* @__PURE__ */ jsxs(BentoCard, { className: "lg:col-span-4", icon: /* @__PURE__ */ jsx(Image, { size: 19 }), title: "Image converter & compressor", visual: /* @__PURE__ */ jsx(ConverterVisual, {}), children: [
        "JPG, PNG, WebP and AVIF with a quality slider and resize. A yellow wire between the cards shows how much you saved. Exact size for forms: hit a KB limit or a size in cm, like",
        " ",
        /* @__PURE__ */ jsx("a", { href: "/resize-image-to-20kb", className: "font-medium text-[#3E5A3A] underline decoration-[#3E5A3A]/30 underline-offset-2 hover:decoration-[#3E5A3A]", children: "resize image to 20 KB" }),
        " ",
        "or a",
        " ",
        /* @__PURE__ */ jsx("a", { href: "/signature-resize", className: "font-medium text-[#3E5A3A] underline decoration-[#3E5A3A]/30 underline-offset-2 hover:decoration-[#3E5A3A]", children: "signature resize" }),
        ".",
        /* @__PURE__ */ jsx(ToolLinks, { links: [["/image-resizer-in-kb", "Image resizer in KB"], ["/compress-image", "Compress image"], ["/png-to-webp", "PNG to WebP"], ["/pan-card-photo-resizer", "PAN card photo"]] })
      ] }),
      /* @__PURE__ */ jsxs(BentoCard, { className: "lg:col-span-2", icon: /* @__PURE__ */ jsx(ImageUpscale, { size: 19 }), title: "AI image enhancer", visual: /* @__PURE__ */ jsxs("div", { className: "relative grid h-full min-h-[150px] grid-cols-2 overflow-hidden rounded-2xl border border-[#151915]/6", children: [
        /* @__PURE__ */ jsx("div", { className: "bg-[linear-gradient(135deg,#b9cfa6_25%,#9fbc8a_25%,#9fbc8a_50%,#b9cfa6_50%,#b9cfa6_75%,#9fbc8a_75%)] bg-[length:22px_22px]" }),
        /* @__PURE__ */ jsx("div", { className: "bg-gradient-to-br from-[#cfe0c0] via-[#a9c493] to-[#87a874]" }),
        /* @__PURE__ */ jsx("span", { className: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-3 py-1 text-xs font-semibold shadow", children: "2× · 4×" })
      ] }), children: [
        "Real-ESRGAN 2× and 4× upscaling plus auto enhance, running free in your browser.",
        /* @__PURE__ */ jsx(ToolLinks, { links: [["/ai-image-upscaler", "AI image upscaler"]] })
      ] }),
      /* @__PURE__ */ jsxs(BentoCard, { className: "lg:col-span-2", icon: /* @__PURE__ */ jsx(FileText, { size: 19 }), title: "Document converter", visual: /* @__PURE__ */ jsxs("div", { className: "flex min-h-[130px] flex-wrap content-center items-center justify-center gap-1.5 rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4", children: [
        /* @__PURE__ */ jsx("span", { className: "rounded-lg bg-[#151915] px-2.5 py-1 text-xs font-semibold text-white", children: "PDF" }),
        /* @__PURE__ */ jsx("span", { className: "text-[#E9B949]", children: "⇄" }),
        ["EPUB", "DOCX", "MD", "HTML", "TXT"].map((f) => /* @__PURE__ */ jsx("span", { className: "rounded-lg border border-[#151915]/10 bg-white px-2.5 py-1 text-xs font-semibold", children: f }, f)),
        /* @__PURE__ */ jsx("span", { className: "mt-1 w-full text-center text-[13px] text-[#151915]/60", children: "বাংলা · हिन्दी · தமிழ் · ไทย · Latin" })
      ] }), children: [
        "PDF to and from EPUB, DOCX, Markdown, HTML, TXT and images. PDFs in Bengali, Hindi, Tamil, Thai and Latin scripts work too.",
        /* @__PURE__ */ jsx(ToolLinks, { links: [["/word-to-pdf", "Word to PDF"], ["/pdf-to-epub", "PDF to EPUB"], ["/ocr-pdf", "OCR PDF"], ["/pdf-to-audio", "PDF to Audio"]] })
      ] }),
      /* @__PURE__ */ jsxs(BentoCard, { className: "lg:col-span-2", icon: /* @__PURE__ */ jsx(Files, { size: 19 }), title: "PDF toolkit", visual: /* @__PURE__ */ jsx(PdfVisual, {}), children: [
        "Every page becomes a card. Reorder, rotate, delete, merge, split and compress. Exact size: get a PDF under the limit a form asks for, like ",
        /* @__PURE__ */ jsx("a", { href: "/compress-pdf-100kb", className: "font-medium text-[#3E5A3A] underline decoration-[#3E5A3A]/30 underline-offset-2 hover:decoration-[#3E5A3A]", children: "compress PDF to 100 KB" }),
        ".",
        /* @__PURE__ */ jsx(ToolLinks, { links: [["/merge-pdf", "Merge PDF"], ["/split-pdf", "Split PDF"], ["/rotate-pdf", "Rotate PDF"]] })
      ] }),
      /* @__PURE__ */ jsx(BentoCard, { className: "lg:col-span-2", icon: /* @__PURE__ */ jsx(Workflow, { size: 19 }), title: "Batch pipelines", visual: /* @__PURE__ */ jsxs("div", { className: "flex min-h-[130px] items-center justify-between gap-2 rounded-2xl border border-[#151915]/6 bg-[#F7F6F1] p-4", children: [
        /* @__PURE__ */ jsx("div", { className: "relative h-14 w-12 shrink-0", children: [0, 1, 2].map((i) => /* @__PURE__ */ jsx("span", { className: "absolute h-11 w-9 rounded-md border border-[#151915]/10 bg-white shadow-sm", style: {
          left: i * 5,
          top: i * 4
        } }, i)) }),
        /* @__PURE__ */ jsx("span", { className: "h-[3px] flex-1 rounded bg-[#E9B949]" }),
        /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-xl bg-[#3E5A3A] px-3 py-2 text-xs font-semibold text-white", children: "Recipe" }),
        /* @__PURE__ */ jsx("span", { className: "h-[3px] flex-1 rounded bg-[#E9B949]" }),
        /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-xl border border-[#151915]/10 bg-white px-3 py-2 text-xs font-semibold", children: ".zip" })
      ] }), children: "Save any chain of nodes as a recipe, drop many files on it, and get back one ZIP." }),
      /* @__PURE__ */ jsx(BentoCard, { className: "lg:col-span-3", icon: /* @__PURE__ */ jsx(Link2, { size: 19 }), title: "Capture", children: "Paste a link to get its OG image in 16:9, page info, icons and HTML as separate pieces. X posts and accounts become styled cards." }),
      /* @__PURE__ */ jsx(BentoCard, { className: "md:col-span-2 lg:col-span-3", icon: /* @__PURE__ */ jsx(PenTool, { size: 19 }), title: "Design tools", children: "Text, shapes, lines, icons, the pen and images on an infinite dot grid, then export what you made." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "lp-reveal mx-auto mt-12 max-w-5xl text-center", children: [
      /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#151915]/60", children: "Plus creator and developer tools on the same board" }),
      /* @__PURE__ */ jsx("ul", { className: "mt-5 flex flex-wrap justify-center gap-2", children: EXTRA_TOOLS.map((t) => /* @__PURE__ */ jsxs("li", { className: "inline-flex items-center gap-2 rounded-full border border-[#151915]/8 bg-white px-3.5 py-2 text-[13px] font-medium shadow-[0_1px_2px_rgba(21,25,21,0.04)]", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[#3E5A3A]", children: t.icon }),
        t.label
      ] }, t.label)) })
    ] })
  ] });
}
function SplitRow({
  reverse,
  eyebrow,
  title,
  body,
  points,
  visual
}) {
  return /* @__PURE__ */ jsxs("div", { className: `mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16 ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`, children: [
    /* @__PURE__ */ jsxs("div", { className: "lp-reveal", children: [
      /* @__PURE__ */ jsx(Eyebrow, { children: eyebrow }),
      /* @__PURE__ */ jsx("h2", { className: "font-serif-display mt-5 text-[2.5rem] leading-[1.02] tracking-tight sm:text-[3.4rem]", children: title }),
      /* @__PURE__ */ jsx("p", { className: "mt-4 max-w-md text-[15px] leading-relaxed text-[#151915]/65 sm:text-base", children: body }),
      /* @__PURE__ */ jsx("ul", { className: "mt-6 space-y-2.5", children: points.map((p) => /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5 text-[15px]", children: [
        /* @__PURE__ */ jsx("span", { className: "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#3E5A3A] text-white", children: /* @__PURE__ */ jsx(Check, { size: 12, strokeWidth: 3 }) }),
        p
      ] }, p)) })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "lp-reveal", children: visual })
  ] });
}
function SavingsVisual() {
  return /* @__PURE__ */ jsxs("div", { className: "relative overflow-hidden rounded-[2rem] border border-[#151915]/8 bg-gradient-to-br from-[#eef1e6] via-[#F7F6F1] to-[#f4efd9] p-5 sm:p-8", children: [
    /* @__PURE__ */ jsx("div", { className: "lp-dots absolute inset-0 opacity-[0.1]" }),
    /* @__PURE__ */ jsxs("div", { className: "relative flex flex-col items-stretch gap-0 sm:flex-row sm:items-center", children: [
      /* @__PURE__ */ jsxs("div", { className: "lp-card relative rounded-2xl p-3 sm:w-[42%]", children: [
        /* @__PURE__ */ jsx(Thumb, {}),
        /* @__PURE__ */ jsx("p", { className: "mt-2.5 text-[13px] font-semibold", children: "photo.png" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-[#151915]/55", children: "4.2 MB" }),
        /* @__PURE__ */ jsx(Port, { side: "r" })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "relative hidden h-12 flex-1 sm:block", children: /* @__PURE__ */ jsx(YellowWire, {}) }),
      /* @__PURE__ */ jsx("div", { className: "sm:hidden", children: /* @__PURE__ */ jsx(YellowWire, { vertical: true }) }),
      /* @__PURE__ */ jsxs("div", { className: "lp-card relative rounded-2xl p-3 sm:w-[42%]", children: [
        /* @__PURE__ */ jsx(Thumb, { tone: "b" }),
        /* @__PURE__ */ jsx("p", { className: "mt-2.5 text-[13px] font-semibold", children: "photo.webp" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-[#151915]/55", children: "920 KB" }),
        /* @__PURE__ */ jsx(Port, { side: "l" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "relative mt-6 flex flex-wrap items-center gap-2 text-xs", children: [
      /* @__PURE__ */ jsx("span", { className: "rounded-full bg-white px-3 py-1.5 font-medium shadow-sm", children: "Convert · WebP" }),
      /* @__PURE__ */ jsx("span", { className: "rounded-full bg-white px-3 py-1.5 font-medium shadow-sm", children: "Quality 80" }),
      /* @__PURE__ */ jsx("span", { className: "rounded-full bg-[#151915] px-3 py-1.5 font-medium text-white", children: "4.2 MB → 920 KB" })
    ] })
  ] });
}
function PrivacyVisual() {
  return /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-[1.25fr_1fr]", children: [
    /* @__PURE__ */ jsxs("div", { className: "lp-card relative overflow-hidden rounded-[1.75rem] p-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-sm font-semibold", children: [
        /* @__PURE__ */ jsx(Laptop, { size: 16, className: "text-[#3E5A3A]" }),
        " This device"
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "relative mt-4 h-[200px] overflow-hidden rounded-2xl bg-[#F7F6F1]", children: [
        /* @__PURE__ */ jsx("div", { className: "lp-dots absolute inset-0 opacity-[0.14]" }),
        /* @__PURE__ */ jsxs("div", { className: "absolute top-5 left-4 w-[44%] rounded-xl bg-white p-2 shadow-sm", children: [
          /* @__PURE__ */ jsx("div", { className: "h-12 rounded-lg bg-gradient-to-b from-[#cfe0e4] to-[#a9c08e]" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[11px] font-semibold", children: "trip.jpg" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "absolute right-4 bottom-5 w-[44%] rounded-xl bg-white p-2 shadow-sm", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-1 p-1", children: [
            /* @__PURE__ */ jsx("div", { className: "h-1.5 w-3/4 rounded bg-[#151915]/15" }),
            /* @__PURE__ */ jsx("div", { className: "h-1 w-full rounded bg-[#151915]/8" }),
            /* @__PURE__ */ jsx("div", { className: "h-1 w-5/6 rounded bg-[#151915]/8" })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-[11px] font-semibold", children: "thesis.pdf" })
        ] }),
        /* @__PURE__ */ jsx("svg", { className: "absolute inset-0 h-full w-full", viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": true, children: /* @__PURE__ */ jsx("path", { d: "M48 40 C62 42, 38 66, 52 70", stroke: "#E9B949", strokeWidth: "2.5", fill: "none", vectorEffect: "non-scaling-stroke", className: "wire-flow" }) })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mt-3 text-xs text-[#151915]/55", children: "Rendered and processed in this browser tab." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "lp-card flex flex-col rounded-[1.75rem] p-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-sm font-semibold", children: [
        /* @__PURE__ */ jsx(Globe, { size: 16, className: "text-[#3E5A3A]" }),
        " Network"
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#151915]/15 px-4 py-8 text-center", children: [
        /* @__PURE__ */ jsx("span", { className: "font-serif-display text-5xl leading-none", children: "0 bytes" }),
        /* @__PURE__ */ jsx("span", { className: "mt-2 text-sm text-[#151915]/60", children: "of your files sent" })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mt-3 text-xs text-[#151915]/55", children: "No upload step, no server copy." })
    ] })
  ] });
}
function FeatureSplit() {
  return /* @__PURE__ */ jsxs("section", { "aria-label": "Why Dotboard", className: "space-y-24 px-5 py-20 sm:px-8 sm:py-28", children: [
    /* @__PURE__ */ jsx(SplitRow, { eyebrow: "Node canvas", title: /* @__PURE__ */ jsxs(Fragment, { children: [
      "Wire nodes, ",
      /* @__PURE__ */ jsx("em", { className: "text-[#3E5A3A]", children: "see the savings" })
    ] }), body: "Connect a file to a converter and the result lands right beside it. The yellow wire between them tells you exactly how much smaller it got.", points: ["Change the quality and see the new size", "Resize and convert in the same step", "Compare the original and the result side by side"], visual: /* @__PURE__ */ jsx(SavingsVisual, {}) }),
    /* @__PURE__ */ jsx(SplitRow, { reverse: true, eyebrow: "Privacy", title: /* @__PURE__ */ jsxs(Fragment, { children: [
      "Private ",
      /* @__PURE__ */ jsx("em", { className: "text-[#3E5A3A]", children: "by design" })
    ] }), body: "Dotboard does its work on your device. Your photos, PDFs and documents are read and written inside the browser, so there is nothing to upload and nothing stored on a server.", points: ["No upload queue, no waiting on a server", "No account, no sign-in", "The AI upscaler runs on your own hardware"], visual: /* @__PURE__ */ jsx(PrivacyVisual, {}) })
  ] });
}
function HowItWorks() {
  const steps = [{
    n: "01",
    title: "Drop a file on the board",
    body: "Drag in images, PDFs or documents, or paste a link. Each one becomes a card on the dot grid."
  }, {
    n: "02",
    title: "Connect a tool node",
    body: "Pull a wire to a converter, the upscaler, a PDF tool or a design tool. The result appears next to the original."
  }, {
    n: "03",
    title: "Export or save as a recipe",
    body: "Download what you made, or save the chain as a recipe and run it on many files at once."
  }];
  return /* @__PURE__ */ jsx("section", { id: "how", className: "scroll-mt-24 px-3 sm:px-6", children: /* @__PURE__ */ jsxs("div", { className: "relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-5 py-20 sm:rounded-[2.5rem] sm:px-10 sm:py-24", children: [
    /* @__PURE__ */ jsxs("div", { className: "absolute inset-0 -z-10", children: [
      /* @__PURE__ */ jsxs("picture", { children: [
        /* @__PURE__ */ jsx("source", { srcSet: "/landing/hero-hills.avif", type: "image/avif" }),
        /* @__PURE__ */ jsx("source", { srcSet: "/landing/hero-hills.webp", type: "image/webp" }),
        /* @__PURE__ */ jsx("img", { src: "/landing/hero-hills.png", alt: "", width: 1536, height: 1024, loading: "lazy", className: "h-full w-full scale-x-[-1] object-cover object-[50%_75%]" })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-[#F7F6F1]/35" })
    ] }),
    /* @__PURE__ */ jsx(SectionHead, { eyebrow: "How it works", title: "Three steps, one canvas" }),
    /* @__PURE__ */ jsx("ol", { className: "mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-3", children: steps.map((s) => /* @__PURE__ */ jsxs("li", { className: "lp-reveal lp-glass rounded-3xl p-6", children: [
      /* @__PURE__ */ jsx("span", { className: "font-serif-display text-5xl leading-none text-[#3E5A3A]", children: s.n }),
      /* @__PURE__ */ jsx("h3", { className: "mt-6 text-lg font-semibold tracking-tight", children: s.title }),
      /* @__PURE__ */ jsx("p", { className: "mt-2 text-[14px] leading-relaxed text-[#151915]/70", children: s.body })
    ] }, s.n)) })
  ] }) });
}
function BuiltFor() {
  const who = [{
    icon: /* @__PURE__ */ jsx(Palette, { size: 20 }),
    title: "Creators",
    body: "Shrink a set of photos for a post and add your watermark in the same pass."
  }, {
    icon: /* @__PURE__ */ jsx(Code, { size: 20 }),
    title: "Developers",
    body: "Make WebP and AVIF image sets, icon packs and a link's OG image for your site."
  }, {
    icon: /* @__PURE__ */ jsx(PenLine, { size: 20 }),
    title: "Bloggers",
    body: "Turn screenshots into light WebP files and frame them before they go in a post."
  }, {
    icon: /* @__PURE__ */ jsx(GraduationCap, { size: 20 }),
    title: "Students",
    body: "Convert a PDF to EPUB or Markdown, and merge or split lecture notes."
  }];
  return /* @__PURE__ */ jsxs("section", { id: "who", className: "scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32", children: [
    /* @__PURE__ */ jsx(SectionHead, { eyebrow: "Who it's for", title: /* @__PURE__ */ jsxs(Fragment, { children: [
      "Built for people who ",
      /* @__PURE__ */ jsx("em", { className: "text-[#3E5A3A]", children: "ship files" })
    ] }), sub: "If you convert, compress or tidy up files every week, Dotboard keeps it fast and on your own device." }),
    /* @__PURE__ */ jsx("div", { className: "mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4", children: who.map((w) => /* @__PURE__ */ jsxs("article", { className: "lp-reveal lp-card rounded-3xl p-6", children: [
      /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 place-items-center rounded-2xl bg-[#3E5A3A]/10 text-[#3E5A3A]", children: w.icon }),
      /* @__PURE__ */ jsx("h3", { className: "font-serif-display mt-6 text-3xl leading-none", children: w.title }),
      /* @__PURE__ */ jsx("p", { className: "mt-3 text-[14px] leading-relaxed text-[#151915]/65", children: w.body })
    ] }, w.title)) })
  ] });
}
const FAQS = [{
  q: "Are my files uploaded?",
  a: "No. Every file tool runs inside your browser tab, so your images, PDFs and documents stay on your device. The only tool that goes online is Capture, which fetches the public web page for a link you paste."
}, {
  q: "Is it free?",
  a: "Yes. The core tools are free to use and you don't need an account."
}, {
  q: "What formats does it handle?",
  a: "Images in JPG, PNG, WebP and AVIF. Documents as PDF, EPUB, DOCX, Markdown, HTML and TXT. PDFs in Bengali, Hindi, Tamil, Thai and Latin scripts are supported."
}, {
  q: "Does the AI run on my device?",
  a: "Yes. The Real-ESRGAN upscaler runs in your browser using your own hardware, so your images aren't sent anywhere. Big 4× upscales are quicker on a laptop or desktop."
}, {
  q: "Does it work on mobile?",
  a: "Yes, Dotboard opens in a modern mobile browser. Heavy jobs like large upscales or big batches run faster on a computer."
}];
function Faq() {
  return /* @__PURE__ */ jsxs("section", { id: "faq", className: "scroll-mt-24 px-5 pb-24 sm:px-8 sm:pb-32", children: [
    /* @__PURE__ */ jsx(SectionHead, { eyebrow: "FAQ", title: "Questions, answered" }),
    /* @__PURE__ */ jsx("div", { className: "mx-auto mt-12 max-w-3xl space-y-3", children: FAQS.map((f, i) => /* @__PURE__ */ jsxs("details", { open: i === 0, className: "lp-reveal lp-card group rounded-2xl px-5 py-1 sm:px-6", children: [
      /* @__PURE__ */ jsxs("summary", { className: "flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold sm:text-base", children: [
        f.q,
        /* @__PURE__ */ jsx("span", { className: "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F7F6F1] transition group-open:rotate-45", children: /* @__PURE__ */ jsx(Plus, { size: 16 }) })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "pb-5 text-[14px] leading-relaxed text-[#151915]/65 sm:text-[15px]", children: f.a })
    ] }, f.q)) })
  ] });
}
const CHIPS = [{
  t: "PNG",
  c: "inline-flex left-[6%] top-[14%]",
  f: "lp-float"
}, {
  t: "WEBP",
  c: "left-[16%] top-[44%] hidden sm:inline-flex",
  f: "lp-float-b"
}, {
  t: "AVIF",
  c: "left-[4%] top-[66%] hidden md:inline-flex",
  f: "lp-float-c"
}, {
  t: "PDF",
  c: "inline-flex right-[7%] top-[12%]",
  f: "lp-float-b"
}, {
  t: "EPUB",
  c: "right-[15%] top-[42%] hidden sm:inline-flex",
  f: "lp-float"
}, {
  t: "DOCX",
  c: "right-[5%] top-[64%] hidden md:inline-flex",
  f: "lp-float-c"
}, {
  t: "JPG",
  c: "left-[30%] top-[6%] hidden lg:inline-flex",
  f: "lp-float-c"
}, {
  t: "MD",
  c: "right-[30%] top-[8%] hidden lg:inline-flex",
  f: "lp-float"
}];
function FinalCtaAndFooter() {
  return /* @__PURE__ */ jsx(SiteFooterScene, { children: /* @__PURE__ */ jsxs("section", { "aria-labelledby": "cta-title", className: "relative px-5 pt-24 pb-40 text-center sm:px-8 sm:pt-32 sm:pb-52", children: [
    CHIPS.map((c) => /* @__PURE__ */ jsx("span", { "aria-hidden": true, className: `lp-glass absolute rounded-xl px-3 py-1.5 text-xs font-semibold tracking-wide ${c.c} ${c.f}`, children: c.t }, c.t)),
    /* @__PURE__ */ jsxs("div", { className: "lp-reveal relative mx-auto max-w-3xl", children: [
      /* @__PURE__ */ jsx(Eyebrow, { children: "Free to start · No account" }),
      /* @__PURE__ */ jsxs("h2", { id: "cta-title", className: "font-serif-display mt-6 text-[3rem] leading-[0.98] tracking-tight sm:text-7xl lg:text-[5.5rem]", children: [
        "Your files. Your device. ",
        /* @__PURE__ */ jsx("em", { className: "text-[#3E5A3A]", children: "Your board." })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mx-auto mt-5 max-w-md text-[15px] text-[#151915]/75 sm:text-base", children: "Open the canvas and drop in your first file. Nothing to install." }),
      /* @__PURE__ */ jsx("div", { className: "mt-8 flex justify-center", children: /* @__PURE__ */ jsx(PrimaryButton, { className: "!py-2.5 !pl-6 text-[15px]", children: "Open Dotboard" }) })
    ] })
  ] }) });
}
export {
  Home as component
};
