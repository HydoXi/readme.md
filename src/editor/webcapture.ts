import { createServerFn } from "@tanstack/react-start";

export type WebIcon = { src: string; label: string };
export type WebCapture = {
  url: string;
  host: string;
  title: string;
  description: string;
  siteName: string;
  og: { src: string; w: number; h: number } | null;
  icons: WebIcon[];
  html: string;
  /** ms spent per phase, for diagnosing slow captures */
  timings?: Record<string, number>;
};

// Heavy pages: skip video/media, ads, trackers and embedded players — they never matter for
// metadata but can keep the page busy for many seconds.
const BLOCK_TYPES = new Set(["media", "websocket", "eventsource", "ping", "texttrack", "manifest", "prefetch", "cspviolationreport"]);
const BLOCK_HOSTS =
  /(^|\.)(doubleclick\.net|googlesyndication\.com|googletagservices\.com|googletagmanager\.com|google-analytics\.com|googleadservices\.com|adservice\.google\.[a-z.]+|imasdk\.googleapis\.com|amazon-adsystem\.com|adnxs\.com|adsrvr\.org|taboola\.com|outbrain\.com|criteo\.(com|net)|scorecardresearch\.com|chartbeat\.(com|net)|hotjar\.com|segment\.(io|com)|facebook\.net|quantserve\.com|quantcount\.com|moatads\.com|pubmatic\.com|rubiconproject\.com|openx\.net|casalemedia\.com|indexww\.com|krxd\.net|bluekai\.com|demdex\.net|omtrdc\.net|nr-data\.net|newrelic\.com|sentry\.io|sentry-cdn\.com|optimizely\.com|permutive\.(com|app)|parsely\.com|parse\.ly|brightcove\.(com|net)|jwplayer\.com|jwpcdn\.com|jwpltx\.com|connatix\.com|teads\.tv|sharethrough\.com|mediavine\.com|adsafeprotected\.com|doubleverify\.com|everesttech\.net|clarity\.ms|bat\.bing\.com|concert\.io|concertads-configs\.vox-cdn\.com|tinypass\.com|piano\.io|cxense\.com|ntv\.io|nativo\.com|zemanta\.com|yieldmo\.com|33across\.com|sharethis\.com|addthis\.com|tiktok\.com|ads-twitter\.com|analytics\.twitter\.com|licdn\.com|snap\.licdn\.com|pinimg\.com\/ct|branch\.io|onesignal\.com|pushly\.com|vidible\.tv|playwire\.com|primis\.tech|ex\.co|anyclip\.com|vimeocdn\.com|player\.vimeo\.com|youtube\.com|youtube-nocookie\.com|googlevideo\.com|cdn\.ampproject\.org\/v0\/amp-ad|confiant-integrations\.net|liadm\.com|rlcdn\.com|adform\.net|smartadserver\.com|serving-sys\.com|2mdn\.net|id5-sync\.com|crwdcntrl\.net|tapad\.com|agkn\.com|mathtag\.com|bidswitch\.net|lijit\.com|sonobi\.com|gumgum\.com|kargo\.com|triplelift\.com|3lift\.com|media\.net|amplitude\.com|mixpanel\.com|heap(analytics)?\.(io|com)|fullstory\.com|mouseflow\.com|crazyegg\.com|quantummetric\.com)$/i;
// Size limits keep each JSON response (base64 inflates by ~1/3) well under the
// serverless response-body limit.
const MAX_IMG = 500_000;
const MAX_ICON = 60_000;
const MAX_HTML = 200_000;
// The public site's proxy drops requests at 30s, so the whole capture (including a
// browser fallback) must finish well before that.
const BUDGET_MS = 22_000;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 DotboardCapture/1.0";
const PACK_URL =
  process.env.CHROMIUM_PACK_URL ?? "https://github.com/Sparticuz/chromium/releases/download/v153.0.0/chromium-v153.0.0-pack.x64.tar";

const isPrivateIp = (ip: string) =>
  /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) ||
  ip === "::1" || ip === "::" || /^f[cd]/i.test(ip) || /^fe80/i.test(ip) || /^::ffff:(127|10|192\.168|169\.254)\./i.test(ip);

