import type { CreativeStrategy, PageDirection, ProductBrief } from "../lib/detail-runs/v5/contracts";
import { pageSlots } from "../lib/detail-runs/v5/strategy";
export const brief: ProductBrief = { identity:"测试电饭煲",category:"kitchen_appliances",subcategory:"电饭煲",targetUsers:["家庭"],benefits:["餐食准备"],facts:[{id:"capacity",label:"容量",value:"约 4 L（以说明书为准）",sourceId:"description",use:"specification"}],visualConstraints:["白色圆角机身，黑色顶盖"],forbiddenClaims:["不虚构加热结构"],missingFields:[] };
export function strategy(hero=3,detail=4): CreativeStrategy {
  return { narrative:"食物结果到使用选择",visualSystem:{identity:"白色圆角黑盖电饭煲",palette:["#FAF8F3","#242826"],lighting:"左侧柔光",materials:"真实哑光机身",typography:"清晰分层",signature:"暖白留白与局部放大"},pages:pageSlots(brief.category,hero,detail).map((s,i)=>({...s,buyerQuestion:`独立购买问题 ${i}`,conclusion:`页面结论 ${i}`,factIds:[],visualType:i%2 ? "macro":"scene",layout:i%2 ? "left":"top",mainVisual:"产品与使用关系",supportingModules:i%2 ? ["局部特写"]:[],substitutionReason:"无内部结构资料，采用可见外观"})) };
}
export function direction(index:number): PageDirection {
  const notes=["食材在备餐区集中准备", "碗盘在餐桌上分组摆放", "选择前核对产品资料与使用需求"];
  const visuals=["左下食材与备餐台面的俯视关系", "中下餐桌与餐具的准备场景", "右下产品外观与资料卡的选择关系"];
  return { index,referencePolicy:"product-and-approved-sample",subject:"白色电饭煲",camera:"三分之四角度",productScale:"主体占画面55%",composition:"右侧整机，左侧文字与局部放大",scene:"暖白厨房",lighting:"柔和侧光",materials:"外壳真实反射",readingOrder:"标题到产品再到局部",supportingModules:visuals,avoid:["无新增文字"],contentUnits:notes.map((answer,i)=>({id:`unit-${i}`,buyerQuestion:["食材在哪里准备？","餐具如何准备？","选择时先看什么？"][i],answer,visual:visuals[i],factIds:[],textBlockIds:[`note-${i}`]})),textBlocks:[{id:"title",role:"headline",text:"为每一餐留出从容",factIds:[],step:null,x:5,y:5,width:90,height:12,fontSize:36,color:"#252525",background:null,align:"left"}, {id:"explanation",role:"body",text:"从备餐台面到餐桌，让食材与餐具各有位置",factIds:[],step:null,x:5,y:22,width:90,height:10,fontSize:24,color:"#252525",background:null,align:"left"}, ...notes.map((text,i)=>({id:`note-${i}`,role:"label" as const,text,factIds:[],step:null,x:5,y:70+i*8,width:90,height:6,fontSize:24,color:"#252525",background:null,align:"left" as const}))] };
}
