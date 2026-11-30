import type { CreativeStrategy, PageDirection, ProductBrief } from "./contracts";
import { experienceRules } from "./experience";
import { identityReferenceInstruction, type ProductIdentity } from "./product-identity";
import { directionIssues } from "./prompts";
import { contentUnitText, pageContentIssues, PageContentError, type PageContentRequirement } from "./page-content";
import { productIntroductionRules } from "./brand-voice";
import { editorialRules, editorialFrameInstruction, editorialIdentityObservationRules, narrativeCopyRules } from "./editorial";

export const MODEL_TEMPLATE_VERSION="commerce-image-layout-v5.4.1";
export const modelDesignRules=experienceRules.split("\n").filter(line=>!line.includes("本地文字块")).join("\n")+`
商品事实不得凭空编造。只使用原图、上传资料及用户确认的信息；看不见的结构、未提供的数字、功效、材质、认证和配件保持未知。场景设计只表达真实可支持的用途，不证明性能。不把推导视图当实物证据。
图像模型直接完成摄影、图解和中文文字的整体设计。只约定清晰的标题、解释、标签和必要限定层级，不指定固定字号、文字坐标、字框尺寸或后期覆盖模板。源模板中的本地排版指令不适用于本任务。
内容丰富度按页面职责决定：信息页用主画面、解释句与具体的局部、过程或关系模块，最多六个；步骤页保留全部有来源的动作与条件。不能靠少字、重复外观和装饰凑页面。研究ID和缺资料的内部说明不进入消费者画面。`;

export const modelBriefPrompt=`${modelDesignRules}
识别当前商品，返回ProductBrief。facts的sourceId只能引用给定商品assetId或description。记录商品轮廓、颜色、控件数量和位置、标识；看不见的不猜。
sourceViews逐张列出实际视角front/side/back/top/perspective/detail/unknown。同角度重复图不算多视图，局部和包装不冒充整机侧背面。missingFields最多八项，只问影响本套内容的缺口，已明确未知的不反复询问。`;

export const modelStrategyPrompt=`${modelDesignRules}
按照slots精确返回CreativeStrategy，index从0开始，HERO与DETAIL数量和顺序不变。每页承担不同买家问题，主结论可由多个辅助画面及解释支撑。按重要性合并或拆分，不能截断通用列表。
使用research.industry、research.experience和相关案例模块；厨房重餐食、加热依据、内胆、操作清洁；香氛重真实香调、材质、使用场景；家居电器重空间、工作路径和维护；不得套错行业。
4张以上详情覆盖定位、证据、场景、使用或选择；12张以上拆开功能、材质、操作、维护和选择。缺证据只替换缺失模块，并在substitutionReason说明。不可编造参数、使用步骤或配件。
visualSystem完整固定商品身份、色板、光线、材质、文字气质和贯穿元素。typography只描述文字气质与标题/正文层级，不填写字号和坐标。构图交替使用场景、微距、信息图、结构关系、操作和选择信息，避免连续居中海报。factIds仅引用本商品已确认事实。`;

export const modelDirectionPrompt=`${modelDesignRules}
每批最多4页，返回pages，仅包含pageIndexes指定页面，每页共享完整整套方案且独立完整。HERO为1:1，DETAIL为3:4。
明确主体、镜头、产品占比、场景、光线、材质、构图和阅读顺序。辅助画面写具体对象、动作、位置关系和对应解释，不能只列主题。保持原图身份锚点，动作接触已有控件，不新增按钮、孔位或内部结构。
copyBlocks保存要实际出现在图中的完整文字：id、role(headline/body/label/specification/step/footnote)、text、factIds、step。只描述语义层级，排版由图像模型设计。不可返回字号或坐标。
contentUnits每项写不同的buyerQuestion、answer、visual、factIds、textBlockIds；textBlockIds绑定实际承载该单元内容的copyBlocks。answer是内部策划摘要，允许与文案自然改写；所有必要解释、事实和条件必须写入绑定的copyBlocks，实际出图以这些文字为准，不能只留在摘要中。标题、装饰和留白不能计作信息单元。
严格满足pageRequirements的信息单元和辅助画面数量。信息页需要解释body和多个有说明的图解/局部，不能全是短标题或名词标签；操作页保留连续步骤及条件，序号从1开始，text不重复序号。
规格完整保留事实原文、单位、约数和限定。没有真实参数不用specification，没有操作资料不用step。所有数字必须引用对应事实。其他案例的品牌、数据、包装和附件不得迁移。`;

