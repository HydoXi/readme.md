import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { YOUTUBE_THUMBNAIL_DOWNLOADER as cfg } from "~/landing/tool-pages-3";

export const Route = createFileRoute("/youtube-thumbnail-downloader")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
