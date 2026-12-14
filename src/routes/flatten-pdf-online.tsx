import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { FLATTEN_PDF_ONLINE as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/flatten-pdf-online")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
