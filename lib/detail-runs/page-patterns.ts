import { z } from "zod";

import { DETAIL_MAX, HERO_MAX, hasOutputImages } from "@/lib/utils/image-counts";

export const PAGE_PATTERN_VERSION = "detail-page-patterns-v1" as const;
export const CATEGORY_PROFILE_VERSION = "category-page-profiles-v1" as const;

export const pageBandSchema = z.enum(["none", "compact", "standard", "expanded", "full"]);
export type PageBand = z.infer<typeof pageBandSchema>;

export const pageSlotSchema = z.object({
  sectionIndex: z.number().int().min(0).max(HERO_MAX + DETAIL_MAX - 1),
  kind: z.enum(["HERO", "DETAIL"]),
  role: z.string().min(1).max(80),
  module: z.string().min(1).max(80),
  buyerQuestion: z.string().min(1).max(300),
  requiredEvidence: z.array(z.string().min(1).max(240)).max(6),
  layoutHint: z.string().min(1).max(120),
});
export type PageSlot = z.infer<typeof pageSlotSchema>;

export const pageSetStrategySchema = z.object({
  version: z.literal(PAGE_PATTERN_VERSION),
  category: z.string().min(1).max(80),
  categoryProfileVersion: z.literal(CATEGORY_PROFILE_VERSION),
  heroCount: z.number().int().min(0).max(HERO_MAX),
  detailCount: z.number().int().min(0).max(DETAIL_MAX),
  heroBand: pageBandSchema,
  detailBand: pageBandSchema,
  sections: z.array(pageSlotSchema).max(HERO_MAX + DETAIL_MAX),
});
export type PageSetStrategy = z.infer<typeof pageSetStrategySchema>;

type RoleDefinition = Omit<PageSlot, "sectionIndex" | "kind">;

const heroRoles: RoleDefinition[] = [
  { role: "hero", module: "positioning", buyerQuestion: "这是什么，第一眼为什么值得停留？", requiredEvidence: ["产品完整外观", "核心定位"], layoutHint: "完整产品主视觉，缩略图可识别" },
  { role: "benefit", module: "benefit", buyerQuestion: "最重要的用户收益是什么？", requiredEvidence: ["核心卖点", "可见结果或使用关系"], layoutHint: "卖点主张配一个清晰证明" },
  { role: "lifestyle", module: "scenario", buyerQuestion: "它会怎样进入我的生活？", requiredEvidence: ["真实使用场景", "人物或空间关系"], layoutHint: "生活方式场景，产品仍是主体" },
  { role: "closeup", module: "detail", buyerQuestion: "近看有什么值得选择的细节？", requiredEvidence: ["可定位的产品局部", "真实材质或结构"], layoutHint: "局部近景或微距，保留身份锚点" },
  { role: "specification", module: "specifications", buyerQuestion: "尺寸、容量或关键参数怎样选择？", requiredEvidence: ["真实参数", "尺寸线或规格关系"], layoutHint: "产品与参数同屏，移动端可读" },
  { role: "comparison", module: "evidence", buyerQuestion: "与常见方案的差别在哪里？", requiredEvidence: ["真实对比依据", "明确比较维度"], layoutHint: "左右或上下对照，结论直接" },
  { role: "proof", module: "trust", buyerQuestion: "什么信息能让我更放心？", requiredEvidence: ["授权、检测或服务资料"], layoutHint: "克制的信任信息，不画假证书" },
  { role: "variants", module: "selection", buyerQuestion: "不同版本或配件怎么选？", requiredEvidence: ["真实颜色、型号或配件"], layoutHint: "整齐阵列或选择对照" },
  { role: "package", module: "contents", buyerQuestion: "收到的内容和包装是什么？", requiredEvidence: ["真实包装清单"], layoutHint: "产品、包装和配件的关系展示" },
  { role: "conversion", module: "closing", buyerQuestion: "为什么现在可以做决定？", requiredEvidence: ["前面已经证明的购买理由", "真实服务或促销"], layoutHint: "收束已证明的信息，不新增事实" },
];

