import type { PageDirection } from "./contracts";

// Research pictures remain available to planning; their different products must
// not become image-generation identity references in newly compiled directions.
export function generationStyleIds(direction: PageDirection, externalIds: string[], approvedSampleId?: string) {
  const ids = direction.referencePolicy === "product-and-approved-sample" ? [] : externalIds;
  return [...ids, ...(approvedSampleId ? [approvedSampleId] : [])];
}
