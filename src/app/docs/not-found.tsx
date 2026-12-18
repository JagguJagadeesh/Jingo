import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { DocsLayout } from "@/features/docs/components/docs-layout";

export default function DocsNotFound() {
  return (
    <DocsLayout currentSlug="" currentTitle="Page not found">
      <div className="hud-panel p-6 sm:p-8">
        <p className="hud-label">Error {/* 404 */}</p>
        <h2 className="mt-3 font-display text-xl font-bold tracking-wide text-ink-50">
          This documentation page does not exist.
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-300">
          The page may have moved or been renamed. Use the navigation to pick a topic, or start from
          the introduction.
        </p>
        <Link href="/docs/introduction" className="hud-btn-primary mt-5 px-4 py-2.5">
          <ArrowLeft className="h-3.5 w-3.5" />
          Go to Introduction
        </Link>
      </div>
    </DocsLayout>
  );
}
