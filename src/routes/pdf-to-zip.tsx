import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PDF_TO_ZIP as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/pdf-to-zip")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
