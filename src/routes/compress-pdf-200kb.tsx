import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { COMPRESS_PDF_200KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/compress-pdf-200kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