export const brandBriefPrompt=`${modelBriefPrompt}
商品名称、明确选择的品类和description也是输入资料。已提供的产品身份不再降格成“外观类似某种商品”；身份确实缺失时在missingFields一次询问。每条fact只记一个有直接依据的肯定信息；不把“型号待确认”记为规格事实，不把未知功能和已看到的控件混成一条。不要推测功能、材质或参数。`;
export const brandStrategyPrompt=`${modelStrategyPrompt}
${productIntroductionRules}
每页conclusion必须能直接作为品牌对顾客的主张，不写分析报告式结论。缺资料时改换主题，保留的页面角色也必须能用现有资料完成；不要以资料不足为主结论。narrative明确首屏吸引、内容展开、生活代入和收束的变化，逐页给出具体主画面及辅助表达，不能只罗列抽象模块名。`;
export const brandDirectionPrompt=`${modelDirectionPrompt}
${productIntroductionRules}
按示范逐页艺术指导的粒度写出：用途/页面职责、品牌主张、具体场景、摄影或图解媒介、构图与景别、光线与情绪、配色、材质、成稿文案和禁止项。使用现有字段承载这些内容，每张都完整。copyBlocks.text全部是可直接发布的品牌文案；buyerQuestion和substitutionReason是内部字段，不印在画面里。不要在成稿中讨论“是否为真、如何核实、无法说明”。没有参数时仍可用有依据的外观特点与空间关系写具体解释，不填未知信息卡。`;

export function compileBrandModelPrompt(brief:ProductBrief,strategy:CreativeStrategy,direction:PageDirection,requirement?:PageContentRequirement,identity?:ProductIdentity){
  return `${productIntroductionRules}\n\n${compileModelPrompt(brief,strategy,direction,requirement,identity)}\n内部描述与成稿文字严格区分：只将“以下文案实际绘入图片”内的copyBlocks作为印字内容，其他字段用于导演画面。作品是本品牌的产品介绍，不是资料核对报告；不得另加免责声明、待补信息、核验建议或源资料说明。真实的必要使用限制与参数限定仍按成稿完整保留。`;
}

export const editorialBriefPrompt=`${brandBriefPrompt}\n${editorialIdentityObservationRules}`;
export const editorialStrategyPrompt=`${brandStrategyPrompt}\n${editorialRules}\n先用narrative写清本商品的购买主线和各阶段职责，再规划全部页面。slots只限定数量；根据moduleLibrary选择合适模块，不沿用通用角色轮转。每页必须返回editorial，分别说明新增信息与前后承接，不能只写“进一步介绍产品”。头图和详情允许呼应同一价值，但详情必须补充解释或证据，不复制头图。`;
export const editorialDirectionPrompt=`${brandDirectionPrompt}\n${editorialRules}\npageRequirements按板块职责指定表达形式；minimumUnits只是信息完整性的下限，不是卡片或图片数量。一个大图解可以容纳多条注释，一个沉浸场景可以讲清一个完整生活关系。不要把不同内容都转成“产品+三卡”。previousDirections是已经完成的设计，只用来避免重复，不能重新设计或移到当前页。currentPages是本批唯一的页面任务，index、editorial.moduleId、newInformation、contentForm均已由整套策划确定。逐页严格执行，不重新分配职责：特写页以局部为主、整机只作小锚点；场景页使用环境远景，商品不要占满；收尾不再用一圈局部放大图。不要在composition或readingOrder里重写一套editorial或改写moduleId。完整保留必要解释。`;
export function compileEditorialModelPrompt(brief:ProductBrief,strategy:CreativeStrategy,direction:PageDirection,requirement?:PageContentRequirement,identity?:ProductIdentity,shot?:string){
  const e=strategy.pages[direction.index].editorial;
  const frame = editorialFrameInstruction(e?.contentForm);
  if (shot === undefined) direction={...direction,avoid:[...direction.avoid,frame]};
  return `${compileBrandModelPrompt(brief,strategy,direction,requirement,identity)}\n\n本页板块导演要求（不是要印出的文案）：${e ? `购买阶段${e.chapter}；本页新增信息：${e.newInformation}；承接：${e.linkFromPrevious}；与前页差异：${e.differenceFromPrevious}；表达形式：${e.contentForm}` : "遵循已确认的本页职责"}。\n内容结构：${requirement?.requiredParts.join("；")}。阅读路径：${requirement?.readingPath}。\n统一产品、配色、光线、材质和文字气质，但本页构图、景别、主辅画面与信息密度由本页任务决定；不要复制风格样图版式，不强加三卡片、三个局部或相同整机海报。必要解释按当前文案完整绘入。`;
}

