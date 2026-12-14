import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PIC_RESIZE_IN_KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/pic-resize-in-kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
