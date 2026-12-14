import type { XMedia, XResult } from "./xfetch";

export const CARD_FONT = "Satoshi";
const CW = 560;
const P = 24;
const C = { bg: "#0d0d0d", line: "#2a2a2a", fg: "#f3f3f1", muted: "#8a8a86", blue: "#1d9bf0", gold: "#ffe17c" };

export type XCardLayout = {
  cw: number;
  ch: number;
  name: string;
  nameW: number;
  text: string[]; // wrapped post text or bio
  dateLine: string; // post: time · date ; account: location · website · joined
  mediaH: number;
};

// ---------- measuring (client only, at creation time) ----------
let ctx: CanvasRenderingContext2D | null = null;
function width(s: string, size: number, weight = 400) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return s.length * size * 0.55;
  ctx.font = `${weight} ${size}px "${CARD_FONT}", sans-serif`;
  return ctx.measureText(s).width;
}
function wrap(text: string, size: number, max: number, maxLines = 40): string[] {
  const out: string[] = [];
  for (const para of text.replace(/\r/g, "").split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      if (width(line + word, size) <= max) {
        line += word;
        continue;
      }
      if (line.trim()) out.push(line.trimEnd());
      line = word.trimStart();
      // A single word wider than the line: break it by characters.
      if (width(line, size) > max) {
        let chunk = "";
        for (const ch of [...line]) {
          if (chunk && width(chunk + ch, size) > max) {
            out.push(chunk);
            chunk = "";
          }
          chunk += ch;
        }
        line = chunk;
      }
    }
    out.push(line.trimEnd());
  }
  while (out.length && !out[out.length - 1]) out.pop();
  if (out.length > maxLines) {
    out.length = maxLines;
    out[maxLines - 1] += "…";
  }
  return out;
}
function fit(s: string, size: number, weight: number, max: number) {
  if (width(s, size, weight) <= max) return s;
  let t = [...s];
  while (t.length && width(t.join("") + "…", size, weight) > max) t = t.slice(0, -1);
  return t.join("") + "…";
}

export const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

function mediaHeight(media: XMedia[]) {
  if (!media.length) return 0;
  const W = CW - P * 2;
  if (media.length === 1) return Math.round(Math.min(560, Math.max(160, (W * media[0].h) / (media[0].w || 1))));
  return media.length === 2 ? 280 : 320;
}

export async function layoutCard(r: XResult): Promise<XCardLayout> {
  try {
    await Promise.all([400, 500, 700].map((w) => document.fonts?.load(`${w} 16px "${CARD_FONT}"`)));
  } catch {}
  if (r.kind === "post") {
    const p = r.post;
    const text = p.text ? wrap(p.text, 18, CW - P * 2) : [];
    const mediaH = mediaHeight(p.media);
    const name = fit(p.author.name, 17, 700, CW - P * 2 - 60 - 60);
    const d = p.createdAt ? new Date(p.createdAt) : null;
    const dateLine = [
      d && d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      d && d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      p.views != null && `${compact(p.views)} Views`,
    ]
      .filter(Boolean)
      .join(" · ");
    const g = postGeom({ text, mediaH });
    return { cw: CW, ch: g.ch, name, nameW: width(name, 17, 700), text, dateLine, mediaH };
  }
  const u = r.user;
  const text = u.bio ? wrap(u.bio, 16, CW - P * 2, 10) : [];
  const name = fit(u.name, 24, 700, CW - P * 2 - 40);
  const joined = u.joined ? `Joined ${new Date(u.joined).toLocaleDateString("en-US", { month: "long", year: "numeric" })}` : "";
  const dateLine = fit([u.location, u.website, joined].filter(Boolean).join("  ·  "), 14, 400, CW - P * 2);
  const g = accountGeom({ text, dateLine });
  return { cw: CW, ch: g.ch, name, nameW: width(name, 24, 700), text, dateLine, mediaH: 0 };
}

// ---------- geometry (pure; shared by layout and render) ----------
function postGeom(l: { text: string[]; mediaH: number }) {
  let y = P + 48 + 16;
  const textY = y;
  if (l.text.length) y += l.text.length * 26 + 12;
  const mediaY = y;
  if (l.mediaH) y += l.mediaH + 16;
  const dateY = y;
  y += 20 + 14;
  const divY = y;
  y += 16;
  const statsY = y;
  y += 18 + P;
  return { textY, mediaY, dateY, divY, statsY, ch: y };
}
const BANNER_H = Math.round(CW / 3);
const AV = 112;
function accountGeom(l: { text: string[]; dateLine: string }) {
  let y = BANNER_H + AV / 2 + 14;
  const nameY = y;
  y += 30;
  const handleY = y;
  y += 22 + 14;
  const bioY = y;
  if (l.text.length) y += l.text.length * 23 + 12;
  const metaY = y;
  if (l.dateLine) y += 20 + 12;
  const countsY = y;
  y += 20 + P;
  return { nameY, handleY, bioY, metaY, countsY, ch: y };
}