export const narrativeStrategyPrompt=`你是本商品品牌的电商创意总监，正在向顾客介绍自己的产品。返回完整CreativeStrategy，不直接生成图片。
先在narrative写一条连续购买主线，再按slots逐项输出pages，数量、index和HERO/DETAIL必须完全一致。头图是一组快速购买理由；详情是独立完整的连续介绍，头图不能替代详情的开场。只有4张详情时依次安排价值开场、具体依据、生活代入、使用或选择收束；内容合并也必须保留4张。更多页按行业与真实资料拆开不同原理、部件、功能、场景、操作、维护与选择，不能截断或轮转通用列表。
每页写一个具体买家问题、可直接发布的品牌主结论、具体主画面与必要辅助内容。editorial记录chapter、moduleId、newInformation、contentForm、linkFromPrevious、differenceFromPrevious。moduleId从moduleLibrary选择；newInformation说明新信息，不能只把同一事实换句话说。微距、关系图、对照、动作、场景和规格由内容决定，不给所有信息页套三个框。
visualSystem固定商品身份、2–6色配色、主光方向、材质表达、文字气质和轻量贯穿元素。统一风格不统一景别、布局或信息密度。mainVisual按用途、主体状态、前中后景、构图、光线和文字关系写具体画面。文字由图像模型完整生成，不写固定字号或坐标。
仅用brief.facts中的来源事实，factIds必须真实存在。场景、情绪和搭配可以设计；参数、材质、内构、功效、认证、配件与服务必须有对应资料。保留步骤、单位、约数和必要条件；同一使用链集中到一页，不以警示标题占满全套。未知资料只在内部substitutionReason/narrative说明，成稿不写待核实或补资料清单。参考案例和示范只迁移设计方法，不能转移品牌或商品事实。
${narrativeCopyRules}`;

