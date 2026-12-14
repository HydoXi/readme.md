import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { INCREASE_IMAGE_SIZE as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/increase-image-size")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
