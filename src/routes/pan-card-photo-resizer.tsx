import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { PAN_CARD_PHOTO_RESIZER as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/pan-card-photo-resizer")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
