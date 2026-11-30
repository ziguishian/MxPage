import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { referenceRecords, retrieveCommerceReferences } from "../lib/ai/commerce-reference-store";

test("local reference index retrieves categories, bounds context and persists corpus updates", () => {
  const root = mkdtempSync(path.join(tmpdir(), "mxpage-reference-test-"));
  const databasePath = path.join(root, "vectors.sqlite");
  try {
    const queries = [
      ["香薰蜡烛 花香 大豆蜡 candle 餐桌", "蜡烛"],
      ["保温杯 双螺纹开盖 放入包中 内胆材料", "保温杯"],
      ["蓝牙耳机 耳夹 开放式 佩戴 亮哑外观", "耳机"],
      ["每日坚果 食品 配料 营养标签", "食品"],
      ["洗发水 头皮 shampoo", "洗发护发"],
      ["电饭煲 内胆 加热 容量", "电饭煲"],
      ["冲锋衣 户外 面料 防泼水", "服饰"],
      ["纸尿裤 婴儿 吸收 透气", "母婴"],
      ["面霜质地", "面霜"],
      ["双肩包收纳", "双肩包"],
      ["吹风机速干", "吹风机"],
      ["剃须刀便携", "剃须刀"],
      ["卫生巾纯棉", "卫生巾"],
      ["抽纸 压花", "抽纸"],
      ["电热水壶 容量", "电热水壶"],
    ];
    for (const [query, category] of queries) {
      const result = retrieveCommerceReferences(query, { databasePath });
      assert.ok(result.cases[0]?.category.includes(category), `${query}: ${result.cases.map(item => item.id)}`);
      assert.ok(result.cases.length <= 3);
      assert.ok(JSON.stringify(result.cases).length <= 10000);
      assert.deepEqual(retrieveCommerceReferences(query, { databasePath }), result, "Reopen must preserve retrieval");
      assert.ok(result.cases.every(item => item.source.startsWith("https://") && item.gate && item.reversePrompt));
    }
    assert.equal(retrieveCommerceReferences("", { databasePath }).cases.length, 0);
    const copyResult = retrieveCommerceReferences("电热水壶 容量", { databasePath });
    assert.ok(copyResult.cases[0]?.copyStudy?.basis, "Copy analysis must retain its observation scope");
    assert.ok(copyResult.cases[0]?.reversePrompt.includes(copyResult.cases[0].copyStudy!.method), "Selected writing method must reach the model prompt");
    assert.equal(retrieveCommerceReferences("quantumxyz", { databasePath }).cases.length, 0);
    assert.equal(new Set(referenceRecords.map(item => item.source)).size, referenceRecords.length, "Sources must be deduplicated");
    const before = retrieveCommerceReferences("耳机", { databasePath });
    const records = referenceRecords.filter(item => !item.id.includes("earbud"));
    const after = retrieveCommerceReferences("耳机", { databasePath, records });
    assert.notEqual(before.version, after.version);
    assert.ok(after.cases.every(item => !item.id.includes("earbud")), "Removed sources must not survive reindexing");
  } finally { rmSync(root, { recursive: true, force: true }); }
});
