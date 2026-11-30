# MxPage · AI 电商详情页与商品图工作台

商品识别、角色卡生成和逐页策划会显示当前步骤与加载动画。图文一体生成任务会对齐分镜页码，按已保存的策划和商品资料补齐缺页。因分镜数量或编号中断的旧任务，点击“继续当前步骤”可在本地恢复策划。

核对资料时，未知参数可以留空。新任务会为头图和详情安排不同的展示内容，使用面向买家的短标题。

策划参考保留案例的“买家问题—主结论—画面”关系；商品外观约束用于画对商品，消费者文案按开场、证据、场景与使用任务组织，不逐页复述外观清单。

模型服务余额不足时会明确提示补充余额；保留已完成结果，不自动重试付费请求。

V5.4.4 新任务在策划前只提供参考案例的观察顺序，移除研究资料里旧的逐页替代分配；策划完成后再按实际职责检索页面模块。文案区分商品事实、生活情境和性能承诺，避免把外观清单逐条改成标题。V5.4.3 及更早任务保留原输入与已确认提示词，未增加模型阶段。

成品放大预览可进入单图修改，沿用原有版本与下载，不必重新策划整套。

风格图支持展开编辑完整提示词，按原文只重生成该样图，保留历史版本；也可继续提交自然语言修改意见。

V5.4.3 新任务按连续购买逻辑分配 H1–H10 / D1–D20：每页保存购买阶段、新增信息、前后承接及表达形式。原理图、微距、对比、动作序列、规格表和场景使用各自内容要求，不再统一成“整机＋三个辅助框”；跨批次共享已完成设计，样图只统一视觉语言。见[板块叙事修正](docs/detail-experience/editorial-narrative.md)。

新任务提示词版本 V5.4.2 使用品牌介绍自己产品的口吻：资料缺口保留在内部，成稿只表达有来源的肯定信息；资料不足时换用可完成的页面主题，不用核对清单凑页。补入此前成功示范的实际逐页艺术指导，保留原图、参数限定与历史任务边界。见[品牌文案与示范提示词](docs/detail-experience/brand-product-introduction.md)。

单商品工作区提供上传素材、核对资料、逐页策划、风格校样和导出成品五个步骤。可回看已完成阶段；生成结果默认打开通用手机预览，支持对照修改单图和下载详情长图。

最终结果默认使用手机模拟器预览，支持淘宝外观与通用图片外观、头图轮播、详情长页滚动、原图放大及下载，也可切换图片列表。现行提示词完整快照见[当前系统提示词](docs/detail-experience/当前系统提示词.txt)。

V5.4 图文编译以实际出图文案为准，允许内部策划摘要自然改写，避免逐字匹配误报。缺失文字、重复内容、事实来源、参数限定与步骤检查仍保留；已保存完整方案可本地恢复，已确认提示词不重写。

已生成图片下载遇到断线或临时服务错误时，在总计45秒内最多尝试3次，仅重试原图片的下载。持续失败仍保留原任务与图片地址，使用“仅恢复已提交图片结果”继续下载，不重复生成或收费。

当前源码的新建电商任务使用 **V5.4五步界面**：首页上传 → 识别与补全资料 → 多视图和完整提示词预览 → 确认一张详情页风格图 → 整套生成与预览。原图优先，单视图先制作并确认角色卡。策划和逐页设计在后台保留完整86套经验、行业路径、解释文字及辅助画面规则。见[五步流程与图文生成](docs/detail-experience/five-step-workflow.md)。

新任务由图像模型一体生成摄影、图解和文字，不固定字号、文字坐标或本地覆盖模板。AI只根据原图与资料整理待确认建议，缺失事实保持未知。美术设计每批最多4页，其余图片并发2，无生成后模型质检或自动付费重画。历史任务保留原提示词、确认状态与排版方式；自动化通过不代表真实视觉验收通过。

V5.2将每页解释与辅助画面绑定到实际文字，防止信息页退化成产品图加短标题；支持四步四图，并按实际内容选择代表样图。首次白底样图未获认可，详见[原因与修正](docs/detail-experience/content-density-correction.md)，视觉质量尚未通过验收。

