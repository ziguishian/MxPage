import type { CreativeStrategy, PageDirection, ProductBrief } from "./contracts";
import { industryProfiles } from "./industry";
import type { PageContentRequirement } from "./page-content";

export const categories = ["electronics", "personal_care", "kitchen_appliances", "home_lifestyle", "outdoor", "beauty_fragrance", "home_appliances", "laundry_cleaning", "everyday"] as const;
const aliases: Record<string, string> = { digital: "electronics", appliances: "home_appliances", kitchen: "kitchen_appliances", home: "home_lifestyle", beauty: "beauty_fragrance", sports_outdoor: "outdoor" };
const patterns: Array<[string, RegExp]> = [
  ["laundry_cleaning", /洗衣|清洁片|清洁剂|洗涤|laundry/i], ["kitchen_appliances", /厨房|电饭|饭煲|咖啡机|空气炸锅|烤箱|料理机|电热水壶|rice.cooker/i],
  ["home_appliances", /家居电器|大家电|吸尘|洗地机|净化器|风扇|空调|加湿|vacuum/i], ["personal_care", /个护|吹风|剃须|美容仪|牙刷|直发|personal.care/i],
  ["beauty_fragrance", /美妆|香氛|香水|护肤|面霜|彩妆|香薰|fragrance|perfume/i], ["outdoor", /运动|户外|帐篷|露营|骑行|outdoor/i],
  ["electronics", /数码|耳机|键盘|手机|充电|音箱|相机|electronics/i], ["home_lifestyle", /家居|家具|家纺|收纳|餐具|床品|杯|home/i],
];
export function resolveCategory(explicit?: string, recognized?: string, name = "") {
  const normalize = (value = "") => categories.includes(value as typeof categories[number]) ? value : aliases[value] || patterns.find(([, re]) => re.test(value))?.[0];
  const selected=explicit && explicit!=="auto" ? normalize(explicit) : undefined;
  const detected=normalize(recognized), named=normalize(name);
  // A broad household recognition must not hide an explicit laundry product name.
  return selected || (named==="laundry_cleaning" && (!detected || detected==="everyday" || detected==="home_lifestyle") ? named : detected) || named || "everyday";
}
const routes: Record<string, string[]> = {
  electronics: ["产品价值", "核心性能", "连接兼容", "局部结构", "操作体验", "佩戴使用", "电源续航", "配件", "规格选择", "维护", "收尾"],
  personal_care: ["使用需求", "使用动作", "工作原理", "接触部位", "档位选择", "局部工艺", "场景", "配件", "操作", "清洁维护", "规格", "收尾"],
  kitchen_appliances: ["食物与产品价值", "容量与餐食关系", "加热原理", "内胆或关键部件", "菜单功能", "烹饪场景", "操作步骤", "清洁维护", "配件", "尺寸规格", "收尾"],
  home_lifestyle: ["空间与产品价值", "材质触感", "结构细节", "空间使用", "收纳关系", "搭配选择", "安装操作", "清洁保养", "尺寸规格", "收尾"],
  outdoor: ["环境与行动", "展开结构", "天气适用条件", "材质细节", "搭建步骤", "使用场景", "收纳携带", "尺寸重量", "保养", "收尾"],
  beauty_fragrance: ["感官定位", "香调或质地层次", "核心香调或配方说明", "产品微距", "日常场景", "使用方式", "礼盒与到手内容", "容量与保存", "收尾"],
  home_appliances: ["空间与使用价值", "清洁或工作路径", "结构与部件", "独立功能", "过滤或维护", "配件场景", "操作", "清洁收纳", "尺寸与适配", "服务与收尾"],
  laundry_cleaning: ["洗护需求", "片体或产品形态", "用量选择", "溶解与使用", "手洗操作", "机洗操作", "旅行场景", "适用与限制", "香型说明", "包装保存", "收尾"],
  everyday: ["产品价值", "可见细节", "使用关系", "操作", "选择规格", "收尾"],
};
export function pageSlots(category: string, heroCount: number, detailCount: number) {
  if (!Number.isInteger(heroCount) || !Number.isInteger(detailCount) || heroCount < 0 || heroCount > 10 || detailCount < 0 || detailCount > 20 || !heroCount && !detailCount) throw new Error("页面数量不合法");
  const heroRoles = ["主视觉", "核心收益", "使用场景", "关键细节", "选择信息", "第二收益", "功能说明", "配件", "包装", "收束"];
  const route = routes[category] || routes.everyday;
  let selected: string[];
  if (detailCount <= 1) selected = route.slice(0, detailCount);
  else if (detailCount < route.length) {
    // Preserve an opening, evidence, use and closing while expanding the middle.
    const priorities = [0, 2, route.findIndex(r => /场景|使用关系|日常/.test(r)), route.findIndex(r => /操作|使用方式/.test(r)), ...route.map((_, i) => i)];
    const indexes = [...new Set(priorities.filter(i => i >= 0 && i < route.length - 1))].slice(0, detailCount - 1).sort((a, b) => a - b);
    const anchors = [...indexes, route.length - 1];
    const groups = anchors.map(i => [i]);
    for (let i = 0; i < route.length; i++) if (!anchors.includes(i)) {
      const nearest = anchors.reduce((best, value, j) => Math.abs(value-i) < Math.abs(anchors[best]-i) ? j : best, 0);
      groups[nearest].push(i);
    }
    selected = groups.map(group => group.sort((a,b)=>a-b).map(i=>route[i]).join(" + "));
  } else {
    selected = route.slice(0, -1);
    const expansion = (industryProfiles[category] || industryProfiles.everyday).expansion;
    for (let i = 0; selected.length < detailCount - 1; i++) selected.splice(Math.min(selected.length, 2 + i * 2), 0, expansion[i]);
    selected.push(route.at(-1)!);
  }
  return [...heroRoles.slice(0, heroCount).map(role => ({ kind: "HERO" as const, role })), ...selected.map(role => ({ kind: "DETAIL" as const, role }))].map((slot, index) => ({ ...slot, index }));
}
/** Missing evidence changes the page's job, rather than producing repeated disclaimer pages. */
export function evidenceAwareSlots(brief: ProductBrief, hero: number, detail: number, productIntroduction = false) {
  const slots = pageSlots(brief.category,hero,detail);
  const known = (pattern: RegExp) => brief.facts.some(f=>pattern.test(`${f.label} ${f.value}`) && !/未知|无法确认|未确认|待核实/.test(f.value));
  const route: Record<string,string[]> = {
    kitchen_appliances:["从食材准备到餐桌的生活场景组合","上盖、面板与机身的可见部位导览","早餐与晚餐的餐食搭配灵感","前部显示区与按键的可见位置说明","备餐区、盛放区与用餐区的空间组织","选购时如何核对用餐需求与产品资料","食材与餐具的准备关系","整机与局部的外观选择依据"],
    home_appliances:["整机轮廓与空间关系","可见接触部位","握持与支撑位置","可见连接细节","家具边缘的摆放关系","机身色彩与家居搭配","外观视角组合","日常收纳位置"],
    beauty_fragrance:["瓶体或膏体的可见形态","表面与边缘光泽","开口与盖体细节","手持尺度关系","梳妆台与日常搭配","晨间准备场景","外包装可见信息","随身携带场景"],
    laundry_cleaning:["包装外观与识别","取用位置与收纳关系","洗护空间搭配","外包装封口细节","旅行洗护场景","衣物分类的通用场景","片体可见范围","包装与日常洗护位置"],
  };
  const alternatives=route[brief.category] || ["主体轮廓与空间","可见局部细节","表面与色彩关系","实际摆放语境","人与产品的尺度关系","接触与支撑位置","不同使用环境","外观选择信息"];
  const replacements=productIntroduction?alternatives.map(role=>role.replace("选购时如何核对用餐需求与产品资料","从备餐台面到用餐空间的搭配")):alternatives;
  const unsupported=(role:string) => /原理|加热|过滤|天气|电源续航|性能/.test(role) && !known(/原理|加热|滤芯|防水|续航|性能|协议/)
    || /内胆|材质|配方|香调|香型/.test(role) && !known(/内胆|材质|配方|香调|香型|成分/)
    || /规格|尺寸|容量|重量/.test(role) && !known(/尺寸|容量|重量|功率|规格|型号/)
    || /菜单|档位|操作|步骤|清洁|维护|保养|使用方式/.test(role) && !brief.facts.some(f=>f.use==="operation")
    || /配件|包装|礼盒/.test(role) && !brief.facts.some(f=>f.use==="contents");
  let cursor=0;
  return slots.map((slot,i)=> {
    if (slot.kind==="HERO" && slot.role==="核心收益" && !brief.benefits.length) return {...slot,role:"外观设计与辨识",originalRole:slot.role,substitutionReason:"未确认功能收益，以产品可见形态与色彩组织表达设计，不引入性能口号"};
    if (slot.kind==="HERO" && slot.role==="选择信息" && !known(/尺寸|容量|重量|功率|规格|型号/)) return {...slot,role:"产品与日常物件的搭配",originalRole:slot.role,substitutionReason:productIntroduction?"缺少规格，改用有依据的色彩与空间搭配；不安排未知参数卡":"缺少规格，只呈现摆放关系；选购资料核对集中在末页"};
    const parts=slot.role.split(/\s*\+\s*/);
    const missingParts=parts.filter(unsupported);
    const keptParts=parts.filter(part=>!unsupported(part));
    const missing=missingParts.length>0;
    const finalDetail=slot.kind==="DETAIL" && i===slots.length-1 && detail>1;
    const closingRole=productIntroduction?"设计价值与日常场景收束":"外观总览与选购要点";
    const replacement=missing ? finalDetail ? closingRole : replacements[cursor++ % replacements.length] + (cursor>replacements.length ? ` · 扩展关系${Math.ceil(cursor/replacements.length)}` : "") : "";
    const role=missing ? [...keptParts,replacement].join(" + ") : slot.role;
    return { ...slot, role, originalRole:slot.role, substitutionReason:missing ? `缺少「${missingParts.join("、")}」的依据，只替换这部分为「${replacement}」，保留其余已知内容。场景组合必须有不同情境与对应解释，不证明产品菜单或性能；资料缺口仅在确认界面说明` : "" };
  });
}
export function strategyIssues(strategy: CreativeStrategy, brief: ProductBrief, hero: number, detail: number) {
  const issues: string[] = [];
  if (strategy.pages.length !== hero + detail || strategy.pages.filter(p => p.kind === "HERO").length !== hero) issues.push("页面数量不匹配");
  const ids = new Set(brief.facts.map(f => f.id));
  const questions = new Set<string>();
  strategy.pages.forEach((p, i) => {
    if (p.index !== i || p.kind !== (i < hero ? "HERO" : "DETAIL")) issues.push(`页面 ${i + 1} 编号或类型错误`);
    if (p.factIds.some(id => !ids.has(id))) issues.push(`页面 ${i + 1} 引用了未知事实`);
    if (questions.has(p.buyerQuestion.trim())) issues.push(`页面 ${i + 1} 重复买家问题`);
    questions.add(p.buyerQuestion.trim());
    const previous = strategy.pages[i - 1];
    if (previous && p.role === previous.role && p.layout === previous.layout && p.visualType === previous.visualType) issues.push(`页面 ${i + 1} 重复相邻页面职责及构图`);
    if (previous && p.kind === "DETAIL" && previous.kind === "DETAIL" && p.visualType === "product" && previous.visualType === "product" && p.layout === previous.layout) issues.push(`页面 ${i + 1} 连续使用相同产品海报构图`);
  });
  return issues;
}
export function sampleIndexes(strategy: CreativeStrategy, directions?: Record<string, PageDirection>, requirements?: Record<string, PageContentRequirement>) {
  const hero = strategy.pages.find(p => p.kind === "HERO");
  const score = (p: CreativeStrategy["pages"][number]) => {
    const units=directions?.[p.index]?.contentUnits || [];
    const informationLayout = ["diagram","steps","comparison"].includes(p.visualType) ? 15 : p.visualType==="specifications" ? 6 : 0;
    // Several labels on the same package must not outrank a meaningful explanation.
    return units.length * 5 + Math.min(2,new Set(units.flatMap(u=>u.factIds)).size) * 3 + (requirements?.[p.index]?.minimumUnits || 0) + informationLayout;
  };
  const detail = requirements ? strategy.pages.filter(p=>p.kind==="DETAIL").sort((a,b)=>score(b)-score(a) || a.index-b.index)[0]
    : strategy.pages.find(p => p.kind === "DETAIL" && ["diagram", "steps", "specifications", "macro"].includes(p.visualType)) || strategy.pages.find(p => p.kind === "DETAIL");
  return [...new Set([hero?.index ?? detail?.index ?? 0, detail && detail.index !== (hero?.index ?? detail.index) ? detail.index : strategy.pages.find(p => p.index !== (hero?.index ?? detail?.index))?.index].filter((i): i is number => i !== undefined))].slice(0, 2);
}
