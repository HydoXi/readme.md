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
const getToolCount_createServerFn_handler = createServerRpc({
  id: "eed323ebe9c0d8ad320dac10dbe9d88947b25b01385b921882ad7c63d0a96e77",
  name: "getToolCount",
  filename: "src/routes/index.tsx"
}, (opts) => getToolCount.__executeServer(opts));
const getToolCount = createServerFn({
  method: "GET"
}).handler(getToolCount_createServerFn_handler, async () => {
  const {
    TOOL_PAGES
  } = await import("./tool-pages-DgMsmkar.js").then((n) => n.a2);
  return {
    toolCount: TOOL_PAGES.length
  };
});
export {
  getToolCount_createServerFn_handler
};
