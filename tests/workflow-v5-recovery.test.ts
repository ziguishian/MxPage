import assert from "node:assert/strict";
import { before, after, beforeEach, afterEach, test } from "node:test";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { brief, strategy, direction } from "./v5-fixtures";
import type { V5Checkpoint } from "../lib/detail-runs/v5/contracts";
import { assertStrictResponseSchema } from "./helpers/strict-response-schema";
import { BRAND_TEMPLATE_VERSION } from "../lib/detail-runs/v5/brand-voice";
import { EDITORIAL_TEMPLATE_VERSION, NARRATIVE_TEMPLATE_VERSION, editorialStyleInstruction, editorialIdentityObservationRules, narrativeCopyRules } from "../lib/detail-runs/v5/editorial";
import { withEditorial } from "./editorial-fixtures";
let directory:string, db:typeof import('../lib/db/prisma').prisma, service:typeof import('../lib/detail-runs/service'), storage:typeof import('../lib/storage/asset-manager'),runtime:typeof import('../lib/services/provider-runtime'),png:Buffer;
const credentials={apiKey:"isolated-v5-test-key",baseUrl:"https://v5.test/v1"},originalFetch=globalThis.fetch;
let calls:string[]=[],failImage=false,failRender=false,thinDirection=false,inFlight=0,peak=0;
let referenceCalls:Array<{kind:string;count:number}>=[];
let planningCalls:Array<{kind:string;system:string;data:any}>=[];
let imagePrompts:string[]=[];
let multipleViews=false;
let batchReply:((pages:any[])=>unknown[])|undefined;
let holdImage: Promise<void> | undefined;
const cpOf=(r:{checkpoint:unknown})=>r.checkpoint as V5Checkpoint;
const pause=()=>new Promise(r=>setTimeout(r,10));
async function settle(id:string){for(let i=0;i<1500;i++){const r=await db.detailRun.findUniqueOrThrow({where:{id}});if(!["RUNNING","PENDING"].includes(r.status)&&!(globalThis as any).detailV5Workers?.has(id))return r;await pause();}throw new Error("V5 did not settle");}
const completion=(data:unknown)=>Response.json({choices:[{message:{content:JSON.stringify(data)},finish_reason:"stop"}],usage:{prompt_tokens:10,completion_tokens:20}});
before(async()=>{
 directory=await mkdtemp(path.join(tmpdir(),"mxpage-v5-test-"));const filename=path.join(directory,"test.db");
 const {DatabaseSync}=createRequire(import.meta.url)("node:sqlite"),sqlite=new DatabaseSync(filename);
 sqlite.exec("PRAGMA journal_mode=WAL");
 for(const item of (await readdir("prisma/migrations",{withFileTypes:true})).filter(i=>i.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name)))sqlite.exec(await readFile(path.join("prisma/migrations",item.name,"migration.sql"),"utf8"));sqlite.close();
 process.env.DATABASE_URL=`file:${filename.replaceAll("\\","/")}`;process.env.STORAGE_ROOT=path.join(directory,"storage");
 delete process.env.LOCK_BASE_URL;delete process.env.FORCED_API_BASE;delete process.env.FORCED_API_BASE_URL;
 db=(await import("../lib/db/prisma")).prisma;service=await import("../lib/detail-runs/service");storage=await import("../lib/storage/asset-manager");runtime=await import("../lib/services/provider-runtime");
 png=await sharp({create:{width:750,height:1000,channels:3,background:"#d3cfc3"}}).png().toBuffer();
 await db.providerConfig.create({data:{name:"V5 mock",baseUrl:credentials.baseUrl,apiKeyEncrypted:"unused",isActive:true,models:{create:[{modelId:"gpt-6-luna",label:"Text",capabilities:{text:true,vision:true,structured_output:true},roles:{},isDefaultPlanning:true},{modelId:"gpt-image-2.5-flare",label:"Image",capabilities:{image_edit:true,image_gen:true},roles:{},isDefaultHeroImage:true,isDefaultDetailImage:true}]}}});
 globalThis.fetch=async(url,init)=>{
   assert.ok(String(url).startsWith(credentials.baseUrl),"No live provider in regression tests");
   if(init?.body instanceof FormData || String(url).includes("/images/")){
     const prompt=init?.body instanceof FormData ? String(init.body.get("prompt")) : JSON.parse(String(init?.body)).prompt;
     const kind=prompt.startsWith("为当前商品制作一张产品角色卡")?"identity":"image";
     if(kind==="image")imagePrompts.push(prompt);
     if(init?.body instanceof FormData)referenceCalls.push({kind,count:init.body.getAll("image").length+init.body.getAll("image[]").length});
     calls.push(kind);if(failImage){failImage=false;throw new Error("network disconnected after dispatch");}
     inFlight++;peak=Math.max(peak,inFlight);await (holdImage || pause());inFlight--;
     return Response.json({data:[{b64_json:(failRender ? Buffer.from("invalid raw image") : png).toString("base64")}]});
   }
   const body=JSON.parse(String(init?.body));assertStrictResponseSchema(body.response_format.json_schema.schema);
   const data=JSON.parse(body.messages[1].content[0].text),system=body.messages[0].content;
   if(data.slots && system.includes(narrativeCopyRules)){
     assert.equal(body.response_format.json_schema.schema.properties.pages.minItems,data.slots.length);
     assert.equal(body.response_format.json_schema.schema.properties.pages.maxItems,data.slots.length);
   }
   planningCalls.push({kind:data.sourceIds?"brief":data.slots?"strategy":data.pageIndexes?"direction":"supplement",system,data});
   referenceCalls.push({kind:data.sourceIds?"brief":data.slots?"strategy":data.supplementSourceIds?"supplement":data.feedback?"feedback":"direction",count:body.messages[1].content.filter((p:{type:string})=>p.type==="image_url").length});
   assert.doesNotMatch(system,/你是.*质检|整套页面检查模型|单图检查模型/);
   if(data.sourceIds){calls.push("brief");return completion({...brief,missingFields:[],sourceViews:data.sourceIds.map((assetId:string,i:number)=>({assetId,views:multipleViews && i>0?["side"]:["front"]}))});}
   if(data.supplementSourceIds){calls.push("supplement");return completion({facts:[{id:"supplement-appearance",label:"外观补充",value:"白色机身",sourceId:data.supplementSourceIds.find((id:string)=>id!=="description"),use:"appearance"}],answers:data.brief.missingFields.map((f:{id:string})=>({id:f.id,answer:"99 L",sourceIds:[],evidence:""}))});}
   if(data.slots){calls.push("strategy");const planned=strategy(data.slots.filter((p:any)=>p.kind==="HERO").length,data.slots.filter((p:any)=>p.kind==="DETAIL").length);return completion(data.moduleLibrary?withEditorial(planned):planned);}
   assert.ok(data.pageIndexes.length<=4);assert.ok(data.strategy.visualSystem);assert.ok(data.pageRequirements);calls.push(data.feedback?"feedback":"direction");const pages=data.pageIndexes.map((index:number)=>{
     const page=direction(index);page.textBlocks=page.textBlocks.map(b=>({...b,fontWeight:b.role==="headline"?"bold":"normal",verticalAlign:"top",padding:0,radius:0}));
     if(body.response_format.json_schema.schema.properties.pages.items.properties.copyBlocks){
       const {textBlocks,...rest}=page;
       return {...rest,avoid:["不虚构商品参数"],composition:data.feedback?"暖色背景与三个丰富的局部解释":page.composition,copyBlocks:(thinDirection?textBlocks.slice(0,1):textBlocks).map(({id,role,text,factIds,step})=>({id,role,text,factIds,step})),contentUnits:thinDirection?[]:page.contentUnits,supportingModules:thinDirection?[]:page.supportingModules};
     }
     return thinDirection ? {...page,contentUnits:[],supportingModules:[],textBlocks:page.textBlocks.slice(0,1)} : page;
   });return completion({pages:batchReply ? batchReply(pages) : pages});
 };
});
beforeEach(()=>{calls=[];referenceCalls=[];planningCalls=[];imagePrompts=[];failImage=false;failRender=false;thinDirection=false;multipleViews=false;peak=0;holdImage=undefined;batchReply=undefined;});
afterEach(async () => {
 const workers: Set<string> | undefined = (globalThis as any).detailV5Workers;
 for (const id of workers ?? []) await settle(id);
});
after(async()=>{globalThis.fetch=originalFetch;await db.$disconnect();assert.ok(path.basename(directory).startsWith("mxpage-v5-test-"));await rm(directory,{recursive:true,force:true,maxRetries:5});});
async function control(run:{id:string;projectId:string},action:Parameters<typeof service.controlDetailRun>[2],data:unknown){return runtime.runWithProviderCredentials(credentials,()=>service.controlDetailRun(run.projectId,run.id,action,data,credentials));}
async function start(h=3,d=4,expected="WAITING_PROMPTS",withStyle=false,newFlow=false,sourceCount=1,simpleFlow=false){
 const p=await db.project.create({data:{name:"白底电饭煲",platform:"general_ecommerce",style:"generic_clean",description:"约 4 L（以说明书为准）",modelSnapshot:{category:"auto"}}});
 await storage.saveUploadAsset({projectId:p.id,type:"MAIN",fileName:"rice.png",fileBuffer:png,mimeType:"image/png",sortOrder:0});
 for(let i=1;i<sourceCount;i++)await storage.saveUploadAsset({projectId:p.id,type:"ANGLE",fileName:`angle-${i}.png`,fileBuffer:png,mimeType:"image/png",sortOrder:i});
 if(withStyle)await storage.saveUploadAsset({projectId:p.id,type:"REFERENCE",purpose:"style_reference",fileName:"style.png",fileBuffer:png,mimeType:"image/png",sortOrder:1});
 const created=await runtime.runWithProviderCredentials(credentials,()=>service.createDetailRun(p.id,{idempotencyKey:randomUUID(),heroCount:h,detailCount:d},credentials));
 let run=await settle(created!.id);assert.equal(run.status,"WAITING_INPUT");let cp=cpOf(run);
 if(!simpleFlow){delete cp.interactionMode;delete cp.renderMode;cp.version=newFlow?"detail-creative-v5.3":"detail-creative-v5.2.2";}
 if(!newFlow){delete cp.productIdentity;delete cp.stageApprovals;}
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 if(expected==="WAITING_INPUT")return run;
 await control(run,"answers",{revision:cp.revision,confirmationId:randomUUID(),brief:cp.brief,answers:[],authorizeProduction:simpleFlow});run=await settle(run.id);assert.equal(run.status,expected,run.error||"");return run;
}
async function approvePrompts(run:Awaited<ReturnType<typeof settle>>){const review=cpOf(run).promptReview!;await control(run,"confirm-prompts",{revision:review.revision,confirmationId:randomUUID(),pages:review.pages});return settle(run.id);}
async function approveSamples(run:Awaited<ReturnType<typeof settle>>){const cp=cpOf(run),body={revision:cp.samples.revision,confirmationId:randomUUID(),assetIds:cp.samples.indexes.map(i=>cp.images.find(p=>p.index===i)!.assetId)};await control(run,"approve-samples",body);return {run:await settle(run.id),body};}

