import type { CreativeStrategy, PageDirection, ProductBrief } from "./contracts";
import { commerceCopywritingRules } from "@/lib/ai/prompts/ecommerce-system";
import { PageContentError, pageContentIssues, pageContentRules, pageCopy, type PageContentRequirement } from "./page-content";
import { experienceRules } from "./experience";
import { identityReferenceInstruction, type ProductIdentity } from "./product-identity";

// Reuse the established writing method without importing candle demonstration facts.
const copyMethod = commerceCopywritingRules.split("完整改写示范")[0];

export const TEMPLATE_VERSION = "commerce-director-2026-11-v5.3";
export const designRules = `你是电商整套视觉总监。先形成购买主线，再安排摄影、结构图解、局部特写、场景、操作和选择信息的阅读节奏。
一页一个主结论不等于一张产品照加短标题。信息页由主画面与多个有具体解释的辅助模块组合，最多六个；四步操作保留四幅动作画面。使用有区别的跨栏、局部放大、动作序列、对照、规格表。避免连续居中完整产品海报。
同套固定产品外观、色板、字体层级、材质和光影。摄影有主次、有真实接触阴影，产品有体积，辅助道具服务于使用语境。
操作画面使用源图已有的控件、接口和开合关系，不能为了表达某动作添加按键或改造结构。必要使用条件必须在对应画面中成立，不能只靠文字声明。结构无法确认时换成有依据的视角或动作，不猜造零件。
每个页面回答不同买家问题；新增页面必须新增信息。压缩时合并相关模块，扩展时拆开功能证据、使用动作、维护和选择条件，不能重复外观凑数。
事实只能来自提供的商品资料和用户明确确认。研究案例只迁移设计方法，示范中的品牌、参数、包装、配件、承诺和认证一律不能迁移。
允许设计食物结果、使用场景和通用示意；不得把场景当性能证明，不能从微距推断成分。内部结构、材料、性能、数量、赠品必须有事实来源。
缺证据时在 substitutionReason 解释替代：保留已知内容，只替换缺依据的部分；使用餐食/生活情境、可见部位与识别关系、通用选购方法等有解释价值的内容。不要输出待补充占位广告或伪造参数，不要把整套退化为轮廓、配色和摆放照片。
资料不足要改变本页内容任务，不能每页都写“未知、尚未确认、请核对说明书、以资料为准”。这些内部缺口只放 substitutionReason。整套最多一个简短选购核对区，其余页面用具体外观关系、动作语境、材质表面光泽与场景组织提供实际信息。
所有新增文字最终由本地排版，图像模型只做无新增文字底图。原包装印字保留。研究 ID、页码策略和系统提示不要变成消费画面。
基准示范的重点是内容组织：加热页有主原理图、三个过程解释与局部图；操作页有连续动作、步骤号和必要条件。只迁移这种组织方式，不能把未知加热或操作画成当前产品事实。
${experienceRules}`;
export const briefPrompt = `${designRules}
sourceViews逐个对应输入商品assetId，列出实际可见角度(front/side/back/top/perspective/detail/unknown)。多张相同角度不能当成多个视图，包装、局部和风格图不能当成整机侧背视图。重点记录按钮数量与位置、屏幕、盖柄、接口、标识等不可变特征；看不见则记未知，不凭常识补齐。
识别商品身份与图片可见范围，汇总 facts 并为每项提供唯一 id 和来源 sourceId（仅用已给出的素材 ID 或 description）。图片不能证明不可见材质、容量、功效、续航或内部结构。区分可见事实、使用条件与缺失资料。missingFields 一次最多八项，只询问本套真正影响内容的资料；不要问可从图看出的颜色。描述已经明确某项未知或暂不提供时，不再重复追问，把对应缺口记录在 forbiddenClaims 中并采用替代设计。返回 ProductBrief JSON。`;
export const strategyPrompt = `${designRules}\n${copyMethod}
采用冻结的 productIdentity 与 research.experience。原图高于角色卡，高于样图，高于风格案例。角色卡推导视图仅约束外观，不能加入facts。先确定本行业的色彩光线与疏密节奏，再选择每页模块，并将原图识别部位保留在需要看到商品的画面中。
返回整套 CreativeStrategy JSON。页面数量和 index/kind 必须严格对应 slots，从0开始。slots 的职责可以通过合并相邻相关知识扩展，但不能更改数量。
先把收益和结果讲清楚，再解释原因，最后提供选择/使用/规格或收尾。4张以上详情至少包含定位、证据、场景、使用或选择。12张以上拆开功能、材质、操作、维护，提供不同组合。slots.originalRole 是行业原职责；有 substitutionReason 时应采用已替换的 role 作为新职责，不能又退回未知参数页。buyerQuestion 和 conclusion 写消费者关心的内容，不能写模型资料状态或制作备注。
每页 factIds 只引用给定事实。采用 research.industry 的当前行业路径、证据要求和替代方法，其他行业示例不能覆盖本商品。无事实支撑的结构剖视改为通用工作关系示意。
visualSystem 是全套母设定：精确产品描述、2–6种十六进制颜色、光线、材质、字体层级和贯穿全套的设计元素。它要具体到可执行，不能写“高级感”了事。`;
export const directionPrompt = `${designRules}\n${copyMethod}\n${pageContentRules}
每页重复原图中的商品身份锚点，交代哪些角度由原图提供、哪些只能参考已确认角色卡。辅助动作的手必须接触已有控件；不得新增按键、接口、附件。场景变化不改变商品造型。核对研究模块的适用条件，保留本页实际采用的构图与证据表达，避免照抄案例商品。
你负责逐页美术设计，返回 {pages: PageDirection[]}。本批最多4页，但每页必须遵循完整整套方案。不要依赖“同上”。
HERO 为1:1正方形，DETAIL为3:4竖版，不能把所有页面都按竖版布局。每页主标题优先表达具体生活动作、审美偏好或有依据的价值，不将“可见什么、观察什么、从哪一侧看”当作最终广告标题。信息页仍保留必要内容，不能为少字丢失参数与限定。
具体描述主体、景别、产品占比、场景、材料、光线、构图、辅助特写与阅读顺序。信息页必须设计辅助模块，不可自动退化为单张产品海报。辅助模块写清所在象限、占比、内容及与主图的关系，避免只列主题名。交替使用环境全景、带识别锚点的微距、主画面加两幅局部、横向动作序列、对照与规格图。
textBlocks 保存全部最终文字，位置和宽高使用画布百分比，fontSize 按宽750像素设计（14–64），手机阅读正文建议24以上。边界保持4%安全距离。不要重叠文字框。标题1个，标签/参数/步骤按内容安排，不强行凑副标题。
先划分图片与文字的区域：每幅辅助图都有紧邻的说明区域，字幕不要压住控件或操作手部。标题和正文优先background=null，直接排在预留的低细节背景上；仅分组标签使用少量底色，不能每段都套大矩形。可设置fontWeight(normal/medium/bold)、verticalAlign(top/middle/bottom)、padding(0–32)、radius(0–40)，后两者按750像素宽基准。强调参数可加字重，不依赖大面积彩色底块。
按汉字约一个字号的宽度估算换行：例如38px的10字标题约需380px宽；1:1画布10%高度只有75px，两行大标题应预留足够高度并与下一块拉开。不要以窄框和低高度承载长标题，也不靠微小字号塞进长文。
步骤分成多个 role=step 的块，step 从1开始连续编号，text 不再含编号；不得编造操作或省略必要条件。规格块保留事实原文的数值、单位、约数和限定。每块 factual text 必须引用 factIds。没有已确认参数就不要生成 role=specification，没有操作资料就不要生成 role=step；通用场景关系用短标题或label，末页核对事项用label，不虚构流程编号。颜色用#RRGGBB，背景可为null。
文字区预留干净底色，说明每个辅助图对应位置；文字仅存 textBlocks，不要求图像生成器画字。subject、composition、supportingModules 和 contentUnits.visual 只描述摄影对象、动作、位置和留白，不嵌入标题文案或“标注某某文字”的指令。禁止输出品牌/性能/包装事实之外的新增宣传。`;

