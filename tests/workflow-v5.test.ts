import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { pageSlots, evidenceAwareSlots, resolveCategory, sampleIndexes, strategyIssues } from "../lib/detail-runs/v5/strategy";
import { compilePrompt, directionIssues } from "../lib/detail-runs/v5/prompts";
import { renderPage, renderKey, displayText } from "../lib/detail-runs/v5/renderer";
import { researchCases, retrieveResearch, researchTemplates, sourceCatalog } from "../lib/detail-runs/v5/research";
import { categories } from "../lib/detail-runs/v5/strategy";
import { pageContentRequirements, pageContentIssues } from "../lib/detail-runs/v5/page-content";
import { riceDemoBrief, riceDemoStrategy, riceDemoDirection } from "./fixtures/v5-rice-rich";
import { directionSchema, type PageDirection } from "../lib/detail-runs/v5/contracts";
import { generationStyleIds } from "../lib/detail-runs/v5/references";
import { brief, strategy, direction } from "./v5-fixtures";
test("new image directions isolate product identity while legacy references remain frozen",()=>{
  const d=direction(0);
  assert.deepEqual(generationStyleIds(d,["different-product"]),[]);
  assert.deepEqual(generationStyleIds(d,["different-product"],"approved-sample"),["approved-sample"]);
  delete d.referencePolicy;
  assert.deepEqual(generationStyleIds(d,["legacy-style"],"legacy-sample"),["legacy-style","legacy-sample"]);
});
for(const [h,d] of [[3,4],[5,8],[7,12],[10,20],[0,1],[0,4],[3,0],[10,0]]) test(`V5 ${h}+${d} preserves count, distinct roles and sample count`,()=>{
  const s=strategy(h,d); assert.equal(s.pages.length,h+d); assert.equal(strategyIssues(s,brief,h,d).length,0);
  assert.equal(new Set(s.pages.map(p=>`${p.kind}:${p.role}`)).size,h+d);
  assert.equal(sampleIndexes(s).length,Math.min(2,h+d));
});
test("V5 category priorities and paths",()=>{
  assert.throws(()=>pageSlots("everyday",0,0));
  assert.equal(resolveCategory("auto","电饭煲","商品"),"kitchen_appliances");
  assert.equal(resolveCategory("home_appliances","香水"),"home_appliances");
  assert.equal(resolveCategory("auto","home_lifestyle","FLEURORA 内衣洗衣片"),"laundry_cleaning");
  assert.equal(resolveCategory("home_lifestyle","home_lifestyle","内衣洗衣片"),"home_lifestyle");
  for(const [name,key] of [["吸尘器","home_appliances"],["香水","beauty_fragrance"],["洗衣片","laundry_cleaning"]]) assert.equal(resolveCategory("auto",name),key);
  assert.equal(new Set(["kitchen_appliances","home_appliances","beauty_fragrance","laundry_cleaning"].map(c=>JSON.stringify(pageSlots(c,5,8)))).size,4);
  const rice=pageSlots("kitchen_appliances",5,8).map(p=>p.role).join(" ");
  for(const word of ["容量","加热","内胆","菜单","操作","清洁"]) assert.ok(rice.includes(word));
});

test("sparse facts replace unsupported jobs instead of repeating unknown-parameter pages",()=>{
 const sparse={...brief,facts:[],benefits:[]};const slots=evidenceAwareSlots(sparse,5,8);
 assert.equal(slots.length,13);assert.ok(slots.some(s=>s.originalRole.includes("加热") && !s.role.includes("加热")));
 assert.ok(slots.some(s=>s.originalRole.includes("内胆") && !s.role.includes("内胆")));
 assert.equal(slots.filter(s=>s.role.includes("选购要点")).length,1);
 assert.equal(slots[1].role,"外观设计与辨识");
 const withEvidence=evidenceAwareSlots({...brief,facts:[...brief.facts,{id:"heat",label:"加热",value:"说明书已确认的加热路径",sourceId:"description",use:"principle"}]},5,8);
 assert.ok(withEvidence.some(s=>s.role==="加热原理"));
});
test("V5 complete independent prompts, factual parameters and layout validation",()=>{
  const s=strategy(),d=direction(0),prompt=compilePrompt(brief,s,d);
  for(const value of [brief.identity,...s.visualSystem.palette,s.visualSystem.identity,d.camera,d.productScale,"无新增文字","约 4 L（以说明书为准）"]) assert.ok(prompt.includes(value));
  d.textBlocks[0].text="续航 60 分钟"; assert.ok(directionIssues(d,brief).some(i=>i.includes("没有事实依据")));
  d.textBlocks[0].text="容量 4 L";d.textBlocks[0].role="specification";d.textBlocks[0].factIds=["capacity"];
  assert.ok(directionIssues(d,brief).some(i=>i.includes("保留参数原文")));
  d.textBlocks[0].text=brief.facts[0].value; assert.equal(directionIssues(d,brief).length,0);
  d.textBlocks[0].x=95; assert.ok(directionIssues(d,brief).some(i=>i.includes("边界")));
});

