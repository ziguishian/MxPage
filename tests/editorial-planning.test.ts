import { test } from "node:test";
import assert from "node:assert/strict";
import { editorialPlanningContext, editorialRequirements, editorialPlanIssues, editorialRules, editorialBatchPages, editorialFrameInstruction } from "../lib/detail-runs/v5/editorial";
import { compileEditorialModelPrompt, confirmedSceneConditions, compileNarrativeModelPrompt, retailShotGuides } from "../lib/detail-runs/v5/model-prompts";
import { pageContentIssues, pageContentRequirements } from "../lib/detail-runs/v5/page-content";
import { brief, strategy, direction } from "./v5-fixtures";
import { withEditorial } from "./editorial-fixtures";

test("new gallery shots distinguish contact, close-up and component count while retaining earlier shot plans",()=>{
 const current=retailShotGuides(1,4,3), earlier=retailShotGuides(1,4,2);
 assert.match(current[1],/实际接触点/);
 assert.match(current[2],/关键细节/);
 assert.match(current[3],/开口、连接处/);
 assert.match(current[4],/逐件摆开/);
 assert.equal(earlier[3],undefined);
 assert.equal(Object.keys(retailShotGuides(0,1,3)).length,1);
});

test("module library supplies H1-H10/D1-D20 with distinct buyer questions and candidate evidence",()=>{
 const context=editorialPlanningContext(brief,5,8);assert.equal(context.modules.length,30);
 assert.equal(new Set(context.modules.map(m=>m.moduleId)).size,30);
 assert.deepEqual(context.modules.find(m=>m.moduleId==="D17")!.candidateFactIds,[]);
 assert.ok(context.modules.find(m=>m.moduleId==="D8")!.candidateFactIds.includes("capacity"));
 for(const category of ["kitchen_appliances","home_appliances","beauty_fragrance","laundry_cleaning"]){
  const c=editorialPlanningContext({...brief,category},5,8);assert.equal(c.counts.detail,8);
  assert.ok(c.modules.every(m=>m.candidateFactIds.every(id=>brief.facts.some(f=>f.id===id))));
 }
});
test("detail pages may borrow a gallery close-up without changing their output kind",()=>{
 const plan=withEditorial(strategy(1,4)),page=plan.pages[2];
 page.editorial={...page.editorial!,moduleId:"H4",contentForm:"detail"};
 assert.deepEqual(editorialPlanIssues(plan),[]);
 assert.equal(page.kind,"DETAIL");
 assert.equal(editorialRequirements(plan)[page.index].format,"explanation");
});
test("page grammar preserves logical progression and varied density rather than three cards everywhere",()=>{
 const s=withEditorial(strategy(5,8)),r=editorialRequirements(s),original=pageContentRequirements(s);
 assert.deepEqual(editorialPlanIssues(s),[]);
 assert.equal(r[5].minimumSupportingVisuals,0);assert.equal(r[6].minimumUnits,3);assert.equal(r[6].minimumSupportingVisuals,0);
 assert.equal(r[7].minimumSupportingVisuals,1);assert.equal(r[9].minimumUnits,1);
 assert.notDeepEqual(r,original);assert.ok(editorialRules.includes("不统一景别"));
 const duplicate=structuredClone(s);duplicate.pages[6].editorial!.newInformation=duplicate.pages[5].editorial!.newInformation;
 assert.match(editorialPlanIssues(duplicate).join(" "),/重复/);
 for(const [hero,detail] of [[3,4],[5,8],[7,12],[10,20],[0,1],[0,4],[3,0],[10,0]]){
  const plan=withEditorial(strategy(hero,detail));assert.equal(Object.keys(editorialRequirements(plan)).length,hero+detail);assert.deepEqual(editorialPlanIssues(plan),[]);
 }
});
test("one immersive scene can stand alone; information diagrams retain their explanation requirements",()=>{
 const s=withEditorial(strategy(0,8)),r=editorialRequirements(s),d=direction(4);
 d.copyBlocks=[{id:"title",role:"headline",text:"日常从容展开",factIds:[],step:null},{id:"body",role:"body",text:"餐具与备餐台面形成清晰的摆放关系",factIds:[],step:null}];d.textBlocks=[];d.supportingModules=[];
 d.contentUnits=[{id:"scene",buyerQuestion:"如何进入生活？",answer:"场景关系",visual:"单一完整厨房场景",factIds:[],textBlockIds:["body"]}];d.avoid=[];
 assert.deepEqual(pageContentIssues(d,brief,r[4]),[]);
 assert.match(pageContentIssues({...d,index:1},brief,r[1]).join(" "),/内容不足/);
 const prompt=compileEditorialModelPrompt(brief,s,d,r[4]);
 assert.ok(prompt.includes(s.pages[4].editorial!.newInformation));assert.ok(prompt.includes("不要复制风格样图版式"));
 assert.doesNotMatch(prompt,/fontSize|字号\d/);
});

