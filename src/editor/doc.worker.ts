/// <reference lib="webworker" />
// Document converter worker: unzipping, DOCX reading, Markdown parsing and every writer
// (PDF, EPUB, DOCX, TXT, Markdown, HTML). Each library is imported on first use.
import type { Block, Chapter, CompressResult, Doc, DocImg, PdfTask, Run, SizePart, SizeReport, SplitResult, WorkerReq, WorkerRes } from "./doc-shared";
import { runsText } from "./doc-shared";
import { flattenPdf, type FlattenResult } from "./pdf-flatten";
import type { ParagraphChild } from "docx";

const post = (m: WorkerRes, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer);
const loaded = new Set<string>();
async function lib<T>(id: number, name: string, load: () => Promise<T>): Promise<T> {
  if (!loaded.has(name)) post({ id, status: "preparing" });
  const m = await load();
  loaded.add(name);
  post({ id, status: "working" });
  return m;
}
const fflate = (id: number) => lib(id, "fflate", () => import("fflate"));

self.onmessage = async (e: MessageEvent<WorkerReq>) => {
  const req = e.data;
  try {
    let value: unknown;
    const transfer: Transferable[] = [];
    if (req.op === "unzip") {
      const { unzipSync } = await fflate(req.id);
      const files = unzipSync(req.bytes);
      for (const f of Object.values(files)) transfer.push(f.buffer);
      value = files;
    } else if (req.op === "docx") {
      const mod = await lib(req.id, "mammoth", () => import("mammoth/mammoth.browser.js"));
      const mammoth = ((mod as { default?: unknown }).default ?? mod) as {
        convertToHtml: (i: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
      };
      const ab = req.bytes.buffer.slice(req.bytes.byteOffset, req.bytes.byteOffset + req.bytes.byteLength) as ArrayBuffer;
      value = (await mammoth.convertToHtml({ arrayBuffer: ab })).value;
    } else if (req.op === "markdown") {
      const { marked } = await lib(req.id, "marked", () => import("marked"));
      value = await marked.parse(req.text, { gfm: true });
    } else if (req.op === "pdf") {
      value = await pdfTask(req.id, req.task);
      const v = value as { bytes?: Uint8Array; parts?: Uint8Array[] } | Uint8Array;
      if (v instanceof Uint8Array) transfer.push(v.buffer);
      else if (v.bytes) transfer.push(v.bytes.buffer);
      else if (Array.isArray(v.parts)) for (const p of v.parts) transfer.push(p.buffer);
    } else {
      const bytes = await write(req.id, req.doc, req.fmt);
      transfer.push(bytes.buffer);
      value = bytes;
    }
    post({ id: req.id, ok: true, value }, transfer);
  } catch (err) {
    post({ id: req.id, ok: false, error: (err as Error)?.message || String(err) });
  }
};

const enc = new TextEncoder();
async function write(id: number, doc: Doc, fmt: string): Promise<Uint8Array> {
  if (fmt === "pdf") return writePdf(id, doc);
  if (fmt === "epub") return writeEpub(id, doc);
  if (fmt === "docx") return writeDocx(id, doc);
  post({ id, status: "working" });
  if (fmt === "txt") return enc.encode(toText(doc));
  if (fmt === "md") return enc.encode(toMarkdown(doc));
  if (fmt === "html") return enc.encode(toHtmlFile(doc));
  throw new Error(`Unknown format ${fmt}`);
}

// ---------- text formats ----------
function toText(doc: Doc) {
  const out: string[] = [];
  for (const ch of doc.chapters)
    for (const b of ch.blocks) {
      if (b.t === "h") out.push(runsText(b.runs), "");
      else if (b.t === "p" || b.t === "quote") out.push((b.t === "quote" ? "> " : "") + runsText(b.runs), "");
      else if (b.t === "li") out.push("  ".repeat(b.depth) + (b.ordered ? `${b.n}. ` : "• ") + runsText(b.runs));
      else if (b.t === "pre") out.push(b.text, "");
      else if (b.t === "hr") out.push("* * *", "");
    }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

const mdEsc = (s: string) => s.replace(/([\\`*_[\]])/g, "\\$1").replace(/^(\s*)([#>+-]|\d+\.)(\s)/, "$1\\$2$3");
function mdRuns(runs: Run[]) {
  return runs
    .map((r) => {
      if (!r.text.trim()) return r.text.replace(/\n/g, "  \n");
      const lead = r.text.match(/^\s*/)![0], trail = r.text.match(/\s*$/)![0];
      let t = r.code ? "`" + r.text.trim().replace(/`/g, "'") + "`" : mdEsc(r.text.trim()).replace(/\n/g, "  \n");
      if (r.b) t = `**${t}**`;
      if (r.i) t = `*${t}*`;
      if (r.href) t = `[${t}](${r.href.replace(/\)/g, "%29")})`;
      return lead + t + trail;
    })
    .join("");
}
function toMarkdown(doc: Doc) {
  const out: string[] = [];
  for (const ch of doc.chapters) {
    for (const b of ch.blocks) {
      if (b.t === "h") out.push("#".repeat(Math.min(6, b.level)) + " " + runsText(b.runs).replace(/\n/g, " "), "");
      else if (b.t === "p") out.push(mdRuns(b.runs), "");
      else if (b.t === "quote") out.push("> " + mdRuns(b.runs).replace(/\n/g, "\n> "), "");
      else if (b.t === "li") out.push("  ".repeat(b.depth) + (b.ordered ? `${b.n}. ` : "- ") + mdRuns(b.runs));
      else if (b.t === "pre") out.push("```", b.text, "```", "");
      else if (b.t === "hr") out.push("---", "");
      else if (b.t === "img") out.push(`![${(b.alt ?? "").replace(/[[\]]/g, "")}](${imgDataUrl(doc.images[b.id])})`, "");
    }
    out.push("");
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
function b64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const imgDataUrl = (im?: DocImg) => (im ? `data:${im.mime};base64,${b64(im.bytes)}` : "");

const xesc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Drop characters XML 1.0 forbids (control chars), which would make an EPUB invalid.
const xclean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
const safeHref = (h?: string) => (h && /^(https?:|mailto:)/i.test(h) ? h : undefined);
function htmlRuns(runs: Run[]) {
  return runs
    .map((r) => {
      let t = xesc(xclean(r.text)).replace(/\n/g, "<br/>");
      if (r.code) t = `<code>${t}</code>`;
      if (r.b) t = `<strong>${t}</strong>`;
      if (r.i) t = `<em>${t}</em>`;
      const href = safeHref(r.href);
      if (href) t = `<a href="${xesc(href)}">${t}</a>`;
      return t;
    })
    .join("");
}
/** Body HTML for blocks. `img` maps an image id to its src. */
function blocksHtml(blocks: Block[], img: (id: string) => string | null) {
  const out: string[] = [];
  const stack: { ordered: boolean }[] = [];
  const closeTo = (depth: number) => {
    while (stack.length > depth) out.push(stack.pop()!.ordered ? "</li></ol>" : "</li></ul>");
  };
  for (const b of blocks) {
    if (b.t === "li") {
      if (stack.length > b.depth + 1) closeTo(b.depth + 1);
      if (stack.length === b.depth + 1) {
        if (stack[b.depth].ordered !== b.ordered) {
          closeTo(b.depth);
        } else out.push("</li>");
      }
      while (stack.length < b.depth + 1) {
        stack.push({ ordered: b.ordered });
        out.push(b.ordered ? "<ol>" : "<ul>");
      }
      out.push(`<li>${htmlRuns(b.runs)}`);
      continue;
    }
    closeTo(0);
    if (b.t === "h") out.push(`<h${Math.min(6, b.level)}>${htmlRuns(b.runs)}</h${Math.min(6, b.level)}>`);
    else if (b.t === "p") out.push(`<p>${htmlRuns(b.runs)}</p>`);
    else if (b.t === "quote") out.push(`<blockquote><p>${htmlRuns(b.runs)}</p></blockquote>`);
    else if (b.t === "pre") out.push(`<pre>${xesc(xclean(b.text))}</pre>`);
    else if (b.t === "hr") out.push("<hr/>");
    else if (b.t === "img") {
      const src = img(b.id);
      if (src) out.push(`<p class="img"><img src="${xesc(src)}" alt="${xesc(xclean(b.alt ?? ""))}"/></p>`);
    }
  }
  closeTo(0);
  return out.join("\n");
}
const CSS = `body{font-family:Georgia,"Times New Roman",serif;line-height:1.5;margin:0 4%;}
h1,h2,h3,h4,h5,h6{font-family:Helvetica,Arial,sans-serif;line-height:1.25;margin:1.2em 0 .5em;}
p{margin:0 0 .8em;}
blockquote{margin:1em 1.5em;color:#444;font-style:italic;}
pre{white-space:pre-wrap;font-family:monospace;font-size:.85em;background:#f4f4f4;padding:.6em;}
code{font-family:monospace;font-size:.9em;}
p.img{text-align:center;}
img{max-width:100%;height:auto;}
hr{border:0;border-top:1px solid #999;margin:1.5em 20%;}`;
function toHtmlFile(doc: Doc) {
  const body = doc.chapters.map((ch) => blocksHtml(ch.blocks, (id) => imgDataUrl(doc.images[id]) || null)).join("\n<hr/>\n");
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8"/>\n<meta name="viewport" content="width=device-width, initial-scale=1"/>\n<title>${xesc(xclean(doc.title))}</title>\n<style>\n${CSS}\nbody{max-width:42em;margin:2em auto;padding:0 1em;}\n</style>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
}

// ---------- EPUB ----------
async function writeEpub(id: number, doc: Doc) {
  const { zipSync, strToU8 } = await fflate(id);
  const uuid = crypto.randomUUID();
  const title = xesc(xclean(doc.title || "Untitled"));
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {};
  files["mimetype"] = [strToU8("application/epub+zip"), { level: 0 }];
  files["META-INF/container.xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>\n</container>\n`,
  );
  const manifest: string[] = [];
  const imgName = new Map<string, string>();
  let n = 0;
  for (const [key, im] of Object.entries(doc.images)) {
    const name = `images/img${++n}.${im.mime === "image/png" ? "png" : "jpg"}`;
    imgName.set(key, name);
    files[`OEBPS/${name}`] = im.bytes;
    const cover = key === doc.cover ? ` properties="cover-image"` : "";
    manifest.push(`<item id="${key === doc.cover ? "cover-image" : `img${n}`}" href="${name}" media-type="${im.mime}"${cover}/>`);
  }
  files["OEBPS/style.css"] = strToU8(CSS);
  const chapters = doc.chapters.length ? doc.chapters : [{ title: doc.title, blocks: [] }];
  const xhtml = (t: string, body: string) =>
    `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">\n<head>\n<meta charset="utf-8"/>\n<title>${t}</title>\n<link rel="stylesheet" type="text/css" href="style.css"/>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
  const spine: string[] = [];
  const navItems: string[] = [];
  const ncxItems: string[] = [];
  chapters.forEach((ch, i) => {
    const file = `chap${i + 1}.xhtml`;
    const ct = xesc(xclean(ch.title || `Chapter ${i + 1}`));
    let body = blocksHtml(ch.blocks, (k) => imgName.get(k) ?? null);
    if (!body.trim()) body = `<p></p>`;
    files[`OEBPS/${file}`] = strToU8(xhtml(ct, `<section id="c${i + 1}">\n${body}\n</section>`));
    manifest.push(`<item id="c${i + 1}" href="${file}" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="c${i + 1}"/>`);
    navItems.push(`<li><a href="${file}">${ct}</a></li>`);
    ncxItems.push(`<navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>${ct}</text></navLabel><content src="${file}"/></navPoint>`);
  });
  files["OEBPS/nav.xhtml"] = strToU8(xhtml("Contents", `<nav epub:type="toc" id="toc">\n<h1>Contents</h1>\n<ol>\n${navItems.join("\n")}\n</ol>\n</nav>`));
  files["OEBPS/toc.ncx"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">\n<head><meta name="dtb:uid" content="urn:uuid:${uuid}"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>\n<docTitle><text>${title}</text></docTitle>\n<navMap>\n${ncxItems.join("\n")}\n</navMap>\n</ncx>\n`,
  );
  const modified = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  files["OEBPS/content.opf"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="en">\n<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n<dc:identifier id="uid">urn:uuid:${uuid}</dc:identifier>\n<dc:title>${title}</dc:title>\n${doc.author ? `<dc:creator>${xesc(xclean(doc.author))}</dc:creator>\n` : ""}<dc:language>en</dc:language>\n<meta property="dcterms:modified">${modified}</meta>\n${doc.cover && imgName.has(doc.cover) ? `<meta name="cover" content="cover-image"/>\n` : ""}</metadata>\n<manifest>\n<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>\n<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>\n<item id="css" href="style.css" media-type="text/css"/>\n${manifest.join("\n")}\n</manifest>\n<spine toc="ncx">\n${spine.join("\n")}\n</spine>\n</package>\n`,
  );
  // mimetype must be the first entry, stored uncompressed (insertion order is kept).
  return zipSync(files, { level: 6 });
}

// ---------- DOCX ----------
async function writeDocx(id: number, doc: Doc) {
  const d = await lib(id, "docx", () => import("docx"));
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, ExternalHyperlink, AlignmentType, PageBreak } = d;
  const H = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
  const runs = (rs: Run[], extra: { italics?: boolean } = {}): ParagraphChild[] =>
    rs.flatMap((r): ParagraphChild[] => {
      const parts = r.text.split("\n");
      const made = parts.map(
        (t, i) => new TextRun({ text: t, bold: r.b, italics: r.i || extra.italics, font: r.code ? "Courier New" : undefined, break: i > 0 ? 1 : undefined, ...(r.href ? { style: "Hyperlink" } : {}) }),
      );
      const href = safeHref(r.href);
      return href ? [new ExternalHyperlink({ link: href, children: made })] : made;
    });
  const children: InstanceType<typeof Paragraph>[] = [];
  const maxW = 600, maxH = 820; // px at 96 dpi, inside A4/Letter margins
  doc.chapters.forEach((ch, ci) => {
    if (ci > 0 && !doc.imagePages) children.push(new Paragraph({ children: [new PageBreak()] }));
    for (const b of ch.blocks) {
      if (b.t === "h") children.push(new Paragraph({ heading: H[Math.min(6, b.level) - 1], children: runs(b.runs) }));
      else if (b.t === "p") children.push(new Paragraph({ children: runs(b.runs) }));
      else if (b.t === "quote") children.push(new Paragraph({ indent: { left: 720 }, children: runs(b.runs, { italics: true }) }));
      else if (b.t === "li")
        children.push(
          b.ordered
            ? new Paragraph({ indent: { left: 720 * (b.depth + 1), hanging: 360 }, children: [new TextRun(`${b.n}.\t`), ...runs(b.runs)] })
            : new Paragraph({ bullet: { level: Math.min(8, b.depth) }, children: runs(b.runs) }),
        );
      else if (b.t === "pre")
        children.push(new Paragraph({ children: b.text.split("\n").map((t, i) => new TextRun({ text: t, font: "Courier New", size: 18, break: i > 0 ? 1 : undefined })) }));
      else if (b.t === "hr") children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("* * *")] }));
      else if (b.t === "img") {
        const im = doc.images[b.id];
        if (!im) continue;
        const s = Math.min(1, maxW / im.w, maxH / im.h);
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new ImageRun({ type: im.mime === "image/png" ? "png" : "jpg", data: im.bytes, transformation: { width: Math.round(im.w * s), height: Math.round(im.h * s) } })],
          }),
        );
      }
    }
  });
  const file = new Document({
    title: doc.title,
    creator: doc.author || "Dotboard",
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [{ children }],
  });
  return new Uint8Array(await Packer.toArrayBuffer(file));
}

// ---------- PDF ----------
// WinAnsi (the standard PDF fonts' encoding): Latin-1 plus these extras.
const WIN_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
const winOk = (c: string) => {
  const k = c.charCodeAt(0);
  return (k >= 0x20 && k <= 0x7e) || (k >= 0xa0 && k <= 0xff) || WIN_EXTRA.has(c);
};
const SUBST: Record<string, string> = { "\u2009": " ", "\u200a": " ", "\u202f": " ", "\u2002": " ", "\u2003": " ", "\u2212": "-", "\u2010": "-", "\u2011": "-", "\u2032": "'", "\u2033": '"', "\u2192": "->", "\u2190": "<-", "\u2713": "v", "\u00ad": "" };
function winText(s: string) {
  let o = "";
  for (const c of s) {
    if (winOk(c)) o += c;
    else if (c === "\t") o += "    ";
    else if (SUBST[c] !== undefined) o += SUBST[c];
    else {
      const base = c.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
      o += [...base].every(winOk) && base ? base : /[\u200b-\u200d\ufeff]/.test(c) ? "" : "?";
    }
  }
  return o;
}

function allText(doc: Doc) {
  let s = doc.title || "";
  for (const ch of doc.chapters)
    for (const b of ch.blocks) {
      if ("runs" in b) s += runsText(b.runs);
      else if (b.t === "pre") s += b.text;
    }
  return s;
}
/** Which PDF font styles the layout below will ask for (mirrors fontFor + block bases). */
function usedStyles(doc: Doc) {
  const s = new Set<string>();
  const add = (runs: Run[], base: { b?: boolean; i?: boolean }) => {
    for (const r of runs) {
      if (!r.text.trim()) continue;
      const b = r.b || base.b, i = r.i || base.i;
      s.add(r.code ? "m" : b && i ? "bi" : b ? "b" : i ? "i" : "r");
    }
  };
  for (const ch of doc.chapters)
    for (const b of ch.blocks) {
      if (b.t === "h") add(b.runs, { b: true });
      else if (b.t === "quote") add(b.runs, { i: true });
      else if (b.t === "p" || b.t === "li") add(b.runs, {});
      else if (b.t === "pre") s.add("m");
    }
  return s;
}
/** True when some character would print as "?" with the standard PDF fonts. */
function needsUnicode(doc: Doc) {
  return winText(allText(doc).replace(/\?/g, "")).includes("?");
}
/** Scripts that need their own Noto font (file name part), by code point. */
function scriptOf(cp: number): string | null {
  if (cp >= 0x0980 && cp <= 0x09ff) return "Bengali";
  if ((cp >= 0x0900 && cp <= 0x0963) || (cp >= 0x0966 && cp <= 0x097f) || (cp >= 0xa8e0 && cp <= 0xa8ff)) return "Devanagari";
  if (cp >= 0x0b80 && cp <= 0x0bff) return "Tamil";
  if ((cp >= 0x0600 && cp <= 0x06ff) || (cp >= 0x0750 && cp <= 0x077f) || (cp >= 0x08a0 && cp <= 0x08ff) || (cp >= 0xfb50 && cp <= 0xfdff) || (cp >= 0xfe70 && cp <= 0xfeff)) return "Arabic";
  if (cp >= 0x0e00 && cp <= 0x0e7f) return "Thai";
  return null;
}
const isRtl = (s: string) => /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/.test(s);
async function fontBytes(name: string) {
  const res = await fetch(new URL(`/fonts/noto/${name}.ttf`, self.location.origin));
  if (!res.ok) throw new Error(`Could not load font ${name}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function writePdf(id: number, doc: Doc) {
  const P = await lib(id, "pdf-lib", () => import("pdf-lib"));
  type PDFOperator = ReturnType<typeof P.PDFOperator.of>;
  const { PDFDocument, StandardFonts, rgb } = P;
  const pdf = await PDFDocument.create();
  pdf.setTitle(doc.title || "Untitled");
  if (doc.author) pdf.setAuthor(doc.author);
  pdf.setCreator("Dotboard");
  pdf.setProducer("Dotboard");
  const embedded = new Map<string, Awaited<ReturnType<typeof pdf.embedPng>>>();
  const embed = async (key: string) => {
    if (embedded.has(key)) return embedded.get(key)!;
    const im = doc.images[key];
    if (!im) return null;
    const e = im.mime === "image/png" ? await pdf.embedPng(im.bytes) : await pdf.embedJpg(im.bytes);
    embedded.set(key, e);
    return e;
  };

  if (doc.imagePages) {
    for (const ch of doc.chapters) {
      const b = ch.blocks.find((x) => x.t === "img");
      if (!b || b.t !== "img") continue;
      const e = await embed(b.id);
      if (!e) continue;
      // Pages at 72 dpi-equivalent of the pixels, capped to a sane PDF page size.
      const s = Math.min(1, 1440 / Math.max(e.width, e.height));
      const page = pdf.addPage([e.width * s, e.height * s]);
      page.drawImage(e, { x: 0, y: 0, width: e.width * s, height: e.height * s });
    }
    return pdf.save();
  }

  // Text the standard (WinAnsi) fonts can't show → embed Noto Sans (lazy-loaded, subset).
  const uni = needsUnicode(doc);
  let F: Record<"r" | "b" | "i" | "bi" | "m", Awaited<ReturnType<typeof pdf.embedFont>>>;
  let fallback: Awaited<ReturnType<typeof pdf.embedFont>> | null = null;
  const charsets = new Map<unknown, Set<number>>();
  const scriptFonts = new Map<string, { r: Awaited<ReturnType<typeof pdf.embedFont>>; b: Awaited<ReturnType<typeof pdf.embedFont>> }>();
  if (uni) {
    // fontkit's Indic/Arabic shapers expect a global regeneratorRuntime; load it first.
    const fontkit = await lib(id, "fontkit", async () => {
      await import("regenerator-runtime/runtime.js");
      return import("@pdf-lib/fontkit");
    });
    pdf.registerFontkit(((fontkit as { default?: unknown }).default ?? fontkit) as Parameters<typeof pdf.registerFontkit>[0]);
    // Only the styles the document uses are fetched and embedded. Whole fonts, not subsets:
    // pdf-lib's subsetter drops glyphs from Noto Sans (text renders as scattered marks).
    const used = usedStyles(doc);
    const FILES = { r: "NotoSans-Regular", b: "NotoSans-Bold", i: "NotoSans-Italic", bi: "NotoSans-BoldItalic", m: "NotoSansMono-Regular" } as const;
    const opt = { subset: false };
    const got = await Promise.all(
      (Object.keys(FILES) as (keyof typeof FILES)[]).filter((k) => k === "r" || used.has(k)).map(async (k) => [k, await pdf.embedFont(await fontBytes(FILES[k]), opt)] as const),
    );
    const byKey = Object.fromEntries(got) as Partial<typeof F>;
    F = { r: byKey.r!, b: byKey.b ?? byKey.r!, i: byKey.i ?? byKey.r!, bi: byKey.bi ?? byKey.b ?? byKey.r!, m: byKey.m ?? byKey.r! };
    for (const f of Object.values(F)) charsets.set(f, new Set(f.getCharacterSet()));
    // Maths and symbols Noto Sans lacks (∑, ∈, ⊕ …) come from Noto Sans Math, only if needed.
    const all = allText(doc);
    // Scripts Noto Sans lacks (Bengali, Hindi, Tamil, Arabic, Thai): their own Noto font,
    // fetched only when the text uses that script (bold too, only if bold text is used).
    const wantBold = used.has("b") || used.has("bi");
    const scripts = new Set<string>();
    for (const c of all) {
      const s = scriptOf(c.codePointAt(0)!);
      if (s) scripts.add(s);
    }
    await Promise.all(
      [...scripts].map(async (s) => {
        const r = await pdf.embedFont(await fontBytes(`NotoSans${s}-Regular`), opt);
        const b = wantBold ? await pdf.embedFont(await fontBytes(`NotoSans${s}-Bold`), opt) : r;
        charsets.set(r, new Set(r.getCharacterSet()));
        charsets.set(b, new Set(b.getCharacterSet()));
        scriptFonts.set(s, { r, b });
      }),
    );
    const covered = (cp: number) => charsets.get(F.r)!.has(cp) || [...scriptFonts.values()].some((x) => charsets.get(x.r)!.has(cp));
    if ([...all].some((c) => !covered(c.codePointAt(0)!) && c.trim())) {
      fallback = await pdf.embedFont(await fontBytes("NotoSansMath-Regular"), opt);
      charsets.set(fallback, new Set(fallback.getCharacterSet()));
    }
  } else {
    F = {
      r: await pdf.embedFont(StandardFonts.Helvetica),
      b: await pdf.embedFont(StandardFonts.HelveticaBold),
      i: await pdf.embedFont(StandardFonts.HelveticaOblique),
      bi: await pdf.embedFont(StandardFonts.HelveticaBoldOblique),
      m: await pdf.embedFont(StandardFonts.Courier),
    };
  }
  type Font = typeof F.r;
  /** Clean text for the chosen fonts; with Noto, split into [font, text] pieces by glyph coverage. */
  // ZWJ/ZWNJ are kept with Noto: Indic and Arabic shaping depends on them.
  const prep = (s: string) => (uni ? s.replace(/\t/g, "    ").replace(/[\u00ad\u200b\u2060\ufeff]/g, "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "") : winText(s));
  const pieces = (s: string, font: Font): [Font, string][] => {
    if (!uni) return [[font, s]];
    const out: [Font, string][] = [];
    const bold = font === F.b || font === F.bi;
    for (const c of s) {
      const cp = c.codePointAt(0)!;
      let f = font, t = c;
      const last0 = out[out.length - 1];
      const sc = scriptOf(cp);
      const sf = sc ? scriptFonts.get(sc) : undefined;
      // Joiners, combining marks and dandas stay with the cluster they belong to, so the
      // script font can shape the whole syllable (conjuncts, vowel signs, Arabic joining).
      if (last0 && (/[\u200c\u200d\u0964\u0965\u25cc]|\p{M}/u.test(c)) && charsets.get(last0[0])!.has(cp)) f = last0[0];
      else if (sf) f = bold ? sf.b : sf.r;
      else if (/[\u0964\u0965]/.test(c) && (scriptFonts.get("Bengali") ?? scriptFonts.get("Devanagari"))) {
        const d = (scriptFonts.get("Bengali") ?? scriptFonts.get("Devanagari"))!;
        f = bold ? d.b : d.r;
      }
      else if (!charsets.get(font)!.has(cp)) {
        if (charsets.get(F.r)!.has(cp)) f = F.r;
        else if (fallback && charsets.get(fallback)!.has(cp)) f = fallback;
        else t = "?";
      }
      const last = out[out.length - 1];
      if (last && last[0] === f) last[1] += t;
      else out.push([f, t]);
    }
    return out;
  };
  const PW = 595.28, PH = 841.89, M = 60;
  const CW = PW - M * 2;
  let page = pdf.addPage([PW, PH]);
  let y = PH - M;
  const newPage = () => {
    page = pdf.addPage([PW, PH]);
    y = PH - M;
  };
  const ink = rgb(0.1, 0.1, 0.1), grey = rgb(0.35, 0.35, 0.35), link = rgb(0.1, 0.3, 0.75);
  /**
   * Draw text with full OpenType positioning. pdf-lib's drawText keeps fontkit's shaping
   * (conjuncts, reordered vowel signs, Arabic joining) but drops GPOS offsets and advances,
   * which scatters Bengali/Hindi/Arabic. Here each glyph is placed with a TJ array instead.
   */
  type Fk = { unitsPerEm: number; layout: (t: string, f?: unknown) => { glyphs: { id: number; advanceWidth: number }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] } };
  const embOf = (font: Font) => (font as unknown as { embedder: { font: Fk; fontFeatures?: unknown } }).embedder;
  /** Text width as drawn: shaped advances with Noto (matches drawShaped), else the standard metric. */
  const tw = (font: Font, text: string, size: number) => {
    if (!uni) return font.widthOfTextAtSize(text, size);
    const emb = embOf(font);
    const run = emb.font.layout(text, emb.fontFeatures);
    let w = 0;
    for (const p of run.positions) w += p.xAdvance;
    return (w * size) / emb.font.unitsPerEm;
  };
  const nominals = new Map<Font, Set<number>>();
  const drawShaped = (text: string, x: number, y: number, size: number, font: Font, color: typeof ink) => {
    const emb = embOf(font);
    font.encodeText(text); // registers the glyphs so the font's width table includes them
    const run = emb.font.layout(text, emb.fontFeatures);
    const s = 1000 / emb.font.unitsPerEm;
    let nominal = nominals.get(font);
    if (!nominal) {
      const fk = emb.font as unknown as { characterSet: number[]; glyphForCodePoint: (c: number) => { id: number } };
      nominal = new Set(fk.characterSet.map((c) => fk.glyphForCodePoint(c).id));
      nominals.set(font, nominal);
    }
    const key = page.node.newFontDictionary(font.name, font.ref);
    const ops: PDFOperator[] = [P.pushGraphicsState(), P.beginText(), P.setFillingColor(color), P.setFontAndSize(key, size), P.moveText(x, y)];
    let rise = 0, arr = P.PDFArray.withContext(pdf.context);
    const flush = () => {
      if (arr.size()) ops.push(P.PDFOperator.of(P.PDFOperatorNames.ShowTextAdjusted, [arr]));
      arr = P.PDFArray.withContext(pdf.context);
    };
    run.glyphs.forEach((g, i) => {
      const p = run.positions[i];
      if (p.yOffset !== rise) {
        flush();
        rise = p.yOffset;
        ops.push(P.setTextRise((rise * size) / emb.font.unitsPerEm));
      }
      if (p.xOffset) arr.push(P.PDFNumber.of(-p.xOffset * s));
      arr.push(P.PDFHexString.of(g.id.toString(16).padStart(4, "0")));
      // pdf-lib's width table only lists glyphs reachable from the cmap; substituted glyphs
      // (conjuncts, initial forms) get the PDF default width of 1000, so correct for that.
      const pdfW = nominal.has(g.id) ? g.advanceWidth * s : 1000;
      const n = pdfW + (p.xOffset - p.xAdvance) * s;
      if (Math.abs(n) > 0.01) arr.push(P.PDFNumber.of(n));
    });
    flush();
    ops.push(P.endText(), P.popGraphicsState());
    page.pushOperators(...ops);
  };
  type Word = { text: string; font: Font; size: number; color: typeof ink; w: number; space: number; br?: boolean };
  const fontFor = (r: Run, base: { b?: boolean; i?: boolean }) => {
    if (r.code) return F.m;
    const b = r.b || base.b, i = r.i || base.i;
    return b && i ? F.bi : b ? F.b : i ? F.i : F.r;
  };
  /** Split runs into measured words (keeps trailing-space info so styled pieces join correctly). */
  const words = (runs: Run[], size: number, base: { b?: boolean; i?: boolean; color?: typeof ink }) => {
    const out: Word[] = [];
    for (const r of runs) {
      const font = fontFor(r, base);
      const color = r.href ? link : (base.color ?? ink);
      const lines = prep(r.text).split("\n");
      lines.forEach((ln, li) => {
        if (li > 0) out.push({ text: "", font, size, color, w: 0, space: 0, br: true });
        const parts = ln.split(/( +)/);
        for (const p of parts) {
          if (!p) continue;
          if (/^ +$/.test(p)) {
            if (out.length && !out[out.length - 1].br) out[out.length - 1].space = tw(font, " ", size);
            continue;
          }
          // Break very long tokens (URLs) so they never overflow the column.
          for (const [pf, pt] of pieces(p, font)) {
            let rest = pt;
            while (rest) {
              let cut = rest.length;
              while (cut > 1 && tw(pf, rest.slice(0, cut), size) > CW) cut = Math.floor(cut * 0.8);
              // Don't cut a surrogate pair in half.
              if (cut < rest.length && /[\ud800-\udbff]/.test(rest[cut - 1])) cut = cut > 1 ? cut - 1 : cut + 1;
              const piece = rest.slice(0, cut);
              out.push({ text: piece, font: pf, size, color, w: tw(pf, piece, size), space: 0 });
              rest = rest.slice(cut);
            }
          }
        }
      });
    }
    return out;
  };
  const para = (runs: Run[], o: { size: number; b?: boolean; i?: boolean; indent?: number; lead?: number; color?: typeof ink; before?: number; after?: number; bullet?: string; bar?: boolean }) => {
    const ws = words(runs, o.size, o);
    if (!ws.length) return;
    const lh = o.size * (o.lead ?? 1.45);
    const x0 = M + (o.indent ?? 0);
    const width = CW - (o.indent ?? 0);
    const lines: Word[][] = [];
    let line: Word[] = [], lw = 0;
    for (const w of ws) {
      if (w.br) {
        lines.push(line);
        line = [];
        lw = 0;
        continue;
      }
      const prevSpace = line.length ? line[line.length - 1].space : 0;
      if (line.length && lw + prevSpace + w.w > width) {
        lines.push(line);
        line = [];
        lw = 0;
      }
      lw += (line.length ? line[line.length - 1].space : 0) + w.w;
      line.push(w);
    }
    if (line.length) lines.push(line);
    y -= o.before ?? 0;
    lines.forEach((ln, li) => {
      if (y - lh < M) newPage();
      const base = y - o.size;
      if (li === 0 && o.bullet) page.drawText(o.bullet, { x: x0 - 14, y: base, size: o.size, font: F.r, color: o.color ?? ink });
      if (o.bar) page.drawRectangle({ x: M + 2, y: base - o.size * 0.3, width: 2, height: lh, color: rgb(0.75, 0.75, 0.75) });
      let x = x0;
      // Basic bidi: runs of consecutive right-to-left (Arabic) words are drawn in reverse order.
      const vis: Word[] = [];
      for (let k = 0; k < ln.length; ) {
        if (!isRtl(ln[k].text)) {
          vis.push(ln[k++]);
          continue;
        }
        let e2 = k;
        while (e2 < ln.length && isRtl(ln[e2].text)) e2++;
        vis.push(...ln.slice(k, e2).reverse());
        k = e2;
      }
      for (const w of vis) {
        if (w.text && uni) drawShaped(w.text, x, base, w.size, w.font, w.color);
        else if (w.text) page.drawText(w.text, { x, y: base, size: w.size, font: w.font, color: w.color });
        x += w.w + w.space;
      }
      y -= lh;
    });
    y -= o.after ?? o.size * 0.6;
  };
  const HS = [22, 18, 15, 13, 12, 11];
  for (const [ci, ch] of doc.chapters.entries()) {
    if (ci > 0 && y < PH - M) newPage();
    for (const b of ch.blocks) {
      if (b.t === "h") {
        const s = HS[Math.min(6, b.level) - 1];
        if (y - s * 4 < M) newPage();
        para(b.runs, { size: s, b: true, lead: 1.25, before: y < PH - M ? s * 0.6 : 0, after: s * 0.45 });
      } else if (b.t === "p") para(b.runs, { size: 11 });
      else if (b.t === "quote") para(b.runs, { size: 11, i: true, indent: 18, color: grey, bar: true });
      else if (b.t === "li") para(b.runs, { size: 11, indent: 18 + b.depth * 16, bullet: b.ordered ? `${b.n}.` : "•", after: 3 });
      else if (b.t === "pre") {
        for (const ln of b.text.split("\n")) para([{ text: ln || " ", code: true }], { size: 9, lead: 1.35, after: 0, indent: 8 });
        y -= 8;
      } else if (b.t === "hr") {
        if (y - 20 < M) newPage();
        page.drawLine({ start: { x: M + CW * 0.3, y: y - 10 }, end: { x: M + CW * 0.7, y: y - 10 }, thickness: 0.75, color: rgb(0.6, 0.6, 0.6) });
        y -= 24;
      } else if (b.t === "img") {
        const e = await embed(b.id).catch(() => null);
        if (!e) continue;
        // Draw at ~96 dpi, never wider than the column or taller than a page.
        const s = Math.min(0.75, CW / e.width, (PH - M * 2) / e.height);
        const w = e.width * s, h = e.height * s;
        if (y - h < M) newPage();
        page.drawImage(e, { x: M + (CW - w) / 2, y: y - h, width: w, height: h });
        y -= h + 12;
      }
    }
  }
  return pdf.save();
}

export type { Chapter };

// ---------- PDF toolkit (split, merge/assemble, rotate, compress) ----------
async function pdfTask(id: number, t: PdfTask): Promise<SplitResult | Uint8Array | CompressResult | SizeReport | FlattenResult> {
  const P = await lib(id, "pdf-lib", () => import("pdf-lib"));
  const { PDFDocument, degrees } = P;
  const load = async (bytes: Uint8Array) => {
    const d = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    if (d.isEncrypted) throw new Error("This PDF is password-protected");
    return d;
  };
  const fresh = async () => {
    const d = await PDFDocument.create();
    d.setCreator("Dotboard");
    d.setProducer("Dotboard");
    return d;
  };
  if (t.kind === "split") {
    const src = await load(t.bytes);
    const total = src.getPageCount();
    const parts: Uint8Array[] = [];
    for (const g of t.groups) {
      const idx = g.filter((i) => i >= 0 && i < total);
      if (!idx.length) continue;
      const d = await fresh();
      for (const p of await d.copyPages(src, idx)) d.addPage(p);
      parts.push(await d.save({ useObjectStreams: true }));
    }
    return { parts, total };
  }
  if (t.kind === "assemble") {
    const d = await fresh();
    for (const part of t.parts) {
      const src = await load(part.bytes);
      const idx = part.pages ?? src.getPageIndices();
      for (const p of await d.copyPages(src, idx)) {
        if (part.rot) p.setRotation(degrees((((p.getRotation().angle + part.rot) % 360) + 360) % 360));
        d.addPage(p);
      }
    }
    return d.save({ useObjectStreams: true });
  }
  if (t.kind === "analyze") return analyzePdf(P, t.bytes);
  if (t.kind === "flatten") return flattenPdf(P, t.bytes);
  // Compress: re-encode RGB/grey images as JPEG (downscaled to maxPx), then re-save with object streams.
  const { PDFName, PDFRawStream, PDFArray, PDFNumber, PDFBool, PDFRef, decodePDFRawStream } = P;
  const doc = await PDFDocument.load(t.bytes, { ignoreEncryption: true, updateMetadata: false });
  if (doc.isEncrypted) throw new Error("This PDF is password-protected");
  const N = (s: string) => PDFName.of(s);
  const objs = doc.context.enumerateIndirectObjects();
  // Soft masks must stay greyscale, so leave them alone.
  const masks = new Set<string>();
  for (const [, o] of objs)
    if (o instanceof PDFRawStream) {
      for (const k of ["SMask", "Mask"]) {
        const r = o.dict.get(N(k));
        if (r instanceof PDFRef) masks.add(r.toString());
      }
    }
  let images = 0, changed = 0;
  for (const [ref, o] of objs) {
    if (!(o instanceof PDFRawStream) || o.dict.get(N("Subtype")) !== N("Image")) continue;
    images++;
    if (masks.has(ref.toString())) continue;
    try {
      const d = o.dict;
      const num = (k: string) => {
        const v = d.lookup(N(k));
        return v instanceof PDFNumber ? v.asNumber() : 0;
      };
      const w = num("Width"), h = num("Height"), bpc = num("BitsPerComponent");
      if (!w || !h || d.lookup(N("ImageMask")) === PDFBool.True || d.has(N("Decode"))) continue;
      const f = d.lookup(N("Filter"));
      const filters = f instanceof PDFArray ? f.asArray().map((x) => String(x)) : f ? [String(f)] : [];
      const cs = d.lookup(N("ColorSpace"));
      let comps = 0;
      if (cs === N("DeviceRGB")) comps = 3;
      else if (cs === N("DeviceGray")) comps = 1;
      else if (cs instanceof PDFArray && String(cs.get(0)) === "/ICCBased") {
        const s = cs.lookup(1);
        const n = s instanceof PDFRawStream ? s.dict.lookup(N("N")) : null;
        comps = n instanceof PDFNumber ? n.asNumber() : 0;
      }
      if (comps !== 1 && comps !== 3) continue;
      let bmp: ImageBitmap;
      if (filters.length === 1 && filters[0] === "/DCTDecode") {
        bmp = await createImageBitmap(new Blob([o.contents as BlobPart], { type: "image/jpeg" }));
      } else if (filters.length === 1 && filters[0] === "/FlateDecode" && bpc === 8 && !d.has(N("DecodeParms"))) {
        const raw = decodePDFRawStream(o).decode();
        if (raw.length < w * h * comps) continue;
        const px = new Uint8ClampedArray(w * h * 4);
        for (let i = 0, j = 0; i < w * h; i++, j += comps) {
          px[i * 4] = raw[j];
          px[i * 4 + 1] = raw[comps === 3 ? j + 1 : j];
          px[i * 4 + 2] = raw[comps === 3 ? j + 2 : j];
          px[i * 4 + 3] = 255;
        }
        bmp = await createImageBitmap(new ImageData(px, w, h));
      } else continue;
      const s = Math.min(1, t.maxPx / Math.max(w, h));
      const nw = Math.max(1, Math.round(w * s)), nh = Math.max(1, Math.round(h * s));
      const c = new OffscreenCanvas(nw, nh);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, nw, nh);
      ctx.drawImage(bmp, 0, 0, nw, nh);
      bmp.close();
      const jpg = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: t.quality })).arrayBuffer());
      if (jpg.length >= o.contents.length * 0.95) continue;
      const nd = doc.context.obj({ Type: "XObject", Subtype: "Image", Width: nw, Height: nh, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode", Length: jpg.length });
      for (const k of ["SMask", "Interpolate", "Intent"]) {
        const v = d.get(N(k));
        if (v) nd.set(N(k), v);
      }
      doc.context.assign(ref, PDFRawStream.of(nd, jpg));
      changed++;
    } catch {
      /* leave images we can't read as they are */
    }
  }
  return { bytes: await doc.save({ useObjectStreams: true }), images, changed };
}

// PDF Size Analyzer: sort every object in the file into images, fonts, page content, metadata
// and other, by its stored size. Streams (images, font files, content) count their stored
// (compressed) bytes exactly; small dictionaries packed in object streams are estimated, and
// whatever is left (cross-reference table, padding) goes to "other", so the parts add up to the file.
type PdfLib = typeof import("pdf-lib");
async function analyzePdf(P: PdfLib, bytes: Uint8Array): Promise<SizeReport> {
  const { PDFDocument, PDFName, PDFRawStream, PDFDict, PDFArray, PDFRef, PDFNumber } = P;
  type Obj = ReturnType<typeof doc.context.lookup>;
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false });
  const ctx = doc.context;
  const N = (s: string) => PDFName.of(s);
  const objs = ctx.enumerateIndirectObjects();
  const byKey = new Map<string, Obj>(objs.map(([r, o]) => [r.toString(), o as Obj]));
  const dictOf = (o: Obj | undefined) => (o instanceof PDFRawStream ? o.dict : o instanceof PDFDict ? o : undefined);
  const sizeOf = (o: Obj | undefined) => {
    try {
      return o ? o.sizeInBytes() : 0;
    } catch {
      return 0;
    }
  };
  const cat = new Map<string, SizePart>();
  const mark = (v: unknown, c: SizePart) => {
    if (v instanceof PDFRef && !cat.has(v.toString())) cat.set(v.toString(), c);
  };
  const markAll = (v: unknown, c: SizePart) => {
    mark(v, c);
    const a = v instanceof PDFRef ? ctx.lookup(v) : v;
    if (a instanceof PDFArray) for (const x of a.asArray()) mark(x, c);
  };

  // Images: soft masks belong to the image that uses them.
  const maskOf = new Map<string, string>();
  const images: { key: string; w: number; h: number; fmt: string }[] = [];
  const fmtOf = (f: unknown) => {
    const arr = f instanceof PDFArray ? f.asArray() : f ? [f] : [];
    const last = String(arr[arr.length - 1] ?? "");
    return { "/DCTDecode": "JPEG", "/JPXDecode": "JPEG 2000", "/FlateDecode": "lossless", "/CCITTFaxDecode": "fax", "/JBIG2Decode": "JBIG2", "/RunLengthDecode": "lossless", "/LZWDecode": "lossless" }[last] ?? "uncompressed";
  };
  const num = (d: import("pdf-lib").PDFDict, k: string) => {
    const v = d.lookup(N(k));
    return v instanceof PDFNumber ? v.asNumber() : 0;
  };
  let fontCount = 0, fontFiles = 0, fontFileBytes = 0, attachments = 0;
  for (const [ref, o] of objs) {
    const key = ref.toString();
    const d = dictOf(o as Obj);
    if (!d) continue;
    const type = d.get(N("Type")), sub = d.get(N("Subtype"));
    if (o instanceof PDFRawStream && (type === N("ObjStm") || type === N("XRef"))) cat.set(key, "other");
    else if (o instanceof PDFRawStream && sub === N("Image")) {
      cat.set(key, "images");
      for (const k of ["SMask", "Mask"]) {
        const m = d.get(N(k));
        if (m instanceof PDFRef) maskOf.set(m.toString(), key);
      }
      images.push({ key, w: num(d, "Width"), h: num(d, "Height"), fmt: fmtOf(d.lookup(N("Filter"))) });
    } else if (type === N("Font")) {
      cat.set(key, "fonts");
      if (!String(sub ?? "").startsWith("/CIDFontType")) fontCount++;
      for (const k of ["ToUnicode", "Widths", "Encoding", "CIDToGIDMap", "W", "FontDescriptor", "CharProcs", "Resources"]) mark(d.get(N(k)), "fonts");
      markAll(d.get(N("DescendantFonts")), "fonts");
      const cp = d.lookup(N("CharProcs"));
      if (cp instanceof PDFDict) for (const v of cp.values()) mark(v, "fonts");
    } else if (type === N("FontDescriptor")) {
      cat.set(key, "fonts");
      for (const k of ["FontFile", "FontFile2", "FontFile3", "CIDSet"]) {
        const f = d.get(N(k));
        mark(f, "fonts");
        if (f instanceof PDFRef && k !== "CIDSet") {
          fontFiles++;
          fontFileBytes += sizeOf(byKey.get(f.toString()));
        }
      }
    } else if (type === N("Metadata") || sub === N("XML")) cat.set(key, "metadata");
    else if (type === N("EmbeddedFile")) {
      cat.set(key, "other");
      attachments += sizeOf(o as Obj);
    } else if (o instanceof PDFRawStream && sub === N("Form")) cat.set(key, "content");
  }
  // Masks were counted as images; keep them out of the image list.
  const maskKeys = new Set([...maskOf.keys()].filter((k) => cat.get(k) === "images"));
  mark(ctx.trailerInfo.Info, "metadata");
  mark(doc.catalog.get(N("Metadata")), "metadata");
  mark(doc.catalog.get(N("PieceInfo")), "metadata");

  // Pages: content streams, page dictionaries, and the first page that shows each image.
  const pages = doc.getPages();
  const firstPage = new Map<string, number>();
  const walk = (res: unknown, page: number, seen: Set<string>) => {
    const r = res instanceof PDFRef ? ctx.lookup(res) : res;
    if (!(r instanceof PDFDict)) return;
    const xo = r.lookup(N("XObject"));
    if (!(xo instanceof PDFDict)) return;
    for (const v of xo.values()) {
      if (!(v instanceof PDFRef)) continue;
      const k = v.toString();
      if (seen.has(k)) continue;
      seen.add(k);
      if (!firstPage.has(k)) firstPage.set(k, page);
      const f = byKey.get(k);
      if (f instanceof PDFRawStream && f.dict.get(N("Subtype")) === N("Form")) walk(f.dict.get(N("Resources")), page, seen);
    }
  };
  pages.forEach((p, i) => {
    mark(p.ref, "content");
    markAll(p.node.get(N("Contents")), "content");
    try {
      walk(p.node.Resources(), i + 1, new Set());
    } catch {
      /* odd resources: no page number for its images */
    }
  });

  // Add up: exact stream bytes first, then estimated dictionary bytes, scaled to fit the file.
  const parts: Record<SizePart, number> = { images: 0, fonts: 0, content: 0, metadata: 0, other: 0 };
  const est: Record<SizePart, number> = { images: 0, fonts: 0, content: 0, metadata: 0, other: 0 };
  for (const [ref, o] of objs) {
    const key = ref.toString();
    const c = cat.get(key) ?? "other";
    const s = sizeOf(o as Obj);
    if (o instanceof PDFRawStream) {
      const t = o.dict.get(N("Type"));
      if (t === N("ObjStm") || t === N("XRef")) continue; // containers: their objects are counted one by one
      parts[c] += s;
    } else est[c] += s;
  }
  const total = bytes.length;
  const streams = Object.values(parts).reduce((a, b) => a + b, 0);
  const small = Object.values(est).reduce((a, b) => a + b, 0);
  const k = streams >= total ? 0 : Math.min(1, (total - streams) / (small || 1));
  for (const c of Object.keys(parts) as SizePart[]) parts[c] = Math.round(parts[c] + est[c] * k);
  let sum = Object.values(parts).reduce((a, b) => a + b, 0);
  if (sum > total) {
    for (const c of Object.keys(parts) as SizePart[]) parts[c] = Math.floor((parts[c] * total) / sum);
    sum = Object.values(parts).reduce((a, b) => a + b, 0);
  }
  parts.other += total - sum;

  const list = images
    .filter((im) => !maskKeys.has(im.key))
    .map((im) => {
      let b = sizeOf(byKey.get(im.key));
      for (const [m, owner] of maskOf) if (owner === im.key) b += sizeOf(byKey.get(m));
      return { bytes: b, w: im.w, h: im.h, fmt: im.fmt, page: firstPage.get(im.key) ?? null };
    })
    .sort((a, b) => b.bytes - a.bytes);
  return {
    total, pages: pages.length, parts,
    images: { count: list.length, largest: list.slice(0, 5) },
    fonts: { count: fontCount, files: fontFiles, fileBytes: fontFileBytes },
    attachments,
  };
}