test("V5.2 rejects empty poster content before image generation and preserves legacy drafts",()=>{
  const s=strategy(1,3), requirements=pageContentRequirements(s), d=direction(1);
  assert.equal(pageContentIssues(d,brief,requirements[1]).length,0);
  const sparse={...d,contentUnits:undefined,textBlocks:d.textBlocks.slice(0,1),supportingModules:["轮廓线与留白"]};
  assert.ok(pageContentIssues(sparse,brief,requirements[1]).some(i=>i.includes("内容不足")));
  assert.throws(()=>compilePrompt(brief,s,sparse,requirements[1]),/内容不足/);
  assert.doesNotThrow(()=>compilePrompt(brief,s,sparse));
  const repeated=structuredClone(d);repeated.contentUnits![1].textBlockIds=repeated.contentUnits![0].textBlockIds;
  assert.ok(pageContentIssues(repeated,brief,requirements[1]).some(i=>i.includes("重用")));
  repeated.contentUnits![1].textBlockIds=["missing"];
  assert.ok(pageContentIssues(repeated,brief,requirements[1]).some(i=>i.includes("实际排版")));
  const summary=structuredClone(d);
  summary.contentUnits!.push({id:"summary",buyerQuestion:"总标题",answer:summary.textBlocks[0].text,visual:"主画面",factIds:[],textBlockIds:[summary.textBlocks[0].id]});
  assert.deepEqual(pageContentIssues(summary,brief,requirements[1]),[],"headline summaries do not invalidate sufficient explanatory content");
  summary.contentUnits=summary.contentUnits!.slice(-1);
  assert.ok(pageContentIssues(summary,brief,requirements[1]).some(i=>i.includes("内容不足")),"headlines never count toward the content minimum");
  const prompt=compilePrompt(brief,s,d,requirements[1]);
  assert.ok(prompt.includes(d.contentUnits![0].visual));
  const punctuation=structuredClone(d);
  punctuation.contentUnits![0].answer=`${punctuation.textBlocks.find(b=>b.id==="note-0")!.text}；`;
  assert.deepEqual(pageContentIssues(punctuation,brief,requirements[1]),[]);
  punctuation.contentUnits![0].answer+="未实际显示的解释";
  assert.ok(pageContentIssues(punctuation,brief,requirements[1]).some(i=>i.includes("未进入")));
});

test("representative sample uses actual information instead of the first diagram label",()=>{
  const s=strategy(1,3);s.pages[1].visualType="diagram";s.pages[2].visualType="steps";
  const directions:Record<number,PageDirection>={1:{...direction(1),contentUnits:[]},2:direction(2),3:direction(3)};
  directions[2].contentUnits![0].factIds=["capacity"];
  assert.deepEqual(sampleIndexes(s,directions,pageContentRequirements(s)),[0,2]);
  s.pages[1].visualType="macro";directions[1]=direction(1);
  directions[1].contentUnits![0].factIds=["brand","color","illustration","hole","seal"];
  directions[2].contentUnits![0].factIds=[];
  assert.deepEqual(sampleIndexes(s,directions,pageContentRequirements(s)),[0,2],"package-label count does not outweigh an actual explanatory sample");
});

test("missing facts only replace unsupported parts of a compressed page",()=>{
  const slots=evidenceAwareSlots(brief,0,4);
  const capacity=slots.find(p=>p.originalRole.includes("容量"))!;
  assert.ok(capacity.role.includes("容量"),"confirmed capacity survives missing adjacent heating facts");
  assert.ok(slots.some(p=>p.substitutionReason.includes("只替换")));
});

