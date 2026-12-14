// YouTube links → thumbnail. Parsed in the browser; i.ytimg.com sends access-control-allow-origin: *,
// so the image is fetched straight from YouTube (never through our server).

export const YT_SIZES = [
  { key: "maxresdefault", label: "Max HD", w: 1280, h: 720 },
  { key: "sddefault", label: "SD", w: 640, h: 480 },
  { key: "hqdefault", label: "HQ", w: 480, h: 360 },
  { key: "mqdefault", label: "Medium", w: 320, h: 180 },
] as const;
export type YtSize = (typeof YT_SIZES)[number];

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Video ID from watch / youtu.be / shorts / embed / live / m. links, or a bare 11-character ID. */
export function parseYouTubeId(input: string, allowBareId = true): string | null {
  const s = input.trim();
  if (!s) return null;
  if (ID_RE.test(s)) return allowBareId ? s : null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") id = u.searchParams.get("v");
    else if (["shorts", "embed", "live", "v", "e"].includes(parts[0])) id = parts[1];
    else if (!parts.length) id = u.searchParams.get("v");
  }
  return id && ID_RE.test(id) ? id : null;
}

export const ytThumbUrl = (id: string, s: YtSize) => `https://i.ytimg.com/vi/${id}/${s.key}.jpg`;

/** The thumbnail as a File: the size asked for, or else the largest one the video publishes.
 *  YouTube answers missing sizes with a 120×90 grey placeholder (sometimes a 404), which is skipped. */
export async function fetchYouTubeThumb(id: string, want?: YtSize): Promise<File> {
  const order = want ? [want, ...YT_SIZES.filter((s) => s.key !== want.key)] : [...YT_SIZES];
  for (const s of order) {
    try {
      const res = await fetch(ytThumbUrl(id, s));
      if (!res.ok) continue;
      const blob = await res.blob();
      const bmp = await createImageBitmap(blob);
      const tiny = bmp.width <= 121;
      bmp.close();
      if (tiny) continue;
      return new File([blob], `youtube-${id}-${s.w}x${s.h}.jpg`, { type: "image/jpeg" });
    } catch {
      /* try the next size */
    }
  }
  throw new Error("no thumbnail");
}