const detailRoles: RoleDefinition[] = [
  { role: "positioning", module: "need", buyerQuestion: "它适合谁，解决什么具体需求？", requiredEvidence: ["商品身份", "已确认用途或人群"], layoutHint: "产品与生活关系的开场画面" },
  { role: "mechanism", module: "selling_points", buyerQuestion: "为什么能产生这个结果？", requiredEvidence: ["已知工作原理或结构"], layoutHint: "工作路径、热流、声学或流程图" },
  { role: "exploded_view", module: "details", buyerQuestion: "内部结构如何协同工作？", requiredEvidence: ["可确认的结构", "可见部件"], layoutHint: "适度拆解，禁止发明不可见部件" },
  { role: "feature_1", module: "selling_points", buyerQuestion: "第一个核心功能如何被证明？", requiredEvidence: ["功能事实", "对应局部或结果"], layoutHint: "一个功能配一个可见证据" },
  { role: "feature_2", module: "selling_points", buyerQuestion: "第二个核心功能如何被证明？", requiredEvidence: ["功能事实", "对应局部或结果"], layoutHint: "改变景别或信息密度" },
  { role: "feature_3", module: "selling_points", buyerQuestion: "还有哪个独立功能影响选择？", requiredEvidence: ["独立功能事实", "对应场景或结构"], layoutHint: "只在资料支持时使用" },
  { role: "material", module: "details", buyerQuestion: "材质和工艺怎样被看见？", requiredEvidence: ["真实材质部位", "可辨识纹理或工艺"], layoutHint: "局部摄影，不把纹理当成化学成分" },
  { role: "evidence", module: "selling_points", buyerQuestion: "哪个数字或测试能支持前面的主张？", requiredEvidence: ["真实参数或测试资料", "计量条件"], layoutHint: "数字与实物、测量线或测试画面绑定" },
  { role: "comparison", module: "selling_points", buyerQuestion: "与普通方案相比差在哪里？", requiredEvidence: ["同一比较维度的真实依据"], layoutHint: "直接对比，避免虚构实验" },
  { role: "scenario_1", module: "scenarios", buyerQuestion: "在核心场景中怎样使用？", requiredEvidence: ["真实场景", "产品承担的动作"], layoutHint: "人物或空间场景" },
  { role: "scenario_2", module: "scenarios", buyerQuestion: "另一个高频场景是否适合？", requiredEvidence: ["第二个真实场景", "不同使用关系"], layoutHint: "改变环境或人群，不只换背景" },
  { role: "usage_result", module: "scenarios", buyerQuestion: "使用后能看到什么结果？", requiredEvidence: ["真实结果或流程变化"], layoutHint: "前后或过程对照，避免夸大功效" },
  { role: "selection", module: "specifications", buyerQuestion: "不同型号、颜色或容量怎么选？", requiredEvidence: ["真实版本差异"], layoutHint: "选择表或产品阵列" },
  { role: "accessories", module: "contents", buyerQuestion: "买到什么，配件分别怎么用？", requiredEvidence: ["真实配件清单"], layoutHint: "配件与使用场景一一对应" },
  { role: "operation", module: "usage", buyerQuestion: "第一次使用需要几步？", requiredEvidence: ["已知操作步骤", "可见结构"], layoutHint: "编号步骤，动作贴近实物" },
  { role: "care", module: "usage", buyerQuestion: "怎样清洁、维护和收纳？", requiredEvidence: ["说明书或可见可拆部件"], layoutHint: "拆下、清洁、晾干或收纳流程" },
  { role: "dimensions", module: "specifications", buyerQuestion: "尺寸和重量是否适合现有空间？", requiredEvidence: ["真实尺寸或重量", "空间关系"], layoutHint: "尺寸线与空间尺度同时出现" },
  { role: "compatibility", module: "specifications", buyerQuestion: "能否适配我的设备或使用条件？", requiredEvidence: ["兼容范围或适用条件"], layoutHint: "设备、接口或适用环境对照" },
  { role: "trust_service", module: "trust", buyerQuestion: "品牌、授权、质保和售后是什么？", requiredEvidence: ["真实品牌资料或服务信息"], layoutHint: "信息清晰，避免虚构承诺" },
  { role: "closing", module: "closing", buyerQuestion: "看完后最应该记住哪三个理由？", requiredEvidence: ["已经证明的理由"], layoutHint: "收尾转化，不新增卖点" },
];

