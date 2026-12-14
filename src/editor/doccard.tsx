// Document cards on the canvas (PDF, EPUB, DOCX, Markdown, HTML, TXT). Kept tiny: the
// converter itself (libraries, menus, workers) lives in lazily loaded modules.
import type { DocEl, DocKind } from "./model";

export const DOC_KINDS: Record<DocKind, { label: string; ext: string; mime: string; color: string }> = {
  pdf: { label: "PDF", ext: "pdf", mime: "application/pdf", color: "#b42318" },
  epub: { label: "EPUB", ext: "epub", mime: "application/epub+zip", color: "#2f6b2f" },
  docx: { label: "DOCX", ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", color: "#3f5a73" },
  md: { label: "MD", ext: "md", mime: "text/markdown", color: "#4a524a" },
  html: { label: "HTML", ext: "html", mime: "text/html", color: "#a0520c" },
  txt: { label: "TXT", ext: "txt", mime: "text/plain", color: "#6b716b" },
  // Only made by PDF → ZIP (page images); dropped .zip files aren't opened as documents.
  zip: { label: "ZIP", ext: "zip", mime: "application/zip", color: "#7a5a12" },
};
export const DOC_ACCEPT = ".pdf,.epub,.docx,.md,.markdown,.html,.htm,.txt,application/pdf,application/epub+zip";

/** Which document kind a file is, or null if it isn't one we convert. */
export function docKind(f: { name: string; type: string }): DocKind | null {
  const ext = f.name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  if (ext === "pdf" || f.type === "application/pdf") return "pdf";
  if (ext === "epub" || f.type === "application/epub+zip") return "epub";
  if (ext === "docx" || f.type === DOC_KINDS.docx.mime) return "docx";
  if (ext === "md" || ext === "markdown" || f.type === "text/markdown") return "md";
  if (ext === "html" || ext === "htm" || f.type === "text/html") return "html";
  if (ext === "txt" || f.type === "text/plain") return "txt";
  return null;
}

export function docSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (Math.round(bytes / 1024) < 1000) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
export const docCount = (c?: DocEl["count"]) => (c ? `${c.n} ${c.unit}${c.n === 1 ? "" : "s"}` : "");

/** Card size in card units (scaled to the element box). */
export const DOC_CW = 220, DOC_CH = 300;

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export function DocCardSvg({ el }: { el: DocEl }) {
  const K = DOC_KINDS[el.file.kind];
  const meta = [docSize(el.file.size), docCount(el.count)].filter(Boolean).join(" · ");
  const font = "Inter, system-ui, -apple-system, Segoe UI, sans-serif";
  return (
    <g fontFamily={font}>
      <rect width={DOC_CW} height={DOC_CH} rx={14} fill="#ffffff" stroke="#15191519" strokeWidth={1} />
      <rect x={12} y={12} width={196} height={204} rx={8} fill="#f7f6f1" />
      {el.thumb ? (
        <image href={el.thumb} x={16} y={16} width={188} height={196} preserveAspectRatio="xMidYMid meet" />
      ) : (
        <g transform="translate(76 54)">
          <path d="M0,0H48L68,20V120H0Z" fill="#ffffff" stroke={K.color} strokeWidth={3} strokeLinejoin="round" />
          <path d="M48,0V20H68" fill="none" stroke={K.color} strokeWidth={3} strokeLinejoin="round" />
          <rect x={-10} y={70} width={88} height={28} rx={6} fill={K.color} />
          <text x={34} y={89} textAnchor="middle" fontSize={15} fontWeight={700} fill="#ffffff">{K.label}</text>
        </g>
      )}
      <text x={14} y={242} fontSize={14} fontWeight={600} fill="#151915">{clip(el.file.name, 26)}</text>
      <rect x={14} y={256} width={K.label.length * 8.5 + 12} height={22} rx={5} fill={K.color} />
      <text x={14 + (K.label.length * 8.5 + 12) / 2} y={271.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffffff">{K.label}</text>
      <text x={14 + K.label.length * 8.5 + 20} y={271.5} fontSize={12} fill="#5a6158">{meta}</text>
    </g>
  );
}
