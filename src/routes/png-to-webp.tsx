import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PNG_TO_WEBP as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/png-to-webp")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
