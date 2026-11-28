import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const path = new URL("../website/lessons/01/index.html", import.meta.url);
const html = readFileSync(path, "utf8");

assert.match(html, /<html lang="ar" dir="rtl">/i, "lesson must declare Arabic RTL");
assert.match(html, /<meta name="viewport"/i, "lesson must include responsive viewport");
assert.match(html, /<title>[^<]+<\/title>/i, "lesson must have a document title");
assert.match(html, /<meta name="description" content="[^"]+"/i, "lesson must have a description");

const requiredHeadings = [
  "أهداف التعلم", "تعريف المشروع ومكوناته", "الفكرة ليست فرصة",
  "المشروع مقابل التشغيل المستمر", "المخرج والنتيجة والقيمة",
  "من هم أصحاب المصلحة؟", "صياغة هدف ونطاق",
  "القيود والافتراضات والمخاطر", "دورة حياة المشروع",
  "التحقق من المخرج", "دراسة حالة قصيرة", "تمرين تطبيقي",
  "اختبار الفهم", "مراجع للقراءة"
];
for (const heading of requiredHeadings) {
  assert.ok(html.includes(heading), `missing lesson section: ${heading}`);
}

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
assert.equal(ids.size, [...html.matchAll(/\bid="([^"]+)"/g)].length, "HTML IDs must be unique");

for (const id of ["problem", "evidence", "outcome", "scope", "risk", "showExercise", "exerciseResult", "quizForm", "quizResult"]) {
  assert.ok(ids.has(id), `missing interactive element #${id}`);
}

const questionNames = [...html.matchAll(/name="(q[1-5])"/g)].map((m) => m[1]);
for (let i = 1; i <= 5; i++) {
  assert.ok(questionNames.includes(`q${i}`), `missing quiz question q${i}`);
  const group = [...html.matchAll(new RegExp(`name="q${i}" value="([abc])"`, "g"))];
  assert.equal(group.length, 3, `q${i} must provide exactly three answer choices`);
}

const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
assert.ok(scripts.length >= 1, "lesson must include its interactive script");
for (const [index, match] of scripts.entries()) {
  new Script(match[1], { filename: `lesson-01-inline-${index + 1}.js` });
}

const externalLinks = [...html.matchAll(/<a\b[^>]*href="https:\/\/[^"]+"[^>]*>/gi)].map((m) => m[0]);
assert.ok(externalLinks.length >= 3, "lesson must cite primary sources");
for (const anchor of externalLinks) {
  assert.match(anchor, /target="_blank"/i, "external source links should open in a new tab");
  assert.match(anchor, /rel="noopener"/i, "external source links must use noopener");
}

const localLinks = [...html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/gi)].map((m) => m[1]);
for (const href of localLinks) {
  const target = href === "/" ? "../index.html"
    : href.endsWith("/") ? `../${href.slice(1)}index.html`
    : `../${href.slice(1)}`;
  const resolved = new URL(target, new URL("../website/lessons/01/", import.meta.url));
  try {
    readFileSync(resolved);
  } catch {
    assert.fail(`broken internal lesson link: ${href}`);
  }
}

console.log("PEIA lesson 01 content, structure, links, quiz and script syntax checks passed.");
