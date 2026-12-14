// Developer & privacy tools: Icon Pack, Web Image Set, Metadata Cleaner, Screen Redact.
// Pure canvas/byte code: runs in the editor and in the batch worker (OffscreenCanvas). Loaded lazily by creator-core.
import { encodeBitmap } from "./convert-core";
import { type FxEnv, type FxOut, type Src, encodeLikeSource, mk, toBlob } from "./creator-core";
import type { FxSpec, IconOpts, MetaOpts, RedactOpts, WebSetOpts } from "./model";

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
const FONT = `"Satoshi", system-ui, -apple-system, "Segoe UI", sans-serif`;

export async function renderDev(src: Src, spec: FxSpec, env: FxEnv): Promise<FxOut[]> {
  switch (spec.tool) {
    case "icons": return [await iconSheet(src, spec.o, env)];
    case "webset": return webset(src, spec.o, env);
    case "meta": return [await cleanMeta(src, env)];
    case "redact": return [await redact(src, spec.o, env)];
    default: throw new Error("unknown tool");
  }
}

// ---------- Icon Pack ----------
type IconVariant = "plain" | "apple" | "maskable";
function drawIcon(src: Src, o: IconOpts, env: FxEnv, S: number, v: IconVariant = "plain"): AnyCanvas {
  const { c, ctx } = mk(env, S, S);
  // iOS shows transparency as black and rounds the corners itself; maskable icons need a full-bleed opaque tile.
  const solid = v !== "plain" || !o.transparent;
  const bg = o.transparent ? "#ffffff" : o.bg;
  const r = v === "plain" ? (o.radius / 100) * S : 0;
  if (solid) {
    ctx.beginPath();
    ctx.roundRect(0, 0, S, S, Math.min(r, S / 2));
    ctx.fillStyle = bg;
    ctx.fill();
  }
  const pad = (Math.max(o.pad, v === "maskable" ? 12 : 0) / 100) * S;
  const box = Math.max(1, S - 2 * pad);
  const k = Math.min(box / src.w, box / src.h);
  const w = src.w * k, h = src.h * k;
  ctx.save();
  if (r > 0) {
    ctx.beginPath();
    ctx.roundRect(0, 0, S, S, Math.min(r, S / 2));
    ctx.clip();
  }
  // Tiny sizes: step down in halves so detail doesn't alias away.
  let img: CanvasImageSource = src.img, iw = src.w, ih = src.h;
  while (iw / 2 > w * 1.5) {
    const t = mk(env, iw / 2, ih / 2);
    t.ctx.drawImage(img, 0, 0, iw / 2, ih / 2);
    img = t.c;
    iw /= 2;
    ih /= 2;
  }
  ctx.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
  ctx.restore();
  return c;
}
/** PNG-in-ICO container (supported by every current browser). */
function ico(pngs: { size: number; bytes: Uint8Array }[]): Uint8Array {
  const head = 6 + 16 * pngs.length;
  const total = head + pngs.reduce((a, p) => a + p.bytes.length, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint16(2, 1, true);
  dv.setUint16(4, pngs.length, true);
  let off = head;
  pngs.forEach((p, i) => {
    const e = 6 + i * 16;
    out[e] = p.size >= 256 ? 0 : p.size;
    out[e + 1] = p.size >= 256 ? 0 : p.size;
    dv.setUint16(e + 4, 1, true);
    dv.setUint16(e + 6, 32, true);
    dv.setUint32(e + 8, p.bytes.length, true);
    dv.setUint32(e + 12, off, true);
    out.set(p.bytes, off);
    off += p.bytes.length;
  });
  return out;
}
export const ICON_SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;
const bytesOf = async (c: AnyCanvas) => new Uint8Array(await (await toBlob(c, "image/png")).arrayBuffer());
/** Every file of the icon set, by file name. */
export async function iconFiles(src: Src, o: IconOpts, env: FxEnv, name = "My site"): Promise<Record<string, Uint8Array>> {
  const f: Record<string, Uint8Array> = {};
  const icoParts = [];
  for (const s of [16, 32, 48]) icoParts.push({ size: s, bytes: await bytesOf(drawIcon(src, o, env, s)) });
  f["favicon.ico"] = ico(icoParts);
  f["favicon-16x16.png"] = icoParts[0].bytes;
  f["favicon-32x32.png"] = icoParts[1].bytes;
  f["apple-touch-icon.png"] = await bytesOf(drawIcon(src, o, env, 180, "apple"));
  f["android-chrome-192x192.png"] = await bytesOf(drawIcon(src, o, env, 192));
  f["android-chrome-512x512.png"] = await bytesOf(drawIcon(src, o, env, 512));
  f["maskable-512x512.png"] = await bytesOf(drawIcon(src, o, env, 512, "maskable"));
  const bg = o.transparent ? "#ffffff" : o.bg;
  const manifest = {
    name, short_name: name,
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
      { src: "/maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    theme_color: bg, background_color: bg, display: "standalone",
  };
  const enc = new TextEncoder();
  f["site.webmanifest"] = enc.encode(JSON.stringify(manifest, null, 2) + "\n");
  f["head-snippet.html"] = enc.encode(ICON_SNIPPET + "\n");
  return f;
}
/** The card: a preview sheet of the set. */
async function iconSheet(src: Src, o: IconOpts, env: FxEnv): Promise<FxOut> {
  const W = 1200, H = 560;
  const { c, ctx } = mk(env, W, H);
  ctx.fillStyle = "#f6f5f1";
  ctx.fillRect(0, 0, W, H);
  // chequerboard behind the big icon so transparency shows
  const big = 360, bx = 60, by = 70;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx - 10, by - 10, big + 20, big + 20, 18);
  ctx.clip();
  for (let y = 0; y < big + 20; y += 16) for (let x = 0; x < big + 20; x += 16) {
    ctx.fillStyle = ((x + y) / 16) % 2 ? "#e4e2dc" : "#ffffff";
    ctx.fillRect(bx - 10 + x, by - 10 + y, 16, 16);
  }
  ctx.restore();
  ctx.drawImage(drawIcon(src, o, env, 512), bx, by, big, big);
  ctx.fillStyle = "#171e19";
  ctx.font = `700 24px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("512 × 512", bx, by + big + 52);
  const items: [number, IconVariant, string, number][] = [
    [192, "plain", "192", 150], [180, "apple", "180 apple-touch", 130], [192, "maskable", "maskable", 130],
    [48, "plain", "48", 48], [32, "plain", "32", 32], [16, "plain", "16", 16],
  ];
  let x = 500;
  const rowY = [80, 330];
  items.forEach(([s, v, label, shown], i) => {
    const y = i < 3 ? rowY[0] : rowY[1];
    if (i === 3) x = 500;
    const ic = drawIcon(src, o, env, s, v);
    if (v === "maskable") {
      // show the safe zone as the launcher would crop it (circle)
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + shown / 2, y + shown / 2, shown / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(ic, x, y, shown, shown);
      ctx.restore();
    } else if (v === "apple") {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, shown, shown, shown * 0.22);
      ctx.clip();
      ctx.drawImage(ic, x, y, shown, shown);
      ctx.restore();
    } else ctx.drawImage(ic, x, y, shown, shown);
    ctx.fillStyle = "#6b716d";
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(label, x, (i < 3 ? y + 150 : y + 48) + 34);
    x += Math.max(shown, ctx.measureText(label).width) + 60;
  });
  ctx.fillStyle = "#171e19";
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText("favicon.ico · 7 PNGs · site.webmanifest · <link> snippet", 500, 490);
  return { blob: await toBlob(c, "image/png"), w: W, h: H, key: "icons", label: "Icon Pack" };
}

// ---------- Web Image Set ----------
export const websetWidths = (o: WebSetOpts, srcW: number) => {
  const ws = [...new Set(o.widths.filter((w) => w >= 16 && w <= srcW).map(Math.round))].sort((a, b) => a - b);
  return ws.length ? ws : [srcW];
};
const WEB_MIME = { webp: "image/webp", avif: "image/avif", jpeg: "image/jpeg" } as const;
async function webset(src: Src, o: WebSetOpts, env: FxEnv): Promise<FxOut[]> {
  const full = mk(env, src.w, src.h);
  full.ctx.drawImage(src.img, 0, 0, src.w, src.h);
  const outs: FxOut[] = [];
  for (const w of websetWidths(o, src.w)) {
    // Each width from the full image, so quality doesn't compound.
    const r = await encodeBitmap(full.c as HTMLCanvasElement, { mime: WEB_MIME[o.fmt], quality: o.quality, maxW: w }, env.canvas);
    outs.push({ blob: r.blob, w: r.w, h: r.h, key: `${w}w`, label: `${w}w` });
  }
  return outs;
}

// ---------- Metadata Cleaner ----------
type Found = { cat: string; label: string; value: string };
const CAT_ORDER = ["GPS", "camera", "date", "software", "author", "XMP", "IPTC", "comments", "text"];
const TAGS: Record<number, [string, string]> = {
  0x010f: ["camera", "Camera make"], 0x0110: ["camera", "Camera model"], 0x0131: ["software", "Software"],
  0x0132: ["date", "Modified"], 0x013b: ["author", "Artist"], 0x8298: ["author", "Copyright"],
  0x9003: ["date", "Taken"], 0x9004: ["date", "Digitised"], 0xa434: ["camera", "Lens"], 0xa431: ["camera", "Body serial"],
  0xa433: ["camera", "Lens make"], 0x829a: ["camera", "Exposure"], 0x829d: ["camera", "Aperture"], 0x8827: ["camera", "ISO"],
  0x920a: ["camera", "Focal length"], 0xa420: ["camera", "Image ID"], 0x9c9d: ["author", "Author"],
};
/** Read a TIFF (EXIF) block: the tags we care about, plus the orientation. */
function readTiff(d: Uint8Array, base: number, end: number): { found: Found[]; orientation: number } {
  const found: Found[] = [];
  let orientation = 1;
  if (base + 8 > end) return { found, orientation };
  const le = d[base] === 0x49;
  const u16 = (o: number) => (le ? d[o] | (d[o + 1] << 8) : (d[o] << 8) | d[o + 1]);
  const u32 = (o: number) => (le ? (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16)) + d[o + 3] * 2 ** 24 : d[o] * 2 ** 24 + ((d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3]));
  const SZ: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const val = (e: number) => {
    const type = u16(e + 2), n = u32(e + 4), size = (SZ[type] ?? 1) * n;
    const at = size <= 4 ? e + 8 : base + u32(e + 8);
    if (at + size > end) return null;
    if (type === 2) return { s: new TextDecoder().decode(d.subarray(at, at + n)).replace(/\0+$/, "").trim(), nums: [] as number[] };
    const nums: number[] = [];
    for (let i = 0; i < Math.min(n, 8); i++) {
      if (type === 3) nums.push(u16(at + i * 2));
      else if (type === 4) nums.push(u32(at + i * 4));
      else if (type === 5 || type === 10) nums.push(u32(at + i * 8) / (u32(at + i * 8 + 4) || 1));
      else nums.push(d[at + i]);
    }
    return { s: type === 1 || type === 7 ? "" : nums.map((x) => +x.toFixed(4)).join(" "), nums };
  };
  const gps: Record<number, { s: string; nums: number[] }> = {};
  const seen = new Set<number>();
  const walk = (off: number, kind: "main" | "gps") => {
    const at = base + off;
    if (seen.has(at) || at + 2 > end) return;
    seen.add(at);
    const n = u16(at);
    for (let i = 0; i < n; i++) {
      const e = at + 2 + i * 12;
      if (e + 12 > end) break;
      const tag = u16(e);
      if (kind === "gps") {
        const v = val(e);
        if (v) gps[tag] = v;
        continue;
      }
      if (tag === 0x8769) walk(u32(e + 8), "main");
      else if (tag === 0x8825) walk(u32(e + 8), "gps");
      else if (tag === 0x0112) orientation = u16(e + 8);
      else if (TAGS[tag]) {
        const v = val(e);
        if (!v) continue;
        let s = v.s;
        if (tag === 0x829a && v.nums[0]) s = v.nums[0] < 1 ? `1/${Math.round(1 / v.nums[0])} s` : `${v.nums[0]} s`;
        if (tag === 0x829d && v.nums[0]) s = `f/${+v.nums[0].toFixed(1)}`;
        if (tag === 0x920a && v.nums[0]) s = `${+v.nums[0].toFixed(1)} mm`;
        if (tag === 0x9c9d) s = new TextDecoder("utf-16le").decode(new Uint8Array(v.nums)).replace(/\0+$/, "");
        if (s) found.push({ cat: TAGS[tag][0], label: TAGS[tag][1], value: s.slice(0, 60) });
      }
    }
    if (kind === "main" && off === u32(base + 4)) {
      const next = u32(at + 2 + n * 12);
      if (next) walk(next, "main"); // IFD1 (thumbnail)
    }
  };
  if (u16(base + 2) !== 42) return { found, orientation };
  walk(u32(base + 4), "main");
  const deg = (v?: { nums: number[] }) => (v && v.nums.length >= 3 ? v.nums[0] + v.nums[1] / 60 + v.nums[2] / 3600 : null);
  const lat = deg(gps[2]), lon = deg(gps[4]);
  if (lat != null && lon != null) {
    const sLat = gps[1]?.s?.startsWith("S") ? -1 : 1, sLon = gps[3]?.s?.startsWith("W") ? -1 : 1;
    found.unshift({ cat: "GPS", label: "Location", value: `${(lat * sLat).toFixed(5)}, ${(lon * sLon).toFixed(5)}` });
  } else if (Object.keys(gps).length) found.unshift({ cat: "GPS", label: "GPS data", value: `${Object.keys(gps).length} fields` });
  if (gps[6]) found.push({ cat: "GPS", label: "Altitude", value: `${+(gps[6].nums[0] ?? 0).toFixed(1)} m` });
  return { found, orientation };
}
const ascii = (d: Uint8Array, at: number, n: number) => String.fromCharCode(...d.subarray(at, at + n));
/** EXIF block that only keeps the rotation, so a stripped photo still shows the right way up. */
function orientationApp1(o: number): Uint8Array {
  const tiff = [0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, o, 0, 0, 0, 0, 0, 0, 0];
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const len = body.length + 2;
  return new Uint8Array([0xff, 0xe1, len >> 8, len & 255, ...body]);
}
function stripJpeg(d: Uint8Array): { out: Uint8Array; found: Found[] } | null {
  if (d[0] !== 0xff || d[1] !== 0xd8) return null;
  const keep: Uint8Array[] = [d.subarray(0, 2)];
  const found: Found[] = [];
  let orientation = 1;
  let i = 2;
  while (i + 4 <= d.length) {
    if (d[i] !== 0xff) return null;
    const m = d[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xda) break; // image data follows: keep the rest as-is
    const len = (d[i + 2] << 8) | d[i + 3];
    const seg = d.subarray(i, i + 2 + len);
    let drop = false;
    if (m === 0xe1 && ascii(d, i + 4, 6) === "Exif\0\0") {
      const r = readTiff(d, i + 10, i + 2 + len);
      found.push(...r.found);
      if (r.orientation > 1 && r.orientation <= 8) orientation = r.orientation;
      if (!r.found.length) found.push({ cat: "camera", label: "EXIF block", value: `${len} bytes` });
      drop = true;
    } else if (m === 0xe1) {
      found.push({ cat: "XMP", label: "XMP", value: `${len} bytes` });
      drop = true;
    } else if (m === 0xed) {
      found.push({ cat: "IPTC", label: "Photoshop / IPTC", value: `${len} bytes` });
      drop = true;
    } else if (m === 0xfe) {
      found.push({ cat: "comments", label: "Comment", value: new TextDecoder().decode(seg.subarray(4)).slice(0, 60) });
      drop = true;
    } else if ((m >= 0xe3 && m <= 0xef && m !== 0xee) || (m === 0xe2 && ascii(d, i + 4, 11) !== "ICC_PROFILE")) {
      drop = true; // maker / vendor blocks (MPF, FLIR, Ducky…); keep ICC colour (APP2) and Adobe (APP14)
    }
    if (!drop) keep.push(seg);
    i += 2 + len;
  }
  if (orientation > 1) keep.splice(1, 0, orientationApp1(orientation));
  keep.push(d.subarray(i));
  const total = keep.reduce((a, s) => a + s.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const s of keep) (out.set(s, o), (o += s.length));
  return { out, found };
}
function stripPng(d: Uint8Array): { out: Uint8Array; found: Found[] } | null {
  const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!SIG.every((v, k) => d[k] === v)) return null;
  const keep: Uint8Array[] = [d.subarray(0, 8)];
  const found: Found[] = [];
  let i = 8;
  while (i + 12 <= d.length) {
    const len = ((d[i] << 24) >>> 0) + ((d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3]);
    const type = ascii(d, i + 4, 4);
    const chunk = d.subarray(i, i + 12 + len);
    let drop = false;
    if (type === "eXIf") {
      const r = readTiff(d, i + 8, i + 8 + len);
      found.push(...(r.found.length ? r.found : [{ cat: "camera", label: "EXIF block", value: `${len} bytes` }]));
      drop = true;
    } else if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
      const body = d.subarray(i + 8, i + 8 + len);
      const z = body.indexOf(0);
      const key = new TextDecoder().decode(body.subarray(0, z < 0 ? Math.min(40, body.length) : z));
      const xmp = /xmp/i.test(key);
      const v = type === "tEXt" && z >= 0 ? new TextDecoder("latin1").decode(body.subarray(z + 1)).slice(0, 60) : `${len} bytes`;
      found.push({ cat: xmp ? "XMP" : /date|time|creation/i.test(key) ? "date" : /software/i.test(key) ? "software" : /author|copyright/i.test(key) ? "author" : "text", label: key || "Text", value: v });
      drop = true;
    } else if (type === "tIME") {
      found.push({ cat: "date", label: "Modified", value: `${(d[i + 8] << 8) | d[i + 9]}-${String(d[i + 10]).padStart(2, "0")}-${String(d[i + 11]).padStart(2, "0")}` });
      drop = true;
    }
    if (!drop) keep.push(chunk);
    i += 12 + len;
    if (type === "IEND") break;
  }
  const out = new Uint8Array(keep.reduce((a, s) => a + s.length, 0));
  let o = 0;
  for (const s of keep) (out.set(s, o), (o += s.length));
  return { out, found };
}
function stripWebp(d: Uint8Array): { out: Uint8Array; found: Found[] } | null {
  if (ascii(d, 0, 4) !== "RIFF" || ascii(d, 8, 4) !== "WEBP") return null;
  const keep: Uint8Array[] = [];
  const found: Found[] = [];
  let i = 12;
  while (i + 8 <= d.length) {
    const type = ascii(d, i, 4);
    const len = d[i + 4] | (d[i + 5] << 8) | (d[i + 6] << 16) | (d[i + 7] << 24);
    const size = 8 + len + (len & 1);
    const chunk = d.slice(i, i + size);
    if (type === "EXIF") {
      let b = i + 8;
      if (ascii(d, b, 6) === "Exif\0\0") b += 6;
      const r = readTiff(d, b, i + 8 + len);
      found.push(...(r.found.length ? r.found : [{ cat: "camera", label: "EXIF block", value: `${len} bytes` }]));
    } else if (type === "XMP ") found.push({ cat: "XMP", label: "XMP", value: `${len} bytes` });
    else {
      if (type === "VP8X") chunk[8] &= ~0x0c; // clear the EXIF + XMP flags
      keep.push(chunk);
    }
    i += size;
  }
  const body = keep.reduce((a, s) => a + s.length, 0);
  const out = new Uint8Array(12 + body);
  out.set(d.subarray(0, 12));
  new DataView(out.buffer).setUint32(4, 4 + body, true);
  let o = 12;
  for (const s of keep) (out.set(s, o), (o += s.length));
  return { out, found };
}
async function cleanMeta(src: Src, env: FxEnv): Promise<FxOut> {
  const blob = env.srcBlob;
  const d = blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  const mime = blob?.type || env.srcMime;
  let r: { out: Uint8Array; found: Found[] } | null = null;
  try {
    if (d && mime === "image/jpeg") r = stripJpeg(d);
    else if (d && mime === "image/png") r = stripPng(d);
    else if (d && mime === "image/webp") r = stripWebp(d);
  } catch {
    r = null;
  }
  let out: Blob, how: MetaOpts["how"] = "lossless";
  if (r) out = new Blob([r.out as BlobPart], { type: mime });
  else {
    // Other formats: a fresh canvas encode carries no metadata at all.
    const { c, ctx } = mk(env, src.w, src.h);
    ctx.drawImage(src.img, 0, 0, src.w, src.h);
    out = await toBlob(c, "image/png");
    how = "re-encoded";
  }
  const found = r?.found ?? [];
  const removed = CAT_ORDER.filter((c) => found.some((f) => f.cat === c));
  const patch: MetaOpts = { found: found.slice(0, 40).map((f) => [f.label, f.value]), removed, how };
  return {
    blob: out, w: src.w, h: src.h, key: "clean",
    label: removed.length ? `Removed: ${removed.join(", ")}` : how === "re-encoded" ? "Re-encoded clean" : "No metadata found",
    patch: patch as Record<string, unknown>,
  };
}

// ---------- Screen Redact ----------
async function redact(src: Src, o: RedactOpts, env: FxEnv): Promise<FxOut> {
  const W = src.w, H = src.h;
  const { c, ctx } = mk(env, W, H);
  if (env.srcMime === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(src.img, 0, 0, W, H);
  for (const b of o.boxes) {
    const x = Math.max(0, Math.round(b.x * W)), y = Math.max(0, Math.round(b.y * H));
    const w = Math.min(W - x, Math.round(b.w * W)), h = Math.min(H - y, Math.round(b.h * H));
    if (w < 1 || h < 1) continue;
    if (o.style === "black") {
      ctx.fillStyle = "#000";
      ctx.fillRect(x, y, w, h);
      continue;
    }
    // Block size grows with strength and the box size, so text never stays legible.
    const block = Math.max(4, Math.round((Math.min(W, H) * (0.006 + o.strength * 0.0005)) + Math.min(w, h) * 0.04));
    const tw = Math.max(1, Math.round(w / block)), th = Math.max(1, Math.round(h / block));
    const t = mk(env, tw, th);
    t.ctx.drawImage(c, x, y, w, h, 0, 0, tw, th);
    if (o.style === "pixelate") {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(t.c, 0, 0, tw, th, x, y, w, h);
      ctx.restore();
    } else {
      // Blur: the same tiny copy, shrunk once more and scaled back up smoothly (no fine detail survives).
      const t2 = mk(env, Math.max(1, Math.round(tw / 2)), Math.max(1, Math.round(th / 2)));
      t2.ctx.drawImage(t.c, 0, 0, t2.c.width, t2.c.height);
      const up = mk(env, tw * 2, th * 2);
      up.ctx.drawImage(t2.c, 0, 0, tw * 2, th * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(up.c, x, y, w, h);
      ctx.restore();
    }
  }
  return { blob: await encodeLikeSource(c, env), w: W, h: H, key: "redacted", label: `Redact · ${o.boxes.length} area${o.boxes.length === 1 ? "" : "s"}` };
}
