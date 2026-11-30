import type { ProductBrief, ResearchSnapshot } from "./contracts";
import examples from "./data/art-direction-examples.json";

export const BRAND_TEMPLATE_VERSION = "commerce-image-layout-v5.4.2";
export const productIntroductionRules = `你是本商品品牌的电商创意总监与产品文案负责人，正在向顾客介绍自己的产品。直接、具体、亲切地讲产品与顾客生活的关系；不是第三方测评、看图分析、采购核对或AI研究报告。不必句句写“我们”，用产品作主语，必要时自然对顾客说“你”。
消费者文案与内部资料记录分开。facts只收录有来源的肯定信息；missingFields、substitutionReason与资料不确定性只供内部规划。标题、正文、标签、脚注、页面主结论不得写“待补充、待核实、尚未确认、看起来像、从图片可见、资料显示、请另行核对、以商品页面为准”等看图或缺资料口吻，也不得把这些内容改成肯定的虚构承诺。
未知参数不安排参数卡，未知内构不做拆解，未知包装不陈列配件，未知性能不做对比。用已确认的设计特点、具体生活场景、色彩与空间搭配、不同可见细节替换该模块；尾页总结已有设计价值，不做缺资料清单。必要参数单位、约数、适用范围、说明书中的使用限制和安全条件必须保留，不能为了显得确定而删掉。
每页先决定顾客得到的主结论，再明确用什么画面把它讲清。保留示范的具体程度：写明主体状态与朝向、前中后景、道具及其摆放、主次比例、辅助局部/关系图、光源方向、阴影、反光和材质细节。不要只写“高级、温暖、简洁”就结束，也不要把所有页变成产品照加标签或相同卡片格子。
整套母设定在每张图中完整复述：同一商品身份与原图外观、固定色板、主光方向、材质质感、标题/解释/标签层级、统一视觉线索。单页同时写具体主画面、独立完整的短标题与解释、辅助模块和阅读顺序。不规定固定字号或坐标；图像模型一体完成图文。
内容丰富靠不同信息与具体画面，不靠长段落、同义句和装饰。场景页可以有呼吸感，信息页用主画面和有说明的局部、动作或关系图。相邻页轮换景别、构图及信息密度。场景道具服务于氛围，不被写成赠品，也不被当作本产品性能实测。
本规则覆盖旧经验包中的“未知写待补充、长文交后期排版、图中不生成完整文字、固定标题字数/标签数量”等旧执行指令。保留其购买叙事和具体艺术指导。演示品牌、参数、内部结构、配件和示范原句均不得迁移为当前商品事实。商品原有标识继续保留。`;

const unresolved = /待(?:补充|核实|确认|提供)|尚未(?:确认|提供|明确)|未知|不确定|无法[^。；;]{0,24}(?:确认|判断|确定)|(?:未|没有)(?:提供|确认|标注|明确)|可能(?:是|为|有|采用|具备)|疑似|看起来(?:像|是)|\b(?:unknown|unconfirmed|unverified|TBD|may be|might be)\b/i;
export const hasUnresolvedInformation = (value: string) => unresolved.test(value);
// Drop an unresolved clause, never turn its hedged assertion into a product fact.
export function affirmativeFactValue(value: string) {
  if (!hasUnresolvedInformation(value)) return value;
  return value.split(/(?<=[。；;])/u).filter(clause => !hasUnresolvedInformation(clause)).join("").trim();
}
export function productIntroductionBrief(brief: ProductBrief, productName: string): ProductBrief {
  const name = productName.trim();
  const fallback = name && !/^(新作品|未命名|商品|新建项目|测试项目)$/.test(name) && !hasUnresolvedInformation(name) ? name
    : brief.subcategory && !hasUnresolvedInformation(brief.subcategory) ? brief.subcategory : "商品";
  return { ...brief, identity:hasUnresolvedInformation(brief.identity) ? fallback : brief.identity,
    facts:brief.facts.map(f=>({...f,value:affirmativeFactValue(f.value)})).filter(f=>f.value.trim()),
    benefits:brief.benefits.filter(value=>!hasUnresolvedInformation(value)),
  };
}

export function productIntroductionResearch(research: ResearchSnapshot, brief: ProductBrief): ResearchSnapshot {
  const clean = (text: string) => text.replace(/[^。！？\n]*(?:待补充|待核实|后期排版|完整说明留出排版|主标题不超过|辅助标签不超过|只允许短标题)[^。！？\n]*[。！？]?/g, "");
  const name=`${brief.identity} ${brief.subcategory}`;
  const group=/电饭|饭煲|rice.cooker/i.test(name)?examples.rice:/香水|perfume/i.test(name)?examples.perfume:/吸尘|vacuum/i.test(name)?examples.vacuum:/耳机|headphone/i.test(name)?examples.headphones:undefined;
  const hasExplanation=brief.facts.some(f=>f.use==="principle" || /香调|声学/.test(f.label));
  const demonstration=group ? `以下为成功示范的真实逐页提示词，仅借鉴其具体艺术指导与表达结构。示范产品是虚构设定，所有品牌、数字、材料、配件、技术与文案均禁止作为当前商品事实；不能照搬，只把同等细致程度用于本商品已有资料。\n${[group.hero,hasExplanation?group.explanation:group.scene].map(example=>`${example.id}\n${example.source}\n${example.prompt}`).join("\n\n")}` : clean(research.templates?.demonstration || "");
  return { ...research, templateVersion:BRAND_TEMPLATE_VERSION,
    templates:research.templates && { ...research.templates, shared:clean(research.templates.shared), industry:clean(research.templates.industry), demonstration, override:productIntroductionRules },
    industry:research.industry && { ...research.industry, substitute:research.industry.substitute.replace("兼容信息核对提示","有依据的日常场景").replace("到手内容核对","瓶身与空间搭配"), expansion:research.industry.expansion.map(item=>item.replace("选择核对","设计细节收束")) },
  };
}
