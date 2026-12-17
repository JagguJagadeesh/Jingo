import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { ArcReactor } from "@/components/hud";

export default function NotFound() {
  return (
    <section className="hud-panel mx-auto max-w-md p-8 text-center">
      <div className="mx-auto flex justify-center opacity-80">
        <ArcReactor size={72} />
      </div>
      <p className="hud-label mt-4">Signal lost {/* 404 */}</p>
      <h1 className="mt-2 font-display text-xl font-bold tracking-wide text-ink-50">
        This page could not be found
      </h1>
      <p className="mt-2 text-sm text-ink-300">
        The page may have moved. Head back to your conversation practice or progress dashboard.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <Link href="/" className="hud-btn-primary px-4 py-2.5">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Talk
        </Link>
        <Link href="/progress" className="hud-btn-ghost px-4 py-2.5">
          View progress
        </Link>
      </div>
    </section>
  );
}
