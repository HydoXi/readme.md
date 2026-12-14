import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { JPG_TO_PNG as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/jpg-to-png")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