async function createCard(run:Awaited<ReturnType<typeof settle>>){const cp=cpOf(run);await control(run,"generate-identity",{revision:cp.revision,confirmationId:randomUUID(),prompt:cp.productIdentity!.prompt,authorizePaid:true});return settle(run.id);}
async function confirmCard(run:Awaited<ReturnType<typeof settle>>){const cp=cpOf(run);await control(run,"approve-identity",{revision:cp.revision,confirmationId:randomUUID(),assetId:cp.productIdentity!.assetId || null,sourceAssetIds:cp.sourceAssets!.product});return settle(run.id);}
async function confirmStrategy(run:Awaited<ReturnType<typeof settle>>){const cp=cpOf(run);await control(run,"approve-strategy",{revision:cp.revision,confirmationId:randomUUID(),strategy:cp.strategy});return settle(run.id);}
async function confirmDesign(run:Awaited<ReturnType<typeof settle>>){const cp=cpOf(run);await control(run,"approve-design",{revision:cp.revision,confirmationId:randomUUID()});return settle(run.id);}

test("new tasks freeze brand voice through planning, direction and compilation without adding model stages",async()=>{
 let run=await start(1,2,"WAITING_INPUT",false,true,1,true),cp=cpOf(run);
 assert.equal(cp.libraryVersions!.template,NARRATIVE_TEMPLATE_VERSION);
 assert.ok(planningCalls.find(c=>c.kind==="brief")!.system.includes(editorialIdentityObservationRules));
 cp.brief!.facts.push({id:"missing",label:"型号",value:"型号无法仅凭图片确认。",sourceId:"description",use:"specification"});
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 await control(run,"answers",{revision:cp.revision,confirmationId:randomUUID(),brief:cp.brief,answers:[],authorizeProduction:true});
 run=await confirmCard(await settle(run.id));assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 assert.ok(cpOf(run).productIdentity!.prompt!.includes(editorialIdentityObservationRules));
 cp=cpOf(run);assert.ok(cp.brief!.facts.some(f=>f.id==="missing"));
 for(const call of planningCalls.filter(c=>["strategy","direction"].includes(c.kind))){
  assert.ok(call.system.includes("正在向顾客介绍自己的产品"));assert.ok(!call.data.brief.facts.some((f:{id:string})=>f.id==="missing"));
  assert.equal(call.data.research.templateVersion,NARRATIVE_TEMPLATE_VERSION);
 }
 assert.ok(cp.promptReview!.pages.every(p=>p.prompt.includes("作品是本品牌的产品介绍")));
 assert.ok(cp.promptReview!.pages[0].prompt.includes("中性无缝棚背景"));
 assert.ok(cp.promptReview!.pages[1].prompt.includes("进入实际使用时刻"));
 assert.ok(cp.promptReview!.pages[2].prompt.includes("让一个来自原图的关键细节撑满画幅"));
 assert.ok(!cp.promptReview!.pages[2].prompt.match(/禁止项：[^\n]*本页以已指明部位/));
 assert.deepEqual(calls,["brief","identity","strategy","direction"]);
});
test("editorial modules and distinct content forms survive four-page batches and confirmed prompts",async()=>{
 let run=await start(3,8,"WAITING_IDENTITY",false,true,1,true);run=await confirmCard(run);
 assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 const cp=cpOf(run),plan=planningCalls.find(c=>c.kind==="strategy")!;
 assert.equal(plan.data.moduleLibrary.modules.length,30);
 assert.deepEqual(plan.data.research.pages,[],"planning must not inherit the legacy per-page fallback assignment through research");
 assert.ok(plan.system.includes(narrativeCopyRules));
 assert.ok(plan.data.research.narrativeModules.length>0);
 assert.ok(plan.data.research.narrativeModules.every((m:any)=>m.caseId===plan.data.research.narrativeCase.id && m.sourcePages.length>0));
 assert.ok(plan.data.research.narrativeModules.every((m:any)=>m.conclusion && m.conclusion===cp.research!.narrativeModules?.find(source=>source.id===m.id)?.conclusion),"source conclusions remain paired with buyer questions and their visual proof");
 assert.equal(plan.data.research.templates.shared,undefined,"do not repeat legacy execution instructions in the model input");
 assert.equal(plan.data.research.experience.rules,undefined);
 assert.ok(plan.data.research.narrativeModules.every((m:any)=>!m.reversePrompt));
 assert.ok(cp.research!.templates!.shared,"full source snapshot remains available for inspection");
 assert.ok(plan.data.slots.every((s:any)=>!s.role),"new planner must not receive the old looping fallback roles");
 assert.equal(cp.strategy!.pages.length,11);
 const requests=planningCalls.filter(c=>c.kind==="direction");assert.equal(requests.length,3);
 for(const request of requests){
   assert.equal(request.data.research.pages.length,cp.strategy!.pages.length,"page retrieval happens only after the actual plan exists");
   assert.deepEqual(request.data.currentPages.map((p:any)=>p.index),request.data.pageIndexes);
   assert.deepEqual(request.data.currentPages,cp.strategy!.pages.filter(p=>request.data.pageIndexes.includes(p.index)));
 }
 assert.equal(requests[0].data.previousDirections.length,0);assert.equal(requests[1].data.previousDirections.length,4);assert.equal(requests[2].data.previousDirections.length,8);
 assert.ok(new Set(Object.values(cp.pageContentRequirements!).map(r=>r.editorial!.contentForm)).size>=5);
 assert.ok(cp.promptReview!.pages.every(p=>p.prompt.includes("本页板块导演要求")));
 const saved=structuredClone(cp.promptReview!.pages);run=await approvePrompts(run);
 assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");assert.deepEqual(cpOf(run).promptReview!.pages,saved);
 run=(await approveSamples(run)).run;assert.equal(run.status,"COMPLETED",run.error || "");
 assert.ok(imagePrompts.slice(1).every(p=>p.includes(editorialStyleInstruction)));
 assert.equal(planningCalls.filter(c=>c.kind==="direction").length,3);
});

