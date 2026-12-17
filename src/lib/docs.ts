import { DocPage, docPages, getDocPagesBySection } from "./doc-types";

export { docPages, getDocPagesBySection };
export type { DocPage };

export function getDocPage(slug: string): DocPage | undefined {
  return docPages.find((p) => p.slug === slug);
}

export function getAllDocSlugs(): string[] {
  return docPages.map((p) => p.slug);
}