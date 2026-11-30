import type { CreativeStrategy, PageDirection, ProductBrief } from "./contracts";

// A pre-generation content contract, not a model quality-review stage.
export const PAGE_CONTENT_VERSION = "page-content-v5.2";
export class PageContentError extends Error {
  readonly code = "PAGE_CONTENT_INCOMPLETE";
  constructor(issues: string[]) { super(issues.join("；")); this.name = "PageContentError"; }
}
export function syncEditedContentText(direction: PageDirection) {
  if (direction.contentUnits) direction.contentUnits = direction.contentUnits.map(unit=>({ ...unit, answer:contentUnitText(direction, unit) }));
  return direction;
}
export function pageCopy(direction:PageDirection){return direction.copyBlocks ?? direction.textBlocks;}
export function contentUnitText(direction: PageDirection, unit: { textBlockIds: string[] }) {
  const copy = pageCopy(direction);
  return unit.textBlockIds.map(id => copy.find(block => block.id === id)?.text || "").join(" ");
}
export type PageContentRequirement = {
  editorial?: import("./editorial").PageEditorial;
  format: "hero" | "scene" | "explanation" | "sequence" | "selection";
  minimumUnits: number;
  minimumSupportingVisuals: number;
  readingPath: string;
  requiredParts: string[];
};

export function pageContentRequirements(strategy: CreativeStrategy): Record<string, PageContentRequirement> {
  return Object.fromEntries(strategy.pages.map(page => {
    const firstHero = page.kind === "HERO" && !strategy.pages.some(p => p.kind === "HERO" && p.index < page.index);
    const format = firstHero ? "hero" : page.visualType === "steps" ? "sequence" : page.visualType === "specifications" ? "selection" : page.visualType === "scene" ? "scene" : "explanation";
    const parts = format === "hero" ? ["购买主张与识别清晰的整机主视觉"]
      : format === "scene" ? ["具体生活情境与人物或物件关系", "不同情境中的关注点及对应局部画面"]
      : format === "sequence" ? ["每个已确认步骤的动作、对象和条件", "动作顺序及对应手部/部件画面", "完成状态和必要注意事项，不虚构额外步骤"]
      : format === "selection" ? ["已知选择依据与对应展示", "参数或版本的适用条件", "到手内容、使用边界或集中选购核对"]
      : ["主结论的具体解释", "主结论对应的局部、过程或关系画面", "第二个不同的依据、应用关系或选择含义"];
    return [page.index, {
      format, minimumUnits: format === "hero" ? 1 : format === "scene" || format === "sequence" ? 2 : 3,
      minimumSupportingVisuals: format === "hero" ? 0 : format === "scene" || format === "sequence" ? 2 : 3,
      readingPath: format === "sequence" ? "总目标 → 连续动作 → 条件/完成状态" : "主结论 → 解释/证据 → 局部或情境 → 选择意义",
      requiredParts: parts,
    } satisfies PageContentRequirement];
  }));
}

export const pageContentRules = `页面内容合同必须进入 contentUnits：每个单元写 buyerQuestion、answer、visual、factIds 和 textBlockIds。
contentUnits 是消费者能从画面和文字学到的不同内容，不是画框清单。只有已绑定实际 textBlocks 的解释、步骤、条件或局部说明才算一个单元；标题、装饰线、色块、留白不计作辅助内容。
信息页必须呈现 pageRequirements 所需的不同信息，通常为“主结论+解释句+三个有文字说明的局部/过程/关系模块”；场景页可简洁，但仍要有不同场景及具体使用语境。头图首屏允许大主视觉，不强行堆信息。
信息丰富来自内容关系：原理页用输入/路径/结果，部件页用整机定位/部位/用途条件，操作页用所有已确认动作及注意事项，选择页用参数和对应条件。不可用同一外观的三个同义描述凑数。
每个单元至少绑定一条实际显示的文字，answer 必须是这些文字中实际呈现的内容，不把解释藏在内部计划。explanation/selection信息页至少有一个body解释块，不能全是名词标签。文字由本地排版，因此不用为规避图像模型错字删掉解释、参数、步骤或必要限定。辅助画面允许至多六个，四步操作必须保留四个动作画面，不压成三个。
缺少参数时保留“情境+关系+解释”的内容组织，不把整页换成黑白分区、描边、轮廓或留白。可以展示餐食搭配、台面准备、外部部件的可见位置与识别、通用选购方法；不能把通用餐食当成本产品已确认的菜单，也不能借用示范的数字和内部结构。
每个辅助模块写清具体对象/动作、位置、面积、对应信息单元；不要把“干净文字区”“细弧线”“前后景层次”算作辅助画面。图片生成器预留自然干净背景，不自行绘制空白标题胶囊、标签占位框或假按钮。`;

