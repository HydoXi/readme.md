import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { COMBINE_PDF_FILES_FREE as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/combine-pdf-files-free")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
