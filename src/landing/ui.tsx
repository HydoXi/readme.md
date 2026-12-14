// Shared landing-page building blocks, used by the home page and the SEO tool pages.
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/** Landing fonts + hero image preload; every landing-style route adds these to its head. */
export const LANDING_HEAD_LINKS = [
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap",
  },
  { rel: "preload", as: "image", href: "/landing/hero-hills.avif", type: "image/avif" },
];

export function useReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".lp-reveal"));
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
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      root.classList.remove("lp-reveal-on");
    };
  }, []);
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="grid h-7 w-7 grid-cols-2 place-items-center gap-[3px] rounded-lg bg-[#151915] p-[6px]" aria-hidden>
        <span className="h-[5px] w-[5px] rounded-full bg-[#ffe17c]" />
        <span className="h-[5px] w-[5px] rounded-full bg-white/80" />
        <span className="h-[5px] w-[5px] rounded-full bg-white/80" />
        <span className="h-[5px] w-[5px] rounded-full bg-white/80" />
      </span>
      <span className="font-serif-display text-[1.6rem] leading-none tracking-tight">Dotboard</span>
    </span>
  );
}

export function PrimaryButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <Link
      to="/app"
      className={`group inline-flex items-center gap-2 rounded-full bg-[#151915] py-2 pr-2 pl-5 text-sm font-medium text-white shadow-[0_10px_30px_-12px_rgba(21,25,21,0.6)] transition hover:bg-[#3E5A3A] ${className}`}
    >
      {children}
      <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#151915] transition group-hover:translate-x-0.5">
        <ArrowRight size={15} strokeWidth={2.2} />
      </span>
    </Link>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-[#151915]/10 bg-white/70 px-3.5 py-1 text-xs font-medium text-[#3E5A3A] backdrop-blur ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#E9B949]" />
      {children}
    </span>
  );
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (Math.round(n / 1024) < 1000) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function HeroImage() {
  return (
    <picture>
      <source srcSet="/landing/hero-hills.avif" type="image/avif" />
      <source srcSet="/landing/hero-hills.webp" type="image/webp" />
      <img
        src="/landing/hero-hills.png"
        alt=""
        width={1536}
        height={1024}
        fetchPriority="high"
        className="h-full w-full object-cover object-bottom"
      />
    </picture>
  );
}
