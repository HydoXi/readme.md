// Document converter engine (main thread). Loaded lazily; libraries load on first use.
// Files never leave the device: PDF reading uses pdf.js (its own worker), everything else
// heavy (unzip, DOCX, Markdown, all writers) runs in doc.worker.ts.
import type { Block, Chapter, Doc, DocImg, PdfTask, Run, WorkerReq, WorkerRes } from "./doc-shared";
import { runsText } from "./doc-shared";
import type { DocEl, DocKind, PageImgOpts } from "./model";

export type Status = (s: "preparing" | "working") => void;

// ---------- worker RPC ----------
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { res: (v: unknown) => void; rej: (e: Error) => void; status?: Status }>();
function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./doc.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<WorkerRes>) => {
    const m = e.data;
    const p = pending.get(m.id);
    if (!p) return;
    if ("status" in m) return p.status?.(m.status);
    pending.delete(m.id);
    if (m.ok) p.res(m.value);
    else p.rej(new Error(m.error));
  };
  worker.onerror = (e) => {
    for (const p of pending.values()) p.rej(new Error(e.message || "Converter crashed"));
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}
type Dist<T> = T extends unknown ? Omit<T, "id"> : never;
function call<T>(req: Dist<WorkerReq>, status?: Status, transfer: Transferable[] = []): Promise<T> {
  const id = ++seq;
  return new Promise<T>((res, rej) => {
    pending.set(id, { res: res as (v: unknown) => void, rej, status });
    getWorker().postMessage({ ...req, id }, transfer);
  });
}

// ---------- pdf.js ----------
type PdfJs = typeof import("pdfjs-dist");
let pdfjsP: Promise<PdfJs> | null = null;
function pdfjs(status?: Status) {
  if (!pdfjsP) {
    status?.("preparing");
    pdfjsP = (async () => {
      const [m, w] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
      m.GlobalWorkerOptions.workerSrc = w.default;
      return m;
    })();
    pdfjsP.catch(() => (pdfjsP = null));
  }
  return pdfjsP;
}
async function openPdf(bytes: Uint8Array, status?: Status) {
  const m = await pdfjs(status);
  status?.("working");
  // pdf.js takes ownership of the buffer it's given, so hand it a copy.
  const task = m.getDocument({ data: bytes.slice() });
  const pdf = await task.promise;
  return Object.assign(pdf, { destroy: () => task.destroy() });
}