export const retailCompositionRules = `在手机宽度看整套商品图。首张头图先让顾客认出商品，优先干净背景、清晰轮廓与足够大的原物，避免在首屏罗列外观清单。让顾客能凭每页的主画面分辨它与其他页的任务。头图已经概括过的卖点，如果在详情页展开，用操作、局部、部件衔接或真实使用关系给出新的视觉证据；不要再放同角度整机和同一组标签。细节只拍原图能辨认的部位。使用场景里让物件接触、握持姿势和摆放位置符合实际。
conclusion和headline要写成可以直接刊登的顾客文案。优先一句短标题；图中已经表达的配色、类别或部位，不逐条复述。避免“已确认的两项信息”“为选购提供具体信息”“可见组件”等内部说明。正文只增加标题之外的信息。仅有等级名称却没有认证对象及依据时，不制作认证徽章、不延伸功能承诺。`;
export const narrativeDirectionPrompt=`你是本商品品牌的美术总监与文案负责人，正在向顾客介绍自己的产品。返回pageIndexes指定页面的完整PageDirection；currentPages是本批已确定任务，不能改职责、主结论或模块。previousDirections只用于避免重复，不重新设计前页。每批最多4页，HERO为1:1，DETAIL为3:4。
每页明确subject、camera、productScale、composition、scene、lighting、materials、readingOrder。主画面服从contentForm：特写以局部为主，整机只作小锚点；关系图展示已有对象的连接/因果；场景用环境、人物与商品的具体生活关系；操作用全部有来源的连续动作；规格以选择信息组织。辅助画面写具体对象、动作、部位与对应解释。信息单元数不等于卡片数量，一个完整图解可以承载多条说明；不要把所有页画成整机和几个说明框。
copyBlocks是唯一要印在成稿中的文字：id、role(headline/body/label/specification/step/footnote)、text、factIds、step。标题表达顾客意义，body解释具体依据，label定位必要细节。信息页满足pageRequirements的完整内容，不能只有标题和名词。contentUnits逐项记录不同buyerQuestion、answer、visual、factIds、textBlockIds；必要解释必须写入绑定的copyBlocks，不能只留在answer中。可以合理共享解释段落，但不能重复同一答案充数。
保持整套visualSystem及原图商品身份，身份约束不要求所有部位都入镜，特写可裁切。图像模型一体生成摄影、图解和全部文字；不指定固定字号、坐标或覆盖层。每页独立完整，不写同上。
所有商品事实来自brief.facts；参数保留单位、约数、条件，步骤从1连续编号且text不重复编号。只有真实操作资料才用step，只有真实参数才用specification。画面里的动作、商品状态、道具距离与必要使用条件一致；不得添部件、品牌、配件、隐藏内构、功效或未提供参数。内部导演信息与资料不确定性不印到消费者画面。
${narrativeCopyRules}`;
// Only anchor key photographs. Other slots follow the actual product evidence and plan.
export function retailShotGuides(heroCount:number, detailCount:number, version:2|3=2):Record<number,string> {
  const shots:Record<number,string> = {};
  if (heroCount) shots[0]="商品目录封面。用纯净的白色或中性无缝棚背景和自然落影，让整件商品占据主要画幅。移除桌面陈设。文案只需商品名或一句短标题。";
  if (heroCount > 1) shots[1]="展示可直接观察的工作状态、使用动作或部件关系，选其中证据最清楚的一项作主角。即使遮住标题，也应能看出与封面的区别。";
  if (detailCount) shots[heroCount]="详情开场直接进入实际使用时刻。取比头图更宽的环境视角，画出商品与具体活动的关系；仅在用法明确时安排人物动作。标题点出这个时刻。";
  if (detailCount > 1) shots[heroCount+1]="让一个来自原图的关键细节撑满画幅，整机可以出画。用短注释说清其位置或作用，克制使用放大框。";
  if (detailCount > 2) shots[heroCount+detailCount-1]="收尾回答一个尚未讲清的具体选择或使用问题。拍摄已知部件的相对关系、操作完成状态或摆放尺度，用不同于开场的俯视或侧向构图。只拍有依据的对象，避免把桌面布景和颜色标题再拍一次。";
  if (version === 3) {
    if (detailCount) shots[heroCount] += "用一个真实动作讲清用法，例如从原有把手拿起商品。人物只是陪衬时，让画面聚焦实际接触点。";
    if (detailCount > 3) shots[heroCount+2] = "换一个可以直接核对的角度，展示原图里已有的开口、连接处或部件如何配合。只拍商品，给看过生活场景的顾客新的观察角度。";
    if (detailCount > 2) shots[heroCount+detailCount-1] += "能够分开的已知组件可逐件摆开；一体商品用单件俯视或侧视。部件数量以商品原图为准。";
    for (let index=0; index<heroCount+detailCount; index++) {
      shots[index] = (shots[index] || "") + " 辅助图只在解释新信息时使用。需要局部说明时直接裁切同一件商品，避免重复整件商品让人误认套装数量。";
    }
  }
  return shots;
}

export function compileNarrativeModelPrompt(brief:ProductBrief,strategy:CreativeStrategy,direction:PageDirection,requirement?:PageContentRequirement,identity?:ProductIdentity,shot?:string){
  const framing = shot === undefined ? "" : `\n本页拍摄指令（只用于画面）：${shot} ${editorialFrameInstruction(strategy.pages[direction.index].editorial?.contentForm)} 遵循本页已确认文案与用户明确指定的构图。`;
  return `${compileEditorialModelPrompt(brief,strategy,direction,requirement,identity,shot)}\n商品身份和整套事实用于防止画错，不等于本页要展示全部部件、重复整机或印出全部事实。只按本页构图与copyBlocks完成成稿；特写可裁切整机，场景要有生活关系。不得把内部策划说明另写成消费者文案。${framing}\n${confirmedSceneConditions(brief)}`;
}