test("V5.4.3 retains its original planning inputs and saved prompts after V5.4.4 ships",async()=>{
 let run=await start(1,2,"WAITING_IDENTITY",false,true,1,true),cp=cpOf(run);
 cp.libraryVersions!.template=EDITORIAL_TEMPLATE_VERSION;
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 run=await confirmCard(run);assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 const plan=planningCalls.find(c=>c.kind==="strategy")!;
 assert.ok(plan.data.research.pages.length>0);
 assert.equal(plan.data.research.narrativeModules,undefined);
 assert.ok(!plan.system.includes(narrativeCopyRules));
 const saved=structuredClone(cpOf(run).promptReview!.pages);
 run=await approvePrompts(run);assert.deepEqual(cpOf(run).promptReview!.pages,saved);
 assert.equal(cpOf(run).libraryVersions!.template,EDITORIAL_TEMPLATE_VERSION);
});
test("revised editorial plans refresh pending captions and retain the original plan history",async()=>{
 let run=await start(1,2,"WAITING_IDENTITY",false,true,1,true);run=await confirmCard(run);
 const cp=cpOf(run),oldTitle=cp.images[1].title,plan=structuredClone(cp.strategy!);
 plan.pages[1].conclusion="改为说明真实部件与使用关系";
 const imagesBefore=calls.filter(c=>c==="image").length;
 await control(run,"revise-plan",{revision:cp.revision,confirmationId:randomUUID(),strategy:plan,authorizePlanning:true});run=await settle(run.id);
 assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 assert.equal(cpOf(run).images[1].title,plan.pages[1].conclusion);
 assert.equal(cpOf(run).history!.at(-1)!.images[1].title,oldTitle);
 assert.equal(calls.filter(c=>c==="image").length,imagesBefore);
});

test("V5.4.2 brand tasks retain their prior content requirements when resumed",async()=>{
 let run=await start(1,2,"WAITING_IDENTITY",false,true,1,true),cp=cpOf(run);
 cp.libraryVersions!.template=BRAND_TEMPLATE_VERSION;
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 run=await confirmCard(run);assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 assert.ok(!planningCalls.find(c=>c.kind==="strategy")!.data.moduleLibrary);
 assert.ok(cpOf(run).promptReview!.pages.every(p=>!p.prompt.includes("本页板块导演要求")));
 assert.equal(cpOf(run).pageContentRequirements![1].minimumSupportingVisuals,3);
});
test("existing image-model template keeps its original voice on resume",async()=>{
 let run=await start(1,2,"WAITING_IDENTITY",false,true,1,true),cp=cpOf(run);
 cp.libraryVersions!.template="commerce-image-layout-v5.4.1";
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 run=await confirmCard(run);assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 assert.ok(planningCalls.filter(c=>["strategy","direction"].includes(c.kind)).every(c=>!c.system.includes("正在向顾客介绍自己的产品")));
 assert.ok(cpOf(run).promptReview!.pages.every(p=>!p.prompt.includes("作品是本品牌的产品介绍")));
});

