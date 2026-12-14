// QR Studio: payload builders, styled rendering (canvas + SVG) and a decode-back "scans OK" check.
// Loaded lazily; the encoder (qrcode-generator) and decoder (jsQR) only load with it.
import qrcode from "qrcode-generator";
import { type FxEnv, type FxOut, mk, toBlob } from "./creator-core";
import type { QrOpts } from "./model";

// v1 defaults to Latin-1; v2 already encodes UTF-8 (and has no stringToBytesFuncs).
const utf8 = (qrcode as unknown as { stringToBytesFuncs?: Record<string, (s: string) => number[]> }).stringToBytesFuncs?.["UTF-8"];
if (utf8) qrcode.stringToBytes = utf8;

const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
const vesc = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
export function qrPayload(o: QrOpts): string {
  if (o.kind === "url") {
    const u = o.url.trim();
    return u && !/^[a-z][a-z0-9+.-]*:/i.test(u) ? `https://${u}` : u;
  }
  if (o.kind === "text") return o.text;
  if (o.kind === "wifi") {
    const w = o.wifi;
    return `WIFI:T:${w.sec};S:${esc(w.ssid)};${w.sec === "nopass" ? "" : `P:${esc(w.pass)};`}${w.hidden ? "H:true;" : ""};`;
  }
  const v = o.vcard;
  const parts = v.name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.pop()! : "";
  return [
    "BEGIN:VCARD", "VERSION:3.0",
    `N:${vesc(last)};${vesc(parts.join(" "))};;;`, `FN:${vesc(v.name.trim())}`,
    v.org && `ORG:${vesc(v.org)}`, v.phone && `TEL;TYPE=CELL:${v.phone}`, v.email && `EMAIL:${v.email}`, v.url && `URL:${v.url}`,
    "END:VCARD",
  ].filter(Boolean).join("\r\n");
}

type Geo = { n: number; m: number; dark: (r: number, c: number) => boolean; logoCells: number };
function geo(o: QrOpts, payload: string, withLogo: boolean): Geo {
  const q = qrcode(0, withLogo ? "H" : "M");
  q.addData(payload || " ");
  q.make();
  const n = q.getModuleCount();
  // Logo covers ≤ ~20% of the width (H level restores up to 30% damage).
  let logoCells = withLogo ? Math.floor(n * 0.22) : 0;
  if (logoCells && (n - logoCells) % 2) logoCells++;
  const lo = (n - logoCells) / 2;
  const inLogo = (r: number, c: number) => logoCells > 0 && r >= lo - 1 && r < lo + logoCells + 1 && c >= lo - 1 && c < lo + logoCells + 1;
  return { n, m: Math.max(0, Math.round(o.margin)), dark: (r, c) => q.isDark(r, c) && !inLogo(r, c), logoCells };
}
const isFinder = (n: number, r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

/** Shapes in module units (both renderers draw these). */
type Shape = { k: "rect"; x: number; y: number; w: number; h: number; r: number; fill: "fg" | "bg" } | { k: "circle"; x: number; y: number; r: number; fill: "fg" | "bg" };
function shapes(o: QrOpts, g: Geo): Shape[] {
  const out: Shape[] = [];
  const { n, m } = g;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (isFinder(n, r, c) || !g.dark(r, c)) continue;
    const x = m + c, y = m + r;
    if (o.dots === "dots") out.push({ k: "circle", x: x + 0.5, y: y + 0.5, r: 0.45, fill: "fg" });
    else if (o.dots === "rounded") out.push({ k: "rect", x: x + 0.04, y: y + 0.04, w: 0.92, h: 0.92, r: 0.32, fill: "fg" });
    else out.push({ k: "rect", x, y, w: 1, h: 1, r: 0, fill: "fg" });
  }
  for (const [fr, fc] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const x = m + fc, y = m + fr;
    if (o.corners === "dot") {
      out.push({ k: "circle", x: x + 3.5, y: y + 3.5, r: 3.5, fill: "fg" }, { k: "circle", x: x + 3.5, y: y + 3.5, r: 2.5, fill: "bg" }, { k: "circle", x: x + 3.5, y: y + 3.5, r: 1.5, fill: "fg" });
    } else {
      const rr = o.corners === "rounded" ? 1 : 0;
      out.push({ k: "rect", x, y, w: 7, h: 7, r: rr * 2, fill: "fg" }, { k: "rect", x: x + 1, y: y + 1, w: 5, h: 5, r: rr * 1.3, fill: "bg" }, { k: "rect", x: x + 2, y: y + 2, w: 3, h: 3, r: rr * 0.9, fill: "fg" });
    }
  }
  return out;
}

