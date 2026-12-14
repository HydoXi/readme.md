// Shared footer for the landing page, /tools and every SEO tool page.
// Brand block + one clear way to every tool (/tools) + three intent groups of four links. Discovery beyond these is /tools' job.
import { Laptop } from "lucide-react";
import type { ReactNode } from "react";
import { Logo, PrimaryButton } from "./ui";

// Kept in sync with TOOL_PAGES.length (not imported, so the landing bundle stays small).
const TOOL_COUNT = 53;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#3E5A3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F1]";

const GROUPS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "PDF",
    links: [
      { href: "/reduce-pdf-file-size", label: "Compress PDF" },
      { href: "/merge-pdf", label: "Merge PDF" },
      { href: "/split-pdf", label: "Split PDF" },
      { href: "/ocr-pdf", label: "OCR PDF" },
    ],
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
        label: "YouTube thumbnail downloader",
      },
    ],
  },
  {
    title: "Size limits",
    links: [
      { href: "/image-resizer-in-kb", label: "Image resizer in KB" },
      { href: "/photo-size-100-kb", label: "Photo to 100 KB" },
      { href: "/signature-resize", label: "Signature resize" },
      { href: "/pan-card-photo-resizer", label: "PAN card photo resizer" },
    ],
  },
];

/**
 * Footer with the valley landscape behind it, used on every page. `children` (e.g. the landing CTA) sit above the
 * footer card on the landscape; without them a spacer keeps the landscape visible. The image is tiny (20 KB AVIF)
 * and loads eagerly at low priority: `loading="lazy"` made it start only as the footer neared the viewport,
 * so it visibly popped in on the long landing page.
 */
export function SiteFooterScene({ children }: { children?: ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-10">
        <picture>
          <source srcSet="/landing/footer-valley.avif" type="image/avif" />
          <source srcSet="/landing/footer-valley.webp" type="image/webp" />
          <img
            src="/landing/footer-valley.png"
            alt=""
            width={1536}
            height={1024}
            fetchPriority="low"
            decoding="async"
            className="h-full w-full object-cover object-[50%_60%]"
          />
        </picture>
        <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#F7F6F1] via-[#F7F6F1]/70 to-transparent" />
      </div>
      {children ?? <div className="h-28 sm:h-40" />}
      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative px-3 pb-3 sm:px-6 sm:pb-6">
      <div className="lp-glass mx-auto max-w-7xl rounded-[1.75rem] px-5 py-8 sm:px-10 sm:py-10 lg:px-14">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
          <div className="max-w-[20rem]">
            <Logo />
            <p className="mt-3 text-sm leading-relaxed text-[#151915]/70">
              A node-based creative toolbox that runs in your browser. Your
              files never leave your device.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <PrimaryButton className={FOCUS}>Open Dotboard</PrimaryButton>
              <a
                href="/tools"
                className={`inline-flex min-h-11 items-center rounded text-sm font-medium text-[#151915] underline decoration-[#151915]/20 underline-offset-4 transition hover:text-[#3E5A3A] hover:decoration-[#3E5A3A] ${FOCUS}`}
              >
                Browse all {TOOL_COUNT} tools →
              </a>
              <a
                href="/#faq"
                className={`inline-flex min-h-11 items-center rounded text-sm text-[#151915]/60 transition hover:text-[#3E5A3A] ${FOCUS}`}
              >
                FAQ
              </a>
            </div>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-12 lg:gap-x-16"
          >
            {GROUPS.map((g) => (
              <div key={g.title} className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-[#151915]/50 uppercase">
                  {g.title}
                </p>
                <ul className="mt-2 text-sm">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        className={`flex min-h-11 items-center rounded py-1 leading-snug text-[#151915]/80 transition hover:text-[#3E5A3A] sm:min-h-0 sm:py-1.5 ${FOCUS}`}
                      >
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-[#151915]/10 pt-5 text-xs text-[#151915]/60 sm:flex-row sm:justify-between">
          <span>© 2026 Dotboard</span>
          <span className="inline-flex items-center gap-1.5">
            <Laptop size={13} /> Everything runs locally in your browser
          </span>
        </div>
      </div>
    </footer>
  );
}
