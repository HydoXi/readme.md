import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  server: {
    port: 3000,
    host: "0.0.0.0", strictPort: true,
    // The site is reverse-proxied behind <label>.<PUBLIC_SITE_DOMAIN>; the proxy
    // masks the Host to localhost:3000, but accept any host so a dev server never
    // rejects a proxied request with "Blocked request".
    allowedHosts: true,
    // The dev server is reachable through the TLS proxy, so the HMR websocket
    // must dial back on 443, not the dev port. If the socket can't connect,
    // pages still serve — hot reload degrades, never breaks.
    hmr: { clientPort: 443 },
    // The dev server can serve source files; never let it serve local secrets,
    // and never let it serve anything outside the site dir. Gotchas this list
    // encodes: a custom `deny` REPLACES Vite's defaults (so .git must be
    // restated), patterns containing "/" match the ABSOLUTE path (so dir
    // patterns need a leading **/), and `allow` left to its default widens to
    // the nearest workspace root — a stray .git or workspaces package.json in
    // /home/team/shared would expose the whole shared dir.
    fs: {
      strict: true,
      allow: [import.meta.dirname],
      deny: [".env", ".env.*", "*.{crt,pem,key}", "**/.run/**", "**/.git/**"],
    },
  },
  // Server-only headless-browser deps: never pre-bundle them (yargs inside breaks esbuild's optimizer).
  // jsquash codecs load their .wasm via new URL(..., import.meta.url): don't pre-bundle them.
  // Document converter libs are lazy-loaded at runtime; pre-bundle them in dev so first use doesn't trigger a reload.
  optimizeDeps: {
    include: ["pdfjs-dist", "pdf-lib", "fflate", "docx", "marked", "mammoth/mammoth.browser.js", "qrcode-generator", "jsqr"],
    exclude: ["puppeteer-core", "@sparticuz/chromium-min", "@jsquash/webp", "@jsquash/avif"],
  },
  // The image converter worker lazy-loads WASM codecs, which needs an ES-module worker.
  worker: { format: "es" },
  ssr: {
    external: ["puppeteer-core", "@sparticuz/chromium-min"],
    optimizeDeps: { exclude: ["puppeteer-core", "@sparticuz/chromium-min"] },
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tanstackStart(),
    viteReact(),
  ],
});
