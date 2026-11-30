import { writeFileSync } from "node:fs";
import { sourceCatalog } from "../lib/detail-runs/v5/research";
const groups = new Map<string, typeof sourceCatalog>();
for (const source of sourceCatalog) groups.set(source.key, [...groups.get(source.key) || [], source]);
const rows = [...groups].map(([key, records])=>`| ${key} | ${records.map(r=>`${r.group}: ${r.id}`).join("; ")} | ${records.length > 1 ? "同源记录，保留各自观察范围" : "独立来源"} |`);
writeFileSync("docs/detail-experience/source-deduplication.md", ["# 两组研究来源核对", "", "本地86套与旧66条记录分别登记；下表按京东商品编号或规范化URL合并来源。记录数量不等于去重商品数量，设计预览也不是京东在售商品。旧研究保留原范围；本地联系表观察不验证小字及宣传真实性。", "", "| 来源标识 | 记录 | 关系 |", "| --- | --- | --- |", ...rows, ""].join("\n"),"utf8");
console.log(JSON.stringify({local:sourceCatalog.filter(c=>c.group==="local-86").length,legacy:sourceCatalog.filter(c=>c.group==="legacy-66").length,sharedSourceGroups:[...groups.values()].filter(g=>g.some(r=>r.group==="local-86") && g.some(r=>r.group==="legacy-66")).length}));