async function safeUrl(raw: string): Promise<URL | null> {
  let s = raw.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!host.includes(".") || /\.(local|internal|localhost)$/i.test(host) || host === "localhost") return null;
  try {
    const { lookup } = await import("node:dns/promises");
    const addrs = await lookup(host, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}

// Variable specifiers keep the bundler from pulling these server-only packages into the client build.
const PPTR_PKG = "puppeteer-core";
const CHROMIUM_PKG = "@sparticuz/chromium-min";

async function launchBrowser(): Promise<import("puppeteer-core").Browser> {
  // Server-only: lets the client bundle drop puppeteer entirely.
  if (!import.meta.env.SSR) throw new Error("capture runs on the server only");
  const puppeteer = (await import(/* @vite-ignore */ PPTR_PKG)).default;
  const serverless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const { existsSync } = await import("node:fs");
  const local = [
    process.env.CHROMIUM_PATH,
    "/usr/local/bin/chromium",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((p) => p && existsSync(p));
  if (!serverless && local) {
    return puppeteer.launch({
      executablePath: local,
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--hide-scrollbars", "--mute-audio"],
    });
  }
  const chromium = (await import(/* @vite-ignore */ CHROMIUM_PKG)).default;
  return puppeteer.launch({
    executablePath: await chromium.executablePath(PACK_URL),
    headless: true,
    args: chromium.args,
  });
}


async function imageToDataUrl(url: string, max = MAX_IMG, timeout = 5_000): Promise<{ src: string; type: string } | null> {
  try {
    if (timeout < 500) return null;
    const u = await safeUrl(url);
    if (!u) return null;
    const res = await fetch(u, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(timeout) });
    if (!res.ok) return null;
    if (Number(res.headers.get("content-length") ?? 0) > max) {
      void res.body?.cancel().catch(() => {});
      return null;
    }
    let type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!type.startsWith("image/")) {
      if (/\.ico(\?|$)/i.test(u.pathname)) type = "image/x-icon";
      else if (/\.svg(\?|$)/i.test(u.pathname)) type = "image/svg+xml";
      else return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > max) return null;
    return { src: `data:${type};base64,${buf.toString("base64")}`, type };
  } catch {
    return null;
  }
}

// Resolve with `fallback` if `p` hasn't settled within `ms` (never rejects).
function within<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  if (ms <= 0) {
    p.catch(() => {});
    return Promise.resolve(fallback);
  }
  let t: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p.catch(() => fallback),
    new Promise<T>((r) => {
      t = setTimeout(() => r(fallback), ms);
    }),
  ]).finally(() => clearTimeout(t));
}


// --- Fast path: plain HTTP fetch of the page HTML (no browser) ---------------------------

type RawMeta = { title: string; description: string; siteName: string; og: string; ogW: number; ogH: number; icons: { href: string; label: string }[] };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
function decodeEntities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16) || 32);
    if (k.startsWith("#")) return String.fromCodePoint(Number(k.slice(1)) || 32);
    return ENTITIES[k] ?? m;
  });
}

function parseAttrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-z_:][-a-z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gi;
  let m: RegExpExecArray | null;
  const body = tag.replace(/^<\s*[a-z]+/i, "").replace(/\/?>$/, "");
  while ((m = re.exec(body))) out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "").trim();
  return out;
}

