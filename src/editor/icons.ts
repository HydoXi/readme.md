import { createElement } from "react";

export type LucideEntry = { name: string; label: string; search: string; Comp: React.ComponentType<{ size?: number }> };
export type MaterialStyle = "outlined" | "rounded" | "sharp";

const kebab = (n: string) => n.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])(\d)/g, "$1-$2").toLowerCase();

let lucideCache: Promise<LucideEntry[]> | null = null;
export function loadLucide() {
  lucideCache ??= import("lucide-react").then((m) => {
    const icons = m.icons as Record<string, React.ComponentType<{ size?: number }>>;
    // Collect legacy/alias export names (e.g. Home → House) so search finds them too.
    const aliases = new Map<unknown, string[]>();
    for (const [k, v] of Object.entries(m)) {
      if (k.endsWith("Icon") || k.startsWith("Lucide") || k === "icons" || typeof v !== "object") continue;
      const list = aliases.get(v) ?? [];
      list.push(kebab(k));
      aliases.set(v, list);
    }
    return Object.entries(icons)
      .map(([name, Comp]) => {
        const label = kebab(name);
        return { name, Comp, label, search: [label, ...(aliases.get(Comp) ?? [])].join(" ") };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  });
  return lucideCache;
}

export async function lucideIcon(entry: LucideEntry) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = renderToStaticMarkup(createElement(entry.Comp, { size: 24 }));
  const inner = html.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1] ?? "";
  return {
    viewBox: "0 0 24 24",
    body: `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`,
  };
}

let materialCache: Promise<[string, string][]> | null = null;
export function loadMaterial() {
  materialCache ??= import("./material-symbols.json").then((m) => m.default as [string, string][]);
  return materialCache;
}

export const materialUrl = (name: string, style: MaterialStyle, filled: boolean) =>
  `https://fonts.gstatic.com/s/i/short-term/release/materialsymbols${style}/${name}/${filled ? "fill1" : "default"}/24px.svg`;

export async function materialIcon(name: string, style: MaterialStyle, filled: boolean) {
  const res = await fetch(materialUrl(name, style, filled));
  if (!res.ok) throw new Error("Icon download failed");
  const svg = await res.text();
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? "0 -960 960 960";
  const inner = svg.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1] ?? "";
  return { viewBox, body: `<g fill="currentColor">${inner}</g>` };
}