const PX = 1024;
/** Render the code; with `logo` it gets the centre logo. Returns PNG + whether it decodes back to the payload. */
export async function renderQr(o: QrOpts, env: FxEnv): Promise<FxOut> {
  const payload = qrPayload(o);
  if (!payload.trim()) throw new Error("add something to encode");
  const g = geo(o, payload, !!env.logo);
  const total = g.n + 2 * g.m;
  const cell = Math.max(4, Math.floor(PX / total));
  const S = cell * total;
  const { c, ctx } = mk(env, S, S);
  ctx.fillStyle = o.bg;
  ctx.fillRect(0, 0, S, S);
  for (const s of shapes(o, g)) {
    ctx.fillStyle = s.fill === "fg" ? o.fg : o.bg;
    ctx.beginPath();
    if (s.k === "circle") ctx.arc(s.x * cell, s.y * cell, s.r * cell, 0, Math.PI * 2);
    else if (s.r) ctx.roundRect(s.x * cell, s.y * cell, s.w * cell, s.h * cell, s.r * cell);
    else ctx.rect(s.x * cell, s.y * cell, s.w * cell, s.h * cell);
    ctx.fill();
  }
  if (env.logo && g.logoCells) {
    const L = env.logo;
    const box = g.logoCells * cell, x0 = (S - box) / 2;
    const k = Math.min(box / L.w, box / L.h);
    ctx.drawImage(L.img, x0 + (box - L.w * k) / 2, x0 + (box - L.h * k) / 2, L.w * k, L.h * k);
  }
  const ok = await scansOk(ctx.getImageData(0, 0, S, S), payload);
  const kind = o.kind === "url" ? "URL" : o.kind === "wifi" ? "Wi-Fi" : o.kind === "vcard" ? "vCard" : "Text";
  return { blob: await toBlob(c, "image/png"), w: S, h: S, key: "qr", label: `QR · ${kind}`, patch: { ok } };
}
async function scansOk(img: ImageData, payload: string): Promise<boolean> {
  try {
    const { default: jsQR } = await import("jsqr");
    const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
    return !!r && r.data === payload;
  } catch {
    return false;
  }
}

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** The same code as an SVG (logo embedded as a data URL). */
export function qrSvg(o: QrOpts, logo?: { href: string; w: number; h: number } | null): string {
  const g = geo(o, qrPayload(o), !!logo);
  const total = g.n + 2 * g.m;
  const f = (v: number) => +v.toFixed(3);
  const body = shapes(o, g).map((s) => {
    const fill = s.fill === "fg" ? o.fg : o.bg;
    return s.k === "circle"
      ? `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(s.r)}" fill="${fill}"/>`
      : `<rect x="${f(s.x)}" y="${f(s.y)}" width="${f(s.w)}" height="${f(s.h)}"${s.r ? ` rx="${f(s.r)}"` : ""} fill="${fill}"/>`;
  });
  let img = "";
  if (logo && g.logoCells) {
    const box = g.logoCells, x0 = (total - box) / 2, k = Math.min(box / logo.w, box / logo.h);
    img = `<image href="${xmlEsc(logo.href)}" x="${f(x0 + (box - logo.w * k) / 2)}" y="${f(x0 + (box - logo.h * k) / 2)}" width="${f(logo.w * k)}" height="${f(logo.h * k)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1024" height="1024" shape-rendering="${o.dots === "square" && o.corners === "square" ? "crispEdges" : "geometricPrecision"}"><rect width="${total}" height="${total}" fill="${o.bg}"/>${body.join("")}${img}</svg>\n`;
}
