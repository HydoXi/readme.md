import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { TEXT_TO_PDF as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/text-to-pdf")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
