import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDocContent, docPages } from "@/lib/docs";
import { DocsLayout } from "@/components/docs-layout";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return docPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = docPages.find((p) => p.slug === slug);
  if (!page) return { title: "Not Found | Jingo Docs" };
  return {
    title: `${page.title} | Jingo Docs`,
    description: page.description,
  };
}

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  const page = docPages.find((p) => p.slug === slug);

  if (!page) {
    notFound();
  }

  try {
    const content = await getDocContent(slug);
    return (
      <DocsLayout currentPath={`/docs/${slug}`}>
        <article className="animate-fade-up">
          <header className="mb-10">
            <p className="hud-label mb-3">{docPages.find(p => p.slug === slug)?.title.split(" ").slice(0,2).join(" ") || "Reference"}</p>
            <h1 className="font-display text-4xl font-bold tracking-wide text-ink-50 mb-4">{page.title}</h1>
            <p className="text-[16px] leading-relaxed text-ink-300 max-w-2xl">{page.description}</p>
          </header>
          {content}
        </article>
      </DocsLayout>
    );
  } catch {
    notFound();
  }
}