const assert = require('node:assert/strict');
const fs = require('node:fs');
const sharp = require('sharp');

const output = 'test-output/five-step-walkthrough';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, label) {
  for (let i = 0; i < 300; i++) { if (await check()) return; await sleep(200); }
  throw new Error(`Timeout: ${label}`);
}
exports.models = [
  { modelId: 'gpt-6-luna', label: 'Mock text', capabilities: { text: true, vision: true, structured_output: true }, roles: {}, isDefaultPlanning: true, isDefaultAnalysis: true },
  { modelId: 'gpt-image-2.5-flare', label: 'Mock image', capabilities: { image_gen: true, image_edit: true, real_image_edit: true }, roles: {}, isDefaultHeroImage: true, isDefaultDetailImage: true, isDefaultImageEdit: true },
];
function v5Brief() { return { identity:'陶瓷杯', category:'home_lifestyle', subcategory:'陶瓷杯', targetUsers:['日常使用'], benefits:['饮水'], facts:[{id:'appearance',label:'外观',value:'圆形杯口，单侧杯柄',sourceId:'description',use:'appearance'}], visualConstraints:['保持杯口与杯柄'], forbiddenClaims:['不虚构容量'], missingFields:[] }; }
function v5Strategy(input) { return { narrative:'外观到细节',visualSystem:{identity:'陶瓷杯',palette:['#F6F1E8','#8E7361'],lighting:'暖白背景，自然光',materials:'真实陶瓷反射',typography:'清晰中文标题',signature:'干净留白'},pages:input.slots.map(s=>({...s,role:['identity','visible_detail','scene'][s.index],editorial:{moduleId:['H1','D7','D10'][s.index],chapter:['attention','proof','experience'][s.index],contentForm:['promise','detail','scene'][s.index],newInformation:['日常饮水','杯口及杯柄造型','在餐桌上的摆放'][s.index],linkFromPrevious:s.index?'延续产品介绍':'介绍产品',differenceFromPrevious:['完整杯体','部位特写','生活场景'][s.index]},buyerQuestion:['整体是什么外观？','杯口和杯柄如何？','适合什么餐桌场景？'][s.index],conclusion:['温暖日常','看清杯口与杯柄细节','融入日常餐桌'][s.index],factIds:['appearance'],visualType:['product','macro','scene'][s.index],layout:['top','left','bottom'][s.index],mainVisual:'完整杯体与局部',supportingModules:[],substitutionReason:'未确认容量，不生成数值'})) }; }
function v5Directions(input) {
  const notes=['杯口的圆形边缘','杯柄位于单侧','餐桌上的饮水位置'];
  const visuals=['杯口俯视局部','杯柄侧面局部','杯子在餐桌上的场景'];
  return {pages:input.pageIndexes.map(index=>({index,subject:'陶瓷杯',camera:'三分之四角度',productScale:'55%',composition:'暖白背景，左侧文字右侧产品',scene:'自然光桌面',lighting:'柔光',materials:'陶瓷反光',readingOrder:'标题到产品和局部解释',supportingModules:visuals,contentUnits:notes.map((answer,i)=>({id:`unit-${i}`,buyerQuestion:['杯口形状？','杯柄位置？','日常场景？'][i],answer,visual:visuals[i],factIds:i<2?['appearance']:[],textBlockIds:[`note-${i}`]})),avoid:['不增加配件'],textBlocks:[{id:'title',role:'headline',text:index ? '看清杯口与杯柄细节':'给日常留一杯温度',factIds:[],step:null,x:5,y:5,width:90,height:12,fontSize:28,color:'#332F2A',background:'#F6F1E8',align:'left'},{id:'explanation',role:'body',text:'从杯口到杯柄，再看日常饮水时的摆放关系',factIds:[],step:null,x:5,y:22,width:90,height:10,fontSize:24,color:'#332F2A',background:null,align:'left'},...notes.map((text,i)=>({id:`note-${i}`,role:'label',text,factIds:i<2?['appearance']:[],step:null,x:5,y:70+i*8,width:90,height:6,fontSize:24,color:'#332F2A',background:null,align:'left'}))]}))};
}
async function sample(index) {
  // Deliberately labelled fixtures: these validate plumbing, not model image quality.
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="900">
    <rect width="720" height="900" fill="${index ? '#eee8df' : '#e7e8e7'}"/>
    <text x="48" y="65" font-family="sans-serif" font-size="22" fill="#74624e">MXPAGE / FLOW TEST</text>
    <text x="48" y="132" font-family="Microsoft YaHei,sans-serif" font-size="36" fill="#332f2a">${index ? '详情图 · 杯口与杯柄' : '主图 · 浅灰桌面'}</text>
    <ellipse cx="360" cy="640" rx="235" ry="35" fill="#bbb4ab" opacity="0.4"/>
    <path d="M470 360 C650 320 650 580 470 555" fill="none" stroke="#9e8670" stroke-width="36"/>
    <path d="M170 350 L200 600 Q330 680 470 600 L500 350Z" fill="#bca288"/>
    <ellipse cx="335" cy="350" rx="165" ry="42" fill="#8e7361"/>
    <ellipse cx="335" cy="350" rx="145" ry="28" fill="#dfcbb5"/>
    <text x="360" y="770" text-anchor="middle" font-family="Microsoft YaHei,sans-serif" font-size="32" fill="#51473c">模拟图片 · 非真实 AI 生成</text>
    <text x="360" y="820" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#74624e">Mock response / Page ${index + 1} / Cost: 0</text>
  </svg>`)).png().toBuffer();
}
exports.respond = async (req, res, { pending, calls, forbidden }) => {
  try {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    assert.equal(req.method, 'POST');
    if (req.url === '/v1/images/edits' || req.url === '/v1/images/generations') {
      const body = req.url.endsWith('/edits') ? Object.fromEntries(await new Response(bytes, { headers: { 'Content-Type': req.headers['content-type'] } }).formData()) : JSON.parse(bytes);
      assert.equal(body.model, 'gpt-image-2.5-flare');
      const index = body.prompt.includes('看清杯口与杯柄细节') ? 1 : 0;
      const png = await sample(index);
      calls.push({ kind: body.prompt.startsWith('为当前商品制作一张产品角色卡') ? 'IDENTITY' : 'IMAGE', model: body.model, prompt: body.prompt });
      pending.push(() => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ data: [{ b64_json: png.toString('base64') }] })); });
      return;
    }
    assert.equal(req.url, '/v1/chat/completions');
    const body = JSON.parse(bytes);
    assert.equal(body.model, 'gpt-6-luna');
    const system = body.messages[0].content;
    const input = JSON.parse(body.messages[1].content[0].text);
    assert.ok(!system.includes('页面检查模型'));
    const kind = input.sourceIds ? 'BRIEF' : input.supplementSourceIds?'SUPPLEMENT':input.slots ? 'STRATEGY' : input.feedback?'FEEDBACK':input.pageIndexes ? 'DIRECTION' : 'UNEXPECTED';
    assert.notEqual(kind,'UNEXPECTED');
    const value = kind === 'BRIEF' ? v5Brief() : kind==='SUPPLEMENT'?{facts:[{id:'extra-appearance',label:'杯柄外观',value:'杯柄位于单侧',sourceId:input.supplementSourceIds.find(id=>id!=='description'),use:'appearance'}],answers:[]}:kind === 'STRATEGY' ? v5Strategy(input) : v5Directions(input);
    if(kind==='BRIEF')value.sourceViews=input.sourceIds.map(assetId=>({assetId,views:['front']}));
    if(kind==='DIRECTION'||kind==='FEEDBACK')for(const page of value.pages){page.copyBlocks=page.textBlocks.map(({id,role,text,factIds,step})=>({id,role,text,factIds,step}));delete page.textBlocks;if(kind==='FEEDBACK')page.composition='暖白场景，三个不同细节及解释';}
    calls.push({ kind, model: body.model });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'isolated-mock', object: 'chat.completion', created: 1, model: body.model, choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(value) }, finish_reason: 'stop' }], usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 } }));
  } catch (error) {
    forbidden.push(`${req.url}: ${error.message}`);
    res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: { message: error.message } }));
  }
};

exports.check = async (browser, baseUrl, db, { providerUrl, pending, calls }) => {
  fs.mkdirSync(output, { recursive: true });
  const project = await db.project.create({ data: {
    name: '陶瓷杯 · 提示词流程验收', description: '陶瓷杯，圆形杯口，单侧杯柄。只展示已知外观。', platform: 'general_ecommerce', style: 'generic_clean',
    modelSnapshot: { creationBrief: { name: '陶瓷杯 · 提示词流程验收', description: '陶瓷杯，圆形杯口，单侧杯柄。只展示已知外观。', visualDirection: '暖白背景，自然光', uncertainties: [] }, previewConfig: { heroImageCount: 1, detailSectionCount: 2, quality: 'low' } },
  } });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 }, deviceScaleFactor: 1 });
  await context.addInitScript(({ url }) => localStorage.setItem('mxpage:provider-credentials:v1', JSON.stringify({ apiKey: 'isolated-test-key', baseUrl: url })), { url: providerUrl });
  try {
    const page = await context.newPage(); page.setDefaultTimeout(60000);
    const errors = [], submissions = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => { if (req.method() === 'POST' && req.url().includes('/confirm-prompts')) submissions.push(req.postDataJSON()); });
    const upload = await page.request.post(`${baseUrl}/api/projects/${project.id}/assets/upload`, { data: { type: 'MAIN', fileName: 'cup-test-fixture.png', mimeType: 'image/png', base64Data: (await sample(0)).toString('base64') } });
    assert.equal(upload.status(), 201);
    await page.goto(`${baseUrl}/projects/${project.id}/configure`);
    await page.waitForURL(`**/projects/${project.id}/flow/product`);
    const start = page.getByRole('button', { name: '继续核对资料（共 3 张）', exact: true });
    await start.waitFor(); await until(() => start.isEnabled(), 'configuration ready');
    await start.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${output}/01-configure.png` });
    await start.click();
    await page.getByRole('button',{name:'确认资料，准备多视图与提示词',exact:true}).waitFor();
    fs.writeFileSync(`${output}/supplement.png`,await sample(0));
    await page.getByLabel('上传补充资料图片').setInputFiles(`${output}/supplement.png`);
    await until(()=>page.getByRole('button',{name:'AI整理补充建议',exact:true}).isEnabled(),'supplement uploaded');
    await page.getByRole('button',{name:'AI整理补充建议',exact:true}).click();
    await page.getByRole('button',{name:'核对后采用建议到表单',exact:true}).click();
    await page.getByRole('button',{name:'确认资料，准备多视图与提示词',exact:true}).click();
    await page.waitForURL(`**/projects/${project.id}/flow/preview`);
    await until(()=>calls.filter(c=>c.kind==='IDENTITY').length===1,'identity dispatched');
    assert.equal(calls.filter(c=>c.kind==='STRATEGY').length,0);
    await until(()=>pending.length===1,'identity response ready');pending.shift()();
    const confirmCard=page.getByRole('button',{name:'外观无误，生成整套提示词',exact:true});await confirmCard.waitFor();
    await until(()=>confirmCard.isEnabled(),'card image loaded');
    await page.screenshot({path:`${output}/01-identity.png`});
    await page.reload();await confirmCard.click();
    await page.waitForURL(`**/projects/${project.id}/flow/preview`);
    const panel = page.getByRole('region', { name: '生成前提示词确认' });
    await panel.waitFor();
    const run = await db.detailRun.findFirstOrThrow({ where: { projectId: project.id } });
    assert.equal(run.status, 'WAITING_PROMPTS');
    assert.equal(calls.filter(call => call.kind === 'IMAGE').length, 0);
    const hero = page.getByRole('textbox', { name: '第 1 页完整提示词', exact: true });
    const original = await hero.inputValue();
    assert.equal(original, run.checkpoint.promptReview.pages[0].prompt);
    await panel.screenshot({ path: `${output}/02-hero-prompt.png` });
    const outline=panel.getByRole('navigation',{name:'逐页目录'});
    assert.equal(await outline.getByRole('button').count(),3);
    await outline.getByRole('button').nth(1).click();
    assert.equal(await page.getByRole('textbox', { name: '第 2 页完整提示词', exact: true }).inputValue(), run.checkpoint.promptReview.pages[1].prompt);
    await panel.screenshot({ path: `${output}/03-detail-prompt.png` });
    const edited = `用户修改要求：主图改为浅灰桌面，保持杯子的外观和画面文字不变。\n\n${original.replaceAll('暖白背景', '浅灰桌面背景')}`;
    await outline.getByRole('button').first().click();
    await hero.fill(edited);
    await panel.getByText('有未保存的修改；确认时会一并保存', { exact: true }).waitFor();
    await panel.screenshot({ path: `${output}/04-edited.png` });
    await page.getByRole('button', { name: '保存修改', exact: true }).click();
    await panel.getByText('已保存，尚未开始生图', { exact: true }).waitFor();
    await page.reload(); await panel.waitFor();
    assert.equal(await hero.inputValue(), edited);
    assert.equal(calls.filter(call => call.kind === 'IMAGE').length, 0);
    await panel.screenshot({ path: `${output}/05-reload-preserved.png` });
    await page.getByRole('button', { name: '确认提示词，生成一张风格图', exact: true }).click();
    await until(() => calls.filter(call => call.kind === 'IMAGE').length === 1, 'first image request');
    await until(() => panel.count().then(count => count === 0), 'approval panel closed');
    await page.waitForURL(`**/projects/${project.id}/flow/style`);
    await page.screenshot({ path: `${output}/06-generating.png` });
    await until(()=>pending.length===1,'style response ready');pending.shift()();
    // Multipart encoding standardizes line endings to CRLF; compare the text content.
    const prompts = calls.filter(call => call.kind === 'IMAGE').map(call => call.prompt.replaceAll('\r\n', '\n'));
    assert.ok(run.checkpoint.promptReview.pages.slice(1).some(p=>prompts[0].startsWith(p.prompt)));assert.ok(!prompts[0].startsWith(edited));
    assert.equal((await db.detailRun.findUniqueOrThrow({ where: { id: run.id } })).checkpoint.promptReview.pages[0].prompt, edited);
    while (pending.length) pending.shift()();
    await until(async () => (await db.detailRun.findUniqueOrThrow({ where: { id: run.id } })).status === 'WAITING_SAMPLE_APPROVAL', 'sample approval gate');
    await page.reload();
    await page.getByRole('button',{name:'风格满意，生成其余页面',exact:true}).waitFor();
    await page.screenshot({path:`${output}/07-sample-approval.png`});
    assert.equal(calls.filter(call=>call.kind==='IMAGE').length,1);
    await page.getByLabel('需要调整的地方').fill('增加局部说明，背景更温暖，不改变杯柄');
    await page.getByRole('button',{name:'按意见修改风格图（可能收费）',exact:true}).click();
    await until(()=>calls.filter(call=>call.kind==='IMAGE').length===2 && pending.length===1,'revised style');pending.shift()();
    await until(async()=>(await db.detailRun.findUniqueOrThrow({where:{id:run.id}})).status==='WAITING_SAMPLE_APPROVAL','new style approval');
    await page.getByRole('button',{name:'风格满意，生成其余页面',exact:true}).click();
    await page.waitForURL(`**/projects/${project.id}/flow/results`);
    await until(()=>calls.filter(call=>call.kind==='IMAGE').length===4 && pending.length===2,'remaining images after approval');
    assert.ok(calls.some(call=>call.kind==='IMAGE' && call.prompt.replaceAll('\r\n','\n').startsWith(edited)));
    await page.screenshot({path:`${output}/08-remaining-generation.png`});
    while(pending.length)pending.shift()();
    await until(async () => (await db.detailRun.findUniqueOrThrow({ where: { id: run.id } })).status === 'COMPLETED', 'complete workflow');
    await page.waitForURL(`**/projects/${project.id}/flow/results`);
    await page.reload();
    await page.getByRole('link', { name: '下载已生成图片 ZIP', exact: true }).waitFor();
    await until(() => page.locator('main img').evaluateAll(images => images.length >= 2 && images.every(image => image.complete && image.naturalWidth > 0)), 'result images');
    const phone=page.getByRole('region',{name:'手机商品页预览',exact:true});
    await phone.waitFor();
    await page.screenshot({path:`${output}/09-result-phone.png`});
    assert.equal(await page.getByRole('button',{name:'手机预览',exact:true}).getAttribute('aria-pressed'),'true');
    assert.equal(await phone.getByTestId('phone-mockup-overlay').count(),1);
    assert.equal(await phone.getByTestId('phone-detail-images').locator('button').count(),2);
    await phone.getByRole('button',{name:/选择详情图：/}).first().click();
    const editRoute = '**/api/projects/*/sections/*/edit';
    let editedSection;
    await page.route(editRoute,async route=>{
      editedSection=route.request().url().split('/').at(-2);
      assert.deepEqual(route.request().postDataJSON(),{editMode:'repaint',instruction:'调亮背景'});
      await route.fulfill({json:{success:true,data:{}}});
    });
    await page.getByLabel('描述想调整的内容').fill('调亮背景');
    await page.getByRole('button',{name:'按要求修改',exact:true}).click();
    await page.getByText('修改请求已提交。',{exact:true}).waitFor();
    assert.equal(editedSection,run.checkpoint.promptReview.pages.find(p=>p.kind==='DETAIL').sectionId);
    await page.unroute(editRoute);
    await page.getByRole('button',{name:'放大当前图片',exact:true}).click();
    await page.getByRole('dialog').waitFor();
    assert.ok(await page.getByRole('dialog').getByRole('link',{name:'下载此图',exact:true}).getAttribute('href'));
    await page.getByRole('button',{name:'关闭原图',exact:true}).click();
    await page.getByRole('button',{name:'图片列表',exact:true}).click();
    assert.equal(await page.getByRole('link',{name:'下载此图',exact:true}).count(),3);
    await page.getByRole('button',{name:'手机预览',exact:true}).click();
    await page.getByRole('combobox',{name:'预览外观',exact:true}).click();
    await page.getByRole('option',{name:'通用 · 纯图片预览',exact:true}).click();
    await phone.getByRole('button',{name:'查看详情',exact:true}).click();
    assert.equal(await phone.getByTestId('phone-detail-images').locator('button').count(),2);
    await page.getByRole('combobox',{name:'预览外观',exact:true}).click();
    await page.getByRole('option',{name:'淘宝 · 参考界面',exact:true}).click();
    await page.getByRole('region', { name: '详情页生成工作区', exact: true }).screenshot({ path: `${output}/07-completed.png` });
    await page.getByRole('link', { name: '下载详情长图', exact: true }).waitFor();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: '下载已生成图片 ZIP', exact: true }).click();
    const download = await downloadPromise;
    await download.saveAs(`${output}/result-images.zip`);
    assert.equal(await download.failure(), null);
    const longPromise=page.waitForEvent('download');
    await page.getByRole('link',{name:'下载详情长图',exact:true}).click();
    const longDownload=await longPromise;await longDownload.saveAs(`${output}/detail-long-image.png`);assert.equal(await longDownload.failure(),null);
    assert.equal(await page.getByRole('navigation',{name:'详情页生成步骤'}).getByText('导出成品').count(),1);
    assert.deepEqual(errors, []);
    assert.equal(await db.detailRun.count({ where: { projectId: project.id } }), 1);
    assert.equal(submissions.length, 1);
    assert.equal(calls.filter(call => call.kind === 'IMAGE').length, 4);
    assert.equal(calls.filter(call => call.kind === 'IDENTITY').length, 1);
    assert.equal(calls.filter(call => call.kind === 'BRIEF').length, 1);
    assert.equal(calls.filter(call => call.kind === 'STRATEGY').length, 1);
    assert.equal(calls.filter(call => call.kind === 'DIRECTION').length, 1);
    assert.equal(calls.filter(call => call.kind === 'FEEDBACK').length, 1);
    assert.equal(calls.filter(call => call.kind === 'SUPPLEMENT').length, 1);
    const finalRun=await db.detailRun.findUniqueOrThrow({where:{id:run.id}});
    assert.ok(finalRun.checkpoint.images.every(image=>image.assetId===image.rawAssetId));
    assert.ok(calls.filter(call=>call.kind==='IMAGE').every(call=>!call.prompt.includes('fontSize')&&!call.prompt.includes('无新增文字底图')));
    assert.equal(calls.filter(call => ['IMAGE_REVIEW', 'SET_REVIEW'].includes(call.kind)).length, 0);
    assert.equal(await page.getByRole('region', { name: '设计检查', exact: true }).count(), 0);
    assert.equal(await page.getByText('质量检查耗时', { exact: true }).count(), 0);
    const result = { status: 'PASS', isolated: true, paidRequests: 0, initialStyleImages:1, feedbackRevisions:1, remainingImagesAfterSampleApproval:2, generatedTextByImageModel:true, exactEditedPromptSent: true, draftSurvivedReload: true, finalStatus: 'COMPLETED', zipDownloaded: true, longImageDownloaded:true, errors, calls: calls.map(({ kind, model }) => ({ kind, model })), screenshots: fs.readdirSync(output).filter(name => name.endsWith('.png')) };
    fs.writeFileSync(`${output}/results.json`, JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result));
  } finally { await context.close(); }
};
