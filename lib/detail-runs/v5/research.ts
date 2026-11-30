import casesData from "./data/cases.json";
import templates from "./data/templates.json";
import type { ProductBrief, ResearchCase, ResearchModule, ResearchSnapshot } from "./contracts";
import { resolveCategory, evidenceAwareSlots } from "./strategy";
import { TEMPLATE_VERSION } from "./prompts";
import { industryPolicy } from "./industry";
import { commerceReferenceLibrary } from "@/lib/ai/prompts/commerce-reference-patterns";
import { experienceSnapshot } from "./experience";

export const researchCases = casesData as ResearchCase[];
export const RESEARCH_VERSION = "jd-local-86-v5.1";
export function sourceKey(url: string) { return url.match(/(?:item\.jd\.com\/|sku=)(\d+)/)?.[1] || url.replace(/[?#].*$/, "").replace(/\/$/, ""); }
export const sourceCatalog = [
  ...researchCases.map(c=>({ id:c.id, group:"local-86", source:c.url, key:sourceKey(c.url), scope:c.observation })),
  ...commerceReferenceLibrary.cases.map(c=>({ id:c.id, group:"legacy-66", source:c.source, key:sourceKey(c.source), scope:c.scope })),
];
const roleFamilies = [ /规格|尺寸|容量|选择|版本|适配|色号/, /操作|动作|使用|步骤|调节|供电/, /细节|结构|材质|工艺|质地|微距/, /场景|空间|摆放|携带|收纳/, /香调|香型|感官/, /证据|测试|原理|性能|功能/, /清洁|护理|保养|维护/, /配件|包装|到手|礼赠|服务|收尾|收束/ ];
const roleScore = (role:string, module:string) => roleFamilies.reduce((score,re)=>score+(re.test(role)&&re.test(module)?8:0),0);
export function retrieveResearch(brief: ProductBrief, hero: number, detail: number, productIntroduction = false, plannedSlots?: Array<{index:number;role:string}>): ResearchSnapshot {
  const category = resolveCategory(brief.category);
  const terms = [...new Set([brief.subcategory, ...(`${brief.identity} ${brief.subcategory}`.match(/[\u4e00-\u9fff]{2,}|[a-zA-Z]{3,}/g) || []).flatMap(t=>t.length>3 ? Array.from({length:t.length-1},(_,i)=>t.slice(i,i+2)) : [t])].filter(Boolean))];
  const matching = researchCases.filter(c => c.reviewStatus === "reviewed" && resolveCategory(c.category) === category)
    .map(c => ({ c, score: terms.reduce((s, t) => s + (c.name.includes(t) ? 10 : 0), 0) })).sort((a,b) => b.score-a.score || a.c.id.localeCompare(b.c.id));
  const localSources = new Set(matching.map(({c})=>sourceKey(c.url)));
  const legacy = commerceReferenceLibrary.cases.filter(c=>!localSources.has(sourceKey(c.source)) && resolveCategory("category" in c ? String(c.category) : c.transfer)===category)
    .map(c=>({c,score:terms.reduce((n,t)=>n+(c.observed.includes(t)||c.transfer.includes(t)?1:0),0)})).filter(c=>c.score>0).sort((a,b)=>b.score-a.score).slice(0,1).map(({c})=>({id:c.id,source:c.source,scope:c.scope,transfer:c.transfer,gate:c.gate}));
  return { version: RESEARCH_VERSION, templateVersion: TEMPLATE_VERSION, experience:experienceSnapshot(category), templates: researchTemplates(category,brief.identity), industry: industryPolicy(category,detail), legacy,
    narrativeCase: matching[0] ? { id: matching[0].c.id, name: matching[0].c.name, reason: "同一行业优先，结合具体商品关键词选择叙事参考；仅迁移画面组织" } : null,
    pages: (plannedSlots || evidenceAwareSlots(brief, hero, detail, productIntroduction)).map(slot => {
      const modules = matching.flatMap(({c,score}) => c.modules.map(m=>({m,productScore:score,roleScore:roleScore(slot.role,m.role)}))).filter(m=>m.roleScore>0).sort((a,b)=>b.productScore-a.productScore || b.roleScore-a.roleScore || a.m.id.localeCompare(b.m.id)).slice(0,2).map(({m})=>m);
      return { index:slot.index, reason:modules.length ? `先匹配${category}及具体商品，再匹配「${slot.role}」职责；仅迁移这些源页的设计方法` : `没有与「${slot.role}」职责匹配的已观察模块，采用行业规范原创，不强套其他商品`, modules };
    }),
  };
}
export function researchTemplates(category: string, identity = "") {
  // Keep the full source templates in the library, but only inject relevant excerpts.
  const full = templates["高级全套详情页提示词.md"]?.text || "";
  const industry = templates["不同行业详情页提示词.md"]?.text || "";
  const labels: Record<string,string> = { electronics:"数码",personal_care:"个护家电",kitchen_appliances:"厨房家电",home_lifestyle:"家居生活",outdoor:"运动户外",beauty_fragrance:"美妆香氛",home_appliances:"家居电器" };
  const section = (source:string,heading:string) => source.split(/(?=^## |^### )/m).find(part=>part.split("\n")[0].replace(/^#+\s*/,"").trim()===heading) || "";
  const name = /电饭|饭煲|rice.cooker/i.test(identity) ? "电饭锅" : /香水|perfume/i.test(identity) ? "香水" : /吸尘|vacuum/i.test(identity) ? "吸尘器" : undefined;
  const example = name ? (templates as Record<string,{text:string}>)[`${name}示范提示词.md`]?.text : "";
  const shared = full.slice(full.indexOf("## 三、"),full.indexOf("## 七、"));
  return { shared, industry: section(full,labels[category]) + "\n" + section(industry,labels[category]), demonstration: example ? `以下仅作为设计方法示范。品牌、参数、成分、结构、配件均为演示，禁止作为当前商品事实。\n${example}` : "", override:"源模板仅保留设计方法。V5覆盖旧模板的画字与质检指令：全部新文字由本地排版，不调用任何生成后质检。" };
}

/** Planning sees an observed narrative, never page assignments from the old fallback route. */
export function retrievePlanningResearch(brief:ProductBrief,hero:number,detail:number):ResearchSnapshot {
  const research=retrieveResearch(brief,hero,detail,true,[]);
  const narrative=researchCases.find(c=>c.id===research.narrativeCase?.id);
  return {...research,narrativeModules:narrative?.modules.map(module=>({...module,sourcePages:[...module.sourcePages]})) || []};
}

/** Keep the full source snapshot; send design evidence without obsolete execution instructions. */
export function narrativeResearchInput(research:ResearchSnapshot) {
  const module=(m:ResearchModule)=>({id:m.id,caseId:m.caseId,sourcePages:m.sourcePages,role:m.role,buyerQuestion:m.buyerQuestion,conclusion:m.conclusion,mainVisual:m.mainVisual,supportingModules:m.supportingModules,composition:m.composition,camera:m.camera,productScale:m.productScale,typography:m.typography,lighting:m.lighting,eligibility:m.eligibility,forbiddenTransfers:m.forbiddenTransfers});
  return {version:research.version,templateVersion:research.templateVersion,narrativeCase:research.narrativeCase,narrativeModules:research.narrativeModules?.map(module),
    experience:research.experience && {version:research.experience.version,scope:research.experience.scope,style:research.experience.style},industry:research.industry,
    templates:research.templates && {industry:research.templates.industry,demonstration:research.templates.demonstration},legacy:research.legacy,
    pages:research.pages.map(p=>({...p,modules:p.modules.map(module)}))};
}