test("rich rice demonstration preserves three explanations through compilation and local typesetting",async()=>{
  const requirement=pageContentRequirements(riceDemoStrategy)[0];
  assert.deepEqual(pageContentIssues(riceDemoDirection,riceDemoBrief,requirement),[]);
  const prompt=compilePrompt(riceDemoBrief,riceDemoStrategy,riceDemoDirection,requirement);
  for(const unit of riceDemoDirection.contentUnits!) assert.ok(prompt.includes(unit.visual));
  const raw=await sharp({create:{width:750,height:1000,channels:3,background:"#f3e8d8"}}).png().toBuffer();
  const result=await renderPage(raw,riceDemoDirection);
  assert.equal(result.measured.length,8);
  for(const block of riceDemoDirection.textBlocks)assert.ok(result.measured.some(m=>m.text===block.text));
  assert.ok(riceDemoBrief.facts.every(f=>f.sourceId.startsWith("demo-fixture:")));
});

test("image compilation keeps local copy out of image instructions",()=>{
  const s=strategy(),d=direction(0);
  s.pages[0].mainVisual="在图中写出不应进入生图请求的旧策划标题";
  d.textBlocks[0].text="只用于本地排版的新标题";
  d.contentUnits![0].answer=d.textBlocks[0].text;
  const prompt=compilePrompt(brief,s,d);
  assert.ok(!prompt.includes(s.pages[0].mainVisual));
  assert.ok(!prompt.includes(d.contentUnits![0].answer));
  assert.ok(prompt.includes("广告标题、参数徽章、菜单标签"));
  assert.ok(prompt.includes(d.contentUnits![0].visual));
});

test("four confirmed demonstration steps retain four pictures and correctly numbered local text",async()=>{
  const actions=["加米加水","选择菜单","一键启动","自动保温"];
  const b={...riceDemoBrief,facts:actions.map((value,i)=>({id:`step-${i}`,label:"演示操作",value,sourceId:"demo-fixture:rice",use:"operation" as const}))};
  const d=structuredClone(riceDemoDirection);d.supportingModules=actions.map(a=>`${a}的动作特写`);
  d.textBlocks=actions.map((text,i)=>({...riceDemoDirection.textBlocks[1],id:`action-${i}`,text,role:"step" as const,step:i+1,factIds:[`step-${i}`],y:10+i*20,height:12}));
  d.contentUnits=actions.map((answer,i)=>({id:`unit-${i}`,buyerQuestion:`已确认动作${i+1}是什么？`,answer,visual:d.supportingModules[i],factIds:[`step-${i}`],textBlockIds:[`action-${i}`]}));
  assert.ok(directionSchema.safeParse(d).success);assert.deepEqual(directionIssues(d,b),[]);
  const s=structuredClone(riceDemoStrategy);s.pages[0].visualType="steps";
  assert.deepEqual(pageContentIssues(d,b,pageContentRequirements(s)[0]),[]);
  const raw=await sharp({create:{width:750,height:1000,channels:3,background:"#fff"}}).png().toBuffer();
  assert.deepEqual((await renderPage(raw,d)).measured.map(m=>m.text),actions.map((text,i)=>`${i+1}. ${text}`));
});
test("V5 local composition measures Chinese text, preserves units and rejects overflow",async()=>{
  const raw=await sharp({create:{width:750,height:1000,channels:3,background:"#eee"}}).png().toBuffer();
  const d=direction(0);const rendered=await renderPage(raw,d);
  assert.equal(rendered.width,750);assert.equal(rendered.measured[0].text,d.textBlocks[0].text);assert.ok(rendered.buffer.length>raw.length);
  assert.equal(displayText({...d.textBlocks[0],text:"约 4 L"}),"约 4\u00a0L");
  d.textBlocks[0].text="必须保留的很长的文字".repeat(60);d.textBlocks[0].height=2;
  await assert.rejects(renderPage(raw,d),/溢出/);
  d.textBlocks[0].role="step";d.textBlocks[0].step=3;
  assert.ok(directionIssues(d,brief).some(i=>i.includes("连续")));
});

