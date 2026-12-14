import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { ROTATE_PDF as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/rotate-pdf")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
