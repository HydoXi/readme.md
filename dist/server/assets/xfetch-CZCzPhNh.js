import { c as createServerRpc } from "./createServerRpc-D_-6bKnO.js";
import { c as createServerFn } from "../server.js";
import "node:async_hooks";
import "h3-v2";
import "@tanstack/router-core";
import "seroval";
import "@tanstack/history";
import "@tanstack/router-core/ssr/client";
import "@tanstack/router-core/ssr/server";
import "react";
import "@tanstack/react-router";
import "react/jsx-runtime";
import "@tanstack/react-router/ssr/server";
const UA = "Mozilla/5.0 (compatible; DotboardCapture/1.0)";
const MAX_IMG = 3e6;
async function proxyImage(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !/(^|\.)(twimg\.com|fxtwitter\.com|twitter\.com|x\.com)$/.test(u.hostname)) return null;
    const res = await fetch(u, {
      headers: {
        "user-agent": UA
      },
      signal: AbortSignal.timeout(1e4)
    });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/jpeg";
    if (!type.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_IMG) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}
function parseInput(raw) {
  const s = raw.trim();
  const status = s.match(/(?:twitter\.com|x\.com|fxtwitter\.com|fixupx\.com|vxtwitter\.com)\/(?:[^/]+|i(?:\/web)?)\/status(?:es)?\/(\d+)/i);
  if (status) return {
    post: status[1]
  };
  if (/^\d{5,25}$/.test(s)) return {
    post: s
  };
  const prof = s.match(/(?:twitter\.com|x\.com|fxtwitter\.com|fixupx\.com)\/@?([A-Za-z0-9_]{1,15})(?:[/?#]|$)/i);
  if (prof && !/^(home|i|search|explore|settings|messages|notifications)$/i.test(prof[1])) return {
    user: prof[1]
  };
  const h = s.match(/^@?([A-Za-z0-9_]{1,15})$/);
  if (h) return {
    user: h[1]
  };
  return null;
}
const ts = (s) => {
  const t = typeof s === "string" ? Date.parse(s) : NaN;
  return Number.isFinite(t) ? t : null;
};
async function toUser(a) {
  const avatarUrl = a.avatar_url?.replace(/_normal(\.\w+)$/, "_200x200$1");
  const [avatar, banner] = await Promise.all([proxyImage(avatarUrl), proxyImage(a.banner_url ? `${a.banner_url}/1500x500` : null)]);
  return {
    name: a.name ?? a.screen_name ?? "",
    handle: a.screen_name ?? "",
    avatar,
    banner,
    bio: a.raw_description?.text ?? a.description ?? "",
    location: a.location ?? "",
    website: typeof a.website === "string" ? a.website : a.website?.display_url ?? "",
    joined: ts(a.joined),
    followers: a.followers ?? 0,
    following: a.following ?? 0,
    posts: a.tweets ?? 0,
    verified: !!a.verification?.verified
  };
}
const fetchX_createServerFn_handler = createServerRpc({
  id: "70c5681748b1447849a420b871cf015eed01ec2268816597ac7293a091097c14",
  name: "fetchX",
  filename: "src/editor/xfetch.ts"
}, (opts) => fetchX.__executeServer(opts));
const fetchX = createServerFn({
  method: "POST"
}).inputValidator((d) => ({
  input: String(d?.input ?? "").slice(0, 500)
})).handler(fetchX_createServerFn_handler, async ({
  data
}) => {
  const target = parseInput(data.input);
  if (!target) return {
    error: "Paste an X post link or an @handle"
  };
  const path = "post" in target ? `status/${target.post}` : encodeURIComponent(target.user);
  let json;
  let notFound = false;
  for (let attempt = 0; attempt < 2 && !json; attempt++) {
    try {
      const res = await fetch(`https://api.fxtwitter.com/${path}`, {
        headers: {
          "user-agent": UA
        },
        signal: AbortSignal.timeout(1e4)
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.code === 200) json = body;
      else if (res.status === 404 || body?.code === 404) {
        notFound = true;
        break;
      } else console.warn("[x] upstream answered", res.status, body?.code, body?.message);
    } catch (e) {
      console.warn("[x] upstream failed", String(e).slice(0, 120));
    }
    if (!json && attempt === 0) await new Promise((r) => setTimeout(r, 800));
  }
  if (!json) {
    if (notFound) return {
      error: "post" in target ? "Couldn't find that post — it may be private or deleted" : "Couldn't find that account"
    };
    return {
      error: "X didn't answer in time — try again in a moment"
    };
  }
  if ("user" in target) return {
    kind: "account",
    user: await toUser(json.user)
  };
  const t = json.tweet;
  const rawMedia = (t.media?.all ?? []).slice(0, 4);
  const media = (await Promise.all(rawMedia.map(async (m) => {
    const photo = m.type === "photo";
    let url = photo ? m.url : m.thumbnail_url;
    if (url && /pbs\.twimg\.com\/(media|ext_tw_video_thumb|amplify_video_thumb|tweet_video_thumb)\//.test(url)) {
      url = url.replace(/[?&]name=\w+/, "");
      url += (url.includes("?") ? "&" : "?") + "name=medium";
    }
    const src = await proxyImage(url);
    return src ? {
      type: m.type === "gif" ? "gif" : photo ? "photo" : "video",
      src,
      w: m.width || 16,
      h: m.height || 9
    } : null;
  }))).filter((m) => !!m);
  return {
    kind: "post",
    post: {
      author: await toUser(t.author),
      text: (t.text ?? t.raw_text?.text ?? "").replace(/\s*https:\/\/t\.co\/\w+\s*$/, ""),
      media,
      createdAt: t.created_timestamp ? t.created_timestamp * 1e3 : ts(t.created_at),
      replies: t.replies ?? 0,
      reposts: t.retweets ?? 0,
      likes: t.likes ?? 0,
      bookmarks: t.bookmarks ?? 0,
      views: t.views ?? null,
      url: t.url ?? ""
    }
  };
});
export {
  fetchX_createServerFn_handler
};
