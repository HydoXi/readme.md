import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PDF_SIZE_ANALYZER as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/pdf-size-analyzer")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