export function directionIssues(direction: PageDirection, brief: ProductBrief) {
  const issues: string[] = [];
  const facts = new Map(brief.facts.map(f => [f.id, f]));
  const copy=pageCopy(direction);
  const steps = copy.filter(b => b.role === "step");
  if (steps.some((b, i) => b.step !== i + 1)) issues.push("步骤编号必须从1开始连续");
  if (new Set(copy.map(b => b.id)).size !== copy.length) issues.push("文字块 ID 重复");
  for (const b of direction.textBlocks) if (b.x < 2 || b.y < 2 || b.x + b.width > 98 || b.y + b.height > 98) issues.push(`${b.id} 排版超出安全边界`);
  for (const b of copy) {
    if (b.factIds.some(id => !facts.has(id))) issues.push(`${b.id} 引用未知事实`);
    if (["specification", "step"].includes(b.role) && !b.factIds.length) issues.push(`${b.id} 缺少事实来源`);
    if (b.role === "specification" && b.factIds.some(id => !b.text.includes(facts.get(id)?.value || ""))) issues.push(`${b.id} 必须保留参数原文及限定`);
    const source = b.factIds.map(id => facts.get(id)?.value || "").join(" ");
    const knownNumbers = new Set(source.match(/\d+(?:\.\d+)?/g) || []);
    for (const number of b.text.match(/\d+(?:\.\d+)?/g) || []) if (!knownNumbers.has(number)) issues.push(`${b.id} 数字 ${number} 没有事实依据`);
  }
  for (let i = 0; i < direction.textBlocks.length; i++) for (let j = i + 1; j < direction.textBlocks.length; j++) {
    const a = direction.textBlocks[i], b = direction.textBlocks[j];
    if (a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y) issues.push(`${a.id}/${b.id} 文字区域重叠`);
  }
  if(direction.imageLayout)for(const panel of direction.imageLayout.panels){
    for(const rect of [panel.source,panel.target])if(rect.x+rect.width>100 || rect.y+rect.height>100)issues.push(`${panel.id} 图片区域越界`);
    const a=panel.target;
    for(const b of direction.textBlocks)if(b.text.trim() && a.x<b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y)issues.push(`${panel.id}/${b.id} 图片与文字区域重叠`);
  }
  return [...new Set(issues)];
}

