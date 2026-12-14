import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { IMAGES_TO_PDF as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/images-to-pdf")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