// Shared module vocabulary; V5 plans its own narrative instead of using the V4 schedule.
export const pageModuleLibrary = { hero: heroRoles, detail: detailRoles };

const industryProfiles: Record<string, { label: string; story: string; visual: string; evidence: string[]; caution: string }> = {
  books: { label: "图书 / 文创", story: "主题定位、陈列场景、封面与装帧细节、阅读关系和选购信息依次展开", visual: "编辑式大字、纸张或矿物材质、方向性光影和书册比例变化", evidence: ["书名", "封面", "装帧", "尺寸", "页数", "套装内容"], caution: "不凭封面推测内页内容、页数、纸材、套装数量或阅读效果" },
  food: { label: "食品 / 饮料", story: "食欲主视觉、风味口感、原料或工艺证据、食用场景、规格与储存形成链路", visual: "从食物本身提取主色，使用食物微距、切面和真实食用场景", evidence: ["口味", "配料", "净含量", "规格", "保质期", "储存方式"], caution: "产地、含量、配方、营养、保质期和功效只能使用已提供资料" },
  apparel: { label: "服饰 / 鞋包", story: "穿着气质、上身效果、版型、面料做工、搭配、尺码与护理逐层说明", visual: "时装编辑式留白、人物动态、全身与局部比例变化、统一服装色系", evidence: ["颜色", "版型", "面料部位", "尺码", "重量", "护理"], caution: "不推测面料成分、尺码、模特信息、承重或未展示的配件" },
  electronics: { label: "数码", story: "定位、性能、结构、兼容和包装形成冷静的技术叙事", visual: "黑白银或深蓝，冷色轮廓光，人物佩戴和局部结构交替", evidence: ["续航", "功率", "延迟", "接口", "兼容性", "结构"], caution: "功率、协议、内部结构、认证必须有来源" },
  personal_care: { label: "个护家电", story: "需求、使用效果、温度或气流、配件、清洁和安全依次展开", visual: "黑白银、柔和肤色、人物局部和热成像或气流图", evidence: ["温度", "风速", "档位", "接触方式", "配件", "清洁"], caution: "不虚构医疗效果、临床数据或夸张前后对比" },
  kitchen_appliances: { label: "厨房家电", story: "食物结果、容量、加热原理、内胆、菜单、操作和清洁形成完整链路", visual: "米色、奶油色、木色和食物暖光，食物微距与功能图交替", evidence: ["容量", "温度", "时间", "层数", "菜单", "内胆"], caution: "不推测容量、温度、功率、健康功效或内胆认证" },
  home_lifestyle: { label: "家居生活", story: "空间氛围、材质触感、结构、使用关系、尺寸和保养形成生活叙事", visual: "奶油白、米色、木色和低饱和自然光，真实空间和材质微距", evidence: ["尺寸", "材质部位", "收纳", "清洁", "安装"], caution: "不推测材质成分、尺寸、承重和安装条件" },
  outdoor: { label: "运动户外", story: "环境、行动、天气适应、结构展开、收纳和规格形成可靠性证据", visual: "天空蓝、草地绿、沙色和高饱和强调色，环境人物和结构图交替", evidence: ["防水", "防晒", "保温", "承重", "重量", "展开收纳"], caution: "不虚构防护等级、测试数据、适用人数和天气承诺" },
  beauty_fragrance: { label: "美妆香氛", story: "产品微距、质地或香调、使用场景、礼盒、容量和保存信息分段", visual: "黑红金、奶油白或裸粉，微距、留白和礼赠场景结合", evidence: ["色号", "香调", "质地", "容量", "授权", "保存"], caution: "不虚构成分、医学功效、持久度、认证和绝对化承诺" },
  home_appliances: { label: "家居电器", story: "空间适配、工作原理、功能证明、清洁维护、配件、尺寸和售后展开", visual: "白灰、木色和低饱和品牌色，真实房间、剖面和维护流程交替", evidence: ["适用面积", "噪音", "能耗", "过滤", "续航", "耗材"], caution: "不推测噪音、能耗、过滤效率、适用面积和耗材周期" },
  everyday: { label: "日用 / 其他", story: "身份、需求、可见优势、细节、使用方式和规格收尾", visual: "根据商品主色选择原创生活场景，避免万能模板", evidence: ["用途", "结构", "材质外观", "规格", "包装"], caution: "不以重复商品图凑页数，不把背景道具当赠品" },
};

