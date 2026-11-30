"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { LayoutGrid, Loader2, Smartphone, X } from "lucide-react";
import { FlowSteps } from "./flow-steps";
import { buttonVariants, Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { V5WorkflowPanel } from "./v5-workflow-panel";
import { PromptReviewPanel } from "./prompt-review-panel";
import { activeFlowStep, flowHref, flowSteps, legacyBatchMismatch, type FlowStep } from "@/lib/detail-runs/v5/flow";
import type { V5Checkpoint } from "@/lib/detail-runs/v5/contracts";
import { fetchApiProgress, readApiResponse, requestErrorMessage } from "@/lib/utils/request-error";
import { fileToBase64Payload } from "@/lib/utils/base64-upload";
import { ProductPhonePreview, type PreviewSection } from "./product-phone-preview";
import type { ListingPreview } from "./taobao-product-preview";
import { imageDisplayProgress } from "@/lib/tasks/image-progress";
import { platformLabels } from "@/types/domain";

type FlowRun={id:string;status:string;stage:string;error?:string;draining?:boolean;checkpoint:V5Checkpoint};
type FlowProject={id:string;name:string;platform?:string;modelSnapshot?:{listingPreview?:ListingPreview}|null;assets:Array<{id:string;url?:string|null}>;sections:PreviewSection[]};
type Submit=(action:string,body:unknown)=>Promise<boolean>;
const titles: Record<FlowStep,string> = { upload:"上传商品素材", product:"核对商品资料", preview:"逐页策划", style:"确认风格样图", results:"生成结果" };
const stages:Record<string,string>={BRIEF:"正在识别商品与资料",SUPPLEMENT:"正在整理补充建议",IDENTITY:"正在制作产品多视图",STRATEGY:"正在安排整套页面内容",COMPILE:"正在整理每页完整提示词",GENERATE:"正在生成图片",SAVE_IMAGE:"正在保存图片",SAMPLE_FEEDBACK:"正在根据意见修改风格图"};

function FlowPlaceholder({label}:{label:string}) {
  return <div className="flow-panel space-y-4" aria-busy="true" aria-label={label}>
    <p className="text-sm text-muted-foreground">{label}</p>
    <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">{["w-4/5","w-full","w-3/5"].map(width=><div key={width} className={`h-2 rounded-full bg-muted ${width}`}/>)}</div>
  </div>;
}

function IdentityPanel({cp,project,busy,status,onSubmit}:{cp:V5Checkpoint;project:FlowProject;busy:boolean;status:string;onSubmit:Submit}){
  const identity=cp.productIdentity!;
  const [prompt,setPrompt]=useState(identity.prompt || ""),[revisionMode,setRevisionMode]=useState(false);
  const [cardLoaded,setCardLoaded]=useState(false);
  const editable=!busy && status==="WAITING_IDENTITY";
  const card=project.assets.find(a=>a.id===identity.assetId);
  return <section className="space-y-4 rounded-2xl border bg-card p-5">
    <h2 className="text-lg font-semibold">{identity.mode==="provided"?"已提供的商品多视图":"产品多视图角色卡"}</h2>
    <p className="text-sm text-muted-foreground">原图决定轮廓、颜色、控件和标识。原图不可见区域仅为推导，不能证明真实结构、参数或配件，请核对后继续。</p>
    <div className="flex flex-wrap gap-4">{cp.sourceAssets?.product.map((id,i)=><figure key={id}><img className="h-40 w-40 rounded-lg border bg-white object-contain" src={project.assets.find(a=>a.id===id)?.url || undefined} alt={`商品原图 ${i+1}`}/><figcaption className="mt-2 text-sm">原图 {i+1} · 最高依据</figcaption></figure>)}</div>
    {card && <img ref={node=>{if(node?.complete && node.naturalWidth>0)setCardLoaded(true);}} className="max-h-[650px] min-h-48 w-full rounded-xl border bg-white object-contain" src={card.url || undefined} onLoad={()=>setCardLoaded(true)} onError={()=>setCardLoaded(false)} alt="正面、侧面、背面产品角色卡"/>}
    {card && !cardLoaded && <p role="status" className="text-sm">角色卡图片加载中；完整显示后才能确认。加载失败时请刷新查看。</p>}
    {identity.lockedFeatures?.length ? <details><summary>不可改变的商品特征</summary><ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{identity.lockedFeatures.map((f,i)=><li key={i}>{f}</li>)}</ul></details>:null}
    {!card && ["PENDING","RUNNING"].includes(status) && identity.mode==="generated" && <FlowPlaceholder label="正在绘制角色卡，完成后可核对商品外观。"/>}
    {identity.mode==="generated" && !identity.approvedAt && (!card || revisionMode) && <div className="space-y-3"><details open={revisionMode}><summary>调整角色卡提示词</summary><Textarea aria-label="角色卡生成提示词" rows={8} value={prompt} onChange={e=>setPrompt(e.target.value)}/></details>{editable && <Button disabled={!prompt.trim()} onClick={()=>onSubmit(card?"revise-identity":"generate-identity",{revision:cp.revision,confirmationId:crypto.randomUUID(),prompt,authorizePaid:true})}>{card?"重新生成角色卡（可能收费）":"生成角色卡（可能收费）"}</Button>}</div>}
    {editable && (card || identity.mode==="provided") && <div className="flex flex-wrap gap-3"><Button disabled={Boolean(card) && !cardLoaded} onClick={()=>onSubmit("approve-identity",{revision:cp.revision,confirmationId:crypto.randomUUID(),assetId:identity.assetId || null,sourceAssetIds:identity.sourceAssetIds})}>外观无误，生成整套提示词</Button>{card && <Button variant="outline" onClick={()=>setRevisionMode(!revisionMode)}>修改角色卡</Button>}</div>}
    {identity.approvedAt && <p className="text-sm text-muted-foreground">外观已确认，后续每张图继续携带商品原图及这份角色卡。</p>}
  </section>;
}

function StyleReview({cp,project,busy,status,onSubmit}:{cp:V5Checkpoint;project:FlowProject;busy:boolean;status:string;onSubmit:Submit}){
  const [feedback,setFeedback]=useState("");
  const [samplePrompts,setSamplePrompts]=useState<Record<number,string>>(()=>Object.fromEntries(cp.samples.indexes.map(index=>[index,cp.promptReview?.pages.find(p=>p.sectionId===cp.images.find(i=>i.index===index)?.sectionId)?.prompt || ""])));
  const [loaded,setLoaded]=useState<string[]>([]);
  const editable=status==="WAITING_SAMPLE_APPROVAL" && !busy;
  const samples=cp.samples.indexes.map(i=>cp.images.find(p=>p.index===i)).filter(p=>p?.assetId).map(p=>p && ({...p,title:cp.renderMode==="image-model"?(cp.directions[p.index]?.copyBlocks?.find(b=>b.role==="headline")?.text || p.title):p.title}));
  const history=[...new Set(cp.history?.flatMap(h=>h.images.filter(i=>h.samples.indexes.includes(i.index) && i.assetId).map(i=>i.assetId!)) || [])].filter(id=>!samples.some(p=>p?.assetId===id));
  if(!samples.length)return ["PENDING","RUNNING"].includes(status) ? <FlowPlaceholder label="风格样图生成后会显示在这里。"/> : null;
  return <section aria-label="风格图确认" className="space-y-5">

    <p className="text-sm text-muted-foreground">核对产品是否一致、内容是否准确、图文是否清楚。该图计入整套数量；确认前不会生成其余页面。</p>
    <div className="flow-proof-grid"><div className={`grid gap-4 rounded-2xl border bg-muted/30 p-4 ${samples.length>1?"md:grid-cols-2":""}`}>{samples.map(p=><figure key={p!.assetId}><img ref={node=>{if(node?.complete && node.naturalWidth>0)setLoaded(ids=>ids.includes(p!.assetId!)?ids:[...ids,p!.assetId!]);}} className="mx-auto max-h-[55vh] min-h-48 w-full rounded-lg border object-contain" src={project.assets.find(a=>a.id===p!.assetId)?.url || undefined} onLoad={()=>setLoaded(ids=>ids.includes(p!.assetId!)?ids:[...ids,p!.assetId!])} onError={()=>setLoaded(ids=>ids.filter(id=>id!==p!.assetId))} alt={`风格参考：${p!.title}`}/><figcaption className="mt-2 text-sm">{p!.title}</figcaption></figure>)}</div>
    <aside className="flow-panel space-y-4"><h2>样图信息</h2><p className="text-sm">{samples.map(p=>p?.title).join("、")}</p><div className="flex justify-between border-b pb-4 text-sm"><span>整套页数</span><strong>{cp.images.length} 张</strong></div><h3 className="text-sm font-medium">原图对照</h3><div className="flex flex-wrap gap-2">{project.assets.filter(asset=>asset.url && cp.sourceAssets?.product.includes(asset.id)).map(asset=><a key={asset.id} href={asset.url!} target="_blank" rel="noreferrer"><img className="h-24 w-24 rounded-lg border object-contain" src={asset.url!} alt="商品原图"/></a>)}</div></aside></div>
    {history.length>0 && <details><summary>查看历史风格图（{history.length}）</summary><div className="mt-3 flex flex-wrap gap-3">{history.map((id,i)=><a key={id} href={project.assets.find(a=>a.id===id)?.url || undefined} target="_blank" rel="noreferrer"><img className="h-56 w-44 rounded border object-contain" src={project.assets.find(a=>a.id===id)?.url || undefined} alt={`历史风格图 ${i+1}`}/></a>)}</div></details>}
    {editable && <><div className="flow-actions"><Link className={buttonVariants({variant:"outline"})} href={flowHref(project.id,"preview")}>返回策划</Link><Button disabled={!samples.every(p=>loaded.includes(p!.assetId!))} onClick={()=>onSubmit("approve-samples",{revision:cp.samples.revision,confirmationId:crypto.randomUUID(),assetIds:cp.samples.indexes.map(i=>cp.images.find(p=>p.index===i)!.assetId)})}>风格满意，生成其余页面</Button></div>
      {cp.renderMode==="image-model" && <details className="space-y-3 border-t pt-4"><summary>直接编辑风格图提示词</summary><p className="text-sm text-muted-foreground">按完整提示词重新生成这张风格图，不再由 AI 改写；旧版本保留，可能收费。</p>{cp.samples.indexes.map(index=><Textarea key={index} aria-label={`风格图完整提示词 ${index+1}`} rows={12} value={samplePrompts[index] || ""} onChange={e=>setSamplePrompts(values=>({...values,[index]:e.target.value}))}/>)}<Button variant="outline" disabled={cp.samples.indexes.some(index=>!samplePrompts[index]?.trim())} onClick={()=>onSubmit("revise-samples",{revision:cp.samples.revision,confirmationId:crypto.randomUUID(),authorizePaid:true,pages:cp.samples.indexes.map(index=>({index,prompt:samplePrompts[index],direction:cp.directions[index]}))})}>按完整提示词重生成风格图（可能收费）</Button></details>}
      <div className="space-y-3 border-t pt-4"><label className="block text-sm">需要调整的地方<Textarea value={feedback} onChange={e=>setFeedback(e.target.value)} rows={3} placeholder="例如：补充局部细节与解释，背景更温暖，保留原图按钮布局。不要填写无来源的产品参数。"/></label><p className="text-xs text-muted-foreground">会重新设计并生成这张风格图，可能收费；旧版本保留，修改后再次确认。</p><Button variant="outline" disabled={!feedback.trim()} onClick={()=>onSubmit("sample-feedback",{revision:cp.samples.revision,confirmationId:crypto.randomUUID(),indexes:cp.samples.indexes,text:feedback,authorizePaid:true})}>按意见修改风格图（可能收费）</Button></div></>}
  </section>;
}

function ResultPreview({project,run,refresh}:{project:FlowProject;run:FlowRun;refresh:()=>Promise<void>}){
  const [view,setView]=useState<"phone"|"images">("phone");
  const [skin,setSkin]=useState<"taobao"|"generic">("generic");
  const [selected,setSelected]=useState(project.sections[0]?.id || "");
  const [expanded,setExpanded]=useState<string|null>(null);
  const trigger=useRef<HTMLElement|null>(null);
  const sections=[...project.sections].sort((a,b)=>a.order-b.order);
  const section=sections.find(item=>item.id===selected) || sections[0];
  const [instruction,setInstruction]=useState("");
  const [editBusy,setEditBusy]=useState(false), [editMessage,setEditMessage]=useState("");
  const editLock=useRef(false);
  function selectImage(id:string) {
    if(editLock.current || id===selected)return;
    setSelected(id);setInstruction("");setEditMessage("");
  }
  async function editImage() {
    if(editLock.current || !section?.imageUrl || !instruction.trim() || run.status!=="COMPLETED")return;
    editLock.current=true;setEditBusy(true);setEditMessage("");
    try {
      await fetch(`/api/projects/${project.id}/sections/${section.id}/edit`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({editMode:"repaint",instruction:instruction.trim()})}).then(readApiResponse);
      setInstruction("");setEditMessage("修改请求已提交。");
      try {await refresh();} catch {setEditMessage("修改请求已提交，等待刷新图片。");}
    } catch(e){setEditMessage(requestErrorMessage(e));}
    finally {editLock.current=false;setEditBusy(false);}
  }
  const expandedSection=sections.find(s=>s.id===expanded);
  const progress=imageDisplayProgress(run.checkpoint.images,run.status==="RUNNING" || run.draining===true,[]);
  function openImage(id:string){trigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;selectImage(id);setExpanded(id);}
  return <>
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="预览方式">
      <Button variant={view==="phone"?"default":"outline"} aria-pressed={view==="phone"} onClick={()=>setView("phone")}><Smartphone className="mr-2 h-4 w-4"/>手机预览</Button>
      <Button variant={view==="images"?"default":"outline"} aria-pressed={view==="images"} onClick={()=>setView("images")}><LayoutGrid className="mr-2 h-4 w-4"/>图片列表</Button>
      {view==="phone" && <div className="ml-auto max-w-full text-sm"><Select aria-label="预览外观" value={skin} onValueChange={value=>setSkin(value as "taobao"|"generic")}><option value="taobao">淘宝 · 参考界面</option><option value="generic">通用 · 纯图片预览</option></Select></div>}
    </div>
    <div className="flow-results-grid"><div className="min-w-0">{view==="phone"?<>
      <ProductPhonePreview name={project.name} platform={platformLabels[project.platform as keyof typeof platformLabels] || "通用电商"} sections={sections} progress={progress} selected={selected} onSelect={selectImage} onExpand={openImage} skin={skin} listing={project.modelSnapshot?.listingPreview}/>
    </>:<div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{sections.filter(s=>s.imageUrl).map(s=><figure key={s.id} className="space-y-2 rounded-xl border p-3"><button type="button" className="block w-full" aria-label={`放大图片：${s.title}`} onClick={()=>openImage(s.id)}><img className="max-h-[650px] w-full object-contain" src={s.imageUrl!} alt={s.title}/></button><figcaption className="text-sm">{s.order+1}. {s.title}</figcaption><a className="text-sm underline" download href={s.imageUrl!}>下载此图</a></figure>)}</div>}
    </div><aside className="flow-panel space-y-4"><h2>修改图片</h2>
      <Select aria-label="选择要修改的图片" value={section?.id || ""} disabled={editBusy} onValueChange={selectImage}>{sections.map(s=><option value={s.id} key={s.id}>{s.order+1} · {s.title}</option>)}</Select>
      {section?.imageUrl && <button type="button" aria-label="放大当前图片" className="block w-full rounded-lg border bg-muted/20" onClick={()=>openImage(section.id)}><img className="h-36 w-full object-contain" src={section.imageUrl} alt={section.title}/></button>}
      <label className="block space-y-2 text-sm"><span>描述想调整的内容</span><Textarea rows={3} value={instruction} disabled={editBusy} onChange={e=>setInstruction(e.target.value)} placeholder="例如：保留商品，调亮背景"/></label>
      <Button className="w-full" disabled={editBusy || !section?.imageUrl || !instruction.trim() || run.status!=="COMPLETED"} onClick={editImage}>{editBusy?"正在修改…":"按要求修改"}</Button>
      {editMessage && <p role="status" className="text-sm">{editMessage}</p>}
      {section?.imageUrl && <a download href={section.imageUrl} className="block text-center text-sm underline">下载当前图片</a>}
    </aside></div>
    <Dialog.Root open={Boolean(expandedSection?.imageUrl)} onOpenChange={open=>{if(!open)setExpanded(null);}}><Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75"/>
      <Dialog.Content onCloseAutoFocus={event=>{event.preventDefault();trigger.current?.focus();}} className="fixed inset-3 z-50 flex min-h-0 flex-col rounded-2xl border bg-background p-4 shadow-xl sm:inset-8">
        <div className="mb-3 flex items-center justify-between gap-3"><div className="min-w-0"><Dialog.Title className="truncate font-medium">{expandedSection?.title}</Dialog.Title><Dialog.Description className="mt-1 text-xs text-muted-foreground">当前生效图片 · 原比例显示 · Esc 关闭</Dialog.Description></div><Dialog.Close asChild><Button variant="ghost" aria-label="关闭原图"><X size={20}/></Button></Dialog.Close></div>
        <div className="min-h-0 flex-1 overflow-auto"><img className="mx-auto h-auto max-w-full" src={expandedSection?.imageUrl || undefined} alt={expandedSection?.title || ""}/></div>
        <div className="mt-3 flex items-center justify-end gap-5 text-sm">{run.status==="COMPLETED" && expandedSection && <Link className="underline" href={`/projects/${project.id}/editor?edit=${expandedSection.id}`}>修改这张图片</Link>}<a className="underline" download href={expandedSection?.imageUrl || undefined}>下载此图</a></div>
      </Dialog.Content>
    </Dialog.Portal></Dialog.Root>
  </>;
}

