import { z } from "zod";
import { pageModuleLibrary } from "../page-patterns";
import type { CreativeStrategy, ProductBrief, PageDirection } from "./contracts";
import { pageContentRequirements, type PageContentRequirement } from "./page-content";

export const EDITORIAL_TEMPLATE_VERSION = "commerce-image-layout-v5.4.3";
export const NARRATIVE_TEMPLATE_VERSION = "commerce-image-layout-v5.4.4";
export const usesEditorialPlanning = (version?:string) => version===EDITORIAL_TEMPLATE_VERSION || version===NARRATIVE_TEMPLATE_VERSION;
export const narrativeCopyRules = `先把事实组织成顾客能理解的购买理由，再写画面。事实列表是证据，不是文案稿：不要把“短圆罐、空白标签、浅色蜡面”依次改成标题，也不要把一句用途反复改写来凑页。
区别三层：商品事实（必须有来源）、生活情境（可以设计）、性能承诺（必须有对应证据）。可以邀请顾客想象一个具体生活时刻，不能承诺这个时刻必然带来健康、效率或功能效果。场景想象不必写成“仅作示意”的第三方说明，必要的真实使用条件仍要保留。
标题说本页对顾客的意义；解释句给具体产品依据；标签只定位必要细节。例：器物的“棕色透明罐体”是事实，成稿可以讲“暖棕玻璃，与浅色台面相衬”；不要写“可见棕色罐体，呈现清晰外部组合”。这只是事实转为生活语言的方法，不迁移例子中的商品或颜色。
事实与外观约束的用途不同：颜色、标识、控件位置首先用于保持画面身份，不要求逐条印字。价值开场用具体生活主张，场景页讲人的时刻与商品参与方式，细节页才用相关局部解释选择理由，操作页保留动作与条件；不要让这四页的正文都复述同一份外观清单。每页只使用与本页问题相关的证据。识别记录中的“没有可读品牌文字、未标注、空白标签”不能作为购买理由；标签本身仍按原图画出。用“暖棕玻璃，与素色空间相衬”这样的直接介绍，不用“选择前先看清细节、选择依据就在产品本身”这样的采购指导。必要的真实参数与使用限制不受此文案规则删减。
每页先提出一个真正不同的问题，而不是“整体长什么样、各部件长什么样、换背景后长什么样”。同一外观事实可以支持视觉一致性，却不能按颜色、标签、轮廓各占一页冒充三项购买理由。4张详情保留一个明确价值开场、一项具体依据、一段真实用途的场景关系、一个有内容的使用或选择收束。
mainVisual、subject、composition负责导演画面；conclusion、copyBlocks负责介绍产品。成稿不写“视觉识别、外部组合、保持轮廓、清晰可辨、可见一根、据原图”等看图或制作语言，也不使用空洞的“呈现高级感”代替信息。只出现已有事实和自然生活表达，不另加品牌、功效、参数或配件。
研究里的narrativeModules是参考案例实际观察的顺序，不是当前商品分镜；先理解它如何从价值推进到证据、场景与选择，再独立决定本商品页面。research.pages为空表示尚未分配当前页面，不能自行恢复通用角色循环。`;
export const editorialIdentityObservationRules="仔细区分商品实体、背景与镂空：紧贴外轮廓且与背景连通的浅色区域，不能直接认作浅色按钮、开关、贴片或配件。边缘缺口只记录有依据的轮廓，独立实体边界或用途看不清时不命名为控件。侧背面推导不得把缺口填成实体、把凸出轮廓改成嵌入式面板，或增加其数量。局部放大只能展示原图支持的几何，不将模糊像素补成新结构。";
export const editorialSchema = z.object({
  chapter:z.enum(["attention","proof","experience","decision"]),
  moduleId:z.string().regex(/^(H([1-9]|10)|D([1-9]|1[0-9]|20))$/),
  newInformation:z.string().min(1),
  contentForm:z.enum(["promise","mechanism","detail","evidence","comparison","scene","sequence","selection","contents","closing"]),
  linkFromPrevious:z.string().min(1),
  differenceFromPrevious:z.string().min(1),
});
export type PageEditorial = z.infer<typeof editorialSchema>;

