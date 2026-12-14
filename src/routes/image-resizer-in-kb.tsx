import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { IMAGE_RESIZER_IN_KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/image-resizer-in-kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
