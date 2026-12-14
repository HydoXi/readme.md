import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { JOIN_PDF_FILES as cfg } from "~/landing/tool-pages";

export const Route = createFileRoute("/join-pdf-files")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