test("AI supplementation stays a draft and needs explicit adoption and production authorization",async()=>{
 let run=await start(1,2,"WAITING_INPUT",false,true,1,true),cp=cpOf(run);const original=structuredClone(cp.brief!.facts);
 await assert.rejects(control(run,"answers",{revision:cp.revision,confirmationId:randomUUID(),brief:cp.brief,answers:[]}),/授权/);
 cp.brief!.missingFields=[{id:"capacity",question:"容量是多少？"}];await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 await control(run,"suggestions",{revision:cp.revision,confirmationId:randomUUID(),authorizePlanning:true});run=await settle(run.id);cp=cpOf(run);
 assert.equal(run.status,"WAITING_INPUT");assert.deepEqual(cp.brief!.facts,original);assert.ok(cp.supplemental!.result!.facts.length);assert.equal(cp.inputConfirmed,undefined);assert.equal(calls.filter(c=>c==="identity").length,0);
 assert.equal(cp.supplemental!.result!.answers[0].answer,"未知，按现有资料设计");
 await control(run,"answers",{revision:cp.revision,confirmationId:randomUUID(),brief:cp.brief,answers:[{id:"capacity",answer:"  "}],authorizeProduction:true});
 run=await settle(run.id);cp=cpOf(run);
 assert.equal(run.status,"WAITING_IDENTITY");
 assert.deepEqual(cp.answers,[]);
 assert.deepEqual(cp.brief!.facts,original);
});

test("thin image-model pages retain usable copy and reach prompt review using the saved plan",async()=>{
 let run=await start(1,2,"WAITING_IDENTITY",false,true,1,true);thinDirection=true;run=await confirmCard(run);
 assert.equal(run.status,"WAITING_PROMPTS",run.error || "");assert.equal(calls.filter(c=>c==="image").length,0);
 assert.match(cpOf(run).promptReview!.pages[1].prompt,/为每一餐留出从容/);
 run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");
});

test("six pages survive duplicate, malformed, missing and batch-relative directions through final generation",async()=>{
 let run=await start(3,3,"WAITING_IDENTITY",false,true,1,true);
 batchReply=pages=>pages.length===4 ? [pages[2],pages[0],pages[2],{index:1},pages[3]] :
   pages.map((p,i)=>({...p,index:String(i+1),subject:`second-batch-${i}`})).reverse();
 run=await confirmCard(run);assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 const cp=cpOf(run);
 assert.equal(cp.promptReview!.pages.length,6);
 assert.deepEqual(Object.values(cp.directions).filter(d=>d.planningSource).map(d=>d.index),[1]);
 assert.equal(cp.directions[4].subject,"second-batch-0");assert.equal(cp.directions[5].subject,"second-batch-1");
 assert.equal(calls.filter(c=>c==="direction").length,2);
 run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");
 run=(await approveSamples(run)).run;assert.equal(run.status,"COMPLETED",run.error || "");
 assert.equal(cpOf(run).images.filter(i=>i.assetId).length,6);
});

test("old discarded batches can finish all remaining planning locally on ordinary resume",async()=>{
 let run=await start(3,3,"WAITING_IDENTITY",false,true,1,true);run=await confirmCard(run);
 const cp=cpOf(run),key=`DIRECTION:${cp.revision}:0`,issue="本批分镜数量或编号不匹配";
 const saved=structuredClone(cp.directions[2]),card=cp.productIdentity!.assetId,attempts=cp.attempts[key];
 delete cp.promptReview;cp.images=[];cp.directions={2:saved};
 cp.requests[key]={...cp.requests[key],state:"uncertain",error:issue};delete cp.requests[`DIRECTION:${cp.revision}:4`];
 await db.detailRun.update({where:{id:run.id},data:{status:"FAILED",stage:"逐页美术设计",error:issue,checkpoint:JSON.parse(JSON.stringify(cp))}});
 const before=calls.length;
 await service.controlDetailRun(run.projectId,run.id,"resume",{},{});run=await settle(run.id);
 assert.equal(run.status,"WAITING_PROMPTS",run.error || "");assert.equal(calls.length,before);
 const recovered=cpOf(run);assert.equal(recovered.requests[key].state,"reconciled");
 assert.equal(recovered.attempts[key],attempts);assert.equal(recovered.productIdentity!.assetId,card);
 assert.deepEqual(recovered.directions[2],saved);assert.equal(recovered.promptReview!.pages.length,6);
});

test("V5.4 resumes saved paraphrased directions locally without repeating paid requests",async()=>{
 let run=await start(1,4,"WAITING_IDENTITY",false,true,1,true);
 run=await confirmCard(run);assert.equal(run.status,"WAITING_PROMPTS",run.error || "");
 const cp=cpOf(run),savedRequests=structuredClone(cp.requests),savedIdentity=structuredClone(cp.productIdentity);
 delete cp.promptReview;
 for(const d of Object.values(cp.directions))for(const unit of d.contentUnits!)unit.answer=`内部摘要：${unit.buyerQuestion}`;
 const savedDirections=structuredClone(cp.directions),before=calls.length;
 await db.detailRun.update({where:{id:run.id},data:{status:"FAILED",stage:"COMPILE",error:"p0-u1 解释只存在于计划中，未进入消费者能看到的文字",checkpoint:JSON.parse(JSON.stringify(cp))}});
 await service.controlDetailRun(run.projectId,run.id,"resume",{},{});run=await settle(run.id);
 assert.equal(run.status,"WAITING_PROMPTS",run.error || "");assert.equal(run.error,null);assert.equal(calls.length,before);
 const recovered=cpOf(run);
 assert.equal(recovered.promptReview!.pages.length,5);assert.equal(recovered.promptReview!.approvedAt,undefined);
 assert.deepEqual(recovered.requests,savedRequests);assert.deepEqual(recovered.productIdentity,savedIdentity);assert.deepEqual(recovered.directions,savedDirections);
 assert.equal(await db.pageSection.count({where:{projectId:run.projectId}}),5);
 for(const page of recovered.promptReview!.pages)assert.doesNotMatch(page.prompt,/内部摘要/);
 // Once approved, recovery must use the user's saved prompt, not the new compiler.
 recovered.promptReview!.pages[0].prompt+="\n保留用户已确认的完整文字";
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(recovered))}});
 run=await approvePrompts(await settle(run.id));assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");
 const approved=structuredClone(cpOf(run).promptReview),images=structuredClone(cpOf(run).images),count=calls.length;
 await db.detailRun.update({where:{id:run.id},data:{status:"INTERRUPTED"}});
 await service.controlDetailRun(run.projectId,run.id,"resume",{},{});run=await settle(run.id);
 assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(calls.length,count);
 assert.deepEqual(cpOf(run).promptReview,approved);assert.deepEqual(cpOf(run).images,images);
});

