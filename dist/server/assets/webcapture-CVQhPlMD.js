import { c as createServerRpc } from "./createServerRpc-D_-6bKnO.js";
import { c as createServerFn } from "../server.js";
import "node:async_hooks";
import "h3-v2";
import "@tanstack/router-core";
import "seroval";
import "@tanstack/history";
import "@tanstack/router-core/ssr/client";
import "@tanstack/router-core/ssr/server";
import "react";
import "@tanstack/react-router";
import "react/jsx-runtime";
import "@tanstack/react-router/ssr/server";
const BLOCK_TYPES = /* @__PURE__ */ new Set(["media", "websocket", "eventsource", "ping", "texttrack", "manifest", "prefetch", "cspviolationreport"]);
const BLOCK_HOSTS = /(^|\.)(doubleclick\.net|googlesyndication\.com|googletagservices\.com|googletagmanager\.com|google-analytics\.com|googleadservices\.com|adservice\.google\.[a-z.]+|imasdk\.googleapis\.com|amazon-adsystem\.com|adnxs\.com|adsrvr\.org|taboola\.com|outbrain\.com|criteo\.(com|net)|scorecardresearch\.com|chartbeat\.(com|net)|hotjar\.com|segment\.(io|com)|facebook\.net|quantserve\.com|quantcount\.com|moatads\.com|pubmatic\.com|rubiconproject\.com|openx\.net|casalemedia\.com|indexww\.com|krxd\.net|bluekai\.com|demdex\.net|omtrdc\.net|nr-data\.net|newrelic\.com|sentry\.io|sentry-cdn\.com|optimizely\.com|permutive\.(com|app)|parsely\.com|parse\.ly|brightcove\.(com|net)|jwplayer\.com|jwpcdn\.com|jwpltx\.com|connatix\.com|teads\.tv|sharethrough\.com|mediavine\.com|adsafeprotected\.com|doubleverify\.com|everesttech\.net|clarity\.ms|bat\.bing\.com|concert\.io|concertads-configs\.vox-cdn\.com|tinypass\.com|piano\.io|cxense\.com|ntv\.io|nativo\.com|zemanta\.com|yieldmo\.com|33across\.com|sharethis\.com|addthis\.com|tiktok\.com|ads-twitter\.com|analytics\.twitter\.com|licdn\.com|snap\.licdn\.com|pinimg\.com\/ct|branch\.io|onesignal\.com|pushly\.com|vidible\.tv|playwire\.com|primis\.tech|ex\.co|anyclip\.com|vimeocdn\.com|player\.vimeo\.com|youtube\.com|youtube-nocookie\.com|googlevideo\.com|cdn\.ampproject\.org\/v0\/amp-ad|confiant-integrations\.net|liadm\.com|rlcdn\.com|adform\.net|smartadserver\.com|serving-sys\.com|2mdn\.net|id5-sync\.com|crwdcntrl\.net|tapad\.com|agkn\.com|mathtag\.com|bidswitch\.net|lijit\.com|sonobi\.com|gumgum\.com|kargo\.com|triplelift\.com|3lift\.com|media\.net|amplitude\.com|mixpanel\.com|heap(analytics)?\.(io|com)|fullstory\.com|mouseflow\.com|crazyegg\.com|quantummetric\.com)$/i;
const MAX_IMG = 5e5;
const MAX_ICON = 6e4;
const MAX_HTML = 2e5;
const BUDGET_MS = 22e3;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 DotboardCapture/1.0";
const PACK_URL = process.env.CHROMIUM_PACK_URL ?? "https://github.com/Sparticuz/chromium/releases/download/v153.0.0/chromium-v153.0.0-pack.x64.tar";
const isPrivateIp = (ip) => /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) || ip === "::1" || ip === "::" || /^f[cd]/i.test(ip) || /^fe80/i.test(ip) || /^::ffff:(127|10|192\.168|169\.254)\./i.test(ip);
async function safeUrl(raw) {
  let s = raw.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!host.includes(".") || /\.(local|internal|localhost)$/i.test(host) || host === "localhost") return null;
  try {
    const {
      lookup
    } = await import("node:dns/promises");
    const addrs = await lookup(host, {
      all: true
    });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}
