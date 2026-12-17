import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compileMDX } from "next-mdx-remote/rsc";
import rehypePrettyCode from "rehype-pretty-code";

import { mdxComponents } from "@/features/docs/components/mdx-components";
import { docPages } from "@/features/docs/lib/doc-types";

export async function getDocContent(slug: string) {
  const page = docPages.find((candidate) => candidate.slug === slug);
  if (!page) return null;

  const filePath = `${join(process.cwd(), "docs", ...slug.split("/"))}.md`;
  const rawSource = readFileSync(filePath, "utf-8");
  // The docs layout already renders the page title in its header; strip the frontmatter
  // (metadata comes from doc-types) and the duplicated first H1 heading.
  const source = rawSource
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n+/, "")
    .replace(/^# .*(?:\r?\n)+/, "");

  const { content, frontmatter } = await compileMDX({
    source,
    components: mdxComponents,
    options: {
      parseFrontmatter: true,
      // Docs live in this repository, so JSX expressions and arrays in props are safe to allow.
      // Dangerous global access remains blocked by next-mdx-remote's default blockDangerousJS.
      blockJS: false,
      mdxOptions: {
        rehypePlugins: [[rehypePrettyCode, { theme: "github-dark", keepBackground: false }]],
      },
    },
  });

  return { content, frontmatter };
}

