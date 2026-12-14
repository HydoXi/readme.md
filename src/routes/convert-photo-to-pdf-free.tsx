import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { CONVERT_PHOTO_TO_PDF_FREE as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/convert-photo-to-pdf-free")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