export const editorialRules = `先策划一条连续购买逻辑，再分配页面。头图是独立的快速购买理由；详情页是一篇连续下滑的产品介绍，不能每页重新自我介绍。
详情顺序为建立价值 → 用不同依据解释为什么 → 代入具体使用 → 解决选择问题并收束。行业和资料决定模块，不机械套齐全部D1–D20，也不把20个模块逐项截断。页数少时合并有因果关系的内容，页数多时拆成不同功能、证据、动作或条件；换背景、换角度、同义改写都不算新增信息。
HERO与DETAIL各自组成完整系列。头图讲过的身份、价值或特写，不代替详情页自己的开场与证明。4张DETAIL通常是价值定位、具体设计/功能依据、生活场景、使用或选择收束四种任务；只有4张时，末页可把完整使用条件与收尾合为一页，不能用纯重复口号占掉信息位置。缺性能数据仍可用真实材质表面或可见部位作设计依据，不把外观证据误称为性能证明。
事实条目数量不是页面权重。说明书或安全条件即使文字较长，也不能挤占商品价值与证据。4–6张详情中，同一条使用链的摆放、看护、停止、冷却与注意事项集中在一张有完整条件的流程页；不能拆为连续安全页凑数量，也不要把警示语当成每张头图和详情页的核心购买主张。7张以上仅在确有不同使用任务时拆分，相关限制仍就近保留。比如资料有限的罐装蜡烛，可按“烛光与日常→玻璃/标签的设计细节→日夜场景→摆放、照看、熄灭完整流程”展开；这只是内容组织示例，不迁移具体文案、事实或蜡烛规则到其它行业。
每页editorial写明购买阶段chapter、来自模块库的moduleId、本页真正新增的信息newInformation、表达形式contentForm、承接前页的逻辑linkFromPrevious，以及与前页的内容和画面差异differenceFromPrevious。这些是内部导演字段，不印到商品图上。
同一母设定统一产品、色板、光线和文字气质，不统一景别、产品大小、信息密度、主图位置和辅助画面数量。signature是贯穿线索，不得把“右侧产品+左侧三卡”“统一局部放大”等页面模板写成全套风格。
原理用输入/路径/结果的一张关系图；材质用有部位锚点的微距；对比用同维度双侧对照；操作用连续动作；规格用实物与选择表；包装用清单对应实物；场景用沉浸的生活关系；结尾收束已有理由。一个完整关系图可以承载多条解释，不要求再加三个辅助框。场景和开场可以一张完整画面，不能为凑模块变成拼贴。
信息量服从职责。内容丰富指不同板块逐步回答购买问题，不是所有页面都用三个卖点、三幅局部、三个圆角卡片。不要将“说明充分”理解成统一排版密度。
缺证据时先从其他有依据且尚未使用的购买问题重新分配模块，不把每个缺失模块都替换成外观或场景。每个保留模块都必须说明具体新增信息；事实实在不足时在内部narrative说明资料覆盖限制和更合适的页数，不能伪装成已完成性能证明，不能向消费者展示缺资料清单。
逐页美术设计同时参考完整strategy和previousDirections，前后页用不同的内容形态与景别展开。样图只统一色板、光线、材质与文字气质；本页构图、板块组合、景别、文字位置和辅助画面数量由本页任务决定。
把已确认使用条件逐条落实到scene、动作和avoid，不是只写提醒文字。画面里的道具、接触对象和产品状态也必须满足限制；不能文字写“远离可燃物”却在火焰旁摆书本织物，不能文字写“断电清洁”却画运行中的带电机身入水。只注入与当前商品有关的具体禁止项。压缩标题或步骤时，每个限定条件仍绑定原来的动作，不将并列动作合并为错误条件；例如“离开前完全熄灭；冷却后再移动”不能改成“冷却后再离开或移动”。
成稿不是设计说明书。copyBlocks不要写“依原图呈现、原有标识、保持连接位置、视觉收束、形成清楚关系、视觉识别”等制作或看图语言；这些仅留在subject/composition/avoid。把已知特点转成顾客能理解的具体关系，例如“黑色机身接续灰色长杆，拉出竖向比例”改为“机身向上舒展，黑与灰融入日常家居”；“吸头位于长杆末端，轮廓保持完整”改为“握把、长杆与地面吸头相连，清洁从手边延伸到地面”。不据此推导轻量、省力、低噪、低矮可达或任何未证实性能。不要用漂亮但空泛的设计评价代替产品信息。`;