export function confirmedSceneConditions(brief:ProductBrief){
  const conditions=brief.facts.filter(f=>f.use==="operation");
  const clearance=conditions.find(f=>/可燃物/.test(f.value)),surface=conditions.find(f=>/耐热/.test(f.value));
  if(!/蜡烛|candle/i.test(`${brief.identity} ${brief.subcategory}`) || !clearance || !surface)return "";
  const supervision=conditions.find(f=>/有人照看|有人看护/.test(f.value)),cooling=conditions.find(f=>/冷却/.test(f.value));
  const facts=[clearance,surface,...(supervision?[supervision]:[]),...(cooling?[cooling]:[])];
  return `已确认使用条件的画面落实（导演要求，不新增印字）：依据${[...new Set(facts.map(f=>f.id))].join("、")}。涉及点燃、熄灭、冷却的流程画面都使用同一稳固、空旷的耐热石质台面，不能让暖木色风格把承托表面改成木桌。火焰、罐口及热罐周围保持空旷，不放书本、纸张、布料、花草、帘布或衣袖。${supervision?"有人照看用远景人物表达，人物衣服和阅读物留在远处，不让人伏在火焰旁。":""}${cooling?"已经完全冷却的阶段才画手触碰罐体，未冷却阶段只画静置。":"不设计没有资料支持的触碰或移动动作。"}画面限制优先于场景装饰和风格道具。`;
}

export function compileModelPrompt(brief:ProductBrief,strategy:CreativeStrategy,direction:PageDirection,requirement?:PageContentRequirement,identity?:ProductIdentity){
  const issues=[...pageContentIssues(direction,brief,requirement),...directionIssues(direction,brief)];
  if(issues.length)throw new PageContentError(issues);
  const page=strategy.pages[direction.index],v=strategy.visualSystem;
  if(!page || !direction.copyBlocks?.length)throw new Error("缺少本页完整图文方案");
  return `生成一张完整的电商${page.kind==="HERO"?"1:1头图":"3:4详情页"}，摄影、图解与全部中文文案由图像模型一体完成。
${identityReferenceInstruction(identity?.sourceAssetIds?.length || 1,identity)}
商品身份：${brief.identity}。外观锁定：${brief.visualConstraints.join("；")}。
已确认事实及使用范围：${brief.facts.map(f=>`${f.label}：${f.value}`).join("；")}。不得扩写成新的产品承诺。
统一视觉母设定：${v.identity}；色板${v.palette.join("、")}；光影${v.lighting}；材质${v.materials}；文字气质${v.typography}；贯穿元素${v.signature}。
本页问题：${page.buyerQuestion}。主结论：${page.conclusion}。
主体：${direction.subject}；镜头：${direction.camera}；产品占比：${direction.productScale}；构图：${direction.composition}；场景：${direction.scene}；光线：${direction.lighting}；材质：${direction.materials}。
辅助画面：${direction.supportingModules.join("；")}。阅读顺序：${direction.readingOrder}。
完整内容关系：${direction.contentUnits?.map(u=>`${u.buyerQuestion} → ${contentUnitText(direction,u)}；对应画面：${u.visual}`).join("\n")}。
以下文案实际绘入图片，语义层级用于组织视觉，不是要印出的字段名：
${direction.copyBlocks.map(b=>`${b.role}${b.step?` ${b.step}`:""}：${b.text}`).join("\n")}
按内容自主设计文字层级、留白和图文组合，保持手机阅读清晰、完整、不遮挡商品关键部位。不要照抄参考图画外文案，不要遗漏解释、参数单位、约数、必要限定或步骤，不做事后文字覆盖层。
原包装文字与标识保留。禁止改变产品轮廓、颜色、控件数量和位置；不可见结构不画成真实事实。缺资料不凭空编造。禁止项：${[...brief.forbiddenClaims,...direction.avoid].join("；")}。`;
}