// ---------- rendering ----------
const X_LOGO =
  "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z";
const ICONS = {
  reply: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"],
  repost: ["m2 9 3-3 3 3", "M13 18H7a2 2 0 0 1-2-2V6", "m22 15-3 3-3-3", "M11 6h6a2 2 0 0 1 2 2v10"],
  like: ["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"],
  bookmark: ["m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"],
};
const FONT = `"${CARD_FONT}", sans-serif`;

function Badge({ x, y, s = 18 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s / 20})`}>
      <path
        d="M10 0l2.4 1.9 3-.3.9 2.9 2.7 1.4-.7 3 1.5 2.6-2.2 2.1-.1 3-3 .5L12.6 20 10 18.5 7.4 20l-1.9-2.4-3-.5-.1-3L.2 12.5l1.5-2.6-.7-3 2.7-1.4.9-2.9 3 .3z"
        fill={C.blue}
      />
      <path d="M6 10.2l2.6 2.6L14.2 7.3" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Avatar({ id, src, x, y, s, ring }: { id: string; src: string | null; x: number; y: number; s: number; ring?: number }) {
  const r = s / 2;
  return (
    <g>
      {ring ? <circle cx={x + r} cy={y + r} r={r + ring} fill={C.bg} /> : null}
      <clipPath id={id}>
        <circle cx={x + r} cy={y + r} r={r} />
      </clipPath>
      <circle cx={x + r} cy={y + r} r={r} fill="#2a2a2a" />
      {src && <image href={src} x={x} y={y} width={s} height={s} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />}
    </g>
  );
}

function MediaGrid({ id, media, x, y, w, h }: { id: string; media: XMedia[]; x: number; y: number; w: number; h: number }) {
  const g = 4;
  const cells: { x: number; y: number; w: number; h: number }[] = [];
  const hw = (w - g) / 2, hh = (h - g) / 2;
  if (media.length === 1) cells.push({ x, y, w, h });
  else if (media.length === 2) cells.push({ x, y, w: hw, h }, { x: x + hw + g, y, w: hw, h });
  else if (media.length === 3) cells.push({ x, y, w: hw, h }, { x: x + hw + g, y, w: hw, h: hh }, { x: x + hw + g, y: y + hh + g, w: hw, h: hh });
  else cells.push({ x, y, w: hw, h: hh }, { x: x + hw + g, y, w: hw, h: hh }, { x, y: y + hh + g, w: hw, h: hh }, { x: x + hw + g, y: y + hh + g, w: hw, h: hh });
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} rx={16} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill="#1a1a1a" />
        {media.map((m, i) => {
          const c = cells[i];
          return (
            <g key={i}>
              <image href={m.src} x={c.x} y={c.y} width={c.w} height={c.h} preserveAspectRatio="xMidYMid slice" />
              {m.type !== "photo" && (
                <g transform={`translate(${c.x + c.w / 2} ${c.y + c.h / 2})`}>
                  <circle r={26} fill="#000" fillOpacity={0.6} stroke="#fff" strokeOpacity={0.9} strokeWidth={2} />
                  <path d="M-8,-12L13,0L-8,12Z" fill="#fff" />
                </g>
              )}
            </g>
          );
        })}
      </g>
      <rect x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} rx={16} fill="none" stroke={C.line} />
    </g>
  );
}

function Stat({ x, y, icon, value }: { x: number; y: number; icon: keyof typeof ICONS; value: number }) {
  return (
    <g>
      <g transform={`translate(${x} ${y}) scale(0.75)`} fill="none" stroke={C.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[icon].map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <text x={x + 26} y={y + 14} fontSize={15} fontFamily={FONT} fill={C.muted}>
        {compact(value)}
      </text>
    </g>
  );
}

export function XCardSvg({ uid, data, layout: l }: { uid: string; data: XResult; layout: XCardLayout }) {
  const id = (s: string) => `xc-${uid}-${s}`;
  const W = l.cw;
  const frame = (
    <>
      <clipPath id={id("card")}>
        <rect width={W} height={l.ch} rx={24} />
      </clipPath>
      <rect width={W} height={l.ch} rx={24} fill={C.bg} />
    </>
  );
  const border = <rect x={0.5} y={0.5} width={W - 1} height={l.ch - 1} rx={23.5} fill="none" stroke={C.line} />;
  const logo = (x: number, y: number, fill = C.fg) => (
    <g transform={`translate(${x} ${y}) scale(${22 / 24})`}>
      <path d={X_LOGO} fill={fill} />
    </g>
  );

  if (data.kind === "post") {
    const p = data.post;
    const g = postGeom(l);
    const colW = (W - P * 2) / 4;
    return (
      <g fontFamily={FONT}>
        {frame}
        <Avatar id={id("av")} src={p.author.avatar} x={P} y={P} s={48} />
        <text x={P + 60} y={P + 20} fontSize={17} fontWeight={700} fill={C.fg}>
          {l.name}
        </text>
        {p.author.verified && <Badge x={P + 60 + l.nameW + 5} y={P + 5} />}
        <text x={P + 60} y={P + 42} fontSize={15} fill={C.muted}>
          @{p.author.handle}
        </text>
        {logo(W - P - 22, P + 2)}
        {l.text.length > 0 && (
          <text fontSize={18} fill={C.fg} style={{ whiteSpace: "pre" }}>
            {l.text.map((line, i) => (
              <tspan key={i} x={P} y={g.textY + 19 + i * 26}>
                {line || " "}
              </tspan>
            ))}
          </text>
        )}
        {l.mediaH > 0 && <MediaGrid id={id("md")} media={p.media} x={P} y={g.mediaY} w={W - P * 2} h={l.mediaH} />}
        <text x={P} y={g.dateY + 15} fontSize={15} fill={C.muted}>
          {l.dateLine}
        </text>
        <line x1={P} x2={W - P} y1={g.divY} y2={g.divY} stroke={C.line} />
        <Stat x={P} y={g.statsY} icon="reply" value={p.replies} />
        <Stat x={P + colW} y={g.statsY} icon="repost" value={p.reposts} />
        <Stat x={P + colW * 2} y={g.statsY} icon="like" value={p.likes} />
        <Stat x={P + colW * 3} y={g.statsY} icon="bookmark" value={p.bookmarks} />
        {border}
      </g>
    );
  }

  const u = data.user;
  const g = accountGeom(l);
  return (
    <g fontFamily={FONT}>
      {frame}
      <g clipPath={`url(#${id("card")})`}>
        <linearGradient id={id("bn")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.gold} />
          <stop offset="1" stopColor="#f0a35e" />
        </linearGradient>
        <rect width={W} height={BANNER_H} fill={`url(#${id("bn")})`} />
        {u.banner && <image href={u.banner} width={W} height={BANNER_H} preserveAspectRatio="xMidYMid slice" />}
      </g>
      <Avatar id={id("av")} src={u.avatar} x={P} y={BANNER_H - AV / 2} s={AV} ring={5} />
      {logo(W - P - 22, BANNER_H + 18)}
      <text x={P} y={g.nameY + 24} fontSize={24} fontWeight={700} fill={C.fg}>
        {l.name}
      </text>
      {u.verified && <Badge x={P + l.nameW + 6} y={g.nameY + 5} s={20} />}
      <text x={P} y={g.handleY + 16} fontSize={15} fill={C.muted}>
        @{u.handle}
      </text>
      {l.text.length > 0 && (
        <text fontSize={16} fill={C.fg} style={{ whiteSpace: "pre" }}>
          {l.text.map((line, i) => (
            <tspan key={i} x={P} y={g.bioY + 17 + i * 23}>
              {line || " "}
            </tspan>
          ))}
        </text>
      )}
      {l.dateLine && (
        <text x={P} y={g.metaY + 15} fontSize={14} fill={C.muted} style={{ whiteSpace: "pre" }}>
          {l.dateLine}
        </text>
      )}
      <text x={P} y={g.countsY + 16} fontSize={15} fill={C.muted} style={{ whiteSpace: "pre" }}>
        <tspan fontWeight={700} fill={C.fg}>{compact(u.following)}</tspan>
        {" Following     "}
        <tspan fontWeight={700} fill={C.fg}>{compact(u.followers)}</tspan>
        {" Followers     "}
        <tspan fontWeight={700} fill={C.fg}>{compact(u.posts)}</tspan>
        {" Posts"}
      </text>
      {border}
    </g>
  );
}

/** All characters a card draws, for font subsetting/embedding on export. */
export function cardChars(data: XResult, l: XCardLayout) {
  const nums = "0123456789.KMB@·…FollowingersPostsViews ";
  const h = data.kind === "post" ? data.post.author.handle : data.user.handle;
  return l.name + h + l.text.join("") + l.dateLine + nums;
}
