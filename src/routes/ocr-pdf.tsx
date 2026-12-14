import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { OCR_PDF as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/ocr-pdf")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
