import { setTimeout as delay } from "node:timers/promises";
import { networkErrorCode } from "@/lib/utils/network-error";

// Retry only the already-created image's GET, never a generation request.
export async function downloadGeneratedImage(url: string) {
  const signal = AbortSignal.timeout(45000);
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(url, { method: "GET", signal });
        if (!response.ok) {
          await response.body?.cancel().catch(() => undefined);
          throw Object.assign(new Error(`Image download HTTP ${response.status}`), { status: response.status });
        }
        return Buffer.from(await response.arrayBuffer());
      } catch (error) {
        const status = (error as { status?: number }).status;
        const network = networkErrorCode(error);
        const transient = status ? [408, 429, 500, 502, 503, 504].includes(status)
          : network ? !["EACCES", "EPERM", "ENOTFOUND"].includes(network)
          : error instanceof TypeError && /fetch failed|network error/i.test(error.message);
        if (attempt >= 2 || signal.aborted || !transient) throw error;
        await delay(600 * (attempt + 1), undefined, { signal });
      }
    }
  } catch (cause) {
    throw Object.assign(new Error("图片已生成，但下载失败。请使用“仅恢复已提交图片结果”重新下载，不需要重新生图。", { cause }), { code: "IMAGE_DOWNLOAD_FAILED" });
  }
}
