import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PHOTO_RESIZE_20KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/20kb-photo-resize")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
