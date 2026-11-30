import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import sharp from "sharp";
import { prisma } from "@/lib/db/prisma";
import { textSettings } from "@/lib/ai/text-protocol";
import { getProviderAdapter, type ProviderSnapshot } from "@/lib/services/provider-service";
import { runWithProviderCredentials, type RequestProviderCredentials } from "@/lib/services/provider-runtime";
import { readStorageFile, saveGeneratedImage } from "@/lib/storage/asset-manager";
import { workflowReferenceAssets } from "@/lib/utils/asset-purpose";
import { requestErrorMessage } from "@/lib/utils/request-error";
import { startTiming, touchTiming } from "@/lib/tasks/timing";
import { claimRunLease, RunHalted } from "../run-lease";
import { invokeStructured } from "../structured-model";
import type { DetailRunInput } from "../contracts";
import { briefSchema, factSchema, directionSchema, copyBlockSchema, textBlockSchema, pageSchema, strategySchema, type PageDirection, type V5Checkpoint } from "./contracts";
import { generationStyleIds } from "./references";
import { briefPrompt, strategyPrompt, directionPrompt, compilePrompt } from "./prompts";
import { evidenceAwareSlots, resolveCategory, sampleIndexes, strategyIssues } from "./strategy";
import { retrieveResearch, retrievePlanningResearch, narrativeResearchInput } from "./research";
import { renderPage, renderKey, preflightLayout } from "./renderer";
import { alignBatch, completeImageDirection, readDirectionBatch } from "./direction-batch";
import { legacyBatchMismatch } from "./flow";
import { PageContentError, pageContentRequirements, pageContentRules, pageCopy } from "./page-content";
import { compileModelPrompt, modelBriefPrompt, modelStrategyPrompt, modelDirectionPrompt, MODEL_TEMPLATE_VERSION, modelDesignRules, brandBriefPrompt, brandStrategyPrompt, brandDirectionPrompt, compileBrandModelPrompt } from "./model-prompts";
import { BRAND_TEMPLATE_VERSION, productIntroductionBrief, productIntroductionResearch, productIntroductionRules } from "./brand-voice";
import { identityCardPrompt, identityReferenceInstruction, needsThreeViewCard, normalizeSourceViews } from "./product-identity";
import { NARRATIVE_TEMPLATE_VERSION, usesEditorialPlanning, editorialPlanningContext, editorialRequirements, editorialPlanIssues, editorialRules, previousDirectionContext, editorialStyleInstruction, editorialBatchPages, editorialIdentityObservationRules } from "./editorial";
import { editorialBriefPrompt, editorialStrategyPrompt, editorialDirectionPrompt, compileEditorialModelPrompt, narrativeStrategyPrompt, narrativeDirectionPrompt, compileNarrativeModelPrompt } from "./model-prompts";
import { retailCompositionRules, retailShotGuides } from "./model-prompts";