// ---------- helpers ----------
export async function dataUrlToBytes(src: string) {
  return new Uint8Array(await (await fetch(src)).arrayBuffer());
}
export function bytesToDataUrl(bytes: Uint8Array, mime: string) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(new Blob([bytes as BlobPart], { type: mime }));
  });
}
const canvasBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Encoding failed"))), type, q));
async function canvasImg(c: HTMLCanvasElement, type: "image/png" | "image/jpeg" = "image/png", q?: number): Promise<DocImg> {
  const b = await canvasBlob(c, type, q);
  return { bytes: new Uint8Array(await b.arrayBuffer()), mime: type, w: c.width, h: c.height };
}
/** Any browser-decodable image → PNG/JPEG bytes the writers can embed. */
async function normImage(bytes: Uint8Array, mime: string): Promise<DocImg | null> {
  try {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mime }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      let w = img.naturalWidth || 300, h = img.naturalHeight || 200;
      if ((mime === "image/png" || mime === "image/jpeg") && Math.max(w, h) <= 3000) return { bytes, mime, w, h };
      const s = Math.min(1, 3000 / Math.max(w, h));
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      if (mime === "image/jpeg") {
        ctx.drawImage(img, 0, 0, w, h);
        return canvasImg(c, "image/jpeg", 0.88);
      }
      ctx.drawImage(img, 0, 0, w, h);
      return canvasImg(c, "image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}
async function thumbFromImage(im: DocImg) {
  const url = URL.createObjectURL(new Blob([im.bytes as BlobPart], { type: im.mime }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, 400 / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
const MIME_BY_EXT: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", avif: "image/avif" };
const extMime = (p: string) => MIME_BY_EXT[p.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ""] ?? "";

// ---------- HTML → blocks ----------
type Ctx = { img: (src: string, alt: string) => Promise<string | null> };
const SKIP = new Set(["script", "style", "head", "title", "meta", "link", "noscript", "template", "iframe", "object", "button", "input", "select", "textarea", "form", "nav"]);
const BLOCKISH = new Set(["p", "div", "section", "article", "header", "footer", "main", "aside", "figure", "figcaption", "body", "html", "dl", "dt", "dd", "address", "center", "caption", "table", "tbody", "thead", "tfoot", "details", "summary"]);
async function htmlToBlocks(root: Element, ctx: Ctx): Promise<Block[]> {
  const blocks: Block[] = [];
  let runs: Run[] = [];
  const lists: { ordered: boolean; n: number }[] = [];
  let quote = 0;
  const flush = (kind: "p" | "h" | "li" = "p", level = 1, li?: { ordered: boolean; n: number; depth: number }) => {
    // collapse whitespace across runs
    const out: Run[] = [];
    for (const r of runs) {
      const t = r.text.replace(/[ \t\r\f\v]+/g, " ").replace(/ ?\n ?/g, "\n");
      if (!t) continue;
      const last = out[out.length - 1];
      if (last && last.b === r.b && last.i === r.i && last.code === r.code && last.href === r.href) last.text += t;
      else out.push({ ...r, text: t });
    }
    for (let i = 1; i < out.length; i++) if (/[ \n]$/.test(out[i - 1].text) && out[i].text.startsWith(" ")) out[i].text = out[i].text.slice(1);
    if (out.length) {
      out[0].text = out[0].text.replace(/^[ \n]+/, "");
      out[out.length - 1].text = out[out.length - 1].text.replace(/[ \n]+$/, "");
    }
    const clean = out.filter((r) => r.text);
    runs = [];
    if (!clean.length) return;
    if (kind === "h") blocks.push({ t: "h", level, runs: clean });
    else if (kind === "li" && li) blocks.push({ t: "li", runs: clean, ...li });
    else if (quote) blocks.push({ t: "quote", runs: clean });
    else blocks.push({ t: "p", runs: clean });
  };
  const walk = async (n: Node, st: Omit<Run, "text">): Promise<void> => {
    if (n.nodeType === 3) {
      runs.push({ ...st, text: n.nodeValue ?? "" });
      return;
    }
    if (n.nodeType !== 1) return;
    const el = n as Element;
    const tag = el.localName.toLowerCase();
    if (SKIP.has(tag)) return;
    if (el.getAttribute("hidden") !== null || /display:\s*none/i.test(el.getAttribute("style") ?? "")) return;
    const kids = async (s = st) => {
      for (const c of [...el.childNodes]) await walk(c, s);
    };
    if (tag === "img" || tag === "image") {
      const src = el.getAttribute("src") ?? el.getAttribute("href") ?? el.getAttribute("xlink:href") ?? el.getAttributeNS("http://www.w3.org/1999/xlink", "href") ?? "";
      const id = src ? await ctx.img(src, el.getAttribute("alt") ?? "") : null;
      if (id) {
        flush();
        blocks.push({ t: "img", id, alt: el.getAttribute("alt") ?? undefined });
      }
      return;
    }
    if (tag === "svg") {
      for (const im of [...el.querySelectorAll("image")]) await walk(im, st);
      return;
    }
    if (tag === "br") {
      runs.push({ ...st, text: "\n" });
      return;
    }
    const hm = tag.match(/^h([1-6])$/);
    if (hm) {
      flush();
      await kids();
      flush("h", +hm[1]);
      return;
    }
    if (tag === "ul" || tag === "ol") {
      flush();
      const start = Number(el.getAttribute("start") ?? 1);
      lists.push({ ordered: tag === "ol", n: (Number.isFinite(start) ? start : 1) - 1 });
      await kids();
      flush();
      lists.pop();
      return;
    }
    if (tag === "li") {
      flush();
      const L = lists[lists.length - 1] ?? { ordered: false, n: 0 };
      L.n++;
      const info = { ordered: L.ordered, n: L.n, depth: Math.max(0, lists.length - 1) };
      // Content up to a nested list belongs to this item.
      for (const c of [...el.childNodes]) {
        if (c.nodeType === 1 && /^(ul|ol)$/i.test((c as Element).localName)) {
          flush("li", 1, info);
          await walk(c, st);
        } else if (c.nodeType === 1 && /^(p|div)$/i.test((c as Element).localName)) {
          for (const cc of [...c.childNodes]) await walk(cc, st);
          runs.push({ ...st, text: " " });
        } else await walk(c, st);
      }
      flush("li", 1, info);
      return;
    }
    if (tag === "blockquote") {
      flush();
      quote++;
      await kids();
      flush();
      quote--;
      return;
    }
    if (tag === "pre") {
      flush();
      const text = (el.textContent ?? "").replace(/\n$/, "");
      if (text.trim()) blocks.push({ t: "pre", text });
      return;
    }
    if (tag === "hr") {
      flush();
      blocks.push({ t: "hr" });
      return;
    }
    if (tag === "tr") {
      flush();
      const cells = [...el.children].filter((c) => /^(td|th)$/i.test(c.localName));
      for (const [i, c] of cells.entries()) {
        if (i) runs.push({ ...st, text: "  |  " });
        for (const cc of [...c.childNodes]) await walk(cc, c.localName.toLowerCase() === "th" ? { ...st, b: true } : st);
      }
      flush();
      return;
    }
    if (tag === "b" || tag === "strong") return kids({ ...st, b: true });
    if (tag === "i" || tag === "em" || tag === "cite") return kids({ ...st, i: true });
    if (tag === "code" || tag === "kbd" || tag === "samp" || tag === "tt") return kids({ ...st, code: true });
    if (tag === "a") {
      const href = el.getAttribute("href") ?? "";
      return kids(/^(https?:|mailto:)/i.test(href) ? { ...st, href } : st);
    }
    if (BLOCKISH.has(tag) || tag === "td" || tag === "th" || tag === "li") {
      flush();
      await kids();
      flush();
      return;
    }
    await kids();
  };
  await walk(root, {});
  flush();
  return blocks;
}
/** Split blocks into chapters at the top heading level that's present (h1, else h2). */
function chapterize(blocks: Block[], fallback: string): Chapter[] {
  const top = [1, 2].find((l) => blocks.filter((b) => b.t === "h" && b.level === l).length >= 2);
  if (!top) return [{ title: firstHeading(blocks) ?? fallback, blocks }];
  const out: Chapter[] = [];
  let cur: Chapter = { title: fallback, blocks: [] };
  for (const b of blocks) {
    if (b.t === "h" && b.level === top) {
      if (cur.blocks.length) out.push(cur);
      cur = { title: runsText(b.runs).slice(0, 120), blocks: [] };
    }
    cur.blocks.push(b);
  }
  if (cur.blocks.length) out.push(cur);
  return out;
}
const firstHeading = (blocks: Block[]) => {
  const h = blocks.find((b) => b.t === "h");
  return h && h.t === "h" ? runsText(h.runs).slice(0, 120) : undefined;
};

function imageStore() {
  const images: Record<string, DocImg> = {};
  let n = 0;
  return {
    images,
    add(im: DocImg) {
      const id = `i${++n}`;
      images[id] = im;
      return id;
    },
  };
}
const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || "document";
const parseHtml = (html: string) => new DOMParser().parseFromString(html, "text/html");

async function htmlDoc(html: string, name: string): Promise<Doc> {
  const dom = parseHtml(html);
  const store = imageStore();
  const blocks = await htmlToBlocks(dom.body, {
    img: async (src) => {
      const m = src.match(/^data:([^;,]+)/);
      if (!m) return null; // remote images would leave the device; skip them
      const im = await normImage(await dataUrlToBytes(src), m[1]);
      return im ? store.add(im) : null;
    },
  });
  const title = dom.title?.trim() || firstHeading(blocks) || baseName(name);
  return { title, chapters: chapterize(blocks, title), images: store.images };
}
function txtDoc(text: string, name: string): Doc {
  const paras = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const blocks: Block[] = paras.map((p) => ({ t: "p", runs: [{ text: p }] }));
  const title = baseName(name);
  return { title, chapters: [{ title, blocks }], images: {} };
}

// ---------- EPUB ----------
type Zip = Record<string, Uint8Array>;
const unzip = (bytes: Uint8Array, status?: Status) => call<Zip>({ op: "unzip", bytes: bytes.slice() }, status);
const dec = new TextDecoder();
const resolve = (base: string, rel: string) => {
  const parts = (base.includes("/") ? base.slice(0, base.lastIndexOf("/") + 1) : "").split("/").filter(Boolean);
  for (const p of decodeURIComponent(rel.split("#")[0]).split("/")) {
    if (p === "..") parts.pop();
    else if (p && p !== ".") parts.push(p);
  }
  return parts.join("/");
};
function epubPackage(zip: Zip) {
  const container = zip["META-INF/container.xml"];
  if (!container) throw new Error("This EPUB is missing its container file");
  const cx = new DOMParser().parseFromString(dec.decode(container), "application/xml");
  const opfPath = cx.getElementsByTagName("rootfile")[0]?.getAttribute("full-path") ?? "";
  const opfBytes = zip[opfPath];
  if (!opfBytes) throw new Error("This EPUB is missing its package file");
  const opf = new DOMParser().parseFromString(dec.decode(opfBytes), "application/xml");
  const manifest = new Map<string, { href: string; type: string; props: string }>();
  for (const it of [...opf.getElementsByTagName("item")])
    manifest.set(it.getAttribute("id") ?? "", { href: resolve(opfPath, it.getAttribute("href") ?? ""), type: it.getAttribute("media-type") ?? "", props: it.getAttribute("properties") ?? "" });
  const spine = [...opf.getElementsByTagName("itemref")].filter((r) => r.getAttribute("linear") !== "no").map((r) => manifest.get(r.getAttribute("idref") ?? "")).filter((x): x is { href: string; type: string; props: string } => !!x && /html|xml/.test(x.type));
  const dc = (tag: string) => opf.getElementsByTagNameNS("http://purl.org/dc/elements/1.1/", tag)[0]?.textContent?.trim();
  let coverHref = [...manifest.values()].find((m) => m.props.split(/\s+/).includes("cover-image"))?.href;
  if (!coverHref) {
    const metaCover = [...opf.getElementsByTagName("meta")].find((m) => m.getAttribute("name") === "cover")?.getAttribute("content");
    const c = metaCover ? manifest.get(metaCover) : undefined;
    if (c && c.type.startsWith("image/")) coverHref = c.href;
  }
  return { spine, title: dc("title"), author: dc("creator"), coverHref, opfPath };
}
async function epubDoc(bytes: Uint8Array, name: string, status?: Status): Promise<Doc> {
  const zip = await unzip(bytes, status);
  const pkg = epubPackage(zip);
  const store = imageStore();
  const seen = new Map<string, string>();
  const imgFrom = async (path: string) => {
    if (seen.has(path)) return seen.get(path)!;
    const b = zip[path];
    if (!b) return null;
    const im = await normImage(b, extMime(path) || "image/png");
    if (!im) return null;
    const id = store.add(im);
    seen.set(path, id);
    return id;
  };
  const chapters: Chapter[] = [];
  for (const [i, item] of pkg.spine.entries()) {
    const raw = zip[item.href];
    if (!raw) continue;
    const text = dec.decode(raw);
    let dom = new DOMParser().parseFromString(text, "application/xhtml+xml");
    if (dom.getElementsByTagName("parsererror").length) dom = parseHtml(text);
    const body = dom.getElementsByTagName("body")[0] ?? dom.documentElement;
    const blocks = await htmlToBlocks(body, { img: (src) => (src.startsWith("data:") ? Promise.resolve(null) : imgFrom(resolve(item.href, src))) });
    if (!blocks.length) continue;
    chapters.push({ title: firstHeading(blocks) ?? `Chapter ${i + 1}`, blocks });
  }
  const cover = pkg.coverHref ? ((await imgFrom(pkg.coverHref)) ?? undefined) : undefined;
  return { title: pkg.title || baseName(name), author: pkg.author, chapters, images: store.images, cover };
}

// ---------- PDF → Doc ----------
type TItem = { str: string; x: number; y: number; w: number; size: number; font: string; eol: boolean };
type Line = { text: string; x: number; y: number; size: number; bold: boolean; italic: boolean; page: number };
const mul = (a: number[], b: number[]) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];

async function pdfDoc(bytes: Uint8Array, name: string, status?: Status): Promise<Doc> {
  const m = await pdfjs(status);
  const pdf = await openPdf(bytes, status);
  try {
    const meta = await pdf.getMetadata().catch(() => null);
    const info = (meta?.info ?? {}) as { Title?: string; Author?: string };
    const store = imageStore();
    type PageOut = { lines: Line[]; imgs: { id: string; y: number }[] };
    const pages: PageOut[] = [];
    let chars = 0;
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const styles = tc.styles as Record<string, { fontFamily?: string }>;
      const items: TItem[] = [];
      for (const it of tc.items as { str?: string; transform: number[]; width: number; height: number; fontName: string; hasEOL?: boolean }[]) {
        if (typeof it.str !== "string") continue;
        // Sideways margin text (arXiv stamps, watermarks) isn't part of the reading flow.
        if (Math.abs(it.transform[1]) > Math.abs(it.transform[0]) + 0.01) continue;
        const size = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10;
        items.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, size, font: `${it.fontName} ${styles[it.fontName]?.fontFamily ?? ""}`, eol: !!it.hasEOL });
      }
      // items → lines
      const lines: Line[] = [];
      let cur: (Line & { end: number; sizes: number[] }) | null = null;
      const fontNames = await fontNamesFor(page, items);
      for (const it of items) {
        if (!it.str && !it.eol) continue;
        const real = fontNames.get(it.font) ?? it.font;
        const bold = /bold|black|heavy|semibold|demi/i.test(real), italic = /italic|oblique/i.test(real);
        if (cur && Math.abs(it.y - cur.y) < Math.max(2, cur.size * 0.45) && it.x >= cur.end - cur.size * 2) {
          const gap = it.x - cur.end;
          if (it.str && gap > cur.size * 0.15 && !/\s$/.test(cur.text) && !/^\s/.test(it.str)) cur.text += " ";
          cur.text += it.str;
          if (it.str.trim()) {
            cur.end = it.x + it.w;
            cur.sizes.push(it.size);
            cur.bold &&= bold || !it.str.trim();
          }
        } else {
          if (cur) lines.push(cur);
          if (!it.str.trim()) {
            cur = null;
            continue;
          }
          cur = { text: it.str, x: it.x, y: it.y, size: it.size, bold, italic, page: p, end: it.x + it.w, sizes: [it.size] };
        }
        if (it.eol && cur) {
          lines.push(cur);
          cur = null;
        }
      }
      if (cur) lines.push(cur);
      const clean = lines
        .map((l) => ({ ...l, text: l.text.replace(/\s+/g, " ").trim(), size: "sizes" in l ? Math.max(...(l as unknown as { sizes: number[] }).sizes) : l.size }))
        .filter((l) => l.text);
      chars += clean.reduce((a, l) => a + l.text.length, 0);
      // images with their position, via the operator list's transform stack
      const imgs: { id: string; y: number }[] = [];
      try {
        const ops = await page.getOperatorList();
        const O = m.OPS;
        let ctm = [1, 0, 0, 1, 0, 0];
        const stack: number[][] = [];
        for (let i = 0; i < ops.fnArray.length; i++) {
          const fn = ops.fnArray[i], args = ops.argsArray[i];
          if (fn === O.save) stack.push(ctm);
          else if (fn === O.restore) ctm = stack.pop() ?? ctm;
          else if (fn === O.transform) ctm = mul(ctm, args as number[]);
          else if (fn === O.paintImageXObject && imgs.length < 40) {
            const w = Math.hypot(ctm[0], ctm[1]), h = Math.hypot(ctm[2], ctm[3]);
            if (w < 40 || h < 40) continue;
            const im = await pageImage(page, args[0] as string);
            if (im) imgs.push({ id: store.add(im), y: ctm[5] + h });
          }
        }
      } catch {
        /* images are best-effort */
      }
      pages.push({ lines: clean, imgs });
      page.cleanup();
    }
    if (chars < 20 * Math.min(pdf.numPages, 3)) throw new NoTextError();
    return pdfLinesToDoc(pages, info.Title?.trim() || baseName(name), info.Author?.trim(), store.images);
  } finally {
    pdf.destroy();
  }
}
export class NoTextError extends Error {
  constructor() {
    super("This PDF has no text layer");
  }
}
/** pdf.js only exposes "g_d0_f1"-style ids in text content; the real font name (Bold/Italic) lives on the font object. */
async function fontNamesFor(page: { commonObjs: { get: (id: string, cb?: (v: unknown) => void) => unknown; has?: (id: string) => boolean } }, items: TItem[]) {
  const out = new Map<string, string>();
  for (const it of items) {
    if (out.has(it.font)) continue;
    const id = it.font.split(" ")[0];
    try {
      const f = page.commonObjs.has?.(id) ? (page.commonObjs.get(id) as { name?: string; loadedName?: string } | undefined) : undefined;
      out.set(it.font, `${f?.name ?? ""} ${it.font}`);
    } catch {
      out.set(it.font, it.font);
    }
  }
  return out;
}
async function pageImage(page: { objs: { get: (id: string, cb: (v: unknown) => void) => void } }, name: string): Promise<DocImg | null> {
  const obj = await new Promise<unknown>((res) => {
    const t = setTimeout(() => res(null), 3000);
    try {
      page.objs.get(name, (v) => {
        clearTimeout(t);
        res(v);
      });
    } catch {
      clearTimeout(t);
      res(null);
    }
  });
  const o = obj as { width?: number; height?: number; bitmap?: ImageBitmap; data?: Uint8ClampedArray; kind?: number } | null;
  if (!o?.width || !o.height) return null;
  const s = Math.min(1, 1600 / Math.max(o.width, o.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(o.width * s));
  c.height = Math.max(1, Math.round(o.height * s));
  const ctx = c.getContext("2d")!;
  if (o.bitmap) ctx.drawImage(o.bitmap, 0, 0, c.width, c.height);
  else if (o.data) {
    const src = document.createElement("canvas");
    src.width = o.width;
    src.height = o.height;
    const id = src.getContext("2d")!.createImageData(o.width, o.height);
    const d = o.data, px = o.width * o.height;
    if (o.kind === 3) id.data.set(d.subarray(0, px * 4));
    else if (o.kind === 2) for (let i = 0; i < px; i++) (id.data[i * 4] = d[i * 3]), (id.data[i * 4 + 1] = d[i * 3 + 1]), (id.data[i * 4 + 2] = d[i * 3 + 2]), (id.data[i * 4 + 3] = 255);
    else if (o.kind === 1) {
      const rowBytes = (o.width + 7) >> 3;
      for (let y = 0; y < o.height; y++)
        for (let x = 0; x < o.width; x++) {
          const v = (d[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
          const k = (y * o.width + x) * 4;
          id.data[k] = id.data[k + 1] = id.data[k + 2] = v;
          id.data[k + 3] = 255;
        }
    } else return null;
    src.getContext("2d")!.putImageData(id, 0, 0);
    ctx.drawImage(src, 0, 0, c.width, c.height);
  } else return null;
  // Photos → JPEG (small); anything with transparency stays PNG.
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  let alpha = false;
  for (let i = 3; i < px.length; i += 4 * 97) if (px[i] < 250) { alpha = true; break; }
  return alpha ? canvasImg(c, "image/png") : canvasImg(c, "image/jpeg", 0.85);
}
function pdfLinesToDoc(pages: { lines: Line[]; imgs: { id: string; y: number }[] }[], title: string, author: string | undefined, images: Record<string, DocImg>): Doc {
  // Body text size = the size carrying the most characters.
  const weight = new Map<number, number>();
  for (const p of pages) for (const l of p.lines) weight.set(Math.round(l.size), (weight.get(Math.round(l.size)) ?? 0) + l.text.length);
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 11;
  // Running headers/footers: identical short lines repeated on many pages, and bare page numbers.
  const freq = new Map<string, number>();
  for (const p of pages) for (const t of new Set(p.lines.map((l) => l.text.replace(/\d+/g, "#")))) freq.set(t, (freq.get(t) ?? 0) + 1);
  const repeated = (t: string) => pages.length >= 4 && (freq.get(t.replace(/\d+/g, "#")) ?? 0) >= pages.length * 0.5 && t.length < 80;
  const pageBlocks: Block[][] = [];
  for (const p of pages) {
    const blocks: Block[] = [];
    const ys = p.lines.map((l) => l.y);
    const top = Math.max(...ys), bottom = Math.min(...ys);
    let para: { runs: Run[]; size: number; lastY: number; heading: number; text: string } | null = null;
    const end = () => {
      if (!para) return;
      const runs = para.runs.filter((r) => r.text);
      if (para.heading) blocks.push({ t: "h", level: para.heading, runs: [{ text: runsText(runs) }] });
      else {
        const bullet = runs[0]?.text.match(/^\s*([•●▪◦‣∙·–-]|\d{1,3}[.)])\s+/);
        if (bullet) {
          runs[0] = { ...runs[0], text: runs[0].text.slice(bullet[0].length) };
          const ordered = /\d/.test(bullet[1]);
          blocks.push({ t: "li", runs, ordered, n: ordered ? parseInt(bullet[1]) : 0, depth: 0 });
        } else blocks.push({ t: "p", runs });
      }
      para = null;
    };
    const imgs = [...p.imgs].sort((a, b) => b.y - a.y);
    for (const l of p.lines) {
      while (imgs.length && imgs[0].y > l.y + l.size) {
        end();
        blocks.push({ t: "img", id: imgs.shift()!.id });
      }
      const isEdge = l.y === top || l.y === bottom;
      if ((isEdge && /^(page\s*)?\d{1,4}(\s*(of|\/)\s*\d+)?$/i.test(l.text)) || (isEdge && repeated(l.text))) continue;
      const ratio = l.size / body;
      const heading = l.text.length < 140 && (ratio >= 1.15 || (l.bold && ratio >= 0.98 && l.text.length < 80 && !/[.,;:]$/.test(l.text))) ? (ratio >= 1.7 ? 1 : ratio >= 1.3 ? 2 : 3) : 0;
      const gap = para ? para.lastY - l.y : 0;
      const continues =
        para &&
        para.heading === heading &&
        Math.abs(para.size - l.size) < 1 &&
        gap > 0 &&
        gap < l.size * (heading ? 1.9 : 1.75) &&
        !(heading === 0 && /^\s*([•●▪◦‣∙·–-]|\d{1,3}[.)])\s+/.test(l.text));
      if (!continues) {
        end();
        para = { runs: [], size: l.size, lastY: l.y, heading, text: "" };
      }
      const cur = para!;
      const prev = cur.runs[cur.runs.length - 1];
      const text = l.text;
      if (prev) {
        // De-hyphenate words split across lines.
        if (/[a-z]-$/.test(prev.text) && /^[a-z]/.test(text)) prev.text = prev.text.slice(0, -1);
        else prev.text += " ";
      }
      const run: Run = { text };
      if (!heading && l.bold) run.b = true;
      if (l.italic) run.i = true;
      if (prev && prev.b === run.b && prev.i === run.i) prev.text += text;
      else cur.runs.push(run);
      cur.lastY = l.y;
    }
    end();
    for (const im of imgs) blocks.push({ t: "img", id: im.id });
    pageBlocks.push(blocks);
  }
  let all = pageBlocks.flat();
  // The same "heading" text over and over (figure labels, table headers) isn't a heading.
  const hCount = new Map<string, number>();
  for (const b of all) if (b.t === "h") hCount.set(runsText(b.runs), (hCount.get(runsText(b.runs)) ?? 0) + 1);
  const demote = (b: Block): Block => (b.t === "h" && (hCount.get(runsText(b.runs)) ?? 0) >= 3 ? { t: "p", runs: b.runs.map((r) => ({ ...r, b: true })) } : b);
  all = all.map(demote);
  // Chapters at the top heading level that occurs at least twice (h1, else h1–h2, else h1–h3).
  const lvl = [1, 2, 3].find((l) => all.filter((b) => b.t === "h" && b.level <= l).length >= 2);
  const nHead = lvl ? all.filter((b) => b.t === "h" && b.level <= lvl).length : 0;
  const chapters: Chapter[] =
    lvl && nHead <= Math.max(60, pages.length * 3)
      ? splitAtHeadings(all, title, lvl)
      : pageBlocks.map((blocks, i) => ({ title: `Page ${i + 1}`, blocks: blocks.map(demote) })).filter((c) => c.blocks.length);
  return { title, author, chapters, images };
}
function splitAtHeadings(all: Block[], title: string, lvl: number): Chapter[] {
  const out: Chapter[] = [];
  let cur: Chapter = { title, blocks: [] };
  for (const b of all) {
    if (b.t === "h" && b.level <= lvl) {
      if (cur.blocks.length) out.push(cur);
      cur = { title: runsText(b.runs).slice(0, 120), blocks: [] };
    }
    cur.blocks.push(b);
  }
  if (cur.blocks.length) out.push(cur);
  return out;
}

// ---------- public API ----------
export async function readDoc(kind: DocKind, bytes: Uint8Array, name: string, status?: Status): Promise<Doc> {
  if (kind === "pdf") return pdfDoc(bytes, name, status);
  if (kind === "epub") return epubDoc(bytes, name, status);
  if (kind === "docx") return htmlDoc(await call<string>({ op: "docx", bytes: bytes.slice() }, status), name);
  const text = dec.decode(bytes);
  if (kind === "md") {
    const d = await htmlDoc(await call<string>({ op: "markdown", text }, status), name);
    if (!d.title || d.title === baseName(name)) d.title = firstHeading(d.chapters.flatMap((c) => c.blocks)) ?? baseName(name);
    return d;
  }
  if (kind === "html") return htmlDoc(text, name);
  return txtDoc(text, name);
}
/** PDF to Audio: the plain text of every page, in reading order (empty strings for pages without text). */
export async function pdfPageTexts(bytes: Uint8Array, status?: Status): Promise<string[]> {
  const pdf = await openPdf(bytes, status);
  try {
    const out: string[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const tc = await (await pdf.getPage(p)).getTextContent();
      let s = "";
      for (const it of tc.items as { str?: string; transform: number[]; hasEOL?: boolean }[]) {
        if (typeof it.str !== "string") continue;
        if (Math.abs(it.transform[1]) > Math.abs(it.transform[0]) + 0.01) continue;
        s += it.str + (it.hasEOL ? "\n" : "");
      }
      // Join words hyphenated across lines, keep blank-line paragraph breaks, fold the rest into spaces.
      out.push(
        s
          .replace(/(\w)-\n(\w)/g, "$1$2")
          .replace(/[ \t]+/g, " ")
          .replace(/\n\s*\n/g, "\u2029")
          .replace(/\s*\n\s*/g, " ")
          .replace(/\u2029/g, "\n\n")
          .trim(),
      );
    }
    return out;
  } finally {
    pdf.destroy();
  }
}
export function writeDoc(doc: Doc, fmt: DocKind, status?: Status) {
  return call<Uint8Array>({ op: "write", doc, fmt }, status);
}

/** Card facts: first-page/cover thumbnail, page or chapter count, and whether a PDF has text. */
export async function inspect(kind: DocKind, bytes: Uint8Array, status?: Status): Promise<Pick<DocEl, "thumb" | "count" | "noText">> {
  try {
    if (kind === "pdf") {
      const pdf = await openPdf(bytes, status);
      try {
        const page = await pdf.getPage(1);
        const vp0 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 400 / vp0.width });
        const c = document.createElement("canvas");
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
        let chars = 0;
        for (let p = 1; p <= Math.min(3, pdf.numPages); p++) {
          const tc = await (await pdf.getPage(p)).getTextContent();
          for (const it of tc.items as { str?: string }[]) chars += (it.str ?? "").trim().length;
        }
        return { thumb: c.toDataURL("image/jpeg", 0.8), count: { n: pdf.numPages, unit: "page" }, noText: chars < 20 * Math.min(3, pdf.numPages) };
      } finally {
        pdf.destroy();
      }
    }
    if (kind === "epub") {
      const zip = await unzip(bytes, status);
      const pkg = epubPackage(zip);
      let thumb: string | undefined;
      const cb = pkg.coverHref ? zip[pkg.coverHref] : undefined;
      if (cb) {
        const im = await normImage(cb, extMime(pkg.coverHref!) || "image/jpeg");
        if (im) thumb = await thumbFromImage(im);
      }
      return { thumb, count: { n: pkg.spine.length, unit: "chapter" } };
    }
    if (kind === "docx") {
      const zip = await unzip(bytes, status);
      const app = zip["docProps/app.xml"];
      const n = app ? Number(dec.decode(app).match(/<Pages>(\d+)<\/Pages>/)?.[1] ?? 0) : 0;
      return n ? { count: { n, unit: "page" } } : {};
    }
  } catch {
    /* card still works without the extras */
  }
  return {};
}