test("V5.4 retries only saved image downloads and preserves paid request identity and prompts",async t=>{
 let run=await confirmCard(await start(1,2,"WAITING_IDENTITY",false,true,1,true));
 failImage=true;run=await approvePrompts(run);assert.equal(run.status,"PARTIAL");
 const cp=cpOf(run),sample=cp.images.find(i=>cp.samples.indexes.includes(i.index))!,key=`GENERATE:${sample.sectionId}:${sample.correctionCount}`;
 cp.requests[key].resultSource={url:"https://v5.test/saved-image.png"};
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 const before=calls.length;let downloads=0,fail=true;
 t.mock.method(globalThis,"fetch",async(url:unknown,init?:RequestInit)=>{
  assert.equal(String(url),"https://v5.test/saved-image.png");assert.equal(init?.method,"GET");assert.equal(init?.headers,undefined);downloads++;
  if(fail)throw new TypeError("fetch failed",{cause:Object.assign(new Error("connection reset"),{code:"ECONNRESET"})});
  return new Response(new Uint8Array(png));
 });
 await service.controlDetailRun(run.projectId,run.id,"resume",{recoverImagesOnly:true},{});run=await settle(run.id);
 assert.equal(downloads,3);assert.equal(run.status,"PARTIAL");assert.equal(cpOf(run).lastError!.code,"IMAGE_DOWNLOAD_FAILED");
 assert.deepEqual(cpOf(run).requests[key].resultSource,cp.requests[key].resultSource);
 assert.ok(!cpOf(run).images.some(i=>i.assetId));
 fail=false;await service.controlDetailRun(run.projectId,run.id,"resume",{recoverImagesOnly:true},{});run=await settle(run.id);
 assert.equal(downloads,4);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");assert.equal(run.error,null);
 assert.equal(calls.length,before);assert.deepEqual(cpOf(run).attempts,cp.attempts);assert.deepEqual(cpOf(run).promptReview,cp.promptReview);
 assert.equal(cpOf(run).requests[key].requestId,cp.requests[key].requestId);assert.equal(cpOf(run).requests[key].state,"completed");
 assert.equal(cpOf(run).images.filter(i=>i.assetId).length,1);assert.ok(!cpOf(run).samples.approvedAt);
});

test("V5.4 keeps full design and one detail style preview, then generates the rest without local typesetting",async()=>{
 let run=await start(1,3,"WAITING_IDENTITY",true,true,1,true),cp=cpOf(run);
 assert.deepEqual(calls,["brief","identity"]);assert.ok(cp.productIdentity!.assetId);assert.equal(cp.strategy,undefined);
 run=await confirmCard(run);assert.equal(run.status,"WAITING_PROMPTS",run.error || "");cp=cpOf(run);
 assert.ok(cp.research?.experience);assert.equal(cp.promptReview!.pages.length,4);assert.equal(calls.filter(c=>c==="image").length,0);
 for(const d of Object.values(cp.directions)){assert.equal(d.textBlocks.length,0);assert.ok(d.copyBlocks!.some(b=>b.role==="body"));assert.ok(d.contentUnits!.length>=3);}
 assert.equal(cp.samples.indexes.length,1);assert.equal(cp.strategy!.pages[cp.samples.indexes[0]].kind,"DETAIL");
 run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");assert.equal(calls.filter(c=>c==="image").length,1);
 cp=cpOf(run);const saved=cp.images.find(i=>i.assetId)!;assert.equal(saved.assetId,saved.rawAssetId);
 await assert.rejects(control(run,"resume",{}),/不能跳过/);
 run=(await approveSamples(run)).run;assert.equal(run.status,"COMPLETED",run.error || "");assert.equal(calls.filter(c=>c==="image").length,4);
 assert.ok(cpOf(run).images.every(i=>i.assetId===i.rawAssetId));assert.deepEqual(referenceCalls.filter(c=>c.kind==="image").map(c=>c.count),[2,3,3,3]);
 const count=calls.length;await control(run,"resume",{});await settle(run.id);assert.equal(calls.length,count);
});

test("style feedback keeps content rules and identity, retains history and requires a new human approval",async()=>{
 let run=await approvePrompts(await confirmCard(await start(1,2,"WAITING_IDENTITY",false,true,1,true))),cp=cpOf(run);
 const old=cp.images.find(i=>i.assetId)!.assetId,body={revision:cp.samples.revision,confirmationId:randomUUID(),indexes:cp.samples.indexes,text:"增加局部解释，画面更温暖",authorizePaid:true};
 await control(run,"sample-feedback",body);run=await settle(run.id);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");cp=cpOf(run);
 assert.equal(cp.history!.at(-1)!.images.find(i=>i.assetId)!.assetId,old);assert.notEqual(cp.images.find(i=>i.assetId)!.assetId,old);
 assert.ok(cp.directions[cp.samples.indexes[0]].copyBlocks!.some(b=>b.role==="body"));assert.ok(cp.sampleFeedback!.appliedAt);assert.equal(cp.samples.approvedAt,undefined);
 const count=calls.length;await control(run,"sample-feedback",body);assert.equal(calls.length,count);
 assert.equal(calls.filter(c=>c==="feedback").length,1);assert.equal(calls.filter(c=>c==="image").length,2);
});

test("invalid feedback retains the saved style and requires an explicit paid retry",async()=>{
 let run=await approvePrompts(await confirmCard(await start(1,2,"WAITING_IDENTITY",false,true,1,true))),cp=cpOf(run);
 const old=cp.images.find(i=>i.assetId)!.assetId;thinDirection=true;
 await control(run,"sample-feedback",{revision:cp.samples.revision,confirmationId:randomUUID(),indexes:cp.samples.indexes,text:"更丰富地解释已有内容",authorizePaid:true});run=await settle(run.id);
 assert.equal(run.status,"PARTIAL");assert.equal(cpOf(run).images.find(i=>i.assetId)!.assetId,old);assert.equal(cpOf(run).sampleFeedback!.result,undefined);
 const count=calls.length;await control(run,"resume",{});run=await settle(run.id);assert.equal(calls.length,count);
 thinDirection=false;await control(run,"resume",{retryUncertain:true});run=await settle(run.id);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");assert.notEqual(cpOf(run).images.find(i=>i.assetId)!.assetId,old);
});

test("V5.4 multi-view and hero-only jobs need no generated card and still use just one style preview",async()=>{
 multipleViews=true;let run=await start(3,0,"WAITING_PROMPTS",false,true,2,true);
 assert.equal(calls.filter(c=>c==="identity").length,0);assert.ok(cpOf(run).productIdentity!.approvedAt);
 run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(cpOf(run).samples.indexes.length,1);
});

