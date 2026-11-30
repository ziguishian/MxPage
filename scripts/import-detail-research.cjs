/* Local, reproducible import. Inventory never implies visual review. No source media is bundled. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const corpus = process.argv[2];
const pack = process.argv[3];
if (!corpus || !pack) throw new Error('Usage: node scripts/import-detail-research.cjs <corpus> <experience-pack>');
function csv(text) {
  const rows = []; let row = [], value = '', quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quote && text[i + 1] === '"') { value += '"'; i++; } else quote = !quote; }
    else if (c === ',' && !quote) { row.push(value); value = ''; }
    else if (c === '\n' && !quote) { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = ''; }
    else value += c;
  }
  if (value || row.length) rows.push([...row, value]);
  const header = rows.shift(); return rows.filter(r => r.length > 1).map(r => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}
const out = path.join(root, 'lib/detail-runs/v5/data'); fs.mkdirSync(out, { recursive: true });
const annotationsPath = path.join(out, 'observations.json');
const annotations = fs.existsSync(annotationsPath) ? JSON.parse(fs.readFileSync(annotationsPath, 'utf8')) : {};
const observations = JSON.parse(fs.readFileSync(path.join(out, 'observed-pages.json'), 'utf8'));
const cases = csv(fs.readFileSync(path.join(corpus, '素材索引.csv'), 'utf8').replace(/^\uFEFF/, '')).map((r, caseIndex) => {
  const directory = r['目录'].replaceAll('\\', '/');
  const pages = ['头图', '详情页'].flatMap((kind) => fs.readdirSync(path.join(corpus, directory, kind)).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort((a,b) => a.localeCompare(b, undefined, { numeric: true })).map((f, i) => ({ file: `${kind}/${f}`, kind: kind === '头图' ? 'HERO' : 'DETAIL', order: i + 1 })));
  const id = `jd-${r['商品编号']}`;
  const contact = observations.find(o=>o.caseNumber===caseIndex+1);
  const pageObservations = contact ? ['HERO','DETAIL'].flatMap(kind=>{
    const pagesOfKind=pages.filter(p=>p.kind===kind), notes=contact[kind==='HERO'?'hero':'detail'].split('|');
    if(notes.length!==pagesOfKind.length) throw new Error(`${id} ${kind}: ${notes.length} notes for ${pagesOfKind.length} pages`);
    return pagesOfKind.map((p,i)=>({file:p.file,role:notes[i],scope:'缩略图逐页观察构图与模块，不核验原页小字或商品宣传真实性'}));
  }) : [];
  const observed = contact ? {
    observation:'已观察全套联系表的每页构图、段落与画面类型；小字、测试真实性和产品参数未核验。可迁移模块仅限列出的页面及设计方法。',
    modules:contact.modules.map(([files,role,visual,composition,lighting])=>({
      sourcePages:files.split(',').map(f=>`详情页/${f}`),role,buyerQuestion:`${role}对应的购买问题如何用画面解释？`,conclusion:`用${visual}承载${role}，保持单一信息主线`,mainVisual:visual,
      supportingModules:composition.split('，').slice(1),composition,camera:/局部|近景|剖视|结构/.test(visual)?'主图中近景与局部特写组合':'中景主体与环境全景组合',productScale:'依据主画面和辅助模块分配面积；近景可裁切，整机须保留识别轮廓',typography:'主结论标题 > 证据标签或参数 > 必要条件说明；保持手机可读',lighting,
      eligibility:`当前商品确有${role}相关资料时采用；缺失事实则改为可见外观或通用使用关系`,reversePrompt:`围绕当前商品的${role}设计一页：${visual}。构图：${composition}。色光：${lighting}。保留主画面与辅助解释区；所有新文字由本地排版。只迁移组织方法，绝不复刻品牌资产或商品事实。`,forbiddenTransfers:['参考品牌与商标','测试数值、销量、排名和认证','内部结构、材料与功效','配件、赠品、包装和服务承诺']
    }))
  } : annotations[id];
  const validPages = new Set(pages.map(p => p.file));
  for (const m of observed?.modules || []) if (!m.sourcePages.length || m.sourcePages.some(p => !validPages.has(p))) throw new Error(`${id}: observation references missing page`);
  return { id, name: r['商品名称'], category: r['分类'], url: r['来源'], directory, pages, pageObservations, observation: observed?.observation || '仅登记文件顺序；尚未完成逐页视觉分析，不能作为已提炼模块检索。', reviewStatus: observed?.modules?.length ? 'reviewed' : 'inventory_only', modules: (observed?.modules || []).map((m,i) => ({ ...m, id: `${id}-m${i+1}`, caseId: id })) };
});
if (cases.length !== 86 || new Set(cases.map(c=>c.id)).size !== 86) throw new Error('Expected exactly 86 distinct source cases');
fs.writeFileSync(path.join(out, 'cases.json'), JSON.stringify(cases, null, 2) + '\n', 'utf8');
const docs = path.join(root, 'docs/detail-experience/source-templates'); fs.mkdirSync(docs, { recursive: true });
const templates = {};
for (const file of fs.readdirSync(path.join(pack, '提示词')).filter(f => /\.(md|txt|json)$/.test(f))) {
  const text = fs.readFileSync(path.join(pack, '提示词', file), 'utf8');
  fs.writeFileSync(path.join(docs, file), text, 'utf8');
  templates[file] = { sha256: crypto.createHash('sha256').update(text).digest('hex'), text };
}
fs.writeFileSync(path.join(out, 'templates.json'), JSON.stringify(templates, null, 2) + '\n', 'utf8');
const coverage = ['# 86 套来源覆盖表', '', '来源：用户本地收集目录。文件登记、视觉观察和可复用模块分别统计；不与原66条研究记录相加。', '', '| 案例 ID | 行业 | 文件数 | 实际观察范围 | 模块及源页 |', '| --- | --- | ---: | --- | --- |', ...cases.map(c=>`| ${c.id} | ${c.category} | ${c.pages.length} | ${c.observation.replaceAll('|','/')} | ${c.modules.map(m=>`${m.id}: ${m.sourcePages.join(', ')}`).join('; ') || '待逐页观察'} |`)];
fs.writeFileSync(path.join(root, 'docs/detail-experience/coverage.md'), coverage.join('\n')+'\n', 'utf8');
console.log(JSON.stringify({ cases: cases.length, reviewed: cases.filter(c=>c.reviewStatus==='reviewed').length, pages: cases.reduce((n,c)=>n+c.pages.length,0), templates: Object.keys(templates).length }));