const PPTR_PKG = "puppeteer-core";
const CHROMIUM_PKG = "@sparticuz/chromium-min";
async function launchBrowser() {
  const puppeteer = (await import(
    /* @vite-ignore */
    PPTR_PKG
  )).default;
  const serverless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const {
    existsSync
  } = await import("node:fs");
  const local = [process.env.CHROMIUM_PATH, "/usr/local/bin/chromium", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
  if (!serverless && local) {
    return puppeteer.launch({
      executablePath: local,
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--hide-scrollbars", "--mute-audio"]
    });
  }
  const chromium = (await import(
    /* @vite-ignore */
    CHROMIUM_PKG
  )).default;
  return puppeteer.launch({
    executablePath: await chromium.executablePath(PACK_URL),
    headless: true,
    args: chromium.args
  });
}
async function imageToDataUrl(url, max = MAX_IMG, timeout = 5e3) {
  try {
    if (timeout < 500) return null;
    const u = await safeUrl(url);
    if (!u) return null;
    const res = await fetch(u, {
      headers: {
        "user-agent": UA
      },
      signal: AbortSignal.timeout(timeout)
    });
    if (!res.ok) return null;
    if (Number(res.headers.get("content-length") ?? 0) > max) {
      void res.body?.cancel().catch(() => {
      });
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
    return {
      src: `data:${type};base64,${buf.toString("base64")}`,
      type
    };
  } catch {
    return null;
  }
}
function within(p, ms, fallback) {
  if (ms <= 0) {
    p.catch(() => {
    });
    return Promise.resolve(fallback);
  }
  let t;
  return Promise.race([p.catch(() => fallback), new Promise((r) => {
    t = setTimeout(() => r(fallback), ms);
  })]).finally(() => clearTimeout(t));
}
const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  "#39": "'"
};
function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
    const k = e.toLowerCase();
    if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16) || 32);
    if (k.startsWith("#")) return String.fromCodePoint(Number(k.slice(1)) || 32);
    return ENTITIES[k] ?? m;
  });
}
function parseAttrs(tag) {
  const out = {};
  const re = /([a-z_:][-a-z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gi;
  let m;
  const body = tag.replace(/^<\s*[a-z]+/i, "").replace(/\/?>$/, "");
  while (m = re.exec(body)) out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "").trim();
  return out;
}
function parseMeta(html, base) {
  const head = html.slice(0, 6e5);
  const metas = /* @__PURE__ */ new Map();
  for (const t of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = parseAttrs(t);
    const key = (a.property || a.name || a.itemprop || "").toLowerCase();
    if (key && a.content && !metas.has(key)) metas.set(key, a.content);
  }
  const abs = (u) => {
    try {
      return new URL(u, base).href;
    } catch {
      return "";
    }
  };
  let baseHref = base;
  const baseTag = head.match(/<base\b[^>]*>/i);
  if (baseTag) baseHref = abs(parseAttrs(baseTag[0]).href || "") || base;
  const icons = [];
  for (const t of head.match(/<link\b[^>]*>/gi) ?? []) {
    const a = parseAttrs(t);
    const rel = (a.rel || "").toLowerCase();
    if (!a.href || !/(^|\s)(icon|shortcut icon|apple-touch-icon|apple-touch-icon-precomposed|mask-icon)(\s|$)/.test(rel)) continue;
    let href = "";
    try {
      href = new URL(a.href, baseHref).href;
    } catch {
    }
    if (href) icons.push({
      href,
      label: [a.rel, a.sizes].filter(Boolean).join(" · ")
    });
  }
  const g = (...k) => k.map((x) => metas.get(x) ?? "").find(Boolean) ?? "";
  const titleTag = decodeEntities(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const ogRaw = g("og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src");
  return {
    title: g("og:title") || titleTag || g("twitter:title"),
    description: g("og:description", "description", "twitter:description"),
    siteName: g("og:site_name", "application-name"),
    og: ogRaw ? (() => {
      try {
        return new URL(ogRaw, baseHref).href;
      } catch {
        return "";
      }
    })() : "",
    ogW: Number(g("og:image:width")) || 0,
    ogH: Number(g("og:image:height")) || 0,
    icons
  };
}
async function fetchHtml(target, timeout) {
  const deadline = Date.now() + timeout;
  let u = target;
  try {
    for (let hop = 0; hop < 6; hop++) {
      const res = await fetch(u, {
        redirect: "manual",
        headers: {
          "user-agent": UA,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.9"
        },
        signal: AbortSignal.timeout(Math.max(500, deadline - Date.now()))
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        void res.body?.cancel().catch(() => {
        });
        const next = await safeUrl(new URL(res.headers.get("location"), u).href);
        if (!next) return null;
        u = next;
        continue;
      }
      if (!res.ok) {
        void res.body?.cancel().catch(() => {
        });
        return {
          status: res.status
        };
      }
      const type = res.headers.get("content-type") ?? "";
      if (type && !/html|xml/i.test(type)) {
        void res.body?.cancel().catch(() => {
        });
        return null;
      }
      const reader = res.body?.getReader();
      if (!reader) return null;
      const chunks = [];
      let size = 0;
      while (size < 15e5) {
        const {
          done,
          value
        } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
      }
      void reader.cancel().catch(() => {
      });
      const buf = Buffer.concat(chunks);
      const sniff = buf.subarray(0, 4096).toString("latin1");
      const cs = (/charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(sniff)?.[1] ?? "utf-8").toLowerCase();
      let html;
      try {
        html = new TextDecoder(cs).decode(buf);
      } catch {
        html = new TextDecoder().decode(buf);
      }
      return {
        html,
        url: u.href
      };
    }
  } catch {
    return null;
  }
  return null;
}
async function browserHtml(target, timeout) {
  let browser = null;
  const run = (async () => {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.setUserAgent(UA);
    await page.setViewport({
      width: 1280,
      height: 800,
      deviceScaleFactor: 1
    });
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      try {
        const t = req.resourceType();
        if (BLOCK_TYPES.has(t) || t === "image" || t === "font" || t === "stylesheet") return void req.abort().catch(() => {
        });
        const h = new URL(req.url()).hostname.replace(/^\[|\]$/g, "");
        if (h === "localhost" || isPrivateIp(h) || /\.(local|internal)$/i.test(h) || BLOCK_HOSTS.test(h)) return void req.abort().catch(() => {
        });
      } catch {
      }
      void req.continue().catch(() => {
      });
    });
    await page.goto(target.href, {
      waitUntil: "domcontentloaded",
      timeout: Math.max(2e3, timeout - 3e3)
    }).catch(() => null);
    await within(page.waitForNetworkIdle({
      idleTime: 300,
      timeout: 1500
    }), 1500, void 0);
    const html = await page.content();
    const url = page.url().startsWith("http") ? page.url() : target.href;
    return {
      html,
      url
    };
  })();
  try {
    return await within(run, timeout, null);
  } finally {
    run.catch(() => {
    });
    const b = browser;
    await b?.close().catch(() => {
    });
    void run.finally(() => browser?.close().catch(() => {
    })).catch(() => {
    });
  }
}
function imageSize(dataUrl) {
  try {
    const b = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
    if (b[0] === 137 && b.toString("ascii", 1, 4) === "PNG") return {
      w: b.readUInt32BE(16),
      h: b.readUInt32BE(20)
    };
    if (b.toString("ascii", 0, 3) === "GIF") return {
      w: b.readUInt16LE(6),
      h: b.readUInt16LE(8)
    };
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") return {
        w: 1 + b.readUIntLE(24, 3),
        h: 1 + b.readUIntLE(27, 3)
      };
      if (kind === "VP8 ") return {
        w: b.readUInt16LE(26) & 16383,
        h: b.readUInt16LE(28) & 16383
      };
      if (kind === "VP8L") {
        const n = b.readUInt32LE(21);
        return {
          w: 1 + (n & 16383),
          h: 1 + (n >> 14 & 16383)
        };
      }
    }
    if (b[0] === 255 && b[1] === 216) {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 255) {
          i++;
          continue;
        }
        const m = b[i + 1];
        if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) return {
          w: b.readUInt16BE(i + 7),
          h: b.readUInt16BE(i + 5)
        };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {
  }
  return null;
}
const captureWebsite_createServerFn_handler = createServerRpc({
  id: "28f022662585b5c18ca0591150e2cb83e8ee3782a7eacbbc32f826475cd0f5af",
  name: "captureWebsite",
  filename: "src/editor/webcapture.ts"
}, (opts) => captureWebsite.__executeServer(opts));
const captureWebsite = createServerFn({
  method: "POST"
}).inputValidator((d) => ({
  url: String(d?.url ?? "").slice(0, 2e3)
})).handler(captureWebsite_createServerFn_handler, async ({
  data
}) => {
  const target = await safeUrl(data.url);
  if (!target) return {
    error: "Paste a public website link, like example.com"
  };
  const started = Date.now();
  const timings = {};
  const left = () => BUDGET_MS - (Date.now() - started);
  let page = await fetchHtml(target, 8e3);
  timings.fetch = Date.now() - started;
  let meta = page && "html" in page ? parseMeta(page.html, page.url) : null;
  if (!meta || !meta.og && !meta.title) {
    const t2 = Date.now();
    const viaBrowser = await browserHtml(target, Math.min(16e3, left() - 4e3));
    timings.browser = Date.now() - t2;
    if (viaBrowser) {
      const m = parseMeta(viaBrowser.html, viaBrowser.url);
      if (!meta || m.og || m.title) {
        page = viaBrowser;
        meta = m;
      }
    }
  }
  if (!page || !("html" in page) || !meta) {
    if (page && "status" in page) return {
      error: `That site answered with an error (${page.status})`
    };
    return {
      error: "That site didn't load in time. Check the link, or try again later."
    };
  }
  const finalUrl = page.url;
  const origin = new URL(finalUrl).origin;
  const iconUrls = [...new Map([...meta.icons, {
    href: `${origin}/favicon.ico`,
    label: "favicon.ico"
  }].map((i) => [i.href, i])).values()].slice(0, 8);
  const imgWait = Math.max(1e3, Math.min(6e3, left() - 1e3));
  const t = Date.now();
  const [og, ...iconData] = await Promise.all([meta.og ? imageToDataUrl(meta.og, MAX_IMG, imgWait) : Promise.resolve(null), ...iconUrls.map((i) => imageToDataUrl(i.href, MAX_ICON, imgWait))]);
  timings.images = Date.now() - t;
  const seen = /* @__PURE__ */ new Set();
  const icons = [];
  iconData.forEach((d, i) => {
    if (!d || seen.has(d.src) || icons.length >= 6) return;
    seen.add(d.src);
    icons.push({
      src: d.src,
      label: iconUrls[i].label || "icon"
    });
  });
  let ogOut = null;
  if (og) {
    const dims = imageSize(og.src) ?? (meta.ogW && meta.ogH ? {
      w: meta.ogW,
      h: meta.ogH
    } : {
      w: 1200,
      h: 630
    });
    ogOut = {
      src: og.src,
      w: dims.w,
      h: dims.h
    };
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
    timings
  };
});
export {
  captureWebsite_createServerFn_handler
};