完整电饭锅样图已按用户授权修订：保留原控制区并明确断电。v5.2.2将案例参考用于策划，生图使用商品图和已确认样图；新增本地照片分区、文字字重与圆角控制，解决文字压图。该次分区由人工设置，视觉质量仍待用户确认，详见[真实验收记录](docs/detail-experience/acceptance.md)。

V5 包含 [86/86套来源覆盖表](docs/detail-experience/coverage.md)、[与旧66条记录的同源核对](docs/detail-experience/source-deduplication.md)及[完整模板](docs/detail-experience/source-templates/)。2,797张源图按联系表逐页观察构图与模块，未逐字核验宣传。运行时只携带规则和模板，示范事实不移用。见 [V5说明](docs/detail-experience/v5-workflow.md)与[验收记录](docs/detail-experience/acceptance.md)；自动测试通过不等于成图质量通过。以下较早研究与 V4 记录保留为历史依据。

已补充8个案例的文案方法拆解，随检索结果提供表达方法与适用条件；系统提示词学习生活动作、审美偏好和图文互补。详见[文案研究](docs/commerce-reference-study.md)。

案例库已扩展为63个京东商品、32个品类标签及3个设计预览；200条研究目标尚缺137条，进度见[逐条清单](docs/commerce-research-200.md)。规则、来源、适用边界和反推提示词存入本地 SQLite 稀疏向量库，新任务按商品资料检索最多3条供规划与分镜参考，并保存任务快照。使用TF-IDF/余弦检索，不是神经语义embedding，不消耗API额度；详见[研究与建库说明](docs/commerce-reference-study.md)。本轮未生成新图。

电商规划与分镜接入[长详情案例方法库](docs/commerce-reference-study.md)：先按商品和购买问题选择表现方法，再落实构图、景别、文字落位和页面节奏。保留来源与适配边界，不把参考商品事实导入，不强制衬线体；采用内置研究库，不新增运行时搜索或付费调用。

细节取景以原图清晰度为限：素材不足时使用带轮廓的局部近景，不补造微孔、颗粒等纹理。只有标题与一条说明的页面优先采用连续摄影和直接排字，避免默认卡片分区；保留少字方向与必要参数。

文案创作流程改为先写购买角度、再核对事实。场景与外观页允许仅有短标题，副标题和正文按需省略，由场景、动作和特写表达；必要参数与使用限定集中保留在对应信息页。规划与分镜共用示例，保持材质部位边界，不增加模型阶段或自动重试。