function parseMeta(html: string, base: string): RawMeta {
  const head = html.slice(0, 600_000);
  const metas = new Map<string, string>();
  for (const t of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = parseAttrs(t);
    const key = (a.property || a.name || a.itemprop || "").toLowerCase();
    if (key && a.content && !metas.has(key)) metas.set(key, a.content);
  }
  const abs = (u: string) => {
    try {
      return new URL(u, base).href;
    } catch {
      return "";
    }
  };
  let baseHref = base;
  const baseTag = head.match(/<base\b[^>]*>/i);
  if (baseTag) baseHref = abs(parseAttrs(baseTag[0]).href || "") || base;
  const icons: RawMeta["icons"] = [];
  for (const t of head.match(/<link\b[^>]*>/gi) ?? []) {
    const a = parseAttrs(t);
    const rel = (a.rel || "").toLowerCase();
    if (!a.href || !/(^|\s)(icon|shortcut icon|apple-touch-icon|apple-touch-icon-precomposed|mask-icon)(\s|$)/.test(rel)) continue;
    let href = "";
    try {
      href = new URL(a.href, baseHref).href;
    } catch {}
    if (href) icons.push({ href, label: [a.rel, a.sizes].filter(Boolean).join(" · ") });
  }
  const g = (...k: string[]) => k.map((x) => metas.get(x) ?? "").find(Boolean) ?? "";
  const titleTag = decodeEntities(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const ogRaw = g("og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src");
  return {
    title: g("og:title") || titleTag || g("twitter:title"),
    description: g("og:description", "description", "twitter:description"),
    siteName: g("og:site_name", "application-name"),
    og: ogRaw ? (() => { try { return new URL(ogRaw, baseHref).href; } catch { return ""; } })() : "",
    ogW: Number(g("og:image:width")) || 0,
    ogH: Number(g("og:image:height")) || 0,
    icons,
  };
}

/** Fetch the page HTML directly (follows redirects, re-checking each hop is public). */
async function fetchHtml(target: URL, timeout: number): Promise<{ html: string; url: string } | { status: number } | null> {
  const deadline = Date.now() + timeout;
  let u = target;
  try {
    for (let hop = 0; hop < 6; hop++) {
      const res = await fetch(u, {
        redirect: "manual",
        headers: {
          "user-agent": UA,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(Math.max(500, deadline - Date.now())),
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        void res.body?.cancel().catch(() => {});
        const next = await safeUrl(new URL(res.headers.get("location")!, u).href);
        if (!next) return null;
        u = next;
        continue;
      }
      if (!res.ok) {
        void res.body?.cancel().catch(() => {});
        return { status: res.status };
      }
      const type = res.headers.get("content-type") ?? "";
      if (type && !/html|xml/i.test(type)) {
        void res.body?.cancel().catch(() => {});
        return null;
      }
      // Read at most ~1.5MB: the head (where the meta tags live) is always near the start.
      const reader = res.body?.getReader();
      if (!reader) return null;
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (size < 1_500_000) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
      }
      void reader.cancel().catch(() => {});
      const buf = Buffer.concat(chunks);
      const sniff = buf.subarray(0, 4096).toString("latin1");
      const cs = (/charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(sniff)?.[1] ?? "utf-8").toLowerCase();
      let html: string;
      try {
        html = new TextDecoder(cs).decode(buf);
      } catch {
        html = new TextDecoder().decode(buf);
      }
      return { html, url: u.href };
    }
  } catch {
    return null;
  }
  return null;
}

/** Fallback for sites that refuse plain requests or build their head with script: a real browser. */
async function browserHtml(target: URL, timeout: number): Promise<{ html: string; url: string } | null> {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;
  const run = (async () => {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.setUserAgent(UA);
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      try {
        const t = req.resourceType();
        if (BLOCK_TYPES.has(t) || t === "image" || t === "font" || t === "stylesheet") return void req.abort().catch(() => {});
        const h = new URL(req.url()).hostname.replace(/^\[|\]$/g, "");
        if (h === "localhost" || isPrivateIp(h) || /\.(local|internal)$/i.test(h) || BLOCK_HOSTS.test(h)) return void req.abort().catch(() => {});
      } catch {}
      void req.continue().catch(() => {});
    });
    await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: Math.max(2_000, timeout - 3_000) }).catch(() => null);
    await within(page.waitForNetworkIdle({ idleTime: 300, timeout: 1_500 }), 1_500, undefined);
    const html = await page.content();
    const url = page.url().startsWith("http") ? page.url() : target.href;
    return { html, url };
  })();
  try {
    return await within(run, timeout, null);
  } finally {
    run.catch(() => {});
    const b = browser as Awaited<ReturnType<typeof launchBrowser>> | null;
    await b?.close().catch(() => {});
    // The browser may still be launching: close it once it's up.
    void run.finally(() => (browser as Awaited<ReturnType<typeof launchBrowser>> | null)?.close().catch(() => {})).catch(() => {});
  }
}

