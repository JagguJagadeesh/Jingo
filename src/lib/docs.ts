import { type DocPage, docPages, getDocPagesBySection } from "./doc-types";

export type { DocPage };
export { docPages, getDocPagesBySection };

export function getDocPage(slug: string): DocPage | undefined {
  return docPages.find((p) => p.slug === slug);
}

export function getAllDocSlugs(): string[] {
  return docPages.map((p) => p.slug);
}
