import assert from "node:assert/strict";
import { test } from "node:test";
import { downloadGeneratedImage } from "../lib/storage/image-download";

const url = "https://images.test/already-generated.png";
test("connection reset retries only the same unauthenticated GET and returns saved image bytes", async t => {
  let calls = 0;
  const signals: AbortSignal[] = [];
  t.mock.method(globalThis, "fetch", async (input: unknown, init?: RequestInit) => {
    assert.equal(input, url);assert.equal(init?.method, "GET");assert.equal(init?.body, undefined);assert.equal(init?.headers, undefined);
    assert.ok(init?.signal instanceof AbortSignal);signals.push(init.signal);
    if (++calls === 1) throw new TypeError("fetch failed", { cause: Object.assign(new Error("reset"), { code: "ECONNRESET" }) });
    return new Response(new Uint8Array([1, 2, 3]));
  });
  assert.deepEqual(await downloadGeneratedImage(url), Buffer.from([1, 2, 3]));
  assert.equal(calls, 2);assert.equal(signals[0], signals[1], "Retries share the original download deadline");
});
test("temporary CDN errors retry at most three times and preserve the download-only error", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++;return new Response("temporarily unavailable", { status: 503 }); });
  await assert.rejects(downloadGeneratedImage(url), { code: "IMAGE_DOWNLOAD_FAILED" });
  assert.equal(calls, 3);
});
test("a reset while reading the response restarts download before bytes are saved", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    if (++calls === 1) return new Response(new ReadableStream({ start(controller) {
      controller.enqueue(new Uint8Array([9]));
      controller.error(new TypeError("fetch failed", { cause: Object.assign(new Error("reset"), { code: "ECONNRESET" }) }));
    } }));
    return new Response(new Uint8Array([1, 2]));
  });
  assert.deepEqual(await downloadGeneratedImage(url), Buffer.from([1, 2]));assert.equal(calls, 2);
});
test("access denial, missing image, timeout and permission errors do not retry", async t => {
  for (const failure of [403, 404, new DOMException("Timed out", "TimeoutError"), new TypeError("fetch failed", { cause: Object.assign(new Error("denied"), { code: "EACCES" }) })]) {
    let calls = 0;
    const mock = t.mock.method(globalThis, "fetch", async () => {
      calls++;if (typeof failure === "number") return new Response(null, { status: failure });throw failure;
    });
    await assert.rejects(downloadGeneratedImage(url), { code: "IMAGE_DOWNLOAD_FAILED" });assert.equal(calls, 1);mock.mock.restore();
  }
});
