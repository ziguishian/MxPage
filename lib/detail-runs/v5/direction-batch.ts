import type { CreativeStrategy, PageDirection, ProductBrief } from "./contracts";
import { directionIssues } from "./prompts";
import { pageContentIssues, type PageContentRequirement } from "./page-content";

// Some gateways number each batch from zero or one, even when given absolute page indexes.
// A partial or ambiguous batch only gets credit for explicit absolute matches.
export function alignBatch<T extends {index:number}>(pages:T[], indexes:number[]) {
  const ids = new Set(pages.map(p => p.index));
  const complete = (sequence:number[]) => ids.size === sequence.length && sequence.every(i => ids.has(i));
  const sequences = [indexes, indexes.map(i => i + 1), indexes.map((_, i) => i), indexes.map((_, i) => i + 1)];
  const sequence = sequences.find(complete) ?? indexes;
  const mapped = new Map<number,T>();
  for (const page of pages) {
    const slot = sequence.indexOf(page.index);
    if (slot >= 0 && !mapped.has(indexes[slot])) mapped.set(indexes[slot], {...page, index:indexes[slot]});
  }
  return mapped;
}

// Keep the provider's strict output schema, but accept usable individual rows from proxies.
export function readDirectionBatch(raw:unknown, indexes:number[], accepts:(row:unknown)=>boolean) {
  if (!raw || typeof raw !== "object" || !("pages" in raw) || !Array.isArray(raw.pages)) return raw;
  const rows:unknown[] = raw.pages;
  const ordered = rows.length === indexes.length && rows.every(row =>
    row && typeof row === "object" && (!("index" in row) || row.index == null));
  return {pages:rows.flatMap((row, i) => {
    if (!row || typeof row !== "object") return [];
    const id = "index" in row ? row.index : undefined;
    const index = ordered ? indexes[i] : typeof id === "string" && /^\d+$/.test(id.trim()) ? Number(id) : id;
    const candidate = {...row, index};
    return accepts(candidate) ? [candidate] : [];
  })};
}

export function completeImageDirection(brief:ProductBrief, strategy:CreativeStrategy, index:number, requirement?:PageContentRequirement, draft?:PageDirection):PageDirection {
  if (draft && !pageContentIssues(draft, brief, requirement).length && !directionIssues(draft, brief).length) return draft;
  const page = strategy.pages[index], style = strategy.visualSystem;
  const facts = brief.facts.filter(f => page.factIds.includes(f.id) && f.value.trim());
  const direction:PageDirection = {
    index, subject:brief.identity, camera:page.visualType==="macro"?"以原图局部为主要取景":"依本页主画面取景",
    productScale:page.visualType==="scene"?"保留环境与商品的空间关系":"让本页展示对象在手机宽度仍清楚可辨",
    composition:page.mainVisual, scene:page.editorial?.newInformation || page.role, lighting:style.lighting, materials:style.materials,
    readingOrder:requirement?.readingPath || page.buyerQuestion, supportingModules:page.supportingModules,
    avoid:[], ...draft, textBlocks:[], copyBlocks:[], contentUnits:[],
    referencePolicy:"product-and-approved-sample", planningSource:"strategy",
  };
  const blocks = direction.copyBlocks!;
  // Preserve usable wording, including numeric qualifiers. Never invent copy to meet a quota.
  for (const block of draft?.copyBlocks ?? []) {
    if (block.text.trim() && !directionIssues({...direction, copyBlocks:[...blocks,block]}, brief).length) blocks.push(block);
  }
  const add = (role:"headline"|"body", text:string, factIds:string[]) => {
    if (!text.trim() || blocks.some(b => b.text === text) || blocks.length >= 20) return;
    let id = `plan-${index}-${blocks.length}`;
    while (blocks.some(b => b.id === id)) id += "-";
    const block = {id, role, text, factIds, step:null};
    if (!directionIssues({...direction, copyBlocks:[...blocks,block]}, brief).length) blocks.push(block);
  };
  if (!blocks.some(b => b.role === "headline")) {
    add("headline", page.conclusion, facts.map(f => f.id));
    if (!blocks.length) add("headline", brief.identity, brief.facts.map(f => f.id));
  }
  for (const fact of facts) add("body", fact.value, [fact.id]);
  if (!blocks.length) {
    const fact = brief.facts.find(f => f.value.trim());
    if (fact) add("headline", fact.value, [fact.id]);
    else add("headline", "商品展示", []);
  }
  direction.contentUnits = [{
    id:`plan-${index}`, buyerQuestion:page.buyerQuestion.trim() || brief.identity, answer:blocks.map(b => b.text).join(" "),
    visual:page.mainVisual.trim() || brief.identity, factIds:[...new Set(blocks.flatMap(b => b.factIds))], textBlockIds:blocks.map(b => b.id),
  }];
  return direction;
}