test("local rounded labels preserve legacy layout and keep text inside padded bounds",async()=>{
  const raw=await sharp({create:{width:750,height:1000,channels:3,background:"#ffffff"}}).png().toBuffer();
  const d=direction(0);d.textBlocks=[{...d.textBlocks[0],text:"容量说明",x:10,y:10,width:80,height:20,background:"#D96B38"}];
  const legacy=await renderPage(raw,d);
  const explicit=structuredClone(d);Object.assign(explicit.textBlocks[0],{padding:8,radius:0,verticalAlign:"top",fontWeight:"bold"});
  assert.deepEqual((await renderPage(raw,explicit)).buffer,legacy.buffer);
  Object.assign(d.textBlocks[0],{padding:12,radius:20,verticalAlign:"middle",fontWeight:"medium"});
  assert.ok(directionSchema.safeParse(d).success);
  const result=await renderPage(raw,d);
  const pixel=async(left:number,top:number)=>Array.from(await sharp(result.buffer).extract({left,top,width:1,height:1}).removeAlpha().raw().toBuffer());
  assert.deepEqual(await pixel(75,100),[255,255,255],"rounded corner retains underlying image");
  assert.deepEqual(await pixel(375,110),[217,107,56],"top padding stays free of text");
  assert.notDeepEqual(result.buffer,legacy.buffer);
  d.textBlocks[0].height=2;d.textBlocks[0].padding=32;
  await assert.rejects(renderPage(raw,d),/内边距超过/);
});

test("local photo assembly reserves readable copy regions without another image request",async()=>{
  const raw=await sharp({create:{width:750,height:1000,channels:3,background:'#EF8822'}}).png().toBuffer();
  const d=direction(0);d.textBlocks=[{...d.textBlocks[0],y:75,height:10}];
  const originalKey=renderKey('raw',d);
  d.imageLayout={background:'#FAF8F3',panels:[{id:'main',source:{x:0,y:0,width:100,height:100},target:{x:5,y:5,width:90,height:60},radius:12}]};
  assert.notEqual(renderKey('raw',d),originalKey);
  assert.deepEqual(directionIssues(d,brief),[]);
  const result=await renderPage(raw,d);
  const pixels=await sharp(result.buffer).extract({left:375,top:700,width:1,height:1}).removeAlpha().raw().toBuffer();
  assert.deepEqual([...pixels],[250,248,243]);
  d.imageLayout.panels[0].target.height=80;
  assert.ok(directionIssues(d,brief).some(i=>i.includes('图片与文字区域重叠')));
  d.imageLayout.panels[0].source.x=99;
  await assert.rejects(renderPage(raw,d),/图片区域越界/);
});
test("86 source inventories remain individually traceable, no fictional examples become facts",()=>{
  assert.equal(researchCases.length,86);assert.equal(new Set(researchCases.map(c=>c.id)).size,86);
  assert.equal(researchCases.reduce((n,c)=>n+c.pages.length,0),2797);
  for(const c of researchCases) {
    assert.equal(c.reviewStatus,"reviewed");assert.equal(c.pageObservations.length,c.pages.length);
    assert.deepEqual(c.pageObservations.map(p=>p.file),c.pages.map(p=>p.file));
    for(const m of c.modules){assert.equal(m.caseId,c.id);assert.ok(m.sourcePages.every(p=>c.pages.some(x=>x.file===p)));assert.ok(m.forbiddenTransfers.length);}
  }
  assert.equal(sourceCatalog.filter(c=>c.group==="legacy-66").length,66);
  assert.equal(sourceCatalog.filter(c=>c.group==="local-86").length,86);
  const frozen=structuredClone(brief);const research=retrieveResearch(brief,5,8);assert.deepEqual(brief,frozen);
  assert.ok(research.templates?.demonstration.includes("禁止作为当前商品事实"));
  assert.ok(research.pages.every(p=>p.modules.length<=2));
  assert.equal(researchTemplates("beauty_fragrance","口红").demonstration,"");
  assert.equal(researchTemplates("kitchen_appliances","咖啡机").demonstration,"");
  for(const category of categories){const slots=pageSlots(category,10,20);assert.equal(slots.length,30);assert.ok(slots.every(s=>s.role));assert.equal(new Set(slots.map(s=>s.kind+s.role)).size,30);}
});
