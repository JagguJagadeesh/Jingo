import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { compileMDX } from "next-mdx-remote/rsc";
import rehypePrettyCode from "rehype-pretty-code";

import { mdxComponents } from "@/features/docs/components/mdx-components";
import { docPages } from "@/features/docs/lib/doc-types";

async function compileDoc(source: string) {
  const { content, frontmatter } = await compileMDX({
    source,
    components: mdxComponents,
    options: {
      parseFrontmatter: true,
      // Docs live in this repository, so JSX expressions and arrays in props are safe to allow.
      // Dangerous global access remains blocked by next-mdx-remote's default blockDangerousJS.
      blockJS: false,
      mdxOptions: {
        // Light theme: code frames sit on the light .hud-panel background.
        rehypePlugins: [[rehypePrettyCode, { theme: "github-light", keepBackground: false }]],
      },
    },
  });
  return { content, frontmatter };
}

type CompiledDoc = Awaited<ReturnType<typeof compileDoc>>;

// Shiki compilation is expensive; cache per slug and recompile only when the
// markdown file changes on disk (mtime), so dev edits still show up.
const compileCache = new Map<string, { mtimeMs: number; doc: CompiledDoc }>();

export async function getDocContent(slug: string) {
  const page = docPages.find((candidate) => candidate.slug === slug);
  if (!page) return null;

  const filePath = `${join(process.cwd(), "docs", ...slug.split("/"))}.md`;
  const { mtimeMs } = statSync(filePath);

  const cached = compileCache.get(slug);
  if (cached && cached.mtimeMs === mtimeMs) return cached.doc;

  // The docs layout already renders the page title in its header; strip the frontmatter
  // (metadata comes from doc-types) and the duplicated first H1 heading.
  const rawSource = readFileSync(filePath, "utf-8");
  const source = rawSource
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n+/, "")
    .replace(/^# .*(?:\r?\n)+/, "");

  const doc = await compileDoc(source);
  compileCache.set(slug, { mtimeMs, doc });
  return doc;
}
