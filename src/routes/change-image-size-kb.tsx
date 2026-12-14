import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { CHANGE_IMAGE_SIZE_KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/change-image-size-kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
