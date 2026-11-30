import {test} from "node:test";
import assert from "node:assert/strict";
import {brief,strategy,direction} from "./v5-fixtures";
import {compileModelPrompt,modelDirectionPrompt,modelDesignRules} from "../lib/detail-runs/v5/model-prompts";
import {pageContentRequirements,pageContentIssues} from "../lib/detail-runs/v5/page-content";
function modelPage(index:number){const p=direction(index);p.copyBlocks=p.textBlocks.map(({id,role,text,factIds,step})=>({id,role,text,factIds,step}));p.textBlocks=[];p.avoid=["不虚构参数"];return p;}
test("image model receives full rich copy, source identity and visual system without font coordinates",()=>{
 const s=strategy(),p=modelPage(1),requirement=pageContentRequirements(s)[1];
 const text=compileModelPrompt(brief,s,p,requirement,{version:"test",revision:0,sourceViews:[],sourceAssetIds:["source"],assetId:"card",approvedAt:"now"});
 for(const block of p.copyBlocks!)assert.ok(text.includes(block.text));
 assert.ok(text.includes("最高依据"));assert.ok(text.includes(s.visualSystem.lighting));assert.ok(text.includes("辅助画面"));
 assert.doesNotMatch(text,/fontSize|x=\d|750像素|字号\d|无新增文字底图/);
 assert.ok(modelDirectionPrompt.includes("不得"));assert.ok(modelDesignRules.includes("不得凭空编造"));
});
test("model text mode still rejects sparse content, invented numbers and missing parameter qualifiers",()=>{
 const s=strategy(),r=pageContentRequirements(s)[1],p=modelPage(1);
 assert.equal(pageContentIssues(p,brief,r).length,0);
 assert.throws(()=>compileModelPrompt(brief,s,{...p,contentUnits:[],supportingModules:[],copyBlocks:p.copyBlocks!.slice(0,1)},r),/内容不足|缺少解释/);
 p.copyBlocks!.push({id:"fake",role:"specification",text:"容量 999 L",factIds:[],step:null});
 assert.throws(()=>compileModelPrompt(brief,s,p,r),/事实|数字/);
});
test("image-model content uses bound display copy instead of a verbatim planning summary",()=>{
 const s=strategy(),p=modelPage(0),r=pageContentRequirements(s)[0];
 p.copyBlocks=[
  {id:"title",role:"headline",text:"浅色机身，深灰盖面",factIds:[],step:null},
  {id:"body",role:"body",text:"以原图外观呈现台式带盖机身。",factIds:[],step:null},
 ];
 p.contentUnits=[{id:"p0-u1",buyerQuestion:"这件商品的整体外观是什么样？",answer:"浅色台式机身顶部带盖，画面呈现前上方视角。",visual:"完整前上方视角呈现机身与顶部盖面",factIds:[],textBlockIds:["title","body"]}];
 const text=compileModelPrompt(brief,s,p,r);
 assert.ok(text.includes("浅色机身，深灰盖面 以原图外观呈现台式带盖机身。"));
 assert.ok(!text.includes(p.contentUnits[0].answer));
 p.contentUnits[0].answer="内部摘要中未采用的容量 999 L";
 assert.doesNotMatch(compileModelPrompt(brief,s,p,r),/999 L/);
 for(const textBlockIds of [[],["missing"],["title","missing"]]){
  p.contentUnits[0].textBlockIds=textBlockIds;
  assert.throws(()=>compileModelPrompt(brief,s,p,r),/信息没有落到实际排版文字/);
 }
 p.contentUnits[0].textBlockIds=["body"];p.copyBlocks[1].text=" ";
 assert.throws(()=>compileModelPrompt(brief,s,p,r),/信息没有落到实际排版文字/);
});
test("paraphrase tolerance retains actual-copy duplication, source, qualifier and step checks",()=>{
 const s=strategy(),r=pageContentRequirements(s)[1];
 const duplicate=modelPage(1);
 duplicate.contentUnits![1].answer="不同的摘要不能掩盖重复的实际文案";
 duplicate.copyBlocks!.find(b=>b.id==="note-1")!.text=duplicate.copyBlocks!.find(b=>b.id==="note-0")!.text;
 assert.throws(()=>compileModelPrompt(brief,s,duplicate,r),/职责或结论重复/);
 const spec=modelPage(1);
 spec.copyBlocks!.push({id:"spec",role:"specification",text:brief.facts[0].value,factIds:["capacity"],step:null});
 assert.ok(compileModelPrompt(brief,s,spec,r).includes("约 4 L（以说明书为准）"));
 spec.copyBlocks!.at(-1)!.text="4 L";
 assert.throws(()=>compileModelPrompt(brief,s,spec,r),/参数原文及限定/);
 const unknown=modelPage(1);unknown.copyBlocks![0].factIds=["missing-fact"];
 assert.throws(()=>compileModelPrompt(brief,s,unknown,r),/未知事实/);
 const step=modelPage(1);
 step.copyBlocks!.push({id:"step",role:"step",text:"核对容量",factIds:["capacity"],step:2});
 assert.throws(()=>compileModelPrompt(brief,s,step,r),/步骤编号必须从1开始连续/);
});