const aliases: Record<string, string> = {
  books: "books",
  electronics: "electronics",
  digital: "electronics",
  food: "food",
  apparel: "apparel",
  personal_care: "personal_care",
  appliances: "home_appliances",
  kitchen: "kitchen_appliances",
  kitchen_appliances: "kitchen_appliances",
  home: "home_lifestyle",
  home_lifestyle: "home_lifestyle",
  outdoor: "outdoor",
  sports_outdoor: "outdoor",
  beauty: "beauty_fragrance",
  beauty_fragrance: "beauty_fragrance",
  everyday: "everyday",
};

function bandFor(count: number, type: "hero" | "detail"): PageBand {
  if (count === 0) return "none";
  if (type === "hero") return count <= 5 ? "compact" : count <= 7 ? "standard" : "full";
  return count <= 6 ? "compact" : count <= 10 ? "standard" : count <= 14 ? "expanded" : "full";
}

function copyRole(role: RoleDefinition, sectionIndex: number, kind: "HERO" | "DETAIL"): PageSlot {
  return { ...role, sectionIndex, kind };
}

function heroSchedule(count: number) {
  return heroRoles.slice(0, count);
}

function detailSchedule(count: number) {
  if (count === 0) return [];
  if (count === 1) return [detailRoles[0]];
  if (count === 2) return [detailRoles[0], detailRoles[9]];
  if (count === 3) return [detailRoles[0], detailRoles[7], detailRoles[12]];
  if (count <= 6) return [detailRoles[0], detailRoles[7], detailRoles[9], detailRoles[12], ...detailRoles.slice(1, count - 3)];
  if (count <= 10) return [detailRoles[0], detailRoles[1], detailRoles[3], detailRoles[6], detailRoles[7], detailRoles[9], detailRoles[14], detailRoles[12], detailRoles[13], detailRoles[19]].slice(0, count);
  return detailRoles.slice(0, count);
}

export function normalizePageCategory(category: string | null | undefined) {
  return aliases[String(category || "everyday")] || "everyday";
}

export function pageIndustryProfile(category: string | null | undefined) {
  return industryProfiles[normalizePageCategory(category)] || industryProfiles.everyday;
}

export function buildPageSetStrategy(category: string | null | undefined, heroCount: number, detailCount: number): PageSetStrategy {
  if (!Number.isInteger(heroCount) || !Number.isInteger(detailCount) || heroCount < 0 || heroCount > HERO_MAX || detailCount < 0 || detailCount > DETAIL_MAX || !hasOutputImages(heroCount, detailCount)) {
    throw new Error("页面数量必须在支持范围内，且头图和详情图不能同时为 0。");
  }
  const normalizedCategory = normalizePageCategory(category);
  const heroes = heroSchedule(heroCount).map((role, index) => copyRole(role, index, "HERO"));
  const details = detailSchedule(detailCount).map((role, index) => copyRole(role, heroCount + index, "DETAIL"));
  return pageSetStrategySchema.parse({
    version: PAGE_PATTERN_VERSION,
    category: normalizedCategory,
    categoryProfileVersion: CATEGORY_PROFILE_VERSION,
    heroCount,
    detailCount,
    heroBand: bandFor(heroCount, "hero"),
    detailBand: bandFor(detailCount, "detail"),
    sections: [...heroes, ...details],
  });
}