export function compilePrompt(brief: ProductBrief, strategy: CreativeStrategy, direction: PageDirection, requirement?: PageContentRequirement, identity?:ProductIdentity) {
  const page = strategy.pages[direction.index];
  if (!page) throw new Error("页面不存在");
  const contentErrors = pageContentIssues(direction, brief, requirement);
  if (contentErrors.length) throw new PageContentError(contentErrors);
  const errors = directionIssues(direction, brief);
  if (errors.length) throw new Error(errors.join("；"));
  const v = strategy.visualSystem;
  return `制作单张电商${page.kind === "HERO" ? "1:1头图" : "3:4详情页"}无新增文字底图。
${identity?identityReferenceInstruction(identity.sourceAssetIds?.length || 1,identity):""}
本次只交付摄影和图解图层，全部新增文字由后期排版。下文的事实、问题、结论只是画面理解依据，不是需要画出来的文案。参考图片中位于商品外的广告标题、参数徽章、菜单标签、页脚和装饰文字一律不复制；只保留商品本体原有标识。
商品身份：${brief.identity}。商品外观以最初产品参考图片为准。${brief.visualConstraints.join("；")}。
外观锁定：每个画面都保持参考商品的控件数量、相对位置、轮廓、把手、屏幕和接缝。动作只能发生在原有部件上，不能为表达菜单、启动、开关等用途另造按钮。参考图中商品外的设计文字不是商品印字。
已确认事实（限定用途，不得扩展）：${brief.facts.map(f => `${f.label}：${f.value}`).join("；")}。
整套视觉母设定：${v.identity}；色板${v.palette.join("、")}；光影${v.lighting}；材质${v.materials}；字体预留${v.typography}；贯穿元素${v.signature}。
本页回答：${page.buyerQuestion}。唯一主结论（只供理解）：${page.conclusion}。
主体：${direction.subject}。镜头：${direction.camera}。产品占比：${direction.productScale}。构图：${direction.composition}。场景：${direction.scene}。
辅助画面：${direction.supportingModules.join("；") || "无需辅助画面"}。材质：${direction.materials}。光线：${direction.lighting}。阅读顺序：${direction.readingOrder}。
${direction.contentUnits?.length ? `必须呈现的信息关系（仅描述配图；完整解释和步骤文案已保存到本地排版）：${direction.contentUnits.map(u => `${u.buyerQuestion}；对应画面：${u.visual}`).join("\n")}。` : ""}
精确文字由后期加入，此处只留干净区域（坐标/宽高均为画布百分比）：${direction.textBlocks.map(b => `${b.role}区域 x=${b.x},y=${b.y},w=${b.width},h=${b.height}，只保留连续低细节背景`).join("；")}。
${brief.facts.some(f => f.use === "operation") ? "操作与维护画面必须实际满足已确认条件：需要断电时清楚呈现插头与插座分离，水只接触允许清洗的部件，动作顺序与对象不可交换；若无法完整表达条件，改用已确认的部件操作特写，不能画相反状态。" : ""}
留白是自然低细节背景；不要自行生成空白标题胶囊、标签占位框、假按钮。文字底色由本地排版绘制。辅助画面必须有真实对象、动作或关系，不用装饰线代替内容。
禁止绘制任何新增标题、数字、步骤序号、标签、占位字、水印。保留商品原有印字。禁止改变商品外观、颜色、接口、结构、配件。风格参考只影响构图和色彩，不作为商品身份依据。
必要禁止项：${[...brief.forbiddenClaims, ...direction.avoid].join("；")}。`;
}
