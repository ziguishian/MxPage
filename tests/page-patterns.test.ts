import assert from "node:assert/strict";
import test from "node:test";

import {
  CATEGORY_PROFILE_VERSION,
  PAGE_PATTERN_VERSION,
  buildPageSetStrategy,
  compilePagePatternRules,
  normalizePageCategory,
  pagePatternIssues,
  pageIndustryProfile,
} from "../lib/detail-runs/page-patterns";

test("page strategy keeps exact requested HERO and DETAIL counts", () => {
  for (const [heroCount, detailCount] of [[3, 4], [5, 8], [7, 12], [10, 20]] as const) {
    const strategy = buildPageSetStrategy("beauty_fragrance", heroCount, detailCount);
    assert.equal(strategy.version, PAGE_PATTERN_VERSION);
    assert.equal(strategy.categoryProfileVersion, CATEGORY_PROFILE_VERSION);
    assert.equal(strategy.sections.length, heroCount + detailCount);
    assert.equal(strategy.sections.filter(section => section.kind === "HERO").length, heroCount);
    assert.equal(strategy.sections.filter(section => section.kind === "DETAIL").length, detailCount);
    assert.deepEqual(strategy.sections.map(section => section.sectionIndex), Array.from({ length: heroCount + detailCount }, (_, index) => index));
  }
});

test("zero single-side counts remain supported while zero plus zero is rejected", () => {
  assert.equal(buildPageSetStrategy("electronics", 0, 4).sections.every(section => section.kind === "DETAIL"), true);
  assert.equal(buildPageSetStrategy("electronics", 3, 0).sections.every(section => section.kind === "HERO"), true);
  assert.throws(() => buildPageSetStrategy("electronics", 0, 0), /不能同时为 0/);
});

test("industry aliases preserve old categories and expose the new routes", () => {
  assert.equal(normalizePageCategory("appliances"), "home_appliances");
  assert.equal(normalizePageCategory("beauty"), "beauty_fragrance");
  assert.equal(normalizePageCategory("kitchen_appliances"), "kitchen_appliances");
  assert.match(pageIndustryProfile("outdoor").label, /运动户外/);
  assert.match(pageIndustryProfile("kitchen_appliances").story, /容量/);
});

test("page rules include buyer questions, evidence boundaries and independent prompts", () => {
  const strategy = buildPageSetStrategy("home_appliances", 5, 8);
  const rules = compilePagePatternRules(strategy);
  assert.match(rules, /HERO/);
  assert.match(rules, /DETAIL/);
  assert.match(rules, /场景不证明性能/);
  assert.match(rules, /独立完整/);
  assert.match(rules, /buyerQuestion=/);
});

test("strategy validation catches duplicate buyer questions and wrong roles", () => {
  const strategy = buildPageSetStrategy("kitchen_appliances", 3, 4);
  const sections = strategy.sections.map(section => ({ kind: section.kind, buyerQuestion: section.buyerQuestion, role: section.role, module: section.module }));
  assert.deepEqual(pagePatternIssues(strategy, sections), []);
  sections[1].buyerQuestion = sections[0].buyerQuestion;
  sections[2].role = "wrong-role";
  const issues = pagePatternIssues(strategy, sections);
  assert.ok(issues.some(issue => issue.includes("重复")));
  assert.ok(issues.some(issue => issue.includes("角色")));
});

