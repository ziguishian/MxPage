# 生成案例

## 最新实测 · 卧式吸尘器

一张参考图生成 4 张头图和 8 张详情。下方可对照整机、集尘盒、软管连接和地刷使用场景。

[![卧式吸尘器案例节选](canister-vacuum/preview.jpg)](canister-vacuum/README.md)

[查看整套 12 张与商品原图](canister-vacuum/README.md) · [八屏详情长图](canister-vacuum/detail-long.jpg)

以下八组案例各有三张头图、四张详情及按页序拼接的长图。

## MxPage 实测

四款原创商品各完成一次七页出图，四组共 28 张。原始导出文件已按实测记录校验，展示图仅做等比缩放与 JPEG 压缩。

![四个实测案例的头图](v0.4.1/workflow-preview.jpg)

| 商品 | 可以对照的细节 | 详情预览 |
| --- | --- | --- |
| [柠檬黄折臂台灯](v0.4.1/lamp/README.md) | 折臂和转轴如何连接 | [四屏长图](v0.4.1/lamp/detail-long.jpg) |
| [梅紫色月牙斜挎包](v0.4.1/bag/README.md) | 月牙轮廓与肩带走向 | [四屏长图](v0.4.1/bag/detail-long.jpg) |
| [钴蓝色头戴式耳机](v0.4.1/headphones/README.md) | 耳罩外壳与耳垫 | [四屏长图](v0.4.1/headphones/detail-long.jpg) |
| [松绿色机械厨房计时器](v0.4.1/timer/README.md) | 表盘刻度与旋钮 | [四屏长图](v0.4.1/timer/detail-long.jpg) |

[跟随台灯案例操作](../screenshots/README.md)

## 畅销品类创作示例

选题参考 IKEA、OXO 和 Manduka 官方畅销标记。每组从原创无品牌商品图出发，由图像模型直接绘制头图和详情组图，再拆成独立页面。榜单标记属于链接中的在售商品，示例商品为虚构设计。

![四个原创案例的头图](v0.4.1/category-preview.jpg)

| 商品 | 可以对照的细节 | 详情预览 |
| --- | --- | --- |
| [番茄红三层收纳推车](v0.4.1/cart/README.md) | 三层浅篮和移动收纳 | [四屏长图](v0.4.1/cart/detail-long.jpg) |
| [薄荷绿手摇沙拉沥水器](v0.4.1/spinner/README.md) | 摇柄、内篮与外碗 | [四屏长图](v0.4.1/spinner/detail-long.jpg) |
| [陶橙色纹理瑜伽垫](v0.4.1/yoga/README.md) | 垫面纹理与收卷 | [四屏长图](v0.4.1/yoga/detail-long.jpg) |
| [靛蓝包边编织餐垫](v0.4.1/placemat/README.md) | 同心织纹与靛蓝包边 | [四屏长图](v0.4.1/placemat/detail-long.jpg) |

## 2026 年 10 月案例存档

直接取自用户本地作品的当前图片版本，均在 2026-10-17 生成。保留上传原图、所有头图及详情页，长图仅拼接 DETAIL，不包含手机外框或轮播头图。

| 案例 | 头图 / 详情 | 请求画质 | 完整长图 |
| --- | --- | --- | --- |
| [渐变色杯装蜡烛](gradient-candle/README.md) | 4 / 6 | auto | [1080 × 8640](gradient-candle/detail-long.jpg) |
| [香薰炉](aroma-burner/README.md) | 4 / 6 | auto | [1080 × 8640](aroma-burner/detail-long.jpg) |
| [木纹外观桌面雾化器](wood-diffuser/README.md) | 3 / 4 | auto | [1080 × 5760](wood-diffuser/detail-long.jpg) |

[![渐变蜡烛六屏详情](gradient-candle/detail-overview.jpg)](gradient-candle/README.md)

[![香薰炉六屏详情](aroma-burner/detail-overview.jpg)](aroma-burner/README.md)

[![木纹雾化器四屏详情](wood-diffuser/detail-overview.jpg)](wood-diffuser/README.md)

