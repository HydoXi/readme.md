import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PHOTO_RESIZE_FOR_SSC as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/photo-resize-for-ssc")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