/** Natural size of an image from its bytes (PNG, JPEG, GIF, WEBP); null if unknown. */
function imageSize(dataUrl: string): { w: number; h: number } | null {
  try {
    const b = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
    if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b.toString("ascii", 0, 3) === "GIF") return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (kind === "VP8L") {
        const n = b.readUInt32LE(21);
        return { w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) };
      }
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {}
  return null;
}

/**
 * Website capture: page metadata, OG image, icons and HTML. No screenshots: the page is read
 * with a plain request (fast), and only sites that refuse that fall back to a headless browser.
 */
export const captureWebsite = createServerFn({ method: "POST" })
  .inputValidator((d: { url: string }) => ({ url: String(d?.url ?? "").slice(0, 2000) }))
  .handler(async ({ data }): Promise<WebCapture | { error: string }> => {
    const target = await safeUrl(data.url);
    if (!target) return { error: "Paste a public website link, like example.com" };
    const started = Date.now();
    const timings: Record<string, number> = {};
    const left = () => BUDGET_MS - (Date.now() - started);

    let page = await fetchHtml(target, 8_000);
    timings.fetch = Date.now() - started;
    let meta = page && "html" in page ? parseMeta(page.html, page.url) : null;
    // Blocked, failed, or a script-built page with no usable head: try a real browser.
    if (!meta || (!meta.og && !meta.title)) {
      const t = Date.now();
      const viaBrowser = await browserHtml(target, Math.min(16_000, left() - 4_000));
      timings.browser = Date.now() - t;
      if (viaBrowser) {
        const m = parseMeta(viaBrowser.html, viaBrowser.url);
        if (!meta || m.og || m.title) {
          page = viaBrowser;
          meta = m;
        }
      }
    }
    if (!page || !("html" in page) || !meta) {
      if (page && "status" in page) return { error: `That site answered with an error (${page.status})` };
      return { error: "That site didn't load in time. Check the link, or try again later." };
    }
    const finalUrl = page.url;
    const origin = new URL(finalUrl).origin;
    const iconUrls = [...new Map([...meta.icons, { href: `${origin}/favicon.ico`, label: "favicon.ico" }].map((i) => [i.href, i])).values()].slice(0, 8);
    const imgWait = Math.max(1_000, Math.min(6_000, left() - 1_000));
    const t = Date.now();
    const [og, ...iconData] = await Promise.all([
      meta.og ? imageToDataUrl(meta.og, MAX_IMG, imgWait) : Promise.resolve(null),
      ...iconUrls.map((i) => imageToDataUrl(i.href, MAX_ICON, imgWait)),
    ]);
    timings.images = Date.now() - t;
    const seen = new Set<string>();
    const icons: WebIcon[] = [];
    iconData.forEach((d, i) => {
      if (!d || seen.has(d.src) || icons.length >= 6) return;
      seen.add(d.src);
      icons.push({ src: d.src, label: iconUrls[i].label || "icon" });
    });
    let ogOut: WebCapture["og"] = null;
    if (og) {
      const dims = imageSize(og.src) ?? (meta.ogW && meta.ogH ? { w: meta.ogW, h: meta.ogH } : { w: 1200, h: 630 });
      ogOut = { src: og.src, w: dims.w, h: dims.h };
    }
    const host = new URL(finalUrl).hostname.replace(/^www\./, "");
    timings.total = Date.now() - started;
    console.log(`[capture] ${host} ms`, JSON.stringify(timings));
    return {
      url: finalUrl,
      host,
      title: meta.title.slice(0, 300) || host,
      description: meta.description.slice(0, 600),
      siteName: meta.siteName.slice(0, 100),
      og: ogOut,
      icons,
      html: page.html.slice(0, MAX_HTML),
      timings,
    };
  });