// These are candidate evidence IDs, not automatic authorization of any claim.
function evidenceFor(role:string, brief:ProductBrief) {
  const patterns:Record<string,RegExp>={mechanism:/加热|原理|工作路径|香调|声学|气流/,exploded_view:/结构|部件|内胆|滤芯/,
    material:/材质|工艺|面料|涂层|成分/,evidence:/测试|报告|测量|参数|功率|容量|吸力|续航/,
    comparison:/对比|比较|测试/,selection:/型号|版本|颜色|容量|尺码/,dimensions:/尺寸|长|宽|高|重量/,
    compatibility:/兼容|适配|限制|适用/,trust_service:/售后|服务|质保|授权|认证/};
  return brief.facts.filter(f=>role==="operation"||role==="care" ? f.use==="operation"
    :role==="accessories"?f.use==="contents"
    :patterns[role]?patterns[role].test(`${f.label} ${f.value}`)
    :role.startsWith("feature")?f.use!=="appearance"
    :f.use==="appearance").map(f=>f.id);
}
export function editorialPlanningContext(brief:ProductBrief,hero:number,detail:number){
  return { counts:{hero,detail},
    modules:[...pageModuleLibrary.hero.map((m,i)=>({...m,moduleId:`H${i+1}`,kind:"HERO"})),...pageModuleLibrary.detail.map((m,i)=>({...m,moduleId:`D${i+1}`,kind:"DETAIL"}))]
      .map(m=>({...m,candidateFactIds:evidenceFor(m.role,brief)})),
    allocation:"slots只限定数量和顺序。根据商品资料与行业叙事为每页选择模块及具体内容，不使用旧的循环场景替代列表。candidateFactIds只是候选，逐条核对能证明什么；缺少候选不代表允许猜测。",
  };
}

