import type { CreativeStrategy } from "../lib/detail-runs/v5/contracts";
import type { PageEditorial } from "../lib/detail-runs/v5/editorial";
export function withEditorial(strategy:CreativeStrategy){
 const details:Array<[string,PageEditorial["contentForm"],PageEditorial["chapter"]]>=[
  ["D1","promise","attention"],["D2","mechanism","proof"],["D7","detail","proof"],["D9","comparison","proof"],
  ["D10","scene","experience"],["D15","sequence","experience"],["D16","sequence","experience"],["D20","closing","decision"]];
 const heroes:PageEditorial["contentForm"][]=["promise","evidence","scene","detail","selection","comparison","evidence","contents","contents","closing"];
 let h=0,d=0;
 return {...strategy,pages:strategy.pages.map(p=>{
  const [moduleId,contentForm,chapter]=p.kind==="HERO" ? [`H${++h}`,heroes[h-1],"attention"] as const : details[d++ % details.length];
  return {...p,editorial:{moduleId,contentForm,chapter,newInformation:`独立信息 ${p.index}：${p.role}`,linkFromPrevious:p.index?`承接第${p.index}页并解释本页职责`:"开启介绍",differenceFromPrevious:`第${p.index+1}页用${contentForm}而非重复整机三卡`}};
 })};
}
