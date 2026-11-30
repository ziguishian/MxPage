import {test} from "node:test";
import assert from "node:assert/strict";
import {needsThreeViewCard,normalizeSourceViews,identityCardPrompt,identityReferenceInstruction} from "../lib/detail-runs/v5/product-identity";
import {activeFlowStep,flowSteps,flowHref,canonicalFlowStep} from "../lib/detail-runs/v5/flow";
import {industryStyles,experienceSnapshot} from "../lib/detail-runs/v5/experience";
import {brief,strategy,direction} from "./v5-fixtures";
import {compilePrompt} from "../lib/detail-runs/v5/prompts";
import type {V5Checkpoint} from "../lib/detail-runs/v5/contracts";

test("view coverage uses product angles rather than upload count or style images",()=>{
 assert.ok(needsThreeViewCard(normalizeSourceViews(undefined,["one","two"])));
 assert.ok(needsThreeViewCard([{assetId:"one",views:["front"]},{assetId:"two",views:["front","detail"]}]));
 assert.ok(!needsThreeViewCard([{assetId:"one",views:["front","side","back"]}]));
 assert.ok(needsThreeViewCard(normalizeSourceViews([{assetId:"style",views:["side","back"]},{assetId:"one",views:["front"]}],["one"])));
});
test("identity prompts preserve source priority and explicitly restrict invented anatomy",()=>{
 const card=identityCardPrompt(brief);for(const s of ["正视、侧视、背视","按钮数量","原图不可见","不增添按钮","不是实物测量"])assert.ok(card.includes(s));
 const identity={version:"test",revision:0,sourceViews:[],sourceAssetIds:["source"],assetId:"card",approvedAt:"now"};
 const prompt=compilePrompt(brief,strategy(),direction(0),undefined,identity);
 assert.ok(prompt.includes(identityReferenceInstruction(1,identity)));assert.ok(prompt.includes("与原图冲突时服从原图"));
});
test("five user pages preserve identity, prompt and style gates; old URLs resolve",()=>{
 const cp={inputConfirmed:false,productIdentity:{},images:[],samples:{}} as unknown as V5Checkpoint;
 assert.equal(activeFlowStep(cp),"product");cp.inputConfirmed=true;assert.equal(activeFlowStep(cp),"preview");
 cp.productIdentity!.approvedAt="now";assert.equal(activeFlowStep(cp),"preview");cp.strategy=strategy();cp.stageApprovals={strategy:"now"};assert.equal(activeFlowStep(cp),"preview");
 cp.stageApprovals.design="now";assert.equal(activeFlowStep(cp),"preview");cp.promptReview={revision:0,pages:[],approvedAt:"now"};assert.equal(activeFlowStep(cp),"style");
 cp.samples.approvedAt="now";assert.equal(activeFlowStep(cp),"results");
 assert.equal(new Set(flowSteps.map(s=>flowHref("p",s.id))).size,5);
 assert.equal(canonicalFlowStep("identity"),"preview");assert.equal(canonicalFlowStep("samples"),"style");assert.equal(canonicalFlowStep("generation"),"results");assert.equal(canonicalFlowStep("bad"),undefined);
});
test("research styles remain category-specific and preserve evidence over decoration",()=>{
 assert.equal(new Set(Object.values(industryStyles).map(s=>s.language)).size,8);
 for(const category of ["kitchen_appliances","home_appliances","beauty_fragrance","laundry_cleaning"]){const data=experienceSnapshot(category);assert.ok(data.rules.includes("原图商品身份"));assert.ok(data.rules.includes("数字附单位"));assert.ok(data.style.rhythm);}
});