const forms:Record<PageEditorial["contentForm"],PageContentRequirement>={
  promise:{format:"hero",minimumUnits:1,minimumSupportingVisuals:0,readingPath:"购买主张 → 产品与价值的主画面",requiredParts:["一个有依据的购买理由与完整主视觉；不提前穷举整套信息"]},
  mechanism:{format:"explanation",minimumUnits:3,minimumSupportingVisuals:0,readingPath:"输入或起因 → 路径与协同 → 结果",requiredParts:["一张有依据的原理关系图承载输入、路径与结果；三条解释不是三个卡片"]},
  detail:{format:"explanation",minimumUnits:2,minimumSupportingVisuals:1,readingPath:"整机部位锚点 → 微距细节 → 设计或材料意义",requiredParts:["可定位的部位与具体细节说明；不重复整机主视觉，不以纹理推断成分"]},
  evidence:{format:"explanation",minimumUnits:2,minimumSupportingVisuals:0,readingPath:"待证明的主张 → 证据及条件 → 结论",requiredParts:["已有证据、原单位与条件；参数绑定对象，场景不作为测试证明"]},
  comparison:{format:"explanation",minimumUnits:2,minimumSupportingVisuals:0,readingPath:"同一比较维度 → 双侧证据 → 差异",requiredParts:["同维度并列对照及各自条件；不虚构对照产品或实验结果"]},
  scene:{format:"scene",minimumUnits:1,minimumSupportingVisuals:0,readingPath:"具体生活时刻 → 人、物与产品的关系",requiredParts:["一张有明确使用关系的完整场景即可；无需硬加多个局部或第二场景"]},
  sequence:{format:"sequence",minimumUnits:1,minimumSupportingVisuals:0,readingPath:"准备条件 → 按已确认顺序完成全部动作 → 完成状态",requiredParts:["全部有来源的动作、对象、条件，连续编号；按实际步骤数量组织动作图，不限制为三步"]},
  selection:{format:"selection",minimumUnits:2,minimumSupportingVisuals:0,readingPath:"实物或版本 → 规格/选择依据 → 适用条件",requiredParts:["已知规格、单位、约数、限制完整进入选择表或尺寸关系图，不用未知参数填空"]},
  contents:{format:"selection",minimumUnits:1,minimumSupportingVisuals:0,readingPath:"整套实物 → 名称对应 → 已知用途",requiredParts:["真实包装或配件与名称一一对应，不把道具当赠品"]},
  closing:{format:"hero",minimumUnits:1,minimumSupportingVisuals:0,readingPath:"回扣已有理由 → 有依据的选择或服务 → 收束",requiredParts:["收束前文已经成立的理由，不新增承诺，不再复制功能页"]},
};
export function editorialRequirements(strategy:CreativeStrategy){
  const legacy=pageContentRequirements(strategy);
  return Object.fromEntries(strategy.pages.map(p=>[p.index,p.editorial ? {...forms[p.editorial.contentForm],requiredParts:[...forms[p.editorial.contentForm].requiredParts],editorial:p.editorial} : legacy[p.index]]));
}
export function editorialPlanIssues(strategy:CreativeStrategy){
  const issues:string[]=[],seen=new Set<string>();
  for(const p of strategy.pages){
    const e=p.editorial;if(!e){issues.push(`页面 ${p.index+1} 缺少板块逻辑`);continue;}
    // A detail page can borrow a gallery close-up. Its slot kind sets the output format.
    const key=`${p.kind}:${e.newInformation.replace(/[\p{P}\p{Z}\s]/gu,"")}`;
    if(seen.has(key))issues.push(`页面 ${p.index+1} 没有新增信息，重复了前页的任务`);
    seen.add(key);
  }
  return issues;
}
export function previousDirectionContext(directions:Record<string,PageDirection>){
  return Object.values(directions).sort((a,b)=>a.index-b.index).map(d=>({index:d.index,subject:d.subject,camera:d.camera,composition:d.composition,scene:d.scene,productScale:d.productScale,supportingModules:d.supportingModules}));
}
export function editorialBatchPages(strategy:CreativeStrategy,indexes:number[]){
  return indexes.map(index=>strategy.pages.find(page=>page.index===index)!);
}
export function editorialFrameInstruction(form?:PageEditorial["contentForm"]){
  if(form==="detail")return "本页以已指明部位的局部特写为主画面，允许裁切整机以看清细节；整机只作小型部位锚点。不要再次以完整居中整机为主体，再围绕它堆放局部框。保持可见部位比例与身份，不发明源图分辨率无法支持的微结构。";
  if(form==="scene")return "本页以完整生活空间及人与物的关系为主画面，使用远景和空间纵深，商品清楚可辨但不占满画面；不把棚拍整机海报换背景当作场景页，不加部件说明框。";
  if(form==="mechanism")return "本页主画面是具体关系路径，直接展示已知对象的连接或因果；说明贴近对应位置。不得用无依据剖面代替可见关系，不要套整机加三个卖点框。";
  if(form==="closing")return "本页完成收束，只回扣成立的理由；以完整摄影或简洁选择信息结束，不再次用多幅局部放大框重讲前面的细节页。";
  return "本页主画面服从已确定的表达形式，不复制相邻页或样图的构图。";
}
export const editorialStyleInstruction="已确认样图只统一色板、光线方向、材质表现和文字气质。本页的构图、景别、产品占比、文字位置、模块数量和阅读顺序必须服从本页板块任务，不复制样图版式或标题，不改变商品事实。";
