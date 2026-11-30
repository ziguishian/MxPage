import path from "node:path";
import { env } from "../lib/utils/env";
import { referenceRecords, retrieveCommerceReferences } from "../lib/ai/commerce-reference-store";

const databasePath = path.resolve(env.STORAGE_ROOT, "reference-library", "commerce-vectors.sqlite");
const queries = process.argv.slice(2);
const samples = queries.length ? queries : ["香薰蜡烛 花香 大豆蜡", "保温杯 开盖 携带", "蓝牙耳机 开放式佩戴", "每日坚果 配料 营养"];
const results = samples.map(query => {
  const result = retrieveCommerceReferences(query, { databasePath });
  return { query, encoder: result.encoder, version: result.version, matches: result.cases.map(({ id, score, source }) => ({ id, score, source })) };
});
const reviewedProducts = referenceRecords.filter(item => /^https:\/\/(?:item\.jd\.com|npcitem\.jd\.hk)\/\d+\.html$/.test(item.source));
console.log(JSON.stringify({ databasePath, indexed: referenceRecords.length, reviewedProducts: new Set(reviewedProducts.map(item => item.source)).size, results }, null, 2));
