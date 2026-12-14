import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { JPEG_OPTIMIZER as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/jpeg-optimizer")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
