import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export const RUN_LEASE_MS = 60_000;
export const RUN_HEARTBEAT_MS = 15_000;
export class RunHalted extends Error {
  constructor() { super("任务已停止或执行权已失效"); }
}

/** Cancellation drains already dispatched requests; only the lease owner may save their results. */
export async function claimRunLease(runId: string) {
  const token = randomUUID();
  const until = () => new Date(Date.now() + RUN_LEASE_MS);
  let renewedUntil = until();
  const claimed = await prisma.detailRun.updateMany({ where: { id: runId, status: "PENDING", leaseToken: null }, data: { status: "RUNNING", leaseToken: token, leaseUntil: renewedUntil } });
  if (!claimed.count) return null;
  let lost = false;
  let heartbeatBusy = false;
  // SQLite has one writer. Checkpoints and the timer both renew this lease.
  let writes = Promise.resolve();
  function enqueueWrite<T>(work: () => Promise<T>) {
    const result = writes.then(work);
    writes = result.then(() => {}, () => {});
    return result;
  }
  const owner = (allowCanceled = false) => ({ id: runId, leaseToken: token, leaseUntil: { gt: new Date() }, status: { in: allowCanceled ? ["RUNNING", "CANCELED"] : ["RUNNING"] } });
  const timer = setInterval(() => {
    if (heartbeatBusy || lost) return;
    heartbeatBusy = true;
    void enqueueWrite(async () => {
      try {
        const next = until();
        if (next.getTime() - renewedUntil.getTime() < RUN_HEARTBEAT_MS) return;
        const result = await prisma.detailRun.updateMany({ where: owner(true), data: { leaseUntil: next } });
        if (result.count) renewedUntil = next;
        else lost = true;
      } catch { lost = true; } // A worker unable to renew must stop dispatching.
      finally { heartbeatBusy = false; }
    });
  }, RUN_HEARTBEAT_MS);
  timer.unref?.();
  return {
    async assertActive() {
      if (lost || !await prisma.detailRun.findFirst({ where: owner(), select: { id: true } })) throw new RunHalted();
    },
    async transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>, allowCanceled = false): Promise<T> {
      return enqueueWrite(async () => {
        if (lost) throw new RunHalted();
        const next = until();
        const result = await prisma.$transaction(async tx => {
          const locked = await tx.detailRun.updateMany({ where: owner(allowCanceled), data: { leaseUntil: next } });
          if (!locked.count) throw new RunHalted();
          return work(tx);
        });
        renewedUntil = next;
        return result;
      });
    },
    async release() {
      clearInterval(timer);
      await writes;
      await prisma.detailRun.updateMany({ where: { id: runId, leaseToken: token }, data: { leaseToken: null, leaseUntil: null } });
    },
  };
}
