import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PDF_FILE_RESIZER as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/pdf-file-resizer")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
