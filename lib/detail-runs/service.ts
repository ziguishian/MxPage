import { prisma } from "@/lib/db/prisma";
import type { RequestProviderCredentials } from "@/lib/services/provider-runtime";
import { createV4DetailRun, controlV4DetailRun, getV4DetailRun } from "./service-v4";
import { createV5DetailRun, controlV5DetailRun, getV5DetailRun, type V5Action } from "./service-v5";
import { newWaitingStatuses } from "./v5/flow";

const ACTIVE = ["PENDING", "RUNNING", "WAITING_INPUT", "WAITING_PROMPTS", "WAITING_SAMPLE_APPROVAL",...newWaitingStatuses];

export async function recoverInterruptedRuns(projectId: string) {
  await prisma.detailRun.updateMany({ where: { projectId, status: { in: ["PENDING", "RUNNING"] }, OR: [{ leaseUntil: { lt: new Date() } }, { leaseUntil: null }] }, data: { status: "INTERRUPTED", stage: "运行已中断，可继续", leaseToken: null, leaseUntil: null } });
}

export async function assertProjectIdle(projectId: string) {
  await recoverInterruptedRuns(projectId);
  if (await prisma.detailRun.findFirst({ where: { projectId, status: { in: ACTIVE } } })) throw new Error("当前项目有未结束的任务，请先完成或停止它。");
}

export async function getDetailRun(projectId: string, runId?: string) {
  const run = await prisma.detailRun.findFirst({ where: { projectId, ...(runId ? { id: runId } : {}) }, orderBy: { createdAt: "desc" }, select: { checkpoint: true, id: true } });
  if ((run?.checkpoint as { workflowVersion?: number } | null)?.workflowVersion === 5) return getV5DetailRun(projectId, run!.id);
  return getV4DetailRun(projectId, runId);
}

export async function createDetailRun(projectId: string, raw: unknown, credentials: RequestProviderCredentials) {
  const input = raw as { mode?: string; idempotencyKey?: string };
  if (input.idempotencyKey) {
    const old = await prisma.detailRun.findUnique({ where: { projectId_idempotencyKey: { projectId, idempotencyKey: input.idempotencyKey } }, select: { id: true } });
    if (old) return getDetailRun(projectId, old.id);
  }
  if (!input.mode || input.mode === "create") return createV5DetailRun(projectId, raw, credentials);
  return createV4DetailRun(projectId, raw, credentials);
}

export async function controlDetailRun(projectId: string, runId: string, action: V5Action, raw: unknown, credentials: RequestProviderCredentials) {
  const run = await prisma.detailRun.findUnique({ where: { id: runId }, select: { checkpoint: true } });
  if ((run?.checkpoint as { workflowVersion?: number } | null)?.workflowVersion === 5) return controlV5DetailRun(projectId, runId, action, raw, credentials);
  if ((run?.checkpoint as { workflowVersion?: number } | null)?.workflowVersion !== 4) throw new Error("该历史任务不支持继续执行，请重新创建任务。");
  if (!["answers","suggestions","resume","cancel","save-prompts","confirm-prompts"].includes(action)) throw new Error("历史 V4 任务不支持 V5 操作");
  return controlV4DetailRun(projectId, runId, action as "answers"|"suggestions"|"resume"|"cancel"|"save-prompts"|"confirm-prompts", raw, credentials);
}