test("historical V5.3 still gates identity, strategy and design; every page receives originals and approved card",async()=>{
 let run=await start(1,3,"WAITING_IDENTITY",true,true),cp=cpOf(run);
 assert.equal(cp.productIdentity?.mode,"generated");assert.equal(cp.strategy,undefined);assert.deepEqual(calls,["brief"]);
 await assert.rejects(control(run,"resume",{}),/不能跳过/);
 await assert.rejects(control(run,"approve-identity",{revision:cp.revision,confirmationId:randomUUID(),assetId:null,sourceAssetIds:cp.sourceAssets!.product}),/当前角色卡/);
 await assert.rejects(control(run,"approve-strategy",{revision:cp.revision,confirmationId:randomUUID(),strategy:strategy(1,3)}),/角色卡/);
 run=await createCard(run);cp=cpOf(run);assert.equal(run.status,"WAITING_IDENTITY");assert.ok(cp.productIdentity?.assetId);assert.equal(cp.images.length,0);assert.equal(calls.filter(c=>c==="identity").length,1);
 const cardId=cp.productIdentity!.assetId!;
 run=await confirmCard(run);assert.equal(run.status,"WAITING_STRATEGY");assert.ok(cpOf(run).research?.experience);assert.equal(calls.filter(c=>c==="direction").length,0);
 await assert.rejects(control(run,"resume",{}),/不能跳过/);
 run=await confirmStrategy(run);assert.equal(run.status,"WAITING_DESIGN");assert.equal(cpOf(run).promptReview,undefined);assert.equal(calls.filter(c=>c==="image").length,0);
 cp=cpOf(run);const changed=structuredClone(cp.directions[1]);changed.composition="保留原图面板；右侧主画面、左侧三项解释";
 const n=calls.length;await control(run,"save-direction",{revision:cp.revision,confirmationId:randomUUID(),direction:changed});run=await settle(run.id);assert.equal(calls.length,n);assert.equal(cpOf(run).directions[1].composition,changed.composition);
 run=await confirmDesign(run);assert.equal(run.status,"WAITING_PROMPTS");assert.equal(cpOf(run).promptReview!.pages.length,4);
 run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(calls.filter(c=>c==="image").length,2);
 const result=await approveSamples(run);run=result.run;assert.equal(run.status,"COMPLETED");
 assert.deepEqual(referenceCalls.filter(c=>c.kind==="image").map(c=>c.count),[2,2,3,3]);
 assert.deepEqual(referenceCalls.filter(c=>c.kind==="identity").map(c=>c.count),[1]);
 assert.deepEqual(referenceCalls.filter(c=>c.kind==="strategy" || c.kind==="direction").map(c=>c.count),[3,3]);
 assert.ok(cpOf(run).images.every(i=>i.referenceAssetIds?.includes(cardId)));
 const images=await db.productAsset.findMany({where:{projectId:run.projectId,type:"GENERATED"}});
 for(const a of images.filter(a=>(a.metadata as any)?.purpose==="render_source")){assert.deepEqual((a.metadata as any).identityCardIds,[cardId]);assert.equal((a.metadata as any).productReferenceIds.length,1);}
 const before=calls.length;await control(run,"resume",{});await settle(run.id);assert.equal(calls.length,before);
});

test("V5 status polling can read a live lease under a SQLite write lock and recover it after expiry", async () => {
 const run = await start(1, 1, "WAITING_INPUT");
 const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
 const writer = new DatabaseSync(path.join(directory, "test.db"));
 try {
   for (const status of ["RUNNING", "CANCELED"]) {
     await db.detailRun.update({ where: { id: run.id }, data: { status, leaseToken: "test-owner", leaseUntil: new Date(Date.now() + 60_000) } });
     writer.exec("BEGIN IMMEDIATE");
     try {
       const current = await service.getDetailRun(run.projectId, run.id);
       assert.equal(current?.status, status);
       assert.equal(current?.draining, status === "CANCELED");
     } finally { writer.exec("ROLLBACK"); }
     await db.detailRun.update({ where: { id: run.id }, data: { leaseUntil: new Date(0) } });
     const recovered = await service.getDetailRun(run.projectId, run.id);
     assert.equal(recovered?.status, status === "RUNNING" ? "INTERRUPTED" : "CANCELED");
     assert.equal(recovered?.draining, false);
     assert.equal((await db.detailRun.findUniqueOrThrow({ where: { id: run.id } })).leaseToken, null);
   }
 } finally { writer.close(); }
});

test("multiple confirmed source angles use originals without an extra identity generation",async()=>{
 multipleViews=true;let run=await start(0,1,"WAITING_IDENTITY",false,true,2);
 assert.equal(cpOf(run).productIdentity?.mode,"provided");run=await confirmCard(run);assert.equal(run.status,"WAITING_STRATEGY");assert.equal(calls.filter(c=>c==="identity").length,0);
 run=await confirmStrategy(run);run=await confirmDesign(run);run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(cpOf(run).samples.indexes.length,1);
 assert.deepEqual(referenceCalls.filter(c=>c.kind==="image").map(c=>c.count),[2]);
});

test("two uploads of the same angle still require a three-view card",async()=>{
 const run=await start(1,0,"WAITING_IDENTITY",false,true,2);assert.equal(cpOf(run).productIdentity?.mode,"generated");assert.equal(calls.length,1);
});

test("identity uncertainty, explicit revision, stale approval and replay preserve paid-request semantics",async()=>{
 let run=await start(1,2,"WAITING_IDENTITY",false,true);failImage=true;run=await createCard(run);assert.equal(run.status,"FAILED");const count=calls.length;
 await control(run,"resume",{});run=await settle(run.id);assert.equal(calls.length,count);
 await control(run,"resume",{retryUncertain:true});run=await settle(run.id);assert.equal(run.status,"WAITING_IDENTITY");assert.equal(calls.filter(c=>c==="identity").length,2);
 let cp=cpOf(run);const old=cp.productIdentity!.assetId;
 const body={revision:cp.revision,confirmationId:randomUUID(),prompt:cp.productIdentity!.prompt+"\n保持盖柄。",authorizePaid:true};
 await control(run,"revise-identity",body);run=await settle(run.id);cp=cpOf(run);assert.notEqual(cp.productIdentity!.assetId,old);assert.equal(cp.productIdentity!.history?.[0].assetId,old);
 assert.ok(await db.productAsset.findUnique({where:{id:old}}));const before=calls.length;await control(run,"revise-identity",body);assert.equal(calls.length,before);
 await assert.rejects(control(run,"approve-identity",{revision:cp.revision,confirmationId:randomUUID(),assetId:old,sourceAssetIds:cp.sourceAssets!.product}),/当前角色卡/);
});

