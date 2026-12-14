import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { SIGNATURE_RESIZE as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/signature-resize")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