/** Render each PDF page to a PNG (about 150 dpi for A4), up to `max` pages. */
export async function pdfPages(bytes: Uint8Array, max: number, status?: Status, onPage?: (i: number, n: number) => void) {
  const pdf = await openPdf(bytes, status);
  try {
    const out: { src: string; w: number; h: number; size: number }[] = [];
    const n = Math.min(pdf.numPages, max);
    for (let p = 1; p <= n; p++) {
      onPage?.(p, n);
      const page = await pdf.getPage(p);
      const vp0 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: Math.min(1240 / vp0.width, 2400 / vp0.height) });
      const c = document.createElement("canvas");
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
      const blob = await canvasBlob(c, "image/png");
      out.push({ src: await bytesToDataUrl(new Uint8Array(await blob.arrayBuffer()), "image/png"), w: c.width, h: c.height, size: blob.size });
      page.cleanup();
    }
    return { pages: out, total: pdf.numPages };
  } finally {
    pdf.destroy();
  }
}

/**
 * PDF → ZIP: render pages as PNG or JPG blobs at `dpi` (72 dpi = 1 PDF point per pixel), up to `max`
 * pages. The longest side is capped at 8000 px so huge pages stay inside canvas limits.
 */
export async function pdfPageBlobs(
  bytes: Uint8Array, o: PageImgOpts, max: number, status?: Status, onPage?: (i: number, n: number) => void,
) {
  const pdf = await openPdf(bytes, status);
  try {
    const out: { blob: Blob; w: number; h: number }[] = [];
    const n = Math.min(pdf.numPages, max);
    const mime = o.fmt === "png" ? "image/png" : "image/jpeg";
    for (let p = 1; p <= n; p++) {
      onPage?.(p, n);
      const page = await pdf.getPage(p);
      const vp0 = page.getViewport({ scale: 1 });
      const scale = Math.min(o.dpi / 72, 8000 / Math.max(vp0.width, vp0.height));
      const vp = page.getViewport({ scale });
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(vp.width));
      c.height = Math.max(1, Math.round(vp.height));
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
      out.push({ blob: await canvasBlob(c, mime, o.fmt === "jpeg" ? o.quality : undefined), w: c.width, h: c.height });
      c.width = c.height = 0;
      page.cleanup();
    }
    return { pages: out, total: pdf.numPages };
  } finally {
    pdf.destroy();
  }
}

