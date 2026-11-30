import type { CreativeStrategy, PageDirection, ProductBrief } from "../../lib/detail-runs/v5/contracts";

// Development demonstration only. Source: 电饭锅示范提示词.md and reference page 07.
// Never imported by runtime research or product-fact extraction.
export const riceDemoBrief: ProductBrief = {
  identity:"演示产品 MoriCook S1 电饭煲",category:"kitchen_appliances",subcategory:"电饭煲",
  targetUsers:["演示家庭餐食场景"],benefits:["演示加热路径与餐食结果的关系"],
  facts:[{id:"heat",label:"示范加热设定",value:"底部加热，环流导热，均匀受热",sourceId:"demo-fixture:rice",use:"principle"}],
  visualConstraints:["暖象牙圆角机身，深炭色盖，香槟金盖柄与装饰边，小型琥珀色显示屏"],forbiddenClaims:["演示设定不能用于真实商品宣传","不生成效率百分比、认证或实验数据"],missingFields:[],
};
export const riceDemoStrategy: CreativeStrategy = {
  narrative:"从加热位置到导热路径，再到米饭受热关系",
  visualSystem:{identity:riceDemoBrief.visualConstraints[0],palette:["#F3E8D8","#352719","#DC631E"],lighting:"暖色厨房侧光，产品有真实接触阴影",materials:"象牙色外壳、炭色上盖、香槟金装饰和米粒纹理",typography:"大标题、解释条、分区标签和短说明",signature:"橙色路径贯穿主原理图和底部三个过程特写"},
  pages:[{index:0,kind:"DETAIL",role:"加热原理",buyerQuestion:"热量如何作用于米饭？",conclusion:"从底部热源到环流导热，再到米饭受热",factIds:["heat"],visualType:"diagram",layout:"grid",mainVisual:"主体半剖示意占中部，热流箭头连接底部热源、内胆周围与米饭；仅表达示范设定",supportingModules:["底部加热特写","环流导热路径","米粒与受热关系"],substitutionReason:"这是明确标注的演示fixture"}],
};
const captions=["热量从底部进入内胆", "沿示范路径展示热量流向", "以米粒特写解释受热关系"];
const labels=["底部加热","环流导热","均匀受热"];
const visuals=["左下约三成宽：底部热源与上升箭头", "中下约三成宽：内胆周围的环流箭头", "右下约三成宽：米粒微距与受热关系，不作测试证据"];
const block=(id:string,text:string,x:number,y:number,width:number,height:number,role:"headline"|"label"|"body",fontSize:number)=>({id,text,x,y,width,height,role,fontSize,factIds:["heat"],step:null,color:"#352719",background:null,align:"left" as const});
export const riceDemoDirection: PageDirection = {
  index:0,subject:riceDemoBrief.visualConstraints[0],camera:"正面略俯视，主原理图与底部局部清楚分层",productScale:"主机占中部画宽八成；底部三个特写各约三成宽",composition:"标题区约18%，主原理图约50%，下部三个过程模块约26%，外围保持安全留白",scene:"暖色厨房与木质台面",lighting:"左侧柔光加橙色示意路径，金色盖柄保留真实反射",materials:"遵循演示产品外观，米粒自然，不油亮",readingOrder:"主张与解释→主原理图→底部热源、导热路径、米粒关系",supportingModules:visuals,
  contentUnits:captions.map((answer,i)=>({id:`process-${i}`,buyerQuestion:["热量从哪里进入？","热量如何流动？","最终解释什么关系？"][i],answer,visual:visuals[i],factIds:["heat"],textBlockIds:[`caption-${i}`]})),
  textBlocks:[block("headline","立体环流加热",5,4,90,9,"headline",46),block("explanation","从热源、导热路径到米饭受热，逐层看清",5,15,90,6,"body",26),...labels.flatMap((text,i)=>[block(`label-${i}`,text,4+i*32,75,28,5,"label",26),block(`caption-${i}`,captions[i],4+i*32,82,28,12,"body",22)])],
  avoid:["禁止将演示热流作为真实测试","无新增图片文字；全部标题、标签和说明由本地排版","辅助图不能退化为三个相同的整机缩略图"],
};