test("saved orphan identity asset is recovered with no provider call",async()=>{
 let run=await createCard(await start(1,0,"WAITING_IDENTITY",false,true)),cp=cpOf(run);const id=cp.productIdentity!.assetId;
 cp.productIdentity!.assetId=undefined;cp.requests["IDENTITY:0"].state="uncertain";
 await db.detailRun.update({where:{id:run.id},data:{status:"FAILED",checkpoint:JSON.parse(JSON.stringify(cp))}});
 const before=calls.length;await service.controlDetailRun(run.projectId,run.id,"resume",{recoverImagesOnly:true},{});run=await settle(run.id);
 assert.equal(cpOf(run).productIdentity!.assetId,id);assert.equal(calls.length,before);assert.equal(run.status,"WAITING_IDENTITY");
});
test("historical V5.2 flow freezes planning, uses two samples, idempotent approval and concurrency two",async()=>{
 let run=await start(3,4,"WAITING_PROMPTS",true);const before=cpOf(run);assert.equal(before.workflowVersion,5);assert.equal(before.promptReview!.pages.length,7);assert.equal(calls.filter(c=>c==="direction").length,2);assert.equal(calls.filter(c=>c==="image").length,0);
 assert.deepEqual(referenceCalls.map(c=>c.count),[1,2,2,2]);
 run=await approvePrompts(run);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error||"");assert.equal(calls.filter(c=>c==="image").length,2);
 await assert.rejects(control(run,"resume",{}),/不能跳过/);
 const result=await approveSamples(run);run=result.run;assert.equal(run.status,"COMPLETED",run.error||"");assert.equal(calls.filter(c=>c==="image").length,7);assert.ok(peak<=2);
 await control(run,"approve-samples",result.body);await control(run,"resume",{});run=await settle(run.id);assert.equal(calls.filter(c=>c==="image").length,7);assert.equal(calls.filter(c=>c==="strategy").length,1);
 assert.deepEqual(cpOf(run).research,before.research);assert.ok(cpOf(run).images.every(i=>i.rawAssetId&&i.assetId&&i.rawAssetId!==i.assetId));
 assert.deepEqual(referenceCalls.filter(c=>c.kind==="image").map(c=>c.count),[1,1,2,2,2,2,2]);
});

test("thin content is rejected locally before any paid image and is not retried automatically",async()=>{
 thinDirection=true;let run=await start(1,2,"FAILED");const count=calls.length;
 assert.equal(cpOf(run).lastError?.code,"PAGE_CONTENT_INCOMPLETE");assert.match(run.error||"",/内容不足/);assert.equal(calls.filter(c=>c==="image").length,0);
 await control(run,"resume",{});run=await settle(run.id);assert.equal(calls.length,count);assert.equal(run.status,"FAILED");
});

test("local explanation edits update content bindings without image requests; old prompts keep their contract",async()=>{
 let run=await start(1,2),cp=cpOf(run),changed=structuredClone(cp.directions[1]);changed.textBlocks.find(b=>b.id==="note-0")!.text="在备餐台面集中放置食材";
 await control(run,"save-layout",{revision:cp.revision,confirmationId:randomUUID(),direction:changed});run=await settle(run.id);cp=cpOf(run);
 assert.equal(cp.directions[1].contentUnits![0].answer,"在备餐台面集中放置食材");assert.equal(calls.filter(c=>c==="image").length,0);
 delete cp.pageContentVersion;delete cp.pageContentRequirements;for(const d of Object.values(cp.directions))delete d.contentUnits;
 await db.detailRun.update({where:{id:run.id},data:{checkpoint:JSON.parse(JSON.stringify(cp))}});
 const before=calls.filter(c=>c==="direction").length;run=await approvePrompts(await settle(run.id));
 assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(calls.filter(c=>c==="direction").length,before);assert.equal(cpOf(run).pageContentRequirements,undefined);
 const current=cpOf(run),sample=current.images.find(i=>i.index===current.samples.indexes[0])!,raw=sample.rawAssetId,n=calls.length;
 changed=structuredClone(current.directions[sample.index]);changed.imageLayout={background:"#FAF8F3",panels:[{id:"main",source:{x:0,y:0,width:100,height:100},target:{x:5,y:35,width:90,height:30},radius:10,fit:"contain"}]};
 await control(run,"save-layout",{revision:current.revision,confirmationId:randomUUID(),direction:changed});run=await settle(run.id);
 assert.equal(calls.length,n);assert.equal(cpOf(run).images.find(i=>i.index===sample.index)!.rawAssetId,raw);assert.notEqual(cpOf(run).images.find(i=>i.index===sample.index)!.assetId,sample.assetId);
});
test("ambiguous sample request requires explicit retry; saved sample never regenerated",async()=>{
 let run=await start(1,2);failImage=true;run=await approvePrompts(run);assert.equal(run.status,"PARTIAL");const n=calls.filter(c=>c==="image").length;
 await control(run,"resume",{});run=await settle(run.id);assert.equal(calls.filter(c=>c==="image").length,n);
 await assert.rejects(control(run,"resume",{retryUncertain:true,recoverImagesOnly:true}),/不能同时/);
 await control(run,"resume",{retryUncertain:true});run=await settle(run.id);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(calls.filter(c=>c==="image").length,n+1);
});
test("typesetting failure retains raw and resumes only local composition",async()=>{
 let run=await start(0,1);failRender=true;run=await approvePrompts(run);assert.equal(run.status,"PARTIAL");let cp=cpOf(run);assert.ok(cp.images[0].rawAssetId);const n=calls.length;
 const raw=await db.productAsset.findUniqueOrThrow({where:{id:cp.images[0].rawAssetId}});const {writeFile}=await import("node:fs/promises");await writeFile(path.join(process.env.STORAGE_ROOT!,raw.filePath),png);
 await control(run,"resume",{});run=await settle(run.id);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error||"");assert.equal(calls.length,n);
 cp=cpOf(run);const changed=direction(0);changed.textBlocks[0].text="新的本地标题";await control(run,"save-layout",{revision:cp.revision,confirmationId:randomUUID(),direction:changed});run=await settle(run.id);assert.equal(calls.length,n);assert.equal(cpOf(run).directions[0].textBlocks[0].text,"新的本地标题");
});

test("30 pages use at most four directions per batch and freeze library versions",async()=>{
 const run=await start(10,20),cp=cpOf(run);
 assert.equal(cp.promptReview!.pages.length,30);assert.equal(calls.filter(c=>c==="direction").length,8);
 assert.ok(cp.libraryVersions?.research);assert.ok(cp.libraryVersions?.template);assert.ok(cp.libraryVersions?.categoryProfile);
 assert.ok(cp.research?.industry);assert.ok(cp.research?.templates?.shared);
});

test("cancel drains only the dispatched sample; concurrent resumes start a single worker",async()=>{
 let run=await start(1,2);let release!:()=>void;holdImage=new Promise<void>(resolve=>{release=resolve;});
 const review=cpOf(run).promptReview!;
 try {
   await control(run,"confirm-prompts",{revision:review.revision,confirmationId:randomUUID(),pages:review.pages});
   for(let i=0;i<500 && !inFlight;i++)await pause();assert.equal(inFlight,1);
   await control(run,"cancel",{});
 } finally { release(); holdImage=undefined; }
 run=await settle(run.id);
 assert.equal(run.status,"CANCELED");assert.equal(cpOf(run).images.filter(i=>i.assetId).length,1);assert.equal(calls.filter(c=>c==="image").length,1);
 const results=await Promise.allSettled([control(run,"resume",{}),control(run,"resume",{})]);assert.ok(results.some(r=>r.status==="fulfilled"));
 run=await settle(run.id);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");assert.equal(calls.filter(c=>c==="image").length,2);
});

