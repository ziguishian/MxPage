import { prisma } from "@/lib/db/prisma";

const runtime = globalThis as typeof globalThis & { assetUploadLocks?: Map<string, Promise<void>> };
const uploads = runtime.assetUploadLocks ??= new Map();
// The app runs a single service. Serialize count + write across concurrent uploads,
// including Next dev module reloads, without holding a database transaction over I/O.
export async function withAssetUploadLock<T>(projectId: string, work: () => Promise<T>): Promise<T> {
  const previous = uploads.get(projectId) || Promise.resolve();
  let release!: () => void;
  const ticket = new Promise<void>(resolve => { release = resolve; });
  const tail = previous.then(() => ticket);
  uploads.set(projectId, tail);
  await previous;
  try { return await work(); }
  finally { release(); if (uploads.get(projectId) === tail) uploads.delete(projectId); }
}

export async function assertNoDetailRun(projectId: string, allowWaiting = false) {
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { modelSnapshot: true } });
  if (typeof (project?.modelSnapshot as { trashedAt?: unknown } | null)?.trashedAt === "string") throw new Error("作品已在回收站，请先到设置 → 数据管理还原。");
  const translation = await prisma.generationTask.findFirst({ where: { projectId, id: { startsWith: "translate:" }, taskType: "TRANSLATE_PAGE", status: "RUNNING", updatedAt: { gt: new Date(Date.now() - 60000) } } });
  if (translation) throw new Error("图片翻译仍在运行，请停止并等待当前请求结束后再修改。");
  const active = await prisma.detailRun.findFirst({ where: { projectId, OR: [
    { status: "WAITING_PROMPTS" },
    { status: {in:["WAITING_IDENTITY","WAITING_STRATEGY","WAITING_DESIGN","WAITING_SAMPLE_APPROVAL"]} },
    ...(allowWaiting ? [] : [{ status: "WAITING_INPUT" }]),
    { status: { in: ["PENDING", "RUNNING"] }, leaseUntil: { gt: new Date() } },
    { leaseToken: { not: null }, leaseUntil: { gt: new Date() } },
  ] } });
  if (active) throw new Error("详情页任务仍在运行，请停止并等待当前请求结束后再修改。");
}
