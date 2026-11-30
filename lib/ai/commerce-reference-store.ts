import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { commerceReferenceLibrary, commerceReferencePlanningRules, commerceReferenceDirectionRules } from "./prompts/commerce-reference-patterns";
import copyStudies from "./prompts/commerce-copy-studies.json";

// Local, derived TF-IDF index for the small curated corpus. No neural embeddings
// or approximate-nearest-neighbour service; replace the encoder if the corpus grows.
const encoder = "char-tfidf-cosine-v1";
type Vector = Record<string, number>;
type SourceCase = (typeof commerceReferenceLibrary.cases)[number];
export type ReferenceRecord = SourceCase & {
  category: string; reversePrompt: string;
  copyStudy?: { basis: string; method: string; adapt: string };
};
export type ReferenceSnapshot = {
  version: string; encoder: string; purpose: string;
  cases: Array<ReferenceRecord & { score: number }>;
};
export const referenceRecords: ReferenceRecord[] = commerceReferenceLibrary.cases.map(item => {
  const copyStudy = copyStudies[item.id as keyof typeof copyStudies];
  return {
  ...item,
  ...(copyStudy ? { copyStudy } : {}),
  category: "category" in item ? item.category : item.id.includes("cup-") ? "保温杯 水杯 drinkware cup"
    : item.id.includes("earbud-") ? "耳机 数码 earbuds headphone"
    : item.id.includes("nuts-") ? "食品 坚果 零食 nuts food"
    : item.id.includes("beauty-") ? "美妆 护肤 beauty skincare" : "香薰 蜡烛 candle fragrance",
  reversePrompt: `围绕[当前商品本页的唯一购买问题]，采用以下方法：${item.transfer} 将[本商品已确认事实]转成[消费者能感受到的用途或选择价值]，用[本商品图片可支持的动作/部位/关系]表现。${copyStudy ? `文案方法：${copyStudy.method} 迁移条件：${copyStudy.adapt}` : ""}按实际画幅安排主体、景别、光线和文字落位；可见文字只用本页最终成稿，副标题和正文按需省略。适用边界：${item.gate} 这是可填充的研究提示词，不得把括号占位符或案例描述原样交付消费者。`,
};
});

function terms(text: string): string[] {
  return (text.toLowerCase().match(/[\p{Script=Han}]+|[a-z0-9]+/gu) || []).flatMap(word => {
    if (/^[a-z0-9]+$/.test(word)) return [word];
    const result: string[] = [];
    for (const length of [2, 3]) for (let i = 0; i <= word.length - length; i++) result.push(word.slice(i, i + length));
    return result;
  });
}
function vector(text: string, idf: Vector): Vector {
  const counts: Vector = Object.create(null);
  for (const term of terms(text)) if (Object.hasOwn(idf, term)) counts[term] = (counts[term] || 0) + 1;
  let norm = 0;
  for (const term of Object.keys(counts)) { counts[term] = (1 + Math.log(counts[term])) * idf[term]; norm += counts[term] ** 2; }
  if (norm) for (const term of Object.keys(counts)) counts[term] /= Math.sqrt(norm);
  return counts;
}
function searchText(record: ReferenceRecord): string {
  // Scope/gates are returned but excluded from indexing: a warning about food
  // in a candle record must not make that record a food match.
  return `${record.category} ${record.category} ${record.observed} ${record.transfer}`;
}

export function retrieveCommerceReferences(query: string, options: {
  databasePath: string; records?: ReferenceRecord[]; limit?: number; minScore?: number;
}): ReferenceSnapshot {
  const records = options.records ?? referenceRecords;
  const rules = { planning: commerceReferencePlanningRules, direction: commerceReferenceDirectionRules };
  const revision = createHash("sha256").update(JSON.stringify({ encoder, records, rules })).digest("hex");
  mkdirSync(path.dirname(options.databasePath), { recursive: true });
  // Matches the Node 24 SQLite runtime already used by storage backups.
  const { DatabaseSync } = require("node:sqlite") as { DatabaseSync: new (filename: string) => {
    exec(sql: string): void; close(): void;
    prepare(sql: string): { get(...args: string[]): unknown; all(): unknown[]; run(...args: string[]): unknown };
  } };
  const db = new DatabaseSync(options.databasePath);
  try {
    db.exec("PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS reference_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS reference_vectors (id TEXT PRIMARY KEY, record TEXT NOT NULL, vector TEXT NOT NULL);");
    // Read revision and rows in one transaction so concurrent index refreshes
    // cannot mix vocabulary and vectors from different corpus versions.
    db.exec("BEGIN IMMEDIATE");
    try {
      const stored = db.prepare("SELECT value FROM reference_meta WHERE key='revision'").get() as { value: string } | undefined;
      if (stored?.value !== revision) {
        const frequencies: Vector = Object.create(null);
        for (const record of records) for (const term of new Set(terms(searchText(record)))) frequencies[term] = (frequencies[term] || 0) + 1;
        const idf: Vector = Object.create(null);
        for (const [term, count] of Object.entries(frequencies)) idf[term] = 1 + Math.log((records.length + 1) / (count + 1));
        db.exec("DELETE FROM reference_vectors");
        const insert = db.prepare("INSERT INTO reference_vectors(id,record,vector) VALUES(?,?,?)");
        for (const record of records) insert.run(record.id, JSON.stringify(record), JSON.stringify(vector(searchText(record), idf)));
        const meta = db.prepare("INSERT OR REPLACE INTO reference_meta(key,value) VALUES(?,?)");
        meta.run("revision", revision); meta.run("idf", JSON.stringify(idf)); meta.run("encoder", encoder);
        meta.run("rules", JSON.stringify(rules));
      }
      const idf = JSON.parse((db.prepare("SELECT value FROM reference_meta WHERE key='idf'").get() as { value: string }).value) as Vector;
      const q = vector(query.slice(0, 12000), idf);
      const rows = db.prepare("SELECT record,vector FROM reference_vectors").all() as Array<{ record: string; vector: string }>;
      const ranked = rows.map(row => {
        const v = JSON.parse(row.vector) as Vector;
        const score = Object.entries(q).reduce((sum, [term, weight]) => sum + weight * (v[term] || 0), 0);
        return { ...JSON.parse(row.record) as ReferenceRecord, score };
      }).filter(item => item.score >= (options.minScore ?? 0.08) && item.score > 0)
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
        .slice(0, Math.max(0, Math.min(options.limit ?? 3, 4)));
      // Bound prompt size without truncating a record's safety/eligibility gate.
      const cases: ReferenceSnapshot["cases"] = [];
      for (const item of ranked) if (JSON.stringify([...cases, item]).length <= 10000) cases.push(item);
      db.exec("COMMIT");
      return { version: revision, encoder, purpose: commerceReferenceLibrary.purpose, cases };
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  } finally { db.close(); }
}