test("edited prompts survive resume, direction revision preserves generated pages, and samples are versioned",async()=>{
 let run=await start(1,3),cp=cpOf(run);const pages=structuredClone(cp.promptReview!.pages);pages[0].prompt+="\n用户手动确认的构图约束";
 await control(run,"confirm-prompts",{revision:cp.promptReview!.revision,confirmationId:randomUUID(),pages});run=await settle(run.id);cp=cpOf(run);
 const originalAssets=cp.images.filter(i=>i.assetId).map(i=>i.assetId),beforeCalls=calls.filter(c=>c==="image").length;
 const plan=structuredClone(cp.strategy!);plan.visualSystem.signature="改变尚未生成页面的光线节奏";
 await control(run,"revise-plan",{revision:cp.revision,confirmationId:randomUUID(),strategy:plan,authorizePlanning:true});run=await settle(run.id);cp=cpOf(run);
 assert.equal(run.status,"WAITING_PROMPTS");assert.equal(cp.promptReview!.pages[0].prompt,pages[0].prompt);assert.deepEqual(cp.images.filter(i=>i.assetId).map(i=>i.assetId),originalAssets);assert.equal(calls.filter(c=>c==="image").length,beforeCalls);
 await assert.rejects(control(run,"resume",{}),/不能跳过/);run=await approvePrompts(run);cp=cpOf(run);
 const index=cp.samples.indexes[0],image=cp.images.find(i=>i.index===index)!,previous=image.assetId;
 const body={revision:cp.samples.revision,confirmationId:randomUUID(),authorizePaid:true,pages:[{index,prompt:cp.promptReview!.pages[index].prompt+"\n更明确的柔光",direction:cp.directions[index]}]};
 await control(run,"revise-samples",body);run=await settle(run.id);assert.equal(calls.filter(c=>c==="image").length,beforeCalls+1);assert.notEqual(cpOf(run).images.find(i=>i.index===index)!.assetId,previous);
 assert.ok(await db.productAsset.findUnique({where:{id:previous}}));assert.ok(cpOf(run).history?.length);
 await control(run,"revise-samples",body);assert.equal(calls.filter(c=>c==="image").length,beforeCalls+1);
 await assert.rejects(control(run,"revise-samples",{...body,pages:[{...body.pages[0],prompt:"changed"}]}),/幂等键/);
});

test("an image preparation failure can resume without authorizing a second paid request",async()=>{
 let run=await start(0,1);
 const review=cpOf(run).promptReview!;
 const before=calls.length;
 await service.controlDetailRun(run.projectId,run.id,"confirm-prompts",{revision:review.revision,confirmationId:randomUUID(),pages:review.pages},{});
 run=await settle(run.id);
 const cp=cpOf(run), key=`GENERATE:${cp.images[0].sectionId}:0`;
 assert.equal(cp.requests[key].state,"unsubmitted");
 assert.equal(cp.attempts[key] ?? 0,0);
 assert.equal(calls.length,before);
 assert.match(cp.lastError!.message,/API Key/);
 await control(run,"resume",{});run=await settle(run.id);
 assert.equal(run.status,"WAITING_SAMPLE_APPROVAL");
 assert.equal(cpOf(run).attempts[key],1);
 assert.deepEqual(calls.slice(before),["image"]);
});

test("orphan raw recovery and local composition require no provider credentials",async()=>{
 let run=await start(0,1);run=await approvePrompts(run);const cp=cpOf(run),raw=cp.images[0].rawAssetId;
 cp.images[0].rawAssetId=undefined;cp.images[0].assetId=undefined;cp.requests[`GENERATE:${cp.images[0].sectionId}:0`].state="uncertain";
 await db.detailRun.update({where:{id:run.id},data:{status:"PARTIAL",checkpoint:JSON.parse(JSON.stringify(cp))}});
 const n=calls.length;
 await service.controlDetailRun(run.projectId,run.id,"resume",{},{});run=await settle(run.id);
 assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error||"");assert.equal(calls.length,n);assert.equal(cpOf(run).images[0].rawAssetId,raw);assert.equal(cpOf(run).requests[`GENERATE:${cp.images[0].sectionId}:0`].state,"completed");
});

test("image-model direct sample prompt revision sends exact copy with only one image request",async()=>{
 let run=await start(0,1,"WAITING_IDENTITY",false,true,1,true);run=await confirmCard(run);run=await approvePrompts(run);
 const cp=cpOf(run),index=cp.samples.indexes[0],image=cp.images.find(i=>i.index===index)!,before=calls.length;
 const prompt=cp.promptReview!.pages.find(p=>p.sectionId===image.sectionId)!.prompt+"\n用户明确的场景修订";
 await control(run,"revise-samples",{revision:cp.samples.revision,confirmationId:randomUUID(),authorizePaid:true,pages:[{index,prompt,direction:cp.directions[index]}]});
 run=await settle(run.id);assert.equal(run.status,"WAITING_SAMPLE_APPROVAL",run.error || "");
 assert.deepEqual(calls.slice(before),["image"],"direct copy editing must not add a planning/feedback request");
 assert.ok(imagePrompts.at(-1)!.startsWith(prompt+"\n"));
 assert.equal(cpOf(run).promptReview!.pages.find(p=>p.sectionId===image.sectionId)!.prompt,prompt);
 assert.ok(cpOf(run).history!.some(h=>h.images.some(i=>i.assetId===image.assetId)));
});

test("explicit replan preserves history and canceled expired leases can resume",async()=>{
 let run=await start(1,2),cp=cpOf(run);const previous=structuredClone(cp.strategy);
 await control(run,"revise-plan",{revision:cp.revision,confirmationId:randomUUID(),replan:true,direction:"改变购买主线",authorizePlanning:true});run=await settle(run.id);
 assert.equal(calls.filter(c=>c==="strategy").length,2);assert.deepEqual(cpOf(run).history?.at(-1)?.strategy,previous);assert.equal(run.status,"WAITING_PROMPTS");
 assert.ok(cpOf(run).sourceAssets?.product.length);assert.ok(cpOf(run).history?.at(-1)?.research);
 await db.detailRun.update({where:{id:run.id},data:{status:"CANCELED",leaseToken:"crashed-worker",leaseUntil:new Date(0)}});
 await control(run,"resume",{});run=await settle(run.id);assert.equal(run.status,"WAITING_PROMPTS");assert.equal(calls.filter(c=>c==="strategy").length,2);
});
