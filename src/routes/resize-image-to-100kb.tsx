import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { RESIZE_IMAGE_100KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/resize-image-to-100kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
