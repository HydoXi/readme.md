import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { RESIZE_IMAGE_50KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/resize-image-to-50kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
