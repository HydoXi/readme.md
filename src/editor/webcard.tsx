import type { WebHtmlEl, WebIconsEl, WebMetaEl } from "./model";

export const WEB_FONT = "Satoshi";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const C = { bg: "#ffffff", line: "#e6e4dc", fg: "#151915", muted: "#5a6158", gold: "#3e5a3a", tile: "#e8efe2" };

let ctx: CanvasRenderingContext2D | null = null;
export function wrapLines(text: string, font: string, maxW: number, maxLines: number): string[] {
  ctx ??= document.createElement("canvas").getContext("2d");
  const measure = (s: string) => {
    if (!ctx) return s.length * 9;
    ctx.font = font;
    return ctx.measureText(s).width;
  };
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (measure(next) <= maxW || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
    if (lines.length === maxLines) break;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  const truncated = lines.join(" ").length < words.join(" ").length;
  if (truncated && lines.length) {
    let last = lines[lines.length - 1];
    while (last && measure(`${last}…`) > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.trimEnd()}…`;
  }
  // Hard-break single over-long words.
  return lines.map((l) => {
    let s = l;
    while (s.length > 1 && measure(s) > maxW) s = s.slice(0, -2) + "…";
    return s;
  });
}

// ---------- metadata card ----------
const META_W = 480;
const PAD = 24;
export function layoutMeta(title: string, description: string) {
  const titleLines = wrapLines(title, `700 24px "${WEB_FONT}", sans-serif`, META_W - PAD * 2, 3);
  const descLines = description ? wrapLines(description, `400 15px "${WEB_FONT}", sans-serif`, META_W - PAD * 2, 5) : [];
  const ch = 76 + titleLines.length * 30 + (descLines.length ? 10 + descLines.length * 22 : 0) + 58;
  return { titleLines, descLines, cw: META_W, ch };
}

export function WebMetaSvg({ el }: { el: WebMetaEl }) {
  const font = `"${WEB_FONT}", sans-serif`;
  const descY = 76 + el.titleLines.length * 30 + 10;
  const clip = `wm-${el.id}`;
  return (
    <g fontFamily={font}>
      <rect width={el.cw} height={el.ch} rx={18} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <clipPath id={clip}>
        <rect x={PAD} y={22} width={30} height={30} rx={7} />
      </clipPath>
      <rect x={PAD} y={22} width={30} height={30} rx={7} fill={C.tile} />
      {el.favicon ? (
        <image href={el.favicon} x={PAD + 4} y={26} width={22} height={22} preserveAspectRatio="xMidYMid meet" />
      ) : (
        <text x={PAD + 15} y={43} fontSize={16} fontWeight={700} fill={C.gold} textAnchor="middle">{(el.host[0] ?? "?").toUpperCase()}</text>
      )}
      <text x={PAD + 42} y={42} fontSize={14} fontWeight={700} fill={C.muted}>{el.host}</text>
      {el.titleLines.map((l, i) => (
        <text key={i} x={PAD} y={76 + i * 30 + 20} fontSize={24} fontWeight={700} fill={C.fg}>{l}</text>
      ))}
      {el.descLines.map((l, i) => (
        <text key={i} x={PAD} y={descY + i * 22 + 15} fontSize={15} fill={C.muted}>{l}</text>
      ))}
      <line x1={PAD} x2={el.cw - PAD} y1={el.ch - 46} y2={el.ch - 46} stroke={C.line} />
      <text x={PAD} y={el.ch - 20} fontSize={12} fontWeight={700} fill={C.gold}>
        {el.url.length > 64 ? `${el.url.slice(0, 63)}…` : el.url}
      </text>
    </g>
  );
}

// ---------- icons strip ----------
export const ICONS_SIZE = { cw: 480, ch: 128 };
export function WebIconsSvg({ el }: { el: WebIconsEl }) {
  return (
    <g fontFamily={`"${WEB_FONT}", sans-serif`}>
      <rect width={el.cw} height={el.ch} rx={18} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <text x={PAD} y={30} fontSize={11} fontWeight={700} letterSpacing={1.5} fill={C.muted}>
        {`ICONS · ${el.icons.length}`}
      </text>
      {el.icons.length === 0 && (
        <text x={PAD} y={80} fontSize={14} fill={C.muted}>No icons found on this page</text>
      )}
      {el.icons.map((ic, i) => {
        const x = PAD + i * 72;
        return (
          <g key={i}>
            <rect x={x} y={46} width={60} height={60} rx={12} fill={C.tile} />
            <image href={ic.src} x={x + 10} y={56} width={40} height={40} preserveAspectRatio="xMidYMid meet" />
          </g>
        );
      })}
    </g>
  );
}

// ---------- HTML code card ----------
export const HTML_SIZE = { cw: 560, ch: 720 };
const MAX_COLS = 74;
const LINE = 15.5;
export function htmlPreviewLines(html: string, n: number): string[] {
  const out: string[] = [];
  for (const raw of html.replace(/>\s*</g, ">\n<").split("\n")) {
    const l = raw.trim();
    if (!l) continue;
    out.push(l.length > MAX_COLS ? `${l.slice(0, MAX_COLS - 1)}…` : l);
    if (out.length >= n) break;
  }
  return out;
}

const TOKEN = /(<\/?[\w!-]+|\/?>)|(\s[\w:@.-]+=)|("[^"]*"?|'[^']*'?)/g;
function colorize(line: string) {
  const parts: { t: string; c: string }[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) parts.push({ t: line.slice(last, m.index), c: C.fg });
    parts.push({ t: m[0], c: m[1] ? C.gold : m[2] ? "#3f5a73" : "#8c4a33" });
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push({ t: line.slice(last), c: C.fg });
  return parts;
}

export function WebHtmlSvg({ el }: { el: WebHtmlEl }) {
  const rows = Math.floor((el.ch - 84) / LINE);
  const lines = htmlPreviewLines(el.html, rows);
  const kb = Math.max(1, Math.round(el.html.length / 1024));
  const clip = `wh-${el.id}`;
  return (
    <g>
      <rect width={el.cw} height={el.ch} rx={18} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <line x1={0} x2={el.cw} y1={44} y2={44} stroke={C.line} />
      {["#ff6159", "#ffbd2e", "#28c941"].map((f, i) => (
        <circle key={f} cx={22 + i * 18} cy={22} r={5.5} fill={f} />
      ))}
      <text x={84} y={27} fontFamily={MONO} fontSize={12} fill={C.muted}>{`view-source: ${el.host}`}</text>
      <text x={el.cw - 18} y={27} fontFamily={MONO} fontSize={11} fill={C.muted} textAnchor="end">{`${kb} KB`}</text>
      <clipPath id={clip}>
        <rect x={0} y={48} width={el.cw} height={el.ch - 60} />
      </clipPath>
      <g clipPath={`url(#${clip})`} fontFamily={MONO} fontSize={11.5}>
        {lines.map((l, i) => (
          <g key={i}>
            <text x={38} y={68 + i * LINE} fill="#9aa096" textAnchor="end">{i + 1}</text>
            <text x={48} y={68 + i * LINE} style={{ whiteSpace: "pre" }}>
              {colorize(l).map((p, j) => (
                <tspan key={j} fill={p.c}>{p.t}</tspan>
              ))}
            </text>
          </g>
        ))}
      </g>
    </g>
  );
}

/** Characters used by web cards, for font subsetting on export. */
export function webChars(el: WebMetaEl | WebIconsEl): string {
  return el.type === "webmeta" ? [el.host, el.url, ...el.titleLines, ...el.descLines].join("") : `ICONS·0123456789 No icons found on this page`;
}
