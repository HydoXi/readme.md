import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { COMPRESS_JPEG_50KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/compress-jpeg-to-50kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