export function compilePagePatternRules(strategy: PageSetStrategy) {
  const industry = pageIndustryProfile(strategy.category);
  const slots = strategy.sections.map(slot => `${slot.sectionIndex}. ${slot.kind} role=${slot.role} module=${slot.module} buyerQuestion=${slot.buyerQuestion} layout=${slot.layoutHint}`).join("\n");
  return `DETAIL PAGE PATTERN ${strategy.version}：
行业：${industry.label}。行业叙事：${industry.story}。视觉语言：${industry.visual}。常用证据：${industry.evidence.join("、")}。禁止外推：${industry.caution}。
本任务固定为 ${strategy.heroCount} 张 HERO、${strategy.detailCount} 张 DETAIL。HERO 分档 ${strategy.heroBand}，DETAIL 分档 ${strategy.detailBand}。严格保留全部页面，不增页、不减页、不用重复商品海报凑数量。
逐页槽位如下：
${slots}
页面规则：每页只回答一个买家问题；同一核心卖点不能换背景重复表达。场景、结构、微距、信息图和规格页交替安排。每个参数绑定实物、尺寸线、测试条件或明确来源。场景不证明性能，微距不证明不可见成分，背景道具不代表包装内容或赠品。头图使用 1:1，详情页使用 3:4。页面提示词必须独立完整，不能写“同上”或依赖前一页。短标题和少量标签可进入图片，长文案留给后期排版。`;
}

export function pagePatternIssues(strategy: PageSetStrategy, sections: Array<{ kind: string; buyerQuestion?: string; role?: string; module?: string }>) {
  const issues: string[] = [];
  if (sections.length !== strategy.sections.length) issues.push("页面总数与页面策略不一致。");
  if (sections.filter(section => section.kind === "HERO").length !== strategy.heroCount) issues.push("HERO 数量与页面策略不一致。");
  if (sections.filter(section => section.kind === "DETAIL").length !== strategy.detailCount) issues.push("DETAIL 数量与页面策略不一致。");
  const questions = sections.map(section => section.buyerQuestion?.trim()).filter(Boolean);
  if (new Set(questions).size !== questions.length) issues.push("存在重复的买家问题。");
  const expectedRoles = strategy.sections.map(section => section.role);
  const actualRoles = sections.map(section => section.role).filter(Boolean);
  if (actualRoles.length && actualRoles.some((role, index) => role !== expectedRoles[index])) issues.push("页面角色没有按策略顺序排列。");
  return issues;
}

export function pagePatternReviewRules(strategy: PageSetStrategy) {
  const detailRules = strategy.detailCount >= 12
    ? "DETAIL 超过 12 张时必须拆分功能、材质、操作、维护、尺寸或服务，不能复制相同画面。"
    : strategy.detailCount >= 4
      ? "DETAIL 至少 4 张时必须覆盖定位、证据、场景和选择或使用信息。"
      : "DETAIL 数量较少时合并相近模块，但仍保留唯一买家问题。";
  return `页面策略检查：本组应包含 ${strategy.heroCount} 张HERO和 ${strategy.detailCount} 张DETAIL。按 pageSetStrategy 逐项核对角色、买家问题和模块顺序。检查是否重复居中商品海报、重复同一购买理由、遗漏规格/使用/服务信息，或用场景和微距暗示没有来源的性能与成分。${detailRules}最后一张 DETAIL 默认承担规格、服务或收尾任务，除非用户明确要求纯摄影。参数、单位、约数和必要限定必须保留。不要因为视觉风格统一而要求删除有效页面，不要自动要求重新生成图片。`;
}