文案规则更新：参考 [Humanizer-zh](https://github.com/op7418/Humanizer-zh/blob/main/SKILL.md)，取消固定字数和场景数量的扩写引导，按上下文处理空话与重复。每页先分配独立购买问题，不另设重复总结页；材质按部位归属，外观纹理不充当成分证据。规划及分镜保留具体信息、必要限定与品牌语气，已确认文案不自动重写。

生成流程已取消单图与整套模型质检，图片全部保存后即完成；继续任务只补全未生成图片，已有结果与已确认提示词保留。局部改图请求原文保留到最终生图提示词，避免改写时遗漏。详见[未发布更新](docs/releases/unreleased.md)。

电商规划更新：按“商品事实 → 消费者利益 → 视觉证明 → 本页新增决策价值”组织逐页卖点，对整套页面两两检查重复购买理由；缺口、来源及制作备注只保留在内部记录，不进入消费者文案。结合参考图转译高端商业风格与产品色彩 DNA，不复制参考品牌资产。规划和分镜均区分商品图与风格图；保留用户页数、画幅、完整参数、缺失信息补充及生图前提示词确认。已保存的规划与提示词继续复用，不自动重做。

源码更新：视觉分镜按自定义主图/详情图总数校验，页面下标必须完整且不重复。分镜失败后可明确确认可能再次计费并“仅重试视觉分镜”，复用已完成规划；成功后等待逐页提示词确认，不自动生成图片。

提示词预览与确认位于独立的 `/projects/[id]/prompts` 页面，保存后留在确认页，明确确认生成后进入最终图片预览页。待确认任务从原预览入口打开时会自动进入提示词确认页。

任务错误区分模型请求、结果查询与图片下载。模型请求结果不确定时需明确确认可能再次计费；“仅恢复已有图片（查询 / 下载）”只查询原任务或下载已保存地址，图片补齐后完成，仍有缺图则保持部分完成，不发起新的生图请求。

[简体中文](README.md) · [English](README.en.md) · [桌面版下载](https://github.com/ziguishian/MxPage/releases/latest) · [更新说明](docs/releases/v0.4.1.md) · [AI 文档索引](llms.txt)

[![Release](https://img.shields.io/github/v/release/ziguishian/MxPage)](https://github.com/ziguishian/MxPage/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Stars](https://img.shields.io/github/stars/ziguishian/MxPage?style=social)](https://github.com/ziguishian/MxPage)
[![Desktop release](https://github.com/ziguishian/MxPage/actions/workflows/desktop-release.yml/badge.svg)](https://github.com/ziguishian/MxPage/actions/workflows/desktop-release.yml)

**MxPage 是由灵矩绘境维护的开源 AI 电商图片工作台。** 上传商品参考图，补充商品事实，选择平台、语言与图片数量，即可制作商品主图、完整详情页长图和小红书图文，也可以批量翻译已有商品图片。支持本地部署及 Windows、macOS 桌面运行。

**适合电商运营、跨境卖家、设计师和自部署团队。** 商品参考图 → 内容与分镜 → 生成/编辑 → 多语言译图 → ZIP 或详情长图。源码采用 MIT 许可，模型调用使用自己的 API 账号并单独计费。

[下载 Windows / macOS 版](https://github.com/ziguishian/MxPage/releases/latest) · [查看真实案例](docs/examples/README.md) · [源码运行](#源码运行) · [常见问题](#常见问题) · [English guide](README.en.md)

| 你想完成什么 | 从哪里开始 | 得到什么 |
| --- | --- | --- |
| 制作商品主图和详情页 | 一键详情页，上传参考图和已知事实 | 主图、详情分屏、ZIP 与详情长图 |
| 批量处理多个商品 | 一键详情页 → 批量生成，按文件夹分组 | 每个商品独立作品与任务进度 |
| 翻译已有电商图片 | 详情页翻译，上传图片并选语言 | 译图、原图对照及下载文件 |
| 制作小红书图文 | 小红书图文，描述主题和张数 | 1–8 张竖版配图、标题、正文与标签 |

新建详情页使用 **V5 有界工作流**；历史 V4 保留原恢复方式，独立 Agent 工作台已移除。仓库源码的新功能可能尚未打包进最新 Release，安装包以对应版本说明为准。

历史 V4 的 `detail-page-patterns-v1` 策略快照与已确认提示词保持不变。V5 使用独立版本的行业路径、研究模块与逐页排版，保存在现有 JSON checkpoint，无数据库迁移。

## 主要功能

稳定性优化：任务记录区分失败、结果未确认和待查询；新单图/编辑/小红书异步任务支持查询原结果。图像选项按已知模型能力限制并标注证据。日志尾读与空闲轮询已优化。详见 [优化与验收范围](docs/optimization-acceptance.md)，自动回归使用模拟接口；另获授权的 CloseAI、EvoLink 真实调用覆盖单商品、批量详情、编辑、整套与独立翻译、小红书（历史验收曾包含已移除的 Agent 文件导出），具体模型和边界见[真实验收记录](docs/provider-live-acceptance.md)。




| 场景 | 功能 |
| --- | --- |
| 电商详情页 | 商品识别、购买价值规划、整套分镜、主图与详情图生成、手机样机预览 |
| 完整内容策划 | 需求与痛点、卖点与证据、场景、已知参数、使用说明和购买决策信息；未知事实先确认 |
| 多平台视觉 | 通用电商、淘宝/天猫、拼多多、抖音和小红书提示词，按类目与任务应用 |
| 批量处理 | 文件夹商品批次、全局任务队列、逐张保存、失败查看和继续操作 |
| 图片翻译 | 单张、多张、文件夹、多语言批量；独立进度与预览页，上传支持刷新续传和请求防重复，每套每种语言只保存一份结果；旧重复原图作品隐藏但保留原图对照；固定提示词，不运行商品规划 Agent |
| 编辑与交付 | 逐图编辑、历史版本、原图/译图对照、分图 ZIP、完整详情长图 |
| 监控 | 当前阶段、文本及每张图片耗时、API 费用与稳定性图表、人民币费用估算 |
| 用户中心 | 头像与用户名、最近 12 个月消耗热力图、模型配置、外观与关于页面 |

详情任务支持 **0–10 张头图、0–20 张详情图，两项不能同时为 0**。平台预设用于内容与视觉制作，不会自动发布到平台，也不导出商城网站。

## 软件截图

以下为 **2026-10-17 本地运行的 v0.3.0** 实际截图，仅展示首页和效果页。效果页使用最新的渐变色杯装蜡烛作品，可查看手机预览、逐图编辑、文本与每张图片耗时。

**首页 · 上传商品开始创作**

![MxPage v0.3.0 首页](docs/screenshots/v0.3.0/home.jpg)

<details>
<summary>效果页 · 手机预览、图片编辑与任务耗时（展开截图）</summary>

![MxPage v0.3.0 最新蜡烛作品效果页](docs/screenshots/v0.3.0/editor-phone.jpg)

</details>

[查看两张完整截图与拍摄说明](docs/screenshots/README.md)

## 实际生成案例

以下图片来自本地已生成的作品，保留原始画面与文案；展示文件只做等比缩放、压缩和按页面顺序拼接。每组均提供**商品原图、全部头图、分屏详情图和完整详情长图**，点击案例可查看大图。

### 最新本地作品

| 渐变色杯装蜡烛 | 香薰炉 | 木纹外观桌面雾化器 |
| --- | --- | --- |
| [![渐变蜡烛头图](docs/examples/gradient-candle/hero-1.jpg)](docs/examples/gradient-candle/README.md) | [![香薰炉头图](docs/examples/aroma-burner/hero-1.jpg)](docs/examples/aroma-burner/README.md) | [![木纹雾化器头图](docs/examples/wood-diffuser/hero-1.jpg)](docs/examples/wood-diffuser/README.md) |
| 4 张头图 + 6 屏详情 | 4 张头图 + 6 屏详情 | 3 张头图 + 4 屏详情 |
| [完整长图 · 1080 × 8640](docs/examples/gradient-candle/detail-long.jpg) | [完整长图 · 1080 × 8640](docs/examples/aroma-burner/detail-long.jpg) | [完整长图 · 1080 × 5760](docs/examples/wood-diffuser/detail-long.jpg) |

**渐变蜡烛 · 6 屏详情概览**

[![渐变蜡烛完整六屏详情概览](docs/examples/gradient-candle/detail-overview.jpg)](docs/examples/gradient-candle/detail-long.jpg)

**香薰炉 · 6 屏详情概览**

[![香薰炉完整六屏详情概览](docs/examples/aroma-burner/detail-overview.jpg)](docs/examples/aroma-burner/detail-long.jpg)

**木纹雾化器 · 4 屏详情概览**

[![木纹雾化器完整四屏详情概览](docs/examples/wood-diffuser/detail-overview.jpg)](docs/examples/wood-diffuser/detail-long.jpg)

这三组作品使用 `gpt-6-luna` 与 `gpt-image-2.5-flare`，请求画质为 `auto`。记录保留 `PARTIAL` 质检状态；部分规格来自用户选中的模型候选，属于演示输入，不能作为实测商品参数。案例页保留具体来源和待核对项。

### 茶器与马克杯长图

| 金棕纹理带盖茶器 | 马克杯 · 完整内容重测 | 马克杯 · Round2 |
| --- | --- | --- |
| [![茶器头图](docs/examples/tea-set/hero-1.jpg)](docs/examples/tea-set/README.md) | [![马克杯完整重测头图](docs/examples/mug-complete/hero-1.jpg)](docs/examples/mug-complete/README.md) | [![马克杯 Round2 头图](docs/examples/mug-round2/hero-1.jpg)](docs/examples/mug-round2/README.md) |
| 3 张头图 + 8 屏详情 | 3 张头图 + 8 屏详情 | 3 张头图 + 4 屏详情 |
| [完整长图 · 1080 × 11520](docs/examples/tea-set/detail-long.jpg) | [完整长图 · 1080 × 11520](docs/examples/mug-complete/detail-long.jpg) | [完整长图 · 1080 × 5760](docs/examples/mug-round2/detail-long.jpg) |

<details>
<summary>展开茶器与马克杯的详情页概览</summary>

**茶器 · 8 屏：需求、外观卖点、纹理、结构、场景、搭配、已知信息与收尾。**

[![茶器八屏详情概览](docs/examples/tea-set/detail-overview.jpg)](docs/examples/tea-set/detail-long.jpg)

**马克杯完整重测 · 8 屏：沿用暖木与奶油棕风格，展开正文、局部说明、场景和信息表。**

[![马克杯八屏完整详情概览](docs/examples/mug-complete/detail-overview.jpg)](docs/examples/mug-complete/detail-long.jpg)

**马克杯 Round2 · 4 屏：保留早期场景与配色版本，便于比较内容展开前后的差异。**

[![马克杯 Round2 四屏详情概览](docs/examples/mug-round2/detail-overview.jpg)](docs/examples/mug-round2/detail-long.jpg)

</details>

这三组实测使用 `gpt-6-luna` 与 `gpt-image-2.5-flare` 的 `low` 画质。它们展示实际输出，不代表全部通过商品一致性或文案验收。[全部案例、原图与来源说明](docs/examples/README.md)。

## 下载与首次使用

在 [GitHub Releases](https://github.com/ziguishian/MxPage/releases/latest) 选择对应系统：

| 系统 | v0.4.1 文件 | 使用方式 |
| --- | --- | --- |
| Windows x64 安装包 | `MxPage-0.4.1-windows-x64.exe` | 运行安装向导 |
| macOS Apple Silicon 磁盘映像 | `MxPage-0.4.1-macos-arm64.dmg` | 打开后将 MxPage 拖入「应用程序」 |
| Windows x64 | `MxPage-0.4.1-windows-x64.zip` | 完整解压后运行 `MxPage.exe` |
| macOS Apple Silicon | `MxPage-0.4.1-macos-arm64.zip` | 解压打开 `MxPage.app`，也可移到“应用程序” |
| macOS Intel | `MxPage-0.3.2-macos-x64.zip` | 解压打开 `MxPage.app`，也可移到“应用程序” |

绿色包包含 Electron 和本地服务，**无需安装 Node.js**。不要单独复制 EXE 或移动 `.app` 内部文件。免安装不代表数据跟随程序目录移动：

- Windows 数据：`%APPDATA%/MxPage/`。
- macOS 数据：`~/Library/Application Support/MxPage/`。
- 更新前退出应用、备份数据目录，再替换程序文件。
- 包没有商业代码签名或 Apple 公证；macOS 使用 ad-hoc 签名。系统可能要求确认来源，Release 提供 `SHA256SUMS.txt` 校验文件。

首次运行：

1. 左下角头像 → **API 配置**，填写自己的 OpenAI 兼容服务地址与 API Key。
2. 使用探测入口发现模型并检查连接。点击“仅刷新模型列表”可单独读取目录。CloseAI 的图像选项还包括模型广场公布的型号，密钥目录缺少的条目会标注来源。
3. 模型选择自动保存，新任务按文本、识图、生成和编辑角色使用已选模型；已有任务保留原设置，不自动换模。模型 ID 来自服务发现结果。文本与识图优先官方 Responses，自动识别中转站的协议和 JSON 格式，无需手动配置兼容模式；正式请求失败不隐式重发。详见[中转站兼容说明](docs/provider-compatibility.md)。
4. 上传参考图和已知商品事实。补充信息逐题弹窗，提供三个具体候选和自行填写；候选须由用户确认，未知尺寸不自动视为实测值。规格表支持题目中统一声明单位；候选校验失败会显示具体原因，已有有效候选无需重新生成。
5. 先用少量图片、`low` 质量验证费用与效果，再扩大规模。API Key、额度和模型费用由用户自行提供。

图像质量、尺寸、格式和背景等参数按所选模型能力调整；发现模型不等于已经实测网关支持所有参数。

主图和详情图均可选 0，只生成另一类图片；两项不能同时为 0。单商品和批量共用此校验，保存、重新打开及重新生成保留 0。

CloseAI 根地址与 `/v1` 地址支持在模型设置中直接选择 GPT Image 2.6、2.5、2、1.5、1 mini 和 DALL·E 系列。标为“CloseAI 广场（密钥未列出）”的型号需手动选择，权限由 CloseAI 在实际调用时判定。GPT Image 使用标准 Images 接口。Claude 和 Gemini 原生协议分别走 `/anthropic` 和 `/google`。

模型列表返回 401 表示服务商未接受当前密钥，403 表示访问被拒绝；本地缺少密钥会单独提示且不发送上游请求。刷新或保存失败保留原浏览器凭据，更换服务地址不复用上一服务的密钥。可用“仅刷新模型列表”检查目录访问，无需调用模型。

商品识别等业务操作缺少浏览器密钥时返回明确的配置提示（400），不再显示笼统的 500；商品配置页提供密钥配置入口。不同浏览器、设备及 `localhost` / `127.0.0.1` 地址的浏览器存储互不共享。

模型目录中的 Gemini Image / Nano Banana 支持以图片加指令进行编辑，因此可用于图像编辑和翻译；这不代表支持蒙版修补。能力识别保留服务商原始模型 ID，不补造目录中缺失的模型。

小红书任务独立解析 1–8 张竖版配图数量（未指定时为 5 张），要求中可写“8 张”或“8 页”，“第一张”“最后一页”等页序描述不会当成总数量。启动失败原因持续显示，修正后可继续原项目；标题、正文与标签随检查点保存。

小红书新任务内置编辑式信息图、深色系统杂志、摄影生活杂志、留白知识手册和温暖线描故事五类排版提示词，按主题选择，用户指定风格优先。规划阶段控制每页内容密度，分镜阶段统一配色、字体、边距，并为封面、流程、对比等内容安排不同构图；不增加模型调用步骤。规则随任务保存，旧任务继续使用原提示词。结果以缩略图总览展示，点击进入大图画廊，支持方向键翻页、缩略图跳页、原尺寸查看、单页下载及 ZIP 下载。

文本与识图自动兼容 Responses、Chat Completions、Anthropic Messages 和 Gemini 原生接口，用户无需选择协议。图像保留标准 Images 与既有 Gemini 路径，并按 EvoLink 官方参数描述支持 GPT Image、Seedream、Nano Banana、Qwen Image 等系列的异步接口。已成功的调用方式优先保留，新任务保存各模型协议及参数快照；刷新模型列表不丢失兼容记录。详情页和批量翻译保存上游任务编号，查询中断后继续只查询原任务。业务失败不换接口重发。专用操作和未描述的私有接口仍有支持边界，详见[兼容说明](docs/provider-compatibility.md)。自动回归使用模拟上游；另行真实调用仅覆盖[验收记录](docs/provider-live-acceptance.md)列出的模型和操作。

## V4 工作流

```text
PREPARE → PLAN → WAITING_INPUT（需要确认时）→ ART_DIRECTION
        → WAITING_PROMPTS（预览、修改并确认每页提示词）
        → GENERATE（只补全未生成图片）
        → COMPLETED / PARTIAL / FAILED
```

- **生成前确认**：新建单商品和批量详情任务在分镜完成后暂停，所有图片的实际生图提示词在同一页展开。可连续修改、统一保存和确认，确认后才生图；刷新、停止和继续保留已保存的修改。重复确认不重复派发，旧任务维持原恢复方式，小红书流程不受影响。
- **程序调度**：模型返回规划和分镜 JSON；首张 HERO 完成后处理其余图片，并发上限为 2。
- **本地排版**：以 `textBlocks[].text` 为正文来源，自动同步换行，保留参数、数字、单位和表格；自然润色不触发整套重做。
- **按检查点继续**：复用完成的规划、分镜和图片；请求前记录 ID，心跳租约防止重复执行者覆盖状态。
- **不确定请求不自动重试**：超时、断网、无效响应可能已经计费，需用户明确授权重试。停止阻止后续调度，已发出的请求收尾并保存结果。
- **只补全失败图片**：取消单图与整套模型质检，所有图片已保存即完成。旧质检超时和不通过记录不再阻塞任务，已有图片不因恢复而重画。

补充选项、手动编辑和明确重试会增加调用次数。详见 [V4 恢复与可靠性](docs/workflow-v4-reliability.md)。

商品规划等待完整响应的上限为 180 秒；HTTP 200 或流开始不代表规划已完成。超时会暂停并保留不确定请求，需在任务详情明确重试，不自动重新提交。

## 源码运行

需要 Git、**Node.js 24** 和 npm。

```bash
git clone https://github.com/ziguishian/MxPage.git
cd MxPage
npm ci
```

复制 `.env.example` 为 `.env`：PowerShell 使用 `Copy-Item .env.example .env`，macOS/Linux 使用 `cp .env.example .env`。设置自己的 `APP_SECRET` 后执行：

```bash
npm run prisma:generate
npm run prisma:migrate
npm run docs:sync
npm run dev
```

访问 `http://localhost:3000`。默认数据库位于 `prisma/dev.db`，图片和日志位于 `storage/`。生产运行使用 `npm run build`、`npm start`；先停止占用同一 `.next` 的开发服务。桌面构建使用独立 `.next-desktop`。

重复执行启动命令会复用同项目的服务；其他程序占用端口时明确报错，不自动换端口、不清理缓存。默认监听 `127.0.0.1:3000`，可显式传入 `--hostname` / `--port`。翻译上传断点保存在当前浏览器的 IndexedDB 中，清除站点数据会移除尚未提交的本地草稿。

| 配置 | 用途 |
| --- | --- |
| `DATABASE_URL` | SQLite 文件位置 |
| `STORAGE_ROOT` | 图片、资产和监控记录目录 |
| `APP_SECRET` | 本地应用密钥，真实值不要提交 |
| `LOCK_BASE_URL` | 私有部署的固定模型网关，也兼容旧变量别名 |
| `NEXT_PUBLIC_SITE_URL` | 可选公开域名，仅用于品牌元数据；不会将工作区变成公开官网，本地使用留空 |

这是个人本地工作台，公网共享前需配置访问控制、TLS 和数据隔离。`robots.txt` / `noindex` 是搜索提示，不是访问权限控制。

## 开发、测试与打包

```bash
npm test                 # 隔离数据库与模拟 Provider，不调用付费模型
npm run test:detail      # 工作流、恢复和排版重点测试
npm run typecheck
npm run build:desktop
npm run dist:green       # Windows 本机打包 x64 ZIP
npm run dist:mac         # macOS 本机打包当前架构 ZIP
npm run smoke:desktop   # 包内 SQLite、Prisma、sharp 与页面冒烟验证
```

[发布流水线](.github/workflows/desktop-release.yml)后续只在原生 Windows x64 和 macOS Apple Silicon 环境构建并验证，全部通过后发布EXE、DMG、两个 ZIP 与 SHA256 校验文件。v0.3.2 已启动的 Intel Mac 构建仍按原流程完成，后续不再提供新 Intel Mac 包。开发者数据库、密钥、测试输出和生成报告不进入发布包。

```text
app/                    页面与 API
components/             编辑器、手机预览、设置、监控和队列
lib/detail-runs/        V4 状态机、请求账本、检查点、租约和排版
lib/translation/        独立固定提示词翻译
lib/ai/                 Provider 适配与场景提示词
lib/monitor/            用量、计费、热力图和耗时
prisma/                 数据模型与迁移
desktop/                Electron 与本地服务启动
tests/                  隔离的单元及流程测试
```

代码助手应先读 [AGENTS.md](AGENTS.md)。[llms.txt](llms.txt) 是产品事实与文档索引，`npm run docs:sync` 同步到应用的 `/llms.txt`。历史设计文档继续保留，以当前代码、测试和 V4 文档为准。

## 费用、数据与限制

- 软件开源不代表模型免费。文本、图像生成、编辑、翻译与明确重试可能产生 Provider 费用。
- 监控区分接口金额、按用量估算、粗估和未计价记录。界面显示人民币，汇率和单价可编辑，不是实时结算账单。见[计费说明](docs/api-billing.md)。
- API Key 默认在当前浏览器本地存储，请求时传给本地服务，不存入项目数据库；桌面与普通浏览器的配置互相独立。
- 数据可保存在本地，但生成所需图片和描述会发送至配置的模型服务；不是完全离线生成器。
- 需人工核对商品外观、文案、翻译、参数和营销说法。选中的模拟候选保留来源记录，不能据此宣称实测、认证或未经核实的销售承诺。
- 旧工作流只保留查看/导出，不迁移到 V4；需要新流程请创建新任务。沿用现有 SQLite 模型和 API 路径。

## 常见问题

### MxPage 是免费的 AI 电商详情页生成器吗？

源码采用 MIT 许可，可以自行部署。AI 模型调用不免费赠送额度：商品识别、规划、生图、编辑和翻译可能由你配置的服务商收费。先用一张图片验证模型、费用和效果，再增加数量。[计费说明](docs/api-billing.md)。

### 能只生成商品主图，或者只生成详情图吗？

可以。详情任务支持 0–10 张主图和 0–20 张详情图，合计至少一张。小红书独立支持 1–8 张竖版配图，默认五张。

### 支持哪些模型服务？需要手动选协议吗？

填写服务地址与现有 API Key，发现模型并保存各角色默认值即可。文本/识图自动兼容 Responses、Chat Completions、Anthropic Messages 和 Gemini。图像支持标准 Images、Gemini 与已描述的 EvoLink 异步接口。CloseAI 支持手动选用模型广场型号，具体权限由当前密钥决定。[兼容边界](docs/provider-compatibility.md)与[真实验收范围](docs/provider-live-acceptance.md)单独记录。

### 图片翻译会重新规划整套详情页吗？

不会。翻译使用独立的固定提示词流程，提供原图与译图对照。商品编辑、翻译和导出结果仍应人工核对，不能承诺像素完全一致或文案永不出错。[翻译流程](docs/translation-workflow.md)。

### 断线、超时后会重复扣费吗？

已完成步骤按检查点复用。已保存上游任务编号时继续查询原任务；结果不确定的请求不会自动重发，需明确处理后再继续。模型费用最终以服务商账单为准。[恢复规则](docs/workflow-v4-reliability.md)。

### 本地部署是否意味着图片完全不出电脑？

不是。作品和数据库可保存在本地，生成所需的图片与描述仍发送给你配置的模型服务。密钥保存在当前浏览器，请求时提供给本地服务；不同浏览器及 `localhost` / `127.0.0.1` 不共享该配置。缺少密钥时先到设置页填写，不要反复提交。

### 能自动发布到淘宝、小红书，或者直接控制电脑吗？

平台预设用于生成图片和文案，不自动发布到商家账号。独立 Agent 工作台与桌面控制已移除，当前仅保留商品图文相关流程。

## 文档与反馈

上传断点仅更新进度，原图在 IndexedDB 中只保存一次，兼容已有草稿。作品列表使用按需生成的 WebP 缩略图，原图、译图和导出保持原尺寸。运行 `npm run test:all` 可执行完整回归，见[浏览器回归](docs/browser-regression.md)。

设置 → 数据管理支持本地数据库与素材备份、校验预览后恢复缺失作品，以及回收站还原；恢复保留已有作品，不覆盖新修改。原图上传增加大小、格式与像素校验，详见[数据管理](docs/data-management.md)。

翻译结果完成后停止定时刷新，切回页面时同步一次；全局队列空闲时每 30 秒检查，页面隐藏时暂停。作品封面优先使用按页面顺序选中的译图或生成结果，尚未出图时使用原图，原图对照和历史素材保持可用。

[更新说明](docs/releases/v0.4.1.md) · [恢复与可靠性](docs/workflow-v4-reliability.md) · [批量翻译](docs/translation-workflow.md) · [任务队列](docs/global-task-queue.md) · [计费](docs/api-billing.md) · [案例](docs/examples/README.md) · [问题反馈](https://github.com/ziguishian/MxPage/issues)

反馈请附版本、复现步骤与脱敏错误，不要提交 API Key 或私人商品资料。   

## 品牌与许可

**灵矩绘境 · MxPage（MatrixInspire）** · Copyright © 2026 灵矩绘境。源码采用 [MIT](LICENSE)；素材及生成结果仍需遵守各自的权利与模型服务条款。

### 交流社区

<img width="360" alt="MxPage 交流二维码" src="https://github.com/user-attachments/assets/028cfd0b-a813-4655-9b49-aa9ab6619c7d" />


---

## Contributors

Thanks to everyone who contributes to MxPage.

<a href="https://github.com/ziguishian/MxPage/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=ziguishian/MxPage" alt="Contributors" />
</a>

Contributions of all kinds are welcome, including bug reports, feature requests, code improvements, documentation, and feedback.

If you find MxPage useful, consider giving it a ⭐ on GitHub and sharing it with others.

## ⭐ Star History
[![Star History Chart](https://api.star-history.com/svg?repos=ziguishian/MxPage&type=Date)](https://star-history.com/#ziguishian/MxPage&Date)


