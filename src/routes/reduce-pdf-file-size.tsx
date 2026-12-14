import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { REDUCE_PDF_FILE_SIZE as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/reduce-pdf-file-size")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
