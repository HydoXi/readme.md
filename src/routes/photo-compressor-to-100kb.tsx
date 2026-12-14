import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PHOTO_COMPRESSOR_100KB as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/photo-compressor-to-100kb")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