模型记录为 `gpt-6-luna` / `gpt-image-2.5-flare`；`auto` 是请求参数，不表示具体输出等级。三组均保留 `PARTIAL` 状态，不能将“图片全部生成”理解为“全部质检通过”。尺寸、材质等部分输入来自用户确认的模型推测选项，案例展示不构成实测规格或使用安全依据。各组的 `generation.json` 只保留标题、模型、页数、生成状态与检查摘要，不包含密钥、服务地址或请求日志。

## 茶器与马克杯完整实测

| 案例 | 头图 / 详情 | 请求画质 | 完整长图 |
| --- | --- | --- | --- |
| [金棕纹理带盖茶器](tea-set/README.md) | 3 / 8 | low | [1080 × 11520](tea-set/detail-long.jpg) |
| [马克杯 · 完整内容重测](mug-complete/README.md) | 3 / 8 | low | [1080 × 11520](mug-complete/detail-long.jpg) |
| [马克杯 · Round2](mug-round2/README.md) | 3 / 4 | low | [1080 × 5760](mug-round2/detail-long.jpg) |

均使用 `gpt-6-luna` / `gpt-image-2.5-flare`。每个案例页都提供原图、所有头图、完整长图与逐屏文件。Round2 和完整重测是同一商品的不同内容版本，保留作对照，不将它们计为两种不同商品。

[![茶器八屏详情](tea-set/detail-overview.jpg)](tea-set/README.md)

[![马克杯完整重测八屏详情](mug-complete/detail-overview.jpg)](mug-complete/README.md)

## 2026-10-01 历史案例

以下为早期版本保留的精选图，与上方最新作品分别记录。

## 陶瓷杯 · 应用实际生成

4 张头图和 6 张详情图，展示暖色摄影、字号层级、场景与局部标注的交替，以及产品信息页收尾。

![整套概览](ceramic-mug/overview.jpg)

| 页面 | 画面任务 | 文件 |
| --- | --- | --- |
| 头图 1 | 日常饮品主张与商品识别 | [01.jpg](ceramic-mug/01.jpg) |
| 头图 2 | 手持场景与把手握持 | [02.jpg](ceramic-mug/02.jpg) |
| 头图 3 | 双色搭配与桌面氛围 | [03.jpg](ceramic-mug/03.jpg) |
| 头图 4 | 饮品时刻纯摄影 | [04.jpg](ceramic-mug/04.jpg) |
| 详情 1 | 陶瓷材质局部 | [05.jpg](ceramic-mug/05.jpg) |
| 详情 2 | 把手结构与握持位置 | [06.jpg](ceramic-mug/06.jpg) |
| 详情 3 | 敞口与饮用场景 | [07.jpg](ceramic-mug/07.jpg) |
| 详情 4 | 双色局部标注 | [08.jpg](ceramic-mug/08.jpg) |
| 详情 5 | 人物使用场景 | [09.jpg](ceramic-mug/09.jpg) |
| 详情 6 | 已知产品参数收尾 | [10.jpg](ceramic-mug/10.jpg) |

这是一次实际生成示例，不是效果保证。成套图仍需人工核对商品细节、文字和上下衔接；没有提供的容量或尺寸不应根据画面推算。

## 护肤品 · 应用实际生成的摄影图

从最近护肤品任务中选取的纯摄影头图，展示青绿包装、玻璃布景和定向光线。此处展示一张摄影图，不将整套任务标为已通过视觉验收。

![护肤品摄影](skincare-photography.jpg)

## 榴莲 · 提示词排版预览

这张图来自排版改进时的单张设计验收：使用生产提示词编译器整理画面、最终文字与排版要求，再由图像模型生成预览。它不是应用网关自动完成的一整套商品页。

重点观察语义分行、标题与辅助文案比例、衬线字形、文字留白和商品摄影的关系。“云南产地”“重量300g”为该测试输入中的文字，不应推广为其他商品的事实。

![榴莲排版预览](durian-typography-preview.jpg)

图片中商品标识属于各自权利人，案例展示不代表品牌合作或背书。外部风格参考与这些生成案例分开存放，见 `public/ecommerce-references/`。