test("editorial copy can share an explanation without rejecting distinct bound information",()=>{
 const s=withEditorial(strategy(3,4)),r=editorialRequirements(s)[0],d=direction(0);
 d.copyBlocks=[
  {id:"body",role:"body",text:"琥珀罐身与浅色蜡面相衬。",factIds:[],step:null},
  {id:"jar",role:"label",text:"琥珀罐身",factIds:[],step:null},
  {id:"wick",role:"label",text:"中央单芯",factIds:[],step:null},
 ];
 d.contentUnits=[
  {id:"form",buyerQuestion:"整体如何搭配？",answer:"整体搭配",visual:"完整静物",factIds:[],textBlockIds:["body","jar"]},
  {id:"detail",buyerQuestion:"烛芯位于何处？",answer:"烛芯位置",visual:"蜡面近景",factIds:[],textBlockIds:["body","wick"]},
 ];
 assert.deepEqual(pageContentIssues(d,brief,r),[]);
 assert.match(pageContentIssues(d,brief,pageContentRequirements(s)[0]).join(" "),/重用同一条/);
 d.contentUnits[1].textBlockIds=["body","jar"];
 assert.match(pageContentIssues(d,brief,r).join(" "),/职责或结论重复/);
});

test("later direction batches bind current page duties and compile distinct visual forms",()=>{
 const s=withEditorial(strategy(3,8));
 const batch=editorialBatchPages(s,[4,5,6,7]);
 assert.deepEqual(batch.map(p=>p.index),[4,5,6,7]);
 assert.equal(batch[1].editorial!.contentForm,"detail");
 assert.match(editorialFrameInstruction(batch[1].editorial!.contentForm),/局部特写为主画面/);
 assert.match(editorialFrameInstruction("scene"),/远景和空间纵深/);
 assert.match(editorialFrameInstruction("closing"),/不再次用多幅局部/);
 const d=direction(5);d.copyBlocks=d.textBlocks.map(({id,role,text,factIds,step})=>({id,role,text,factIds,step}));
 const before=structuredClone(d);
 const prompt=compileEditorialModelPrompt(brief,s,d,editorialRequirements(s)[5]);
 assert.ok(prompt.includes(editorialFrameInstruction("detail")));
 assert.deepEqual(d,before,"compilation must not mutate approved directions");
});

test("confirmed candle conditions become concrete image directions without leaking to other products",()=>{
 const candle={...brief,identity:"玻璃罐蜡烛",subcategory:"蜡烛",facts:[
  {id:"surface",label:"摆放",value:"放在稳固耐热表面",sourceId:"description",use:"operation" as const},
  {id:"clearance",label:"环境",value:"远离可燃物",sourceId:"description",use:"operation" as const},
 ]};
 assert.match(confirmedSceneConditions(candle),/耐热石质台面/);
 assert.match(confirmedSceneConditions(candle),/书本、纸张、布料/);
 assert.doesNotMatch(confirmedSceneConditions(candle),/已经完全冷却|有人照看用/);
 const withUse={...candle,facts:[...candle.facts,{id:"watch",label:"看护",value:"燃烧时保持有人照看",sourceId:"description",use:"operation" as const},{id:"cool",label:"移动",value:"完全冷却后再移动",sourceId:"description",use:"operation" as const}]};
 assert.match(confirmedSceneConditions(withUse),/依据clearance、surface、watch、cool/);
 assert.match(confirmedSceneConditions(withUse),/已经完全冷却/);
 assert.equal(confirmedSceneConditions({...candle,identity:"电饭煲",subcategory:"电饭煲"}),"");
 assert.equal(confirmedSceneConditions({...candle,facts:[]}),"");
 const s=withEditorial(strategy(1,0)),d=direction(0);d.copyBlocks=[{id:"title",role:"headline",text:"给日常留一处烛光",factIds:[],step:null}];d.contentUnits=[{id:"opening",buyerQuestion:"为什么选择",answer:"日常烛光",visual:"玻璃罐",factIds:[],textBlockIds:["title"]}];d.avoid=[];
 s.pages[0].factIds=[];
 assert.ok(compileNarrativeModelPrompt(candle,s,d,editorialRequirements(s)[0]).includes(confirmedSceneConditions(candle)));
});
