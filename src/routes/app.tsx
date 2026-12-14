import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Editor } from "~/editor/Editor";
import { LANDING_HEAD_LINKS } from "~/landing/ui";

// Canvas fonts load on demand from Google Fonts (see editor/fonts.ts).
export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [{ title: "Dotboard — editor" }],
    links: [LANDING_HEAD_LINKS[0]],
  }),
  component: AppPage,
});

function AppPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <Editor /> : <div className="fixed inset-0 bg-[#f7f6f1]" />;
}
