import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Documentation | Jingo",
  description:
    "Jingo — personal English speaking coach for Telugu speakers. AI conversation practice with progress tracking.",
};

export default function DocsHomePage() {
  redirect("/docs/introduction");
}