export function DetailFlowWorkspace({initialProject,initialRun,step}:{initialProject:FlowProject;initialRun:FlowRun;step:FlowStep}){
  const router=useRouter();
  const [project,setProject]=useState(initialProject),[run,setRun]=useState(initialRun);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[retry,setRetry]=useState(false);
  const locked=useRef(false),previous=useRef(activeFlowStep(initialRun.checkpoint));
  const cp=run.checkpoint,current=activeFlowStep(cp),running=["PENDING","RUNNING"].includes(run.status)||run.draining;
  const base=`/api/projects/${project.id}`;
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    const r=await fetchApiProgress(`${base}/detail-runs/${initialRun.id}`,signal),p=await fetchApiProgress(base,signal);
    if(!signal?.aborted){setRun(r);setProject(p);}
  },[base,initialRun.id]);
  useEffect(()=>{let stopped=false;const controller=new AbortController();let timer:ReturnType<typeof setTimeout>;const tick=async()=>{try{await refresh(controller.signal);}catch(e){if(!stopped)setError(requestErrorMessage(e));}if(!stopped)timer=setTimeout(tick,running?2500:15000);};void tick();return()=>{stopped=true;controller.abort();clearTimeout(timer);};},[refresh,running]);
  useEffect(()=>{if(previous.current!==current){if(step===previous.current)router.replace(flowHref(project.id,current));previous.current=current;}},[current,step,project.id,router]);
  async function submit(action:string,body:unknown){
    if(locked.current)return false;locked.current=true;setBusy(true);setError("");
    try{const r=await fetch(`${base}/detail-runs/${run.id}/${action}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).then(readApiResponse);setRun(r);await refresh();return true;}
    catch(e){setError(requestErrorMessage(e));return false;}finally{locked.current=false;setBusy(false);}
  }
  async function upload(files:File[]){
    if(locked.current)return;locked.current=true;setBusy(true);setError("");
    try{for(const file of files)await fetch(`${base}/assets/upload`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"DETAIL",uploadKey:crypto.randomUUID(),...await fileToBase64Payload(file)})}).then(readApiResponse);await refresh();}
    catch(e){setError(requestErrorMessage(e));}finally{locked.current=false;setBusy(false);}
  }
  const failed=["FAILED","PARTIAL","INTERRUPTED","CANCELED"].includes(run.status),generated=cp.images.filter(i=>i.assetId).length;
  const legacyGate=run.status==="WAITING_STRATEGY"?"strategy":run.status==="WAITING_DESIGN"?"design":undefined;
  const future=flowSteps.findIndex(s=>s.id===step)>flowSteps.findIndex(s=>s.id===current);
  const planning = run.stage === "逐页美术设计" && cp.strategy;
  const activity = run.draining ? "正在保存已返回的结果" : run.status==="PENDING" ? "正在准备下一步" : running ? stages[run.stage] || run.stage : "正在提交";
  const localRepair = cp.renderMode==="image-model" && run.error===legacyBatchMismatch;
  const pendingRequests = Object.entries(cp.requests).filter(([,r])=>r.state!=="completed" && r.state!=="reconciled" && !(localRepair && r.error===legacyBatchMismatch));
  const canRecover = (key:string, r:typeof cp.requests[string])=>/^(GENERATE|IDENTITY):/.test(key) && Boolean(r.resultSource?.url || (r.upstreamTask?.id && r.upstreamTask.status!=="failed"));
  const hasResultToRecover = pendingRequests.some(([key,r])=>canRecover(key,r));
  const hasRequestToRetry = pendingRequests.some(([key,r])=>r.state!=="unsubmitted" && !canRecover(key,r));
  const recoveredPages = Object.values(cp.directions).filter(p=>p.planningSource==="strategy").map(p=>p.index+1);
  return <section aria-label="详情页生成工作区" className="flow-page">
    <FlowSteps step={step} current={current} projectId={project.id}/>
    <header className="flow-heading"><div className="flex flex-wrap items-baseline gap-3"><h1>{titles[step]}</h1><p>{step==="results"?`已保存 ${generated} / ${cp.images.length} 张`:project.name}</p></div>
      {step==="results" && !future && <div className="flex flex-wrap gap-2">{generated>0 && <a aria-label="下载已生成图片 ZIP" className={buttonVariants({variant:"outline"})} href={`${base}/export/images`}>分图 ZIP（{generated}）</a>}
      {cp.strategy?.pages.some(p=>p.kind==="DETAIL") && cp.strategy.pages.filter(p=>p.kind==="DETAIL").every(p=>cp.images.find(i=>i.index===p.index)?.assetId) && <a className={buttonVariants()} href={`${base}/export/long-image`}>下载详情长图</a>}</div>}
    </header>
    {error && <p role="alert" className="rounded-lg border border-destructive p-3 text-sm text-destructive">{error}</p>}
    {(running || busy) && <section className="flow-activity">
      <div role="status" className="flex flex-wrap items-center gap-2 text-sm"><Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin"/><span>{activity || "正在处理"}</span>
        {running && planning && <span className="text-muted-foreground">已整理 {Object.keys(cp.directions).length} / {planning.pages.length} 页</span>}
      </div>
      {running && <Button variant="outline" disabled={busy || run.draining} onClick={()=>submit("cancel",{})}>停止任务</Button>}
      <div aria-hidden="true" className="flow-activity-track"><i/></div>
    </section>}
    {failed && !running && !busy && <section className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
      <span role="status" className="text-sm">{localRepair?"已有整套策划，可直接补齐分镜。":run.error || run.stage}</span>
      {hasResultToRecover && <Button variant="outline" onClick={()=>submit("resume",{recoverImagesOnly:true})}>仅恢复已提交图片结果</Button>}
      {hasRequestToRetry && <label className="text-sm"><input type="checkbox" checked={retry} onChange={e=>setRetry(e.target.checked)}/> 明确重试未完成请求，可能收费</label>}
      <Button onClick={()=>submit("resume",{retryUncertain:hasRequestToRetry && retry})}>继续当前步骤</Button></section>}
    {future?<p className="rounded-xl border p-6">请先完成<Link className="ml-1 underline" href={flowHref(project.id,current)}>{flowSteps.find(s=>s.id===current)!.label}</Link>。</p>:<>
      {step==="product" && <div className="flow-product-grid">
        <aside className="flow-panel space-y-3"><h2>商品原图</h2><div className="flex flex-wrap gap-3">{project.assets.filter(a=>cp.sourceAssets?.product.includes(a.id) || !cp.inputConfirmed).map((a,i)=><img key={a.id} src={a.url || undefined} className="max-h-72 min-w-0 rounded-lg border object-contain first:w-full" alt={`资料图片 ${i+1}`}/>)}</div></aside><div className="min-w-0 space-y-4">
        {run.status==="WAITING_INPUT" && <section className="flex flex-wrap items-center gap-3 rounded-xl border p-4"><label className="text-sm">添加参数、说明书或更多视角图片<input aria-label="上传补充资料图片" className="mt-2 block text-sm" type="file" multiple accept="image/*" disabled={busy} onChange={e=>{void upload(Array.from(e.target.files || []));e.target.value="";}}/></label><Button variant="outline" disabled={busy} onClick={()=>submit("suggestions",{revision:cp.revision,confirmationId:crypto.randomUUID(),authorizePlanning:true})}>AI整理补充建议</Button><p className="w-full text-xs text-muted-foreground">AI只根据已有资料整理，没有依据就保持未知；建议需要你核对采用，不会自动写成事实。</p></section>}
        {running && !cp.brief ? <FlowPlaceholder label="正在从原图提取商品资料"/> : <V5WorkflowPanel key={`${run.id}:facts:${Boolean(cp.brief)}`} step="facts" checkpoint={cp} status={run.status} sections={project.sections} busy={busy} onSubmit={submit}/>}
      </div></div>}
      {step==="preview" && <>
        {cp.productIdentity?.approvedAt ? <details className="rounded-xl border p-4"><summary className="cursor-pointer text-sm">商品原图与已确认的多视图</summary><IdentityPanel cp={cp} project={project} status={run.status} busy={busy} onSubmit={submit}/></details> : cp.productIdentity?.mode && <IdentityPanel key={`${cp.revision}:${cp.productIdentity.assetId}`} cp={cp} project={project} status={run.status} busy={busy} onSubmit={submit}/>}
        {running && cp.productIdentity?.approvedAt && !cp.promptReview && <FlowPlaceholder label="正在整理逐页画面和文案"/>}
        {cp.promptReview && recoveredPages.length>0 && <p className="text-sm text-muted-foreground">第 {recoveredPages.join("、")} 页已根据保存的策划补齐，可在提示词中核对。</p>}
        {legacyGate && <V5WorkflowPanel key={`${cp.revision}:${legacyGate}`} step={legacyGate} checkpoint={cp} status={run.status} sections={project.sections} busy={busy} onSubmit={submit}/>}
        {cp.promptReview && (run.status==="WAITING_PROMPTS"?<PromptReviewPanel key={run.id} review={cp.promptReview} localText={cp.renderMode!=="image-model"} stylePreview={cp.renderMode==="image-model"} busy={busy} onSubmit={submit}/>:<section className="space-y-3"><h2 className="text-lg font-semibold">完整头图与详情页提示词</h2>{cp.promptReview.pages.map(p=><details key={p.sectionId} className="rounded-xl border p-4"><summary>{p.kind==="HERO"?"头图":"详情"} · {p.title}</summary><pre className="mt-3 whitespace-pre-wrap font-sans text-sm">{p.prompt}</pre></details>)}</section>)}
        {cp.strategy && !legacyGate && <details><summary>高级：页面结构、行业风格与86套经验依据</summary><V5WorkflowPanel key={`${cp.revision}:strategy`} step="strategy" collapsed checkpoint={cp} status={run.status} sections={project.sections} busy={busy} onSubmit={submit}/></details>}
        {cp.renderMode!=="image-model" && run.status==="WAITING_PROMPTS" && <details><summary>高级：历史任务文字与排版</summary><V5WorkflowPanel key={`${cp.revision}:legacy-layout`} step="samples" hideSamples collapsed checkpoint={cp} status={run.status} sections={project.sections} busy={busy} onSubmit={submit}/></details>}
      </>}
      {step==="style" && <><StyleReview key={`${cp.samples.revision}:${run.status}`} cp={cp} project={project} status={run.status} busy={busy} onSubmit={submit}/>{cp.renderMode!=="image-model" && <details><summary>高级：历史样图文字与排版</summary><V5WorkflowPanel checkpoint={cp} status={run.status} sections={project.sections} busy={busy} onSubmit={submit} step="samples" hideSamples collapsed/></details>}</>}
      {step==="results" && <ResultPreview project={project} run={run} refresh={refresh}/>}
    </>}
  </section>;
}
