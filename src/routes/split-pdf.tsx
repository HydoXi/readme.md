import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { SPLIT_PDF as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/split-pdf")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
