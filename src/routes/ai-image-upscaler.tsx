import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { AI_IMAGE_UPSCALER as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/ai-image-upscaler")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
