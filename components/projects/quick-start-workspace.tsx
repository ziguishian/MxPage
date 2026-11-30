"use client";

import { FlowSteps } from "@/components/editor/flow-steps";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fileToBase64Payload } from "@/lib/utils/base64-upload";
import { validateUploadFiles } from "@/lib/storage/upload-limits";
import { ApiRequestError, readApiResponse as payload, requestErrorMessage } from "@/lib/utils/request-error";

export function QuickStartWorkspace() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [retryUncertain, setRetryUncertain] = useState(false);
  const [projectId, setProjectId] = useState<string>();
  const pending = useRef(false);
  const uploaded = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const uploadDisabled = busy || Boolean(projectId);
  // Outside the square, reject file drops instead of letting the browser open them.
  useEffect(() => {
    const rejectDrop = (event: globalThis.DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "none";
    };
    window.addEventListener("dragover", rejectDrop);
    window.addEventListener("drop", rejectDrop);
    return () => {
      window.removeEventListener("dragover", rejectDrop);
      window.removeEventListener("drop", rejectDrop);
    };
  }, []);
  function addFiles(incoming: File[]) {
    if (uploadDisabled || !incoming.length) return;
    const next = [...files, ...incoming];
    if (next.length > 8) {
      toast.error("每套最多 8 张图片");
      return;
    }
    try { validateUploadFiles(next); } catch (error) { toast.error(error instanceof Error ? error.message : "图片校验失败"); return; }
    setFiles(next);
  }
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (uploadDisabled || (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable="true"]'))) return;
      const images = Array.from(event.clipboardData?.files || []).filter(file => file.type.startsWith("image/"));
      if (images.length) { event.preventDefault(); addFiles(images); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [files, uploadDisabled]);
  const dropHandlers = {
    onDragEnter(event: DragEvent<HTMLDivElement>) {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault(); event.stopPropagation();
      if (!uploadDisabled) { dragDepth.current++; setDragging(true); }
    },
    onDragOver(event: DragEvent<HTMLDivElement>) {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault(); event.stopPropagation();
      event.dataTransfer.dropEffect = uploadDisabled ? "none" : "copy";
    },
    onDragLeave(event: DragEvent<HTMLDivElement>) {
      event.preventDefault(); event.stopPropagation();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (!dragDepth.current) setDragging(false);
    },
    onDrop(event: DragEvent<HTMLDivElement>) {
      event.preventDefault(); event.stopPropagation();
      dragDepth.current = 0; setDragging(false);
      addFiles(Array.from(event.dataTransfer.files));
    },
  };
  useEffect(() => {
    const urls = files.map(f => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach(URL.revokeObjectURL);
  }, [files]);
  function removeFile(index: number) {
    const remaining = files.filter((_, i) => i !== index);
    setFiles(remaining);
    setPreviewIndex(current => index < current ? current - 1 : Math.min(current, Math.max(0, remaining.length - 1)));
  }
  async function start() {
    if (pending.current || !files.length) return;
    pending.current = true; setBusy(true);
    try {
      setStage("创建商品项目…");
      const project = projectId ? { id: projectId } : await payload(await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: files[0].name.replace(/\.[^.]+$/, "").slice(0, 80).padEnd(2, "商品"), platform: "general_ecommerce", style: "generic_clean", description: "" }) }));
      setProjectId(project.id);
      for (let index = uploaded.current; index < files.length; index++) {
        const file = files[index];
        setStage(`上传商品素材 ${index + 1}/${files.length}…`);
        await payload(await fetch(`/api/projects/${project.id}/assets/upload`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: index === 0 ? "MAIN" : "ANGLE", ...await fileToBase64Payload(file) }) }));
        uploaded.current = index + 1;
      }

      setStage("初步识别商品…");
      await payload(await fetch(`/api/projects/${project.id}/brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initialOnly: true, retryUncertain }),
      }));

      router.push(`/projects/${project.id}/flow/product`);
    } catch (error) {
      const message = requestErrorMessage(error); setError(message); toast.error(message);
      setUncertain(error instanceof ApiRequestError ? error.code === "BRIEF_UNCERTAIN" : true);
    }
    finally { pending.current = false; setBusy(false); setStage(""); setRetryUncertain(false); }
  }
  return <section className="flow-page">
    <FlowSteps step="upload"/>
    <header className="flow-heading"><h1>上传商品素材</h1><p>添加同一商品的原图。最多 8 张，每张不超过 20 MB，第一张作为主图。</p></header>
    <fieldset disabled={uploadDisabled} className="flow-upload-grid">
      <input ref={fileInput} aria-label="上传商品图片" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={e => { addFiles(Array.from(e.target.files || [])); e.target.value = ""; }}/>
      <div {...dropHandlers} className={`flow-upload-canvas ${dragging ? "ring-2 ring-foreground" : ""}`}>
        {files.length ? <>
          <img src={previews[previewIndex]} alt={previewIndex===0?"商品主图":files[previewIndex].name} className="h-full w-full object-cover object-center"/>
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" size="sm" variant="outline" disabled={files.length>=8} onClick={()=>fileInput.current?.click()}>继续添加</Button>
            {previewIndex>0 && <Button type="button" size="sm" variant="outline" onClick={()=>{setFiles([files[previewIndex],...files.filter((_,i)=>i!==previewIndex)]);setPreviewIndex(0);}}>设为主图</Button>}
          </div>
        </> : <div className="space-y-4 px-4 text-center">
          <UploadCloud className="mx-auto h-10 w-10 text-muted-foreground"/>
          <p className="font-medium">拖入商品原图，或粘贴图片</p>
          <Button variant="outline" type="button" onClick={() => fileInput.current?.click()}>选择商品图片</Button>
        </div>}
      </div>
      <aside className="flow-panel flex min-h-0 flex-col"><h2>素材列表</h2>
        {files.length ? <ul className="my-3 min-h-0 space-y-2 overflow-y-auto">{files.map((file,index)=><li key={file.name + index} className="flex min-w-0 items-center gap-2 rounded-lg border p-2">
          <button type="button" aria-label={`预览素材 ${index+1}：${file.name}`} aria-pressed={previewIndex===index} onClick={()=>setPreviewIndex(index)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left aria-pressed:bg-muted">
            <img src={previews[index]} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-muted object-cover"/><span className="min-w-0"><span className="block truncate text-sm">{file.name}</span><small className="text-muted-foreground">{index===0?"主图":`素材 ${index+1}`}</small></span>
          </button>
          <Button type="button" size="sm" variant="ghost" className="h-9 w-9 shrink-0 p-0 hover:text-destructive" aria-label={`移除 ${file.name}`} title={`移除 ${file.name}`} onClick={()=>removeFile(index)}>
            <Trash2 size={16} aria-hidden="true"/>
          </Button>
        </li>)}</ul> : <p className="my-4 text-sm text-muted-foreground">已添加的图片会显示在这里。</p>}
      </aside>
    </fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {uncertain && <label className="block text-sm"><input type="checkbox" checked={retryUncertain} onChange={e=>setRetryUncertain(e.target.checked)}/> 重新请求结果不确定的分析，可能产生额外费用</label>}
    <footer className="flow-actions"><span className="text-sm text-muted-foreground">已添加 {files.length} / 8 张</span><Button disabled={!files.length || busy} onClick={start}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{busy ? stage : "分析商品"}</Button></footer>
  </section>;
}
