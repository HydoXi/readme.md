import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { IMAGE_TO_WORD as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/image-to-word-converter")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