/**
 * For OCR: each page's own text layer (line breaks kept), whether the page paints images, and,
 * for pages `render(p, text, images)` asks for, the page rendered at `dpi` as a PNG after `prep`
 * (e.g. binarization) has run on the canvas.
 */
export async function pdfOcrPages(
  bytes: Uint8Array, dpi: number, max: number,
  render: (p: number, text: string, images: boolean) => boolean,
  prep?: (c: HTMLCanvasElement) => void,
  onPage?: (i: number, n: number) => void,
) {
  const m = await pdfjs();
  const pdf = await openPdf(bytes);
  const imgOps = new Set<number>([m.OPS.paintImageXObject, m.OPS.paintInlineImageXObject, m.OPS.paintImageMaskXObject, m.OPS.paintImageXObjectRepeat]);
  try {
    const out: { text: string; images: boolean; page?: { blob: Blob; w: number; h: number } }[] = [];
    const n = Math.min(pdf.numPages, max);
    for (let p = 1; p <= n; p++) {
      onPage?.(p, n);
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      let text = "";
      for (const it of tc.items as { str?: string; hasEOL?: boolean }[]) {
        if (typeof it.str === "string") text += it.str + (it.hasEOL ? "\n" : "");
      }
      text = text.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      const ops = await page.getOperatorList();
      const images = ops.fnArray.some((f) => imgOps.has(f));
      const row: (typeof out)[number] = { text, images };
      if (render(p, text, images)) {
        const vp0 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: Math.min(dpi / 72, 8000 / Math.max(vp0.width, vp0.height)) });
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(vp.width));
        c.height = Math.max(1, Math.round(vp.height));
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
        prep?.(c);
        row.page = { blob: await canvasBlob(c, "image/png"), w: c.width, h: c.height };
        c.width = c.height = 0;
      }
      out.push(row);
      page.cleanup();
    }
    return { pages: out, total: pdf.numPages };
  } finally {
    pdf.destroy();
  }
}