export const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
export const v5Workers = (globalThis as typeof globalThis & { detailV5Workers?: Set<string> }).detailV5Workers ??= new Set();
export type V5Input = DetailRunInput & { planningModelId: string; heroModelId?: string; imageModelId: string; providerSnapshot: ProviderSnapshot };
export function launchV5(runId: string, credentials: RequestProviderCredentials) {
  if (v5Workers.has(runId)) return;
  v5Workers.add(runId);
  void runWithProviderCredentials(credentials, () => executeV5(runId)).catch(error => console.error("V5 worker stopped", error instanceof Error ? error.name : "Unknown")).finally(() => v5Workers.delete(runId));
}
async function assetImage(id: string, projectId: string) {
  const asset = await prisma.productAsset.findFirstOrThrow({ where: { id, projectId } });
  const data = await sharp(await readStorageFile(asset.filePath)).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).png().toBuffer();
  return `data:image/png;base64,${data.toString("base64")}`;
}
export async function executeV5(runId: string) {
  const lease = await claimRunLease(runId);
  if (!lease) return;
  const run = await prisma.detailRun.findUniqueOrThrow({ where: { id: runId } });
  const cp = run.checkpoint as unknown as V5Checkpoint, input = run.input as unknown as V5Input, projectId = run.projectId;
  cp.taskTiming = startTiming(cp.taskTiming); cp.lastError = undefined;
  let queue = Promise.resolve();
  const persist = (stage?: string) => {
    if (stage) cp.stage = stage;
    cp.taskTiming = touchTiming(cp.taskTiming!);
    queue = queue.then(() => lease.transaction(async tx => {
      // Read at write time so a slower concurrent page cannot restore a stale checkpoint.
      await tx.detailRun.update({ where: { id: runId }, data: { checkpoint: json(cp) } });
      await tx.detailRun.updateMany({ where: { id: runId, status: "RUNNING" }, data: { stage: cp.stage } });
    }, true));
    return queue;
  };
  const finish = async (status: string, stage: string) => {
    cp.taskTiming = touchTiming(cp.taskTiming!, true); await persist(stage);
    await lease.transaction(async tx => { await tx.detailRun.updateMany({ where: { id: runId, status: "RUNNING" }, data: { status, stage, error: cp.lastError?.message || null } }); }, true);
  };
  const request = async <T>(key: string, invoke: (id: string) => Promise<T>, save: (value: T) => void) => {
    await lease.assertActive();
    const imageRequest = /^(GENERATE|IDENTITY):/.test(key);
    const old = cp.requests[key], query = imageRequest && (old?.resultSource || (old?.upstreamTask && old.upstreamTask.status !== "failed"));
    if (cp.recoverImagesOnly && !query) throw new Error("仅查询已有结果，本次不提交新请求");
    if (old && old.state !== "unsubmitted" && !query && !cp.retryAuthorized.includes(key)) throw new Error(`${key} 已提交，需明确授权重试，避免重复计费`);
    cp.retryAuthorized = cp.retryAuthorized.filter(k => k !== key);
    const id = query ? old!.requestId : randomUUID();
    cp.requests[key] = { ...(query ? old : {}), state: imageRequest && !query ? "unsubmitted" : "running", requestId: id };
    cp.requestTimings[key] = startTiming(cp.requestTimings[key]);
    if (!imageRequest) cp.attempts[key] = (cp.attempts[key] || 0) + 1;
    await persist(); await lease.assertActive();
    try {
      const result = await invoke(id); save(result);
      cp.requests[key].state = "completed";
      cp.requestTimings[key] = touchTiming(cp.requestTimings[key], true);
      await persist(); return result;
    } catch (error) {
      if (cp.requests[key].state !== "unsubmitted") cp.requests[key].state = "uncertain";
      cp.requests[key].error = requestErrorMessage(error);
      cp.requestTimings[key] = touchTiming(cp.requestTimings[key], true);
      await persist(); throw error;
    }
  };
  const markImageSubmission = async (key: string) => {
    if (cp.recoverImagesOnly || cp.requests[key].state !== "unsubmitted") throw new Error("仅恢复已有图片，本次不提交新请求");
    await lease.assertActive();
    cp.attempts[key] = (cp.attempts[key] || 0) + 1;
    cp.requests[key].state = "running";
    await persist();
    await lease.assertActive();
  };
  try {
    if (cp.workflowVersion !== 5) throw new Error("V5 不能执行历史任务");
    const project = await prisma.project.findUniqueOrThrow({ where: { id: projectId }, include: { assets: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] } } });
    const snapshot = project.modelSnapshot as Record<string, any> | null;
    if (snapshot?.trashedAt) throw new Error("作品已进入回收站");
    const references = cp.sourceAssets ? {product:cp.sourceAssets.product.map(id=>({id})),style:cp.sourceAssets.style.map(id=>({id}))} : workflowReferenceAssets(project.assets);
    const modernVisuals = Boolean(cp.productIdentity) || cp.version === "detail-creative-v5.2.2";
    const simple=cp.interactionMode==="simple";
    const modelRendered=cp.renderMode==="image-model";
    const narrative=modelRendered && cp.libraryVersions?.template===NARRATIVE_TEMPLATE_VERSION;
    const editorial=modelRendered && usesEditorialPlanning(cp.libraryVersions?.template);
    const brandVoice=modelRendered && (editorial || cp.libraryVersions?.template===BRAND_TEMPLATE_VERSION);
    const retailVersion = cp.libraryVersions?.retailComposition;
    const shots = narrative && (retailVersion === 2 || retailVersion === 3)
      ? retailShotGuides(input.heroCount, input.detailCount, retailVersion) : undefined;
    const compile:typeof compileNarrativeModelPrompt = shots ? (b,s,d,r,i)=>compileNarrativeModelPrompt(b,s,d,r,i,shots[d.index] || "") : narrative?compileNarrativeModelPrompt:editorial?compileEditorialModelPrompt:brandVoice?compileBrandModelPrompt:modelRendered?compileModelPrompt:compilePrompt;
    const designPrompt=narrative?narrativeDirectionPrompt:editorial?editorialDirectionPrompt:brandVoice?brandDirectionPrompt:modelRendered?modelDirectionPrompt:directionPrompt;
    const preflight=async(d:PageDirection,kind:"HERO"|"DETAIL")=>{if(!modelRendered)await preflightLayout(d,kind);};
    let productImages: Promise<string[]> | undefined, styleImages: Promise<string[]> | undefined;
    const products = () => productImages ??= Promise.all(references.product.map(a => assetImage(a.id, projectId)));
    const styles = () => styleImages ??= Promise.all(references.style.map(a => assetImage(a.id, projectId)));
    const persistAsset = (data: Prisma.ProductAssetUncheckedCreateInput) => lease.transaction(tx => tx.productAsset.create({ data }), true);
    // Planning/recovery and local composition do not substitute discovered models.
    let providerContext: Awaited<ReturnType<typeof getProviderAdapter>> | undefined;
    const provider = async () => providerContext ??= await getProviderAdapter(undefined, input.providerSnapshot);
    const text = async <T extends z.ZodType>(schema: T, system: string, data: unknown, id: string, operation: string, normalizeResponse?:(raw:unknown)=>unknown) => {
      const context = await provider();
      const planningStyles=modernVisuals && operation!=="v5_brief" ? await styles() : [];
      const card=cp.productIdentity?.approvedAt && cp.productIdentity.assetId ? [await assetImage(cp.productIdentity.assetId,projectId)] : [];
      const retail = narrative && cp.libraryVersions?.retailComposition && ["v5_strategy","v5_direction","v5_sample_feedback"].includes(operation);
      if (retail && shots) system += `\n以下是按 index 分配的拍摄任务。先按每页独有的照片选模块并写标题，用户明确指定的镜头、商品证据和必要条件优先。重复使用同一颜色或形容词不能成为新增信息。\n${JSON.stringify(shots)}`;
      return invokeStructured({ ...textSettings(input.providerSnapshot), apiKey: context.apiKey, baseUrl: context.provider.baseUrl, model: input.planningModelId, schema, normalizeResponse, system: `${system}\n${retail ? retailCompositionRules : ""}\n${identityReferenceInstruction(references.product.length,cp.productIdentity)}\n${planningStyles.length?"尾部设计参考只能提供构图、光线和色彩，不能迁移产品事实。":""}`, input: JSON.stringify(data), images: [...await products(),...card,...planningStyles], timeoutMs: 180000, maxAttempts: 1, requestId: id, monitor: { projectId, runId, operation } });
    };
    if (!cp.brief) {
      await persist("BRIEF");
      await request("BRIEF", id => text(cp.productIdentity ? briefSchema.required({sourceViews:true}) : briefSchema.omit({sourceViews:true}), editorial?editorialBriefPrompt:brandVoice?brandBriefPrompt:modelRendered?modelBriefPrompt:briefPrompt, { name: project.name, description: project.description, instruction: input.instruction, language: input.language, recognized: snapshot?.creationBrief, sourceIds: references.product.map(a=>a.id), counts: { hero: input.heroCount, detail: input.detailCount } }, id, "v5_brief"), value => { cp.brief = value; });
      cp.brief!.category = resolveCategory(snapshot?.category, cp.brief!.category || snapshot?.creationBrief?.category, project.name);
      const validSources = new Set(["description", ...references.product.map(a=>a.id)]);
      cp.brief!.facts = cp.brief!.facts.filter(f => validSources.has(f.sourceId));
      await persist();
    }
    if (!cp.inputConfirmed) {
      if(cp.supplemental && !cp.supplemental.result){
        await persist("SUPPLEMENT");
        const allowed=new Set(["description",...references.product.map(a=>a.id)]);
        await request(`SUPPLEMENT:${cp.supplemental.revision}`,id=>text(z.object({facts:z.array(factSchema).max(30),answers:z.array(z.object({id:z.string(),answer:z.string(),sourceIds:z.array(z.string()),evidence:z.string()})).max(8)}),`${modelBriefPrompt}\n现在只整理补充建议。根据原图、资料图片与description回答missingFields，并提取有直接依据的事实。来源不可见或没有确切数据时回答“未知，按现有资料设计”，sourceIds为空，不能猜参数或编步骤。每条建议给出sourceIds及可核对的evidence。facts仅包含有直接来源的补充项，id不能与已有事实冲突。所有结果是待用户核对的建议，不自行确认。`,{brief:cp.brief,description:project.description,supplementSourceIds:[...allowed]},id,"v5_supplement"),value=>{
          if(value.facts.some(f=>!allowed.has(f.sourceId)) || value.answers.some(a=>a.sourceIds.some(id=>!allowed.has(id))))throw new Error("补充建议引用了不存在的资料");
          value.answers=value.answers.filter(a=>cp.brief!.missingFields.some(f=>f.id===a.id)).map(a=>a.sourceIds.length?a:{...a,answer:"未知，按现有资料设计",evidence:"现有资料没有可引用依据，不补造参数或使用步骤"});
          cp.supplemental!.result=value;
        });
      }
      await finish("WAITING_INPUT", "核对识别资料与补充建议"); return;
    }
    if(simple && !cp.productionAuthorization)throw new Error("尚未授权制作样图，请先确认商品资料");
    // Keep the user's full confirmed record; production uses only affirmative clauses.
    const brief = brandVoice ? productIntroductionBrief(cp.brief!,project.name) : cp.brief!;
    if (cp.productIdentity) {
      const identity=cp.productIdentity;
      if (!identity.mode) {
        identity.sourceViews=normalizeSourceViews(brief.sourceViews,references.product.map(a=>a.id));
        identity.mode=needsThreeViewCard(identity.sourceViews)?"generated":"provided";
        identity.sourceAssetIds=references.product.map(a=>a.id);
        identity.lockedFeatures=[...brief.facts.filter(f=>f.use==="appearance").map(f=>f.value),...brief.visualConstraints];
        identity.inferredViews=identity.mode==="generated"?["原图不可见的侧面或背面仅为外观推导，不是实物证据"]:[];
        identity.prompt=identityCardPrompt(brief)+(editorial?`\n${editorialIdentityObservationRules}`:"");
      }
      // Confirming the supplied multi-view originals is sufficient; inferred cards still require approval.
      if(simple && identity.mode==="provided")identity.approvedAt??=cp.productionAuthorization!.at;
      if (identity.mode==="generated" && !identity.assetId) {
        if (!identity.authorizedAt) { await finish("WAITING_IDENTITY","单视图商品：先生成并确认三视图角色卡"); return; }
        const key=`IDENTITY:${identity.revision}`;
        const prior=project.assets.find(a=>{const m=a.metadata as Record<string,unknown>|null;return m?.runId===runId && m?.requestKey===key && m?.purpose==="product_identity";});
        if(prior){identity.assetId=prior.id;if(cp.requests[key])cp.requests[key].state="completed";await persist();}
        else {
          await persist("IDENTITY");
          await request(key,async id=>{
            const cardPrompt=`${identity.prompt!}\n${identityReferenceInstruction(references.product.length)}`;
            const source=cp.requests[key].resultSource ?? await (await provider()).adapter.generateImageOnce({model:input.heroModelId || input.imageModelId,prompt:cardPrompt,quality:input.quality,aspectRatio:"1:1",referenceImages:await products(),timeoutMs:180000,monitor:{projectId,runId,operation:"v5_product_identity"},upstreamTask:cp.requests[key].upstreamTask,onUpstreamTask:async task=>{cp.requests[key].upstreamTask=task;await persist();},beforeSubmit:()=>markImageSubmission(key)});
            if(source.url){cp.requests[key].resultSource={url:source.url};await persist();}
            return saveGeneratedImage({projectId,sectionId:null,prompt:cardPrompt,source,persistAsset,metadata:{workflowVersion:5,runId,requestId:id,requestKey:key,purpose:"product_identity",identityRevision:identity.revision,productReferenceIds:identity.sourceAssetIds,inferredViews:identity.inferredViews}});
          },asset=>{identity.assetId=asset.id;});
        }
      }
      if(!identity.approvedAt){cp.recoverImagesOnly=false;await finish("WAITING_IDENTITY","核对商品原图与角色卡，确认外观后继续");return;}
    }
    if(!cp.research){
      cp.research=narrative?retrievePlanningResearch(brief,input.heroCount,input.detailCount):retrieveResearch(brief,input.heroCount,input.detailCount,brandVoice);
      if(modelRendered){
        cp.research.templateVersion=MODEL_TEMPLATE_VERSION;
        if(cp.research.experience)cp.research.experience.rules=modelDesignRules;
        if(cp.research.templates)cp.research.templates.override="只迁移案例的叙事、内容与视觉方法，不迁移商品事实。当前图像模型一体生成图文，不采用本地文字覆盖、固定字号或坐标模板，也不调用生成后质检。";
      }
      if(brandVoice){
        cp.research=productIntroductionResearch(cp.research,brief);
        if(cp.research.experience)cp.research.experience.rules=`${modelDesignRules}\n${productIntroductionRules}`;
      }
      if(editorial){
        cp.research.templateVersion=cp.libraryVersions!.template;
        if(cp.research.templates)cp.research.templates.override+=`\n${editorialRules}`;
      }
    }
    await persist();
    if (!cp.strategy) {
      await persist("STRATEGY");
      const slots=editorial ? Array.from({length:input.heroCount+input.detailCount},(_,index)=>({index,kind:index<input.heroCount?"HERO":"DETAIL"})) : evidenceAwareSlots(brief, input.heroCount, input.detailCount,brandVoice);
      const pagesSchema=z.array(editorial?pageSchema.required({editorial:true}):pageSchema.omit({editorial:true}));
      const schema=strategySchema.extend({pages:narrative?pagesSchema.length(slots.length):pagesSchema.min(1).max(30)});
      await request(`STRATEGY:${cp.revision}`, id => text(schema, narrative?narrativeStrategyPrompt:editorial?editorialStrategyPrompt:brandVoice?brandStrategyPrompt:modelRendered?modelStrategyPrompt:strategyPrompt, { brief, productIdentity:cp.productIdentity, answers: cp.answers, slots, moduleLibrary:editorial?editorialPlanningContext(brief,input.heroCount,input.detailCount):undefined, research: narrative?narrativeResearchInput(cp.research!):cp.research, contentRules: cp.pageContentVersion && !modelRendered ? pageContentRules : undefined, instruction: input.instruction, language: input.language, visualDirection: cp.planningDirection || snapshot?.creativePreferences?.userDirection || snapshot?.creationBrief?.recommendedVisualDirection }, id, "v5_strategy"), value => { cp.strategy = value; });
      if(editorial)cp.research.pages=retrieveResearch(brief,input.heroCount,input.detailCount,true,cp.strategy!.pages).pages;
    }
    const strategy = cp.strategy!;
    if (cp.pageContentVersion) cp.pageContentRequirements ??= editorial?editorialRequirements(strategy):pageContentRequirements(strategy);
    const issues = cp.promptReview?.approvedAt ? [] : [...strategyIssues(strategy, brief, input.heroCount, input.detailCount),...(editorial?editorialPlanIssues(strategy):[])];
    if (issues.length) throw new Error(issues.join("；"));
    if(cp.productIdentity && !simple && !cp.stageApprovals?.strategy){await finish("WAITING_STRATEGY","确认购买主线、页面矩阵和整套风格");return;}
    const modelTextBlockSchema = modernVisuals ? textBlockSchema.required({fontWeight:true,verticalAlign:true,padding:true,radius:true}) : textBlockSchema.omit({fontWeight:true,verticalAlign:true,padding:true,radius:true});
    const baseDirectionSchema = directionSchema.omit({referencePolicy:true,imageLayout:true,copyBlocks:true}).extend({textBlocks:z.array(modelTextBlockSchema).max(16)});
    const modelDirectionSchema = cp.pageContentVersion ? baseDirectionSchema.required({contentUnits:true}) : baseDirectionSchema.omit({contentUnits:true});
    const imageDirectionSchema=directionSchema.omit({referencePolicy:true,imageLayout:true,textBlocks:true,copyBlocks:true}).required({contentUnits:true}).extend({copyBlocks:z.array(copyBlockSchema).min(1).max(20)});
    const outputSchema=modelRendered?imageDirectionSchema:modelDirectionSchema;
    const normalizeDirection=(p:z.infer<typeof outputSchema>):PageDirection=>({...p,textBlocks:"textBlocks" in p?p.textBlocks:[],...(modernVisuals?{referencePolicy:"product-and-approved-sample" as const}:{})});
    const repairSavedBatch = modelRendered && !cp.recoverImagesOnly && Object.entries(cp.requests).some(([key,r]) =>
      key.startsWith(`DIRECTION:${cp.revision}:`) && r.error === legacyBatchMismatch && ["uncertain","reconciled"].includes(r.state));
    for (let start = 0; start < strategy.pages.length; start += 4) {
      const indexes = strategy.pages.slice(start, start + 4).map(p=>p.index).filter(i=>!cp.directions[i]);
      if (!indexes.length) continue;
      await persist("逐页美术设计");
      const key = `DIRECTION:${cp.revision}:${start}`, old = cp.requests[key];
      const saveBatch = (pages:PageDirection[]) => {
        const aligned = alignBatch(pages,indexes);
        const batch = indexes.map(index => {
          const draft = aligned.get(index);
          if (modelRendered) return completeImageDirection(brief,strategy,index,cp.pageContentRequirements?.[index],draft);
          if (!draft) throw new Error(`第 ${index+1} 页缺少可排版的分镜`);
          return draft;
        });
        for (const page of batch) cp.directions[page.index] = page;
      };
      if (repairSavedBatch && (!old || old.error === legacyBatchMismatch)) {
        // The old validator discarded the response. Finish this plan locally without resubmitting.
        saveBatch([]);
        if (old) old.state = "reconciled";
        await persist();
        continue;
      }
      await request(key, id => text(z.object({pages:z.array(outputSchema)}), `${designPrompt}\n只返回 pageIndexes 指定的页，按其顺序原样抄写每个 index。`, { brief, productIdentity:cp.productIdentity, strategy, research: narrative?narrativeResearchInput(cp.research!):cp.research, pageRequirements: cp.pageContentRequirements, pageIndexes: indexes, previousDirections:editorial?previousDirectionContext(cp.directions):undefined, currentPages:editorial?editorialBatchPages(strategy,indexes):undefined, language: input.language }, id, "v5_direction", raw => readDirectionBatch(raw,indexes,row=>outputSchema.safeParse(row).success)), result => saveBatch(result.pages.map(normalizeDirection)));
    }
    if(cp.productIdentity && !simple && !cp.stageApprovals?.design){await finish("WAITING_DESIGN","逐页确认画面、辅助模块和精确文字");return;}
    if (!cp.promptReview?.pages.length) {
      await persist("COMPILE");
      for (const page of strategy.pages) if (!cp.images.some(i=>i.index===page.index && i.assetId)) await preflight(cp.directions[page.index],page.kind);
      const previous = cp.history?.at(-1)?.promptReview;
      const prompts = strategy.pages.map(p=> {
        const image = cp.images.find(i=>i.index===p.index);
        return image?.assetId && previous?.pages.find(s=>s.sectionId===image.sectionId)?.prompt || compile(brief, strategy, cp.directions[p.index], cp.pageContentRequirements?.[p.index], cp.productIdentity);
      });
      await lease.transaction(async tx => {
        for (const page of strategy.pages) {
          const key = `v5-${runId}-${page.index}`;
          const data = { title: page.conclusion, type: page.kind === "HERO" ? "HERO" as const : "CUSTOM" as const, goal: page.buyerQuestion, copy: pageCopy(cp.directions[page.index]).map(b=>b.text).join("\n"), visualPrompt: prompts[page.index], order: page.index, editableData: json({ workflowVersion: 5, direction: cp.directions[page.index], research: cp.research?.pages[page.index] }) };
          const section = await tx.pageSection.upsert({ where: { projectId_sectionKey: { projectId, sectionKey: key } }, create: { projectId, sectionKey: key, ...data }, update: cp.images.some(i=>i.index===page.index && i.assetId) ? {} : data });
          const progress=cp.images.find(i=>i.sectionId===section.id);
          if (!progress) cp.images.push({ sectionId: section.id, title: page.conclusion, index: page.index, state: "pending", correctionCount: 0 });
          else if(editorial && !progress.assetId && !progress.rawAssetId)progress.title=page.conclusion;
        }
        cp.promptReview = { revision: cp.revision, pages: strategy.pages.map(p=>({ sectionId: cp.images.find(i=>i.index===p.index)!.sectionId, title: p.conclusion, kind: p.kind, prompt: prompts[p.index] })) };
        cp.samples.indexes = sampleIndexes(strategy, cp.directions, cp.pageContentRequirements);
        if(modelRendered)cp.samples.indexes=[cp.samples.indexes.find(i=>strategy.pages[i].kind==="DETAIL") ?? cp.samples.indexes[0]];
        await tx.detailRun.update({ where: { id: runId }, data: { checkpoint: json(cp) } });
      });
    }
    if(!cp.promptReview!.approvedAt && simple && !cp.productionAuthorization!.reviewPrompts){
      cp.promptReview!.approvedAt=cp.productionAuthorization!.at;
      cp.promptReview!.confirmationId=cp.productionAuthorization!.confirmationId;
      cp.samples.revision=cp.promptReview!.revision;
      await persist();
    }
    if (!cp.promptReview!.approvedAt) { await finish("WAITING_PROMPTS", "确认逐页提示词和精确文字"); return; }
    const feedback=cp.sampleFeedback;
    if(feedback && !feedback.appliedAt){
      await persist("SAMPLE_FEEDBACK");
      if(!feedback.result)await request(`SAMPLE_FEEDBACK:${feedback.revision}`,async id=>{
        const result=await text(z.object({pages:z.array(outputSchema).min(1).max(2)}),`${designPrompt}\n用户明确要求修改指定样图。只修改pageIndexes中的页面；依据feedback改善画面及文字。保留商品身份、全部必要事实、内容丰富度与整套视觉母设定。不得新增事实、降低信息页内容要求或改写其他页。`,{brief,productIdentity:cp.productIdentity,strategy,research:narrative?narrativeResearchInput(cp.research!):cp.research,pageRequirements:cp.pageContentRequirements,pageIndexes:feedback.indexes,previousDirections:feedback.indexes.map(i=>cp.directions[i]),feedback:feedback.text,language:input.language},id,"v5_sample_feedback");
        const pages=result.pages.map(normalizeDirection);
        if(pages.length!==feedback.indexes.length || new Set(pages.map(p=>p.index)).size!==pages.length || pages.some(p=>!feedback.indexes.includes(p.index)))throw new Error("样图修改返回了错误的页面编号");
        // Invalid drafts must not erase an existing image or become an unretryable completed request.
        for(const p of pages){compile(brief,strategy,p,cp.pageContentRequirements?.[p.index],cp.productIdentity);await preflight(p,strategy.pages[p.index].kind);}
        return pages;
      },pages=>{feedback.result=pages;});
      const pages=feedback.result!;
      if(pages.length!==feedback.indexes.length || new Set(pages.map(p=>p.index)).size!==pages.length || pages.some(p=>!feedback.indexes.includes(p.index)))throw new Error("样图修改返回了错误的页面编号");
      const prompts=new Map<number,string>();
      for(const page of pages){prompts.set(page.index,compile(brief,strategy,page,cp.pageContentRequirements?.[page.index],cp.productIdentity));await preflight(page,strategy.pages[page.index].kind);}
      for(const page of pages){
        cp.directions[page.index]={...page,referencePolicy:"product-and-approved-sample"};
        const progress=cp.images.find(i=>i.index===page.index)!;
        progress.assetId=undefined;progress.rawAssetId=undefined;progress.state="pending";progress.correctionCount++;
        cp.promptReview!.pages.find(p=>p.sectionId===progress.sectionId)!.prompt=prompts.get(page.index)!;
      }
      cp.promptReview!.revision++;cp.samples.revision++;cp.samples.approvedAt=undefined;cp.samples.confirmationId=undefined;
      feedback.appliedAt=new Date().toISOString();await persist();
    }
    const renderOne = async (progress: V5Checkpoint["images"][number]) => {
      if (progress.assetId) return;
      await lease.assertActive();
      const key = `GENERATE:${progress.sectionId}:${progress.correctionCount}`;
      const prompt = cp.promptReview!.pages.find(p=>p.sectionId===progress.sectionId)!.prompt;
      try {
        // A crash after asset persistence is recoverable without re-dispatching the provider.
        const prior = project.assets.find(a=> { const m = a.metadata as Record<string,unknown> | null; return m?.runId===runId && m?.requestKey===key && m?.purpose==="render_source"; });
        if (!progress.rawAssetId && prior) {
          progress.rawAssetId = prior.id;
          if (cp.requests[key]) cp.requests[key].state = "completed";
          await persist();
        }
        if (!progress.rawAssetId) {
          if (cp.recoverImagesOnly && !cp.requests[key]?.resultSource && !cp.requests[key]?.upstreamTask) return;
          progress.state = "generating"; await persist("GENERATE");
          await request(key, async id => {
            const approvedStyle = cp.samples.approvedAt ? cp.images.find(i=>cp.samples.indexes.includes(i.index) && i.rawAssetId)?.rawAssetId : undefined;
            const styleIds = generationStyleIds(cp.productIdentity ? {...cp.directions[progress.index],referencePolicy:"product-and-approved-sample"} : cp.directions[progress.index], references.style.map(a=>a.id), approvedStyle);
            const cardIds=cp.productIdentity?.approvedAt && cp.productIdentity.assetId?[cp.productIdentity.assetId]:[];
            const settings = input.imageSettings;
            const source = cp.requests[key].resultSource ?? await (await provider()).adapter.generateImageOnce({ model: strategy.pages[progress.index].kind === "HERO" ? input.heroModelId || input.imageModelId : input.imageModelId, prompt: `${prompt}\n${identityReferenceInstruction(references.product.length,cp.productIdentity,Boolean(approvedStyle))}${approvedStyle && editorial ? `\n${editorialStyleInstruction}` : approvedStyle && modelRendered ? "\n已确认风格图决定整套色彩、光线、图文层级与视觉节奏；与旧方案风格描述冲突时沿用已确认风格。保持本页独立内容与文案，不复制样图标题，不改变商品事实。" : ""}`, quality: input.quality, background: settings.background, outputFormat: settings.outputFormat, outputCompression: settings.outputCompression, moderation: settings.moderation, ...(settings.size !== "auto" ? { size: settings.size } : { aspectRatio: strategy.pages[progress.index].kind === "HERO" ? "1:1" : "3:4" }), referenceImages: [...await products(), ...await Promise.all([...cardIds,...styleIds].map(id=>assetImage(id,projectId)))], timeoutMs: 180000, monitor: { projectId, runId, sectionId: progress.sectionId, operation: "v5_image_generation" }, upstreamTask: cp.requests[key].upstreamTask, onUpstreamTask: async task => { cp.requests[key].upstreamTask = task; await persist(); }, beforeSubmit: () => markImageSubmission(key) });
            if (source.url) { cp.requests[key].resultSource = { url: source.url }; await persist(); }
            return saveGeneratedImage({ projectId, sectionId: progress.sectionId, prompt, source, persistAsset, metadata: { workflowVersion: 5, runId, requestId: id, requestKey: key, purpose: "render_source", model: strategy.pages[progress.index].kind === "HERO" ? input.heroModelId || input.imageModelId : input.imageModelId, quality: input.quality, revision: cp.revision, productReferenceIds: references.product.map(a=>a.id), identityCardIds:cardIds, styleReferenceIds: styleIds } });
          }, asset => { progress.rawAssetId = asset.id; progress.referenceAssetIds = [...references.product.map(a=>a.id),...(cp.productIdentity?.assetId?[cp.productIdentity.assetId]:[])]; });
        }
        await persist(modelRendered?"SAVE_IMAGE":"TYPESET");
        const rawAsset = await prisma.productAsset.findFirstOrThrow({ where: { id: progress.rawAssetId, projectId } });
        const direction = cp.directions[progress.index], hash = renderKey(rawAsset.id, direction);
        let final = modelRendered?rawAsset:project.assets.find(a=>(a.metadata as Record<string,unknown> | null)?.renderKey===hash && a.sectionId===progress.sectionId);
        if (!final) {
          const output = await renderPage(await readStorageFile(rawAsset.filePath), direction);
          final = await saveGeneratedImage({ projectId, sectionId: progress.sectionId, prompt, persistAsset, source: { b64Json: output.buffer.toString("base64"), mimeType: "image/png" }, metadata: { workflowVersion: 5, runId, purpose: "final_composite", rawAssetId: rawAsset.id, renderKey: hash, direction, width: output.width, height: output.height, measured: output.measured } });
        }
        await lease.transaction(async tx => {
          if (!await tx.sectionVersion.findFirst({ where: { sectionId: progress.sectionId, imageAssetId: final!.id } })) {
            const last = await tx.sectionVersion.findFirst({ where: { sectionId: progress.sectionId }, orderBy: { versionNumber: "desc" } });
            await tx.sectionVersion.updateMany({ where: { sectionId: progress.sectionId }, data: { isActive: false } });
            await tx.sectionVersion.create({ data: { sectionId: progress.sectionId, imageAssetId: final!.id, versionNumber: (last?.versionNumber || 0) + 1, promptSnapshot: json({ prompt, revision: cp.promptReview!.revision }), copySnapshot: json(direction), isActive: true } });
          }
          await tx.pageSection.update({ where: { id: progress.sectionId }, data: { currentImageAssetId: final!.id, status: "SUCCESS", editableData: json({ workflowVersion: 5, direction, rawAssetId: rawAsset.id }) } });
          progress.assetId = final!.id; progress.state = "generated"; progress.error = undefined;
          await tx.detailRun.update({ where: { id: runId }, data: { checkpoint: json(cp) } });
        }, true);
        await persist();
      } catch (error) {
        if (error instanceof RunHalted) throw error;
        const unsubmitted = cp.requests[key]?.state === "unsubmitted";
        progress.state = progress.rawAssetId || unsubmitted ? "pending" : "uncertain";
        progress.error = requestErrorMessage(error, unsubmitted ? "图片准备失败，尚未提交生图。请点击继续当前步骤。" : undefined);
        const downloadFailed = (error as { code?: string })?.code === "IMAGE_DOWNLOAD_FAILED";
        cp.lastError = { stage: progress.rawAssetId ? "TYPESET" : "GENERATE", code: progress.rawAssetId ? "LOCAL_RENDER_FAILED" : unsubmitted ? "IMAGE_PREPARATION_FAILED" : downloadFailed ? "IMAGE_DOWNLOAD_FAILED" : "REQUEST_UNCERTAIN", message: progress.error, retryable: Boolean(progress.rawAssetId) || unsubmitted || downloadFailed };
        await persist();
      }
    };
    if (!cp.samples.approvedAt) {
      for (const index of cp.samples.indexes) await renderOne(cp.images.find(i=>i.index===index)!);
      if (!cp.samples.indexes.every(index=>cp.images.find(i=>i.index===index)?.assetId)) { await finish("PARTIAL", "样图尚未完整，成功结果已保留"); return; }
      cp.recoverImagesOnly = false;
      await finish("WAITING_SAMPLE_APPROVAL", cp.samples.indexes.length===1 ? "请确认风格图的商品、内容和视觉方向" : "请确认样图的商品、内容和视觉方向"); return;
    }
    const rest = cp.images.filter(i=>!i.assetId);
    for (let i = 0; i < rest.length; i += 2) {
      await lease.assertActive();
      const results = await Promise.allSettled(rest.slice(i, i+2).map(renderOne));
      const failure = results.find(r=>r.status==="rejected"); if (failure?.status==="rejected") throw failure.reason;
    }
    cp.recoverImagesOnly = false;
    const complete = cp.images.every(i=>i.assetId);
    await finish(complete ? "COMPLETED" : "PARTIAL", complete ? "最终合成图片已全部保存" : "仅需补全失败图片或本地排版");
  } catch (error) {
    if (!(error instanceof RunHalted)) {
      cp.lastError = { stage: cp.stage, code: error instanceof PageContentError ? error.code : "V5_STAGE_FAILED", message: error instanceof PageContentError ? error.message : requestErrorMessage(error), retryable: false };
      await finish(cp.images.some(i=>i.assetId) ? "PARTIAL" : "FAILED", cp.stage).catch(()=>undefined);
    }
  } finally { await queue.catch(()=>undefined); await lease.release(); }
}
