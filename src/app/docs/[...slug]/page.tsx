import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocsLayout } from "@/components/docs-layout";
import { docPages, getDocPage } from "@/lib/docs";
import { getDocContent } from "@/lib/docs-server";

interface Props {
  params: Promise<{ slug: string[] }>;
}

export function generateStaticParams() {
  return docPages.map((page) => ({ slug: page.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getDocPage(slug.join("/"));
  if (!page) return { title: "Not Found | Jingo Docs" };
  return {
    title: `${page.title} | Jingo Docs`,
    description: page.description,
  };
}

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  const docSlug = slug.join("/");
  const page = getDocPage(docSlug);

  if (!page) {
    notFound();
  }

  const doc = await getDocContent(docSlug);
  if (!doc) {
    notFound();
  }

  return (
    <DocsLayout currentSlug={docSlug} currentTitle={page.title}>
      {doc.content}
    </DocsLayout>
  );
}
