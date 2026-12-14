import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PHOTO_RESIZER_IN_KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/photo-resizer-in-kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