/** PDF toolkit job in the worker (pdf-lib). */
export function pdfJob<T>(task: PdfTask, status?: Status) {
  return call<T>({ op: "pdf", task }, status);
}

/** Small JPEG thumbnail of every page (up to `max`), for page cards. */
export async function pdfThumbs(bytes: Uint8Array, max: number, status?: Status, onPage?: (i: number, n: number) => void) {
  const pdf = await openPdf(bytes, status);
  try {
    const out: string[] = [];
    const n = Math.min(pdf.numPages, max);
    for (let p = 1; p <= n; p++) {
      onPage?.(p, n);
      const page = await pdf.getPage(p);
      const vp0 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: Math.min(320 / vp0.width, 420 / vp0.height) });
      const c = document.createElement("canvas");
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
      out.push(c.toDataURL("image/jpeg", 0.8));
      page.cleanup();
    }
    return { thumbs: out, total: pdf.numPages };
  } finally {
    pdf.destroy();
  }
}

/** One page (1-based) as a JPEG data URL, about `px` on its long side, plus the page count. For the OCR area picker. */
export async function pdfPagePreview(bytes: Uint8Array, p: number, px = 1400) {
  const pdf = await openPdf(bytes);
  try {
    const page = await pdf.getPage(Math.min(Math.max(1, p), pdf.numPages));
    const vp0 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: px / Math.max(vp0.width, vp0.height) });
    const c = document.createElement("canvas");
    c.width = Math.round(vp.width);
    c.height = Math.round(vp.height);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
    const url = c.toDataURL("image/jpeg", 0.85);
    c.width = c.height = 0;
    page.cleanup();
    return { url, total: pdf.numPages };
  } finally {
    pdf.destroy();
  }
}

