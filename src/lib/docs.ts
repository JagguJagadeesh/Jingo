import { compileMDX } from "next-mdx-remote/rsc";
import { readFileSync } from "fs";
import { join } from "path";
import { mdxComponents } from "@/components/mdx-components";

export async function getDocContent(slug: string) {
  const filePath = join(process.cwd(), "docs", `${slug}.md`);
  const source = readFileSync(filePath, "utf-8");
  const { content } = await compileMDX({ source, components: mdxComponents, options: { parseFrontmatter: true } });
  return content;
}

export const docPages = [
  { slug: "quickstart", title: "Quick Start", description: "Get Jingo running in 5 minutes" },
  { slug: "configuration", title: "Configuration", description: "Environment variables, database, and AI settings" },
  { slug: "architecture", title: "Architecture", description: "Request flows, AI layer, database, progress calculations" },
  { slug: "api", title: "API Reference", description: "Complete endpoint documentation with request/response shapes" },
  { slug: "design", title: "Design System", description: "JARVIS-style HUD tokens, components, and UI patterns" },
  { slug: "development", title: "Development Guide", description: "Setup, testing, recipes, and workflows" },
  { slug: "testing", title: "Testing & Mock AI", description: "End-to-end verification checklist with mock provider" },
  { slug: "recipes", title: "Common Recipes", description: "How to add providers, modes, routes, and more" },
  { slug: "troubleshooting", title: "Troubleshooting", description: "Common issues and solutions" },
  { slug: "privacy", title: "Privacy & Security", description: "Data handling, key safety, and threat model" },
] as const;