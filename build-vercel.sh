#!/usr/bin/env bash
# Produce a Vercel Build Output API bundle (.vercel/output) for this site, then
# deploy it with:  bunx vercel deploy --prebuilt
#
# Why Build Output API instead of Vercel's Vite/framework detection:
#  - TanStack Start emits a host-agnostic fetch handler (dist/server/server.js)
#    that dynamic-imports its own ./assets chunks and externalizes node deps.
#    Letting Vercel trace/detect that is fragile.
#  - Bundling it into one self-contained file (deps + dynamic chunks inlined) in a
#    single render.func removes all tracing/detection risk. vercel-entry.ts adapts
#    the Node (req,res) launcher to the web fetch handler.
set -euo pipefail
cd "$(dirname "$0")"
umask 002

echo "[1/3] vite build (light — safe under the sandbox memory cap)"
# The workspace starts as sources only (deps live with the image's pre-built
# placeholder copy); no-op once node_modules is current.
bun install
bun run build

echo "[2/3] assemble .vercel/output (Build Output API v3)"
rm -rf .vercel/output
mkdir -p .vercel/output/functions/render.func
cp -R dist/client .vercel/output/static
rm -f .vercel/output/static/index.html   # SSR owns "/", not a static shell

echo "[3/3] bundle SSR handler + deps into the render function"
# Website capture runs headless Chromium (puppeteer-core + @sparticuz/chromium-min).
# Keep them external and install them next to the function so their runtime files
# resolve normally; chromium-min downloads its binary pack to /tmp on cold start
# (override the pack location with the CHROMIUM_PACK_URL secret).
bun build vercel-entry.ts --target node \
  --external puppeteer-core --external @sparticuz/chromium-min \
  --outfile .vercel/output/functions/render.func/index.mjs
FN=.vercel/output/functions/render.func
node -e '
const p = require("./package.json").dependencies;
require("fs").writeFileSync(process.argv[1], JSON.stringify({ type: "module", dependencies: {
  "puppeteer-core": p["puppeteer-core"], "@sparticuz/chromium-min": p["@sparticuz/chromium-min"] } }, null, 2));
' "$FN/package.json"
(cd "$FN" && bun install --production --no-save)

cat > .vercel/output/functions/render.func/.vc-config.json <<'JSON'
{ "runtime": "nodejs22.x", "handler": "index.mjs", "launcherType": "Nodejs", "supportsResponseStreaming": true, "memory": 2048, "maxDuration": 60 }
JSON
cat > .vercel/output/config.json <<'JSON'
{ "version": 3, "routes": [ { "handle": "filesystem" }, { "src": "/(.*)", "dest": "/render" } ] }
JSON

echo "done -> .vercel/output ready for: bunx vercel deploy --prebuilt"
