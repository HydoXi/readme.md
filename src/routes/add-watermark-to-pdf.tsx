import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { ADD_WATERMARK_TO_PDF as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/add-watermark-to-pdf")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
