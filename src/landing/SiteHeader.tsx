// Shared header for the landing page, /tools and every SEO tool page: full-width bar, transparent at the top,
// frosted once the page scrolls. Links are absolute ("/#faq") so they work from any page.
import { useEffect, useState } from "react";
import { Logo, PrimaryButton } from "./ui";

const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/tools", label: "All tools" },
  { href: "/#how", label: "How it works" },
  { href: "/#who", label: "Who it's for" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    // Hide while scrolling down, show as soon as the user scrolls up. Small threshold avoids jitter
    // (and iOS rubber-band bounce); always shown near the very top.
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
  return (
    <header
      onFocusCapture={() => setHidden(false)}
      className={`fixed inset-x-0 top-0 z-50 border-b px-3 transition-[transform,background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-out will-change-transform motion-reduce:transition-none sm:px-6 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      } ${
        scrolled
          ? "border-[#151915]/10 bg-[#F7F6F1]/90 shadow-[0_10px_30px_-22px_rgba(21,25,21,0.4)] backdrop-blur-xl backdrop-saturate-150"
          : "border-transparent bg-transparent"
      }`}
    >
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-3 transition-[padding] duration-300 ${scrolled ? "py-2.5" : "py-4 sm:py-5"}`}
      >
        <a href="/" aria-label="Dotboard home" className="rounded-full">
          <Logo />
        </a>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="rounded-full px-4 py-1.5 text-sm font-medium text-[#151915]/80 transition hover:bg-white/50 hover:text-[#151915]"
            >
              {n.label}
            </a>
          ))}
        </nav>
        <PrimaryButton className="shrink-0 whitespace-nowrap !py-1.5 !pl-4 md:!py-2 md:!pl-5">
          Open Dotboard
        </PrimaryButton>
      </div>
    </header>
  );
}
