import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteFooterScene } from "~/landing/SiteFooter";
import { SiteHeader } from "~/landing/SiteHeader";
import { SITE_URL, TOOL_PAGES, type ToolCategory } from "~/landing/tool-pages";
import {
  Eyebrow,
  HeroImage,
  LANDING_HEAD_LINKS,
  useReveal,
} from "~/landing/ui";

const TITLE = "All Tools — Free PDF & Image Tools, No Upload | Dotboard";
const DESC =
  "Every free Dotboard tool in one place: compress PDFs to an exact size, merge, split, rotate, convert, OCR, turn text into handwriting or read it aloud, plus resizing images to an exact KB size, image compression, PNG to WebP, JPG to PNG, AI upscaling and metadata removal. Files never leave your device.";

const GROUPS: { id: ToolCategory; title: string; sub: string }[] = [
  {
    id: "compress",
    title: "Compress",
    sub: "Hit an exact file size for forms, exams and email.",
  },
  {
    id: "organize",
    title: "Organize",
    sub: "Put pages in the right order, the right way up, in the right file.",
  },
  {
    id: "convert",
    title: "Convert",
    sub: "Move between PDF, Word, images, EPUB and ZIP, write text out by hand, or listen to it.",
  },
  {
    id: "extract",
    title: "Extract",
    sub: "Get the text out of scanned pages.",
  },
  {
    id: "image-kb",
    title: "Image size (KB)",
    sub: "Get a photo or signature under an exact KB limit for online forms.",
  },
  {
    id: "image",
    title: "Image",
    sub: "Compress, convert, upscale and clean up photos and graphics.",
  },
];

export const Route = createFileRoute("/tools")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Dotboard" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: `${SITE_URL}/tools` },
      { property: "og:image", content: `${SITE_URL}/landing/hero-hills.png` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      ...LANDING_HEAD_LINKS,
      { rel: "canonical", href: `${SITE_URL}/tools` },
    ],
  }),
  component: ToolsHub,
});

function ToolsHub() {
  useReveal();
  return (
    <div className="lp font-inter min-h-screen overflow-x-clip bg-[#F7F6F1] text-[#151915] antialiased">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-24">
          <div aria-hidden className="absolute inset-0 -z-10">
            <HeroImage />
            <div className="absolute inset-0 bg-[#F7F6F1]/25" />
            <div className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-[#F7F6F1]/85 via-[#F7F6F1]/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[#F7F6F1]" />
          </div>
          <div className="mx-auto max-w-2xl px-5 text-center sm:px-8">
            <Eyebrow>Free · No sign-up · Files never leave your device</Eyebrow>
            <h1 className="font-serif-display mt-5 text-[2.75rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl">
              All tools
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#151915]/75 sm:text-lg">
              Pick a tool, drop your file, and Dotboard opens with it already
              wired. Everything runs in your browser.
            </p>
          </div>
        </section>
        <div className="mx-auto flex max-w-5xl flex-col gap-14 px-5 pb-20 sm:px-8 sm:pb-28">
          {GROUPS.map((g) => {
            const pages = TOOL_PAGES.filter((p) => p.category === g.id);
            if (!pages.length) return null;
            return (
              <section
                key={g.id}
                id={g.id}
                aria-labelledby={`${g.id}-h`}
                className="scroll-mt-24"
              >
                <h2
                  id={`${g.id}-h`}
                  className="font-serif-display text-[2.2rem] leading-[1.04] tracking-tight sm:text-5xl"
                >
                  {g.title}
                </h2>
                <p className="mt-2 text-[15px] text-[#151915]/65">{g.sub}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {pages.map((p) => (
                    <li key={p.path}>
                      <a
                        href={p.path}
                        className="lp-glass group flex h-full items-start justify-between gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5"
                      >
                        <span>
                          <span className="block font-semibold tracking-tight">
                            {p.name}
                          </span>
                          <span className="mt-1 block text-[14px] leading-relaxed text-[#151915]/65">
                            {p.blurb}
                          </span>
                        </span>
                        <ArrowRight
                          size={16}
                          className="mt-1 shrink-0 text-[#3E5A3A] transition group-hover:translate-x-0.5"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
      <SiteFooterScene />
    </div>
  );
}
