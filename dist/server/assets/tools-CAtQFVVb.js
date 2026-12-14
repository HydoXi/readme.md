import { jsxs, jsx } from "react/jsx-runtime";
import { ArrowRight } from "lucide-react";
import { u as useReveal, S as SiteHeader, H as HeroImage, E as Eyebrow, a as SiteFooterScene } from "./router-BoTkZiZz.js";
import { T as TOOL_PAGES } from "./tool-pages-DgMsmkar.js";
import "@tanstack/react-router";
import "react";
import "../server.js";
import "node:async_hooks";
import "h3-v2";
import "@tanstack/router-core";
import "seroval";
import "@tanstack/history";
import "@tanstack/router-core/ssr/client";
import "@tanstack/router-core/ssr/server";
import "@tanstack/react-router/ssr/server";
const GROUPS = [{
  id: "compress",
  title: "Compress",
  sub: "Hit an exact file size for forms, exams and email."
}, {
  id: "organize",
  title: "Organize",
  sub: "Put pages in the right order, the right way up, in the right file."
}, {
  id: "convert",
  title: "Convert",
  sub: "Move between PDF, Word, images, EPUB and ZIP, write text out by hand, or listen to it."
}, {
  id: "extract",
  title: "Extract",
  sub: "Get the text out of scanned pages."
}, {
  id: "image-kb",
  title: "Image size (KB)",
  sub: "Get a photo or signature under an exact KB limit for online forms."
}, {
  id: "image",
  title: "Image",
  sub: "Compress, convert, upscale and clean up photos and graphics."
}];
function ToolsHub() {
  useReveal();
  return /* @__PURE__ */ jsxs("div", { className: "lp font-inter min-h-screen overflow-x-clip bg-[#F7F6F1] text-[#151915] antialiased", children: [
    /* @__PURE__ */ jsx(SiteHeader, {}),
    /* @__PURE__ */ jsxs("main", { children: [
      /* @__PURE__ */ jsxs("section", { className: "relative isolate overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-24", children: [
        /* @__PURE__ */ jsxs("div", { "aria-hidden": true, className: "absolute inset-0 -z-10", children: [
          /* @__PURE__ */ jsx(HeroImage, {}),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-[#F7F6F1]/25" }),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-[#F7F6F1]/85 via-[#F7F6F1]/40 to-transparent" }),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[#F7F6F1]" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mx-auto max-w-2xl px-5 text-center sm:px-8", children: [
          /* @__PURE__ */ jsx(Eyebrow, { children: "Free · No sign-up · Files never leave your device" }),
          /* @__PURE__ */ jsx("h1", { className: "font-serif-display mt-5 text-[2.75rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl", children: "All tools" }),
          /* @__PURE__ */ jsx("p", { className: "mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-lg", children: "Pick a tool, drop your file, and Dotboard opens with it already wired. Everything runs in your browser." })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "mx-auto flex max-w-5xl flex-col gap-14 px-5 pb-20 sm:px-8 sm:pb-28", children: GROUPS.map((g) => {
        const pages = TOOL_PAGES.filter((p) => p.category === g.id);
        if (!pages.length) return null;
        return /* @__PURE__ */ jsxs("section", { id: g.id, "aria-labelledby": `${g.id}-h`, className: "scroll-mt-24", children: [
          /* @__PURE__ */ jsx("h2", { id: `${g.id}-h`, className: "font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl", children: g.title }),
          /* @__PURE__ */ jsx("p", { className: "mt-2 text-[15px] text-[#151915]/65", children: g.sub }),
          /* @__PURE__ */ jsx("ul", { className: "mt-6 grid gap-3 sm:grid-cols-2", children: pages.map((p) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", { href: p.path, className: "lp-glass group flex h-full items-start justify-between gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5", children: [
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("span", { className: "block font-semibold tracking-tight", children: p.name }),
              /* @__PURE__ */ jsx("span", { className: "mt-1 block text-[14px] leading-relaxed text-[#151915]/65", children: p.blurb })
            ] }),
            /* @__PURE__ */ jsx(ArrowRight, { size: 16, className: "mt-1 shrink-0 text-[#3E5A3A] transition group-hover:translate-x-0.5" })
          ] }) }, p.path)) })
        ] }, g.id);
      }) })
    ] }),
    /* @__PURE__ */ jsx(SiteFooterScene, {})
  ] });
}
export {
  ToolsHub as component
};
