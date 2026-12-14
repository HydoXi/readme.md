import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { REMOVE_IMAGE_METADATA as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/remove-image-metadata")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