/** Images → Doc (one page per image). */
export async function imagesDoc(srcs: { src: string; name: string }[]): Promise<Doc> {
  const store = imageStore();
  const chapters: Chapter[] = [];
  for (const s of srcs) {
    const bytes = await dataUrlToBytes(s.src);
    const mime = s.src.match(/^data:([^;,]+)/)?.[1] ?? "image/png";
    const im = await normImage(bytes, mime);
    if (!im) continue;
    chapters.push({ title: s.name, blocks: [{ t: "img", id: store.add(im) }] });
  }
  if (!chapters.length) throw new Error("No readable images");
  return { title: baseName(srcs[0].name), chapters, images: store.images, imagePages: true };
}

const hesc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Plain, safe HTML for the output card's preview: the first chapter (text only). */
export function previewHtml(doc: Doc) {
  const ch = doc.chapters.find((c) => c.blocks.some((b) => b.t !== "img")) ?? doc.chapters[0];
  if (!ch) return "";
  const out: string[] = [];
  let len = 0;
  for (const b of ch.blocks) {
    if (len > 12000) {
      out.push("<p>…</p>");
      break;
    }
    const runs = (rs: Run[]) => rs.map((r) => (r.b ? `<b>${hesc(r.text)}</b>` : r.i ? `<i>${hesc(r.text)}</i>` : hesc(r.text))).join("").replace(/\n/g, "<br>");
    let h = "";
    if (b.t === "h") h = `<h${Math.min(3, b.level)}>${runs(b.runs)}</h${Math.min(3, b.level)}>`;
    else if (b.t === "p") h = `<p>${runs(b.runs)}</p>`;
    else if (b.t === "quote") h = `<blockquote>${runs(b.runs)}</blockquote>`;
    else if (b.t === "li") h = `<p style="padding-left:${1 + b.depth}em">${b.ordered ? `${b.n}.` : "•"} ${runs(b.runs)}</p>`;
    else if (b.t === "pre") h = `<pre>${hesc(b.text.slice(0, 3000))}</pre>`;
    else if (b.t === "hr") h = "<hr>";
    else if (b.t === "img") h = `<p class="pv-img">[image]</p>`;
    len += h.length;
    out.push(h);
  }
  return out.join("");
}