export function pageContentIssues(direction: PageDirection, brief: ProductBrief, requirement?: PageContentRequirement) {
  if (!requirement) return []; // Saved V5.1 and V4 prompts retain their original contract.
  // A locally reconstructed page can only support as many modules as its frozen facts allow.
  if (direction.planningSource === "strategy") requirement = {...requirement, format:"hero", minimumUnits:1, minimumSupportingVisuals:0};
  const issues: string[] = [];
  const copy=pageCopy(direction);
  // A summary bound only to the headline is allowed as metadata, but never earns
  // an information-unit credit on a detail/secondary hero page.
  const units = direction.contentUnits || [];
  const explanatoryUnits = units.filter(unit => requirement.format === "hero" || !unit.textBlockIds.length || !unit.textBlockIds.every(id => copy.find(b => b.id === id)?.role === "headline"));
  if (["explanation","selection"].includes(requirement.format) && !copy.some(b=>b.role==="body" && b.text.trim())) issues.push(`页面 ${direction.index + 1} 缺少解释文字，不能全是短标题或名词标签`);
  if (explanatoryUnits.length < requirement.minimumUnits) issues.push(`页面 ${direction.index + 1} 内容不足：需要至少 ${requirement.minimumUnits} 个不同信息单元，不能只有产品图和短标题`);
  const supporting = direction.supportingModules.filter(s => !/^(?:装饰|留白|文字区|标题区|色块|细弧线|轮廓线)/.test(s.trim()));
  if (supporting.length < requirement.minimumSupportingVisuals) issues.push(`页面 ${direction.index + 1} 缺少具体辅助画面，需要 ${requirement.minimumSupportingVisuals} 个不同内容模块`);
  const facts = new Set(brief.facts.map(f => f.id));
  const ids = new Set<string>(), questions = new Set<string>(), answers = new Set<string>(), usedText = new Set<string>();
  // Bind content across labels and sentences without treating punctuation as missing copy.
  const normalize = (s: string) => s.replace(/[\p{P}\p{Z}\s]/gu, "");
  for (const unit of units) {
    // Image-model copy is canonical; the planning summary may naturally paraphrase it.
    // Keep the saved textBlocks contract for historical local-composition tasks.
    const answer = direction.copyBlocks ? contentUnitText(direction, unit) : unit.answer;
    if (ids.has(unit.id) || questions.has(normalize(unit.buyerQuestion)) || answers.has(normalize(answer))) issues.push(`${unit.id} 信息单元职责或结论重复`);
    ids.add(unit.id); questions.add(normalize(unit.buyerQuestion)); answers.add(normalize(answer));
    if (!unit.visual.trim() || !answer.trim() || !unit.buyerQuestion.trim()) issues.push(`${unit.id} 缺少问题、解释或对应画面`);
    if (unit.factIds.some(id => !facts.has(id))) issues.push(`${unit.id} 引用未知事实`);
    const blocks = unit.textBlockIds.map(id => copy.find(b => b.id === id));
    if (!blocks.length || blocks.some(b => !b || !b.text.trim())) issues.push(`${unit.id} 信息没有落到实际排版文字`);
    else if (!direction.copyBlocks && !normalize(blocks.map(b=>b!.text).join("")).includes(normalize(unit.answer))) issues.push(`${unit.id} 解释只存在于计划中，未进入消费者能看到的文字`);
    for (const id of unit.textBlockIds) {
      // New editorial pages may share a paragraph while binding different labels
      // or explanations. Identical canonical answers are rejected above. Preserve
      // the original strict binding contract for frozen historical layouts.
      if (usedText.has(id) && !(requirement.editorial && direction.copyBlocks)) issues.push(`${unit.id} 重用同一条文字凑信息单元`);
      usedText.add(id);
    }
  }
  return [...new Set(issues)];
}
