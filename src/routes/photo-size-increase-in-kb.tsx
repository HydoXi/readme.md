import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PHOTO_SIZE_INCREASE_IN_KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/photo-size-increase-in-kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
