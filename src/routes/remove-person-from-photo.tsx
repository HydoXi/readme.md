import { createFileRoute } from "@tanstack/react-router";
import { ToolPage, toolPageHead } from "~/landing/ToolPage";
import { REMOVE_PERSON_FROM_PHOTO as cfg } from "~/landing/tool-pages-3";

export const Route = createFileRoute("/remove-person-from-photo")({
  head: () => toolPageHead(cfg),
  component: () => <ToolPage cfg={cfg} />,
});
