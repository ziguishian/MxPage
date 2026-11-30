import { test } from "node:test";
import assert from "node:assert/strict";
import { affirmativeFactValue, productIntroductionBrief, productIntroductionResearch, productIntroductionRules } from "../lib/detail-runs/v5/brand-voice";
import { brandBriefPrompt, brandStrategyPrompt, brandDirectionPrompt, compileBrandModelPrompt } from "../lib/detail-runs/v5/model-prompts";
import { evidenceAwareSlots } from "../lib/detail-runs/v5/strategy";
import { retrieveResearch } from "../lib/detail-runs/v5/research";
import { brief, strategy, direction } from "./v5-fixtures";
import { pageContentRequirements } from "../lib/detail-runs/v5/page-content";

test("brand planning keeps confirmed facts and conditions; unresolved statements never become facts",()=>{
 const input={...structuredClone(brief),identity:"外观类似电饭煲，具体类型无法仅凭图片确认。",facts:[...brief.facts,
  {id:"panel",label:"控件",value:"正面有五个圆形按键。具体按键功能未确认。",sourceId:"photo",use:"appearance" as const},
  {id:"guess",label:"材质",value:"可能采用不锈钢内胆",sourceId:"photo",use:"appearance" as const},
  {id:"missing",label:"型号",value:"型号待核实",sourceId:"photo",use:"specification" as const},
  {id:"care",label:"清洁",value:"断电并冷却后清洁，不可浸水。",sourceId:"manual",use:"operation" as const}]};
 const before=structuredClone(input),result=productIntroductionBrief(input,"电饭煲");
 assert.deepEqual(input,before);assert.equal(result.identity,"电饭煲");
 assert.equal(result.facts.find(f=>f.id==="panel")!.value,"正面有五个圆形按键。");
 assert.ok(!result.facts.some(f=>["guess","missing"].includes(f.id)));
 assert.equal(result.facts[0].value,"约 4 L（以说明书为准）");assert.ok(result.facts.some(f=>f.value.includes("不可浸水")));
 assert.equal(affirmativeFactValue("容量无法仅凭外观确认。"),"");
 assert.equal(affirmativeFactValue("容量约 4 L（适用条件见说明书）"),"容量约 4 L（适用条件见说明书）");
});
test("new sparse-fact paths close with design value, preserve counts and leave old paths intact",()=>{
 const sparse={...brief,facts:[],benefits:[]};
 for(const [hero,detail] of [[3,4],[5,8],[7,12],[10,20],[0,1],[0,4],[3,0],[10,0]]){
  const slots=evidenceAwareSlots(sparse,hero,detail,true);assert.equal(slots.length,hero+detail);
  assert.doesNotMatch(slots.map(s=>s.role).join(" "),/核对|待补|待核实/);
 }
 assert.throws(()=>evidenceAwareSlots(sparse,0,0,true));
 assert.ok(evidenceAwareSlots(sparse,5,8).at(-1)!.role.includes("选购要点"));
 assert.ok(evidenceAwareSlots(sparse,5,8,true).at(-1)!.role.includes("设计价值"));
});
test("new research retains source modules while removing contradictory old execution instructions",()=>{
 const research=retrieveResearch(brief,5,8,true),before=structuredClone(research),result=productIntroductionResearch(research,brief);
 assert.deepEqual(research,before);assert.deepEqual(result.pages,research.pages);
 assert.doesNotMatch(result.templates!.shared,/所有未提供的数据写成待补充|主标题不超过|辅助标签不超过|完整说明留出排版/);
 assert.ok(result.templates!.shared.includes("将数字与产品、尺寸线、容量对照或配件实物绑定"));
 assert.ok(result.templates!.override.includes("正在向顾客介绍自己的产品"));
 assert.ok(result.templates!.demonstration.includes("禁止作为当前商品事实"));
 assert.ok(result.templates!.demonstration.includes("actual-demo-rice-10"));
 for(const field of ["Composition/framing:","Lighting/mood:","Materials/textures:"])assert.ok(result.templates!.demonstration.includes(field));
 assert.equal((result.templates!.demonstration.match(/actual-demo-rice-/g) || []).length,2);
});
test("brand voice, concrete art direction and complete copy reach the compiled image prompt",()=>{
 const s=strategy(),d=direction(1);d.copyBlocks=d.textBlocks.map(({id,role,text,factIds,step})=>({id,role,text,factIds,step}));d.textBlocks=[];
 d.avoid=["不增加虚构参数"];
 const prompt=compileBrandModelPrompt(brief,s,d,pageContentRequirements(s)[1]);
 for(const value of [productIntroductionRules,brief.identity,...s.visualSystem.palette,d.camera,d.composition,...d.supportingModules,...d.copyBlocks.map(b=>b.text)])assert.ok(prompt.includes(value));
 assert.ok(brandBriefPrompt.includes("不再降格"));assert.ok(brandStrategyPrompt.includes("缺资料时改换主题"));
 assert.ok(brandDirectionPrompt.includes("主体状态与朝向"));assert.ok(brandDirectionPrompt.includes("可直接发布的品牌文案"));
 assert.doesNotMatch(prompt,/fontSize|x=\d|字号\d/);
});
