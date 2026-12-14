import { memo } from "react";
import { LINE_H, type El, penPath, roundedPath, shapePoints } from "./model";
import { WebHtmlSvg, WebIconsSvg, WebMetaSvg } from "./webcard";
import { XCardSvg } from "./xcard";
import { DOC_CH, DOC_CW, DocCardSvg } from "./doccard";

function arrowHead(x: number, y: number, a: number, size: number) {
  const p1 = `${x + Math.cos(a + 2.6) * size},${y + Math.sin(a + 2.6) * size}`;
  const p2 = `${x + Math.cos(a - 2.6) * size},${y + Math.sin(a - 2.6) * size}`;
  return `M${p1}L${x},${y}L${p2}`;
}

/** Gold reads well on the dark canvas but almost vanishes on the light (cream) one, so it's drawn darker there. */
export const LIGHT_GOLD = "#b8860b";
const ink = (c: string, light?: boolean) => (light && c?.toLowerCase() === "#ffe17c" ? LIGHT_GOLD : c);

export const ElementView = memo(function ElementView({ el, hidden, exporting, light }: { el: El; hidden?: boolean; exporting?: boolean; light?: boolean }) {
  if (el.type === "line") {
    const { x1, y1, x2, y2 } = el;
    const a = Math.atan2(y2 - y1, x2 - x1);
    const size = Math.max(10, el.strokeWidth * 3.5);
    let d = `M${x1},${y1}L${x2},${y2}`;
    if (el.arrowEnd) d += arrowHead(x2, y2, a, size);
    if (el.arrowStart) d += arrowHead(x1, y1, a + Math.PI, size);
    return (
      <g data-id={el.id}>
        {!exporting && <path d={`M${x1},${y1}L${x2},${y2}`} stroke="transparent" strokeWidth={el.strokeWidth + 12} strokeLinecap="round" />}
        <path d={d} fill="none" stroke={ink(el.stroke, light)} strokeWidth={el.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  const tf = `translate(${el.x} ${el.y})` + (el.rotation ? ` rotate(${el.rotation} ${el.w / 2} ${el.h / 2})` : "");
  if (el.type === "shape") {
    const fill = el.fill === "none" ? "transparent" : ink(el.fill, light);
    const common = { fill, stroke: ink(el.stroke, light), strokeWidth: el.strokeWidth, strokeLinejoin: "round" as const };
    let node;
    if (el.kind === "rect") {
      const r = Math.min(el.radius, el.w / 2, el.h / 2);
      node = <rect width={el.w} height={el.h} rx={r} ry={r} {...common} />;
    } else if (el.kind === "ellipse") {
      node = <ellipse cx={el.w / 2} cy={el.h / 2} rx={el.w / 2} ry={el.h / 2} {...common} />;
    } else {
      node = <path d={roundedPath(shapePoints(el.kind, el.w, el.h) ?? [], el.radius)} {...common} />;
    }
    return (
      <g data-id={el.id} transform={tf}>
        {node}
      </g>
    );
  }
  if (el.type === "text") {
    const lines = el.text.split("\n");
    return (
      <g data-id={el.id} transform={tf} opacity={hidden ? 0 : 1}>
        {!exporting && <rect width={el.w} height={el.h} fill="transparent" />}
        <text
          fontFamily={`"${el.fontFamily}", sans-serif`}
          fontSize={el.fontSize}
          fontWeight={el.fontWeight && el.fontWeight !== 400 ? el.fontWeight : undefined}
          fill={ink(el.color, light)}
          style={{ whiteSpace: "pre" }}
        >
          {lines.map((l, i) => (
            <tspan key={i} x={0} y={el.fontSize * LINE_H * (i + 0.5)} dominantBaseline="central">
              {l || " "}
            </tspan>
          ))}
        </text>
      </g>
    );
  }
  if (el.type === "image") {
    return (
      <g data-id={el.id} transform={tf}>
        <image href={el.view && el.viewOf === el.src.length ? el.view : el.src} width={el.w} height={el.h} preserveAspectRatio="none" />
      </g>
    );
  }
  if (el.type === "doc") {
    return (
      <g data-id={el.id} transform={tf}>
        <svg width={el.w} height={el.h} viewBox={`0 0 ${DOC_CW} ${DOC_CH}`} overflow="visible">
          <DocCardSvg el={el} />
        </svg>
      </g>
    );
  }
  if (el.type === "xcard") {
    return (
      <g data-id={el.id} transform={tf}>
        <svg width={el.w} height={el.h} viewBox={`0 0 ${el.layout.cw} ${el.layout.ch}`} overflow="visible">
          <XCardSvg uid={el.id} data={el.data} layout={el.layout} />
        </svg>
      </g>
    );
  }
  if (el.type === "webmeta" || el.type === "webicons" || el.type === "webhtml") {
    return (
      <g data-id={el.id} transform={tf}>
        <svg width={el.w} height={el.h} viewBox={`0 0 ${el.cw} ${el.ch}`} overflow="visible">
          {el.type === "webmeta" ? <WebMetaSvg el={el} /> : el.type === "webicons" ? <WebIconsSvg el={el} /> : <WebHtmlSvg el={el} />}
        </svg>
      </g>
    );
  }
  if (el.type === "icon") {
    return (
      <g data-id={el.id} transform={tf}>
        {!exporting && <rect width={el.w} height={el.h} fill="transparent" />}
        <svg width={el.w} height={el.h} viewBox={el.viewBox} color={ink(el.color, light)} overflow="visible" dangerouslySetInnerHTML={{ __html: el.body }} />
      </g>
    );
  }
  const d = penPath(el);
  const hl = el.variant === "highlighter";
  return (
    <g data-id={el.id} transform={tf}>
      {!exporting && <path d={d} fill="none" stroke="transparent" strokeWidth={el.strokeWidth + 10} strokeLinecap="round" />}
      <path d={d} fill="none" stroke={ink(el.stroke, light)} strokeWidth={el.strokeWidth} strokeLinecap="round" strokeLinejoin="round" opacity={hl ? 0.4 : undefined} />
    </g>
  );
});
