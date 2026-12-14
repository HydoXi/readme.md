import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { RESIZE_IMAGE_IN_CM as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/resize-image-in-cm")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
