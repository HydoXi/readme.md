import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PHOTO_SIZE_100KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/photo-size-100-kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
