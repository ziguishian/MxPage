import { z } from "zod";
import type { ProductBrief } from "./contracts";

export const PRODUCT_IDENTITY_VERSION = "product-identity-v1";
export const viewNames = { front:"正面", side:"侧面", back:"背面", top:"顶部", perspective:"斜侧面", detail:"局部", unknown:"无法判断" } as const;
export const sourceViewSchema = z.object({ assetId:z.string(), views:z.array(z.enum(["front","side","back","top","perspective","detail","unknown"])).min(1).max(7) });
export type SourceView = z.infer<typeof sourceViewSchema>;
export type ProductIdentity = {
  version:string; revision:number; sourceViews:SourceView[]; mode?:"generated"|"provided";
  prompt?:string; assetId?:string; authorizedAt?:string; approvedAt?:string;
  sourceAssetIds?:string[]; lockedFeatures?:string[]; inferredViews?:string[];
  history?:Array<{revision:number;assetId?:string;prompt?:string}>;
};
export function normalizeSourceViews(views:SourceView[]|undefined, ids:string[]) {
  return ids.map(assetId=>({assetId,views:[...new Set(views?.filter(v=>v.assetId===assetId).flatMap(v=>v.views) || [])]}))
    .map(v=>({...v,views:v.views.length?v.views:["unknown" as const]}));
}
export function needsThreeViewCard(views:SourceView[]) {
  // Several uploads of one angle are still one view. Detail crops are not new views.
  return new Set(views.flatMap(v=>v.views).filter(v=>v!=="detail" && v!=="unknown")).size < 2;
}
export function identityCardPrompt(brief:ProductBrief) {
  return `为当前商品制作一张产品角色卡，横向三等分，按从左到右排列正视、侧视、背视三视图。不是广告海报，不出现标题、参数、编号或场景道具。
最高优先级：输入商品原图。准确复制其轮廓、长宽高比例、颜色、盖柄、按钮数量与相对位置、屏幕、接口、接缝和原有标识。三幅是同一件商品在相同状态下转动观察，等比例、同一相机高度、中性白底和均匀柔光，不随角度重新设计商品。
商品身份：${brief.identity}。
已知外观：${brief.facts.filter(f=>f.use==="appearance").map(f=>`${f.label}：${f.value}`).join("；")}。
必须保持：${brief.visualConstraints.join("；")}。
原图不可见的侧面或背面只做最少的连续外壳推导，不增添按钮、接口、风口、线缆、铭牌、刻度、内部零件或配件。不要把正面操作面板复制到背面。推导视图不是实物测量或结构证据，供用户确认造型一致性；不生成剖面、爆炸结构或新功能。
商品本身已有印字保持位置；原图中商品外的广告文案、促销图形、食物和包装道具全部排除。产品完整入画、不裁切，三个视图之间留足空白。`;
}
export function identityReferenceInstruction(originals:number, identity?:ProductIdentity, hasStyle=false) {
  return `参考顺序与优先级：前${originals}张为商品原图，是商品身份的最高依据。${identity?.assetId?"接下来一张是用户已确认的三视图角色卡，只补充一致的外观角度；与原图冲突时服从原图。角色卡的推导侧背面不能作为真实结构、性能、配件或参数来源。":""}${hasStyle?"最后一张是本商品已确认样图，仅参考色彩、光线和材质表现，不能修改商品身份。":""}保留原图按钮数量、布局、屏幕、盖柄和标识；操作需要触碰原图已有部位，不为动作添加按键。不可见或未确认的结构不画成事实。`;
}
