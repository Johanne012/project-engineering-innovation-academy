import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const path = new URL("../website/lessons/02/index.html", import.meta.url);
const html = readFileSync(path, "utf8");
assert.match(html, /<html lang="ar" dir="rtl">/i);
assert.match(html, /<meta name="viewport"/i);
assert.match(html, /<link rel="canonical"/i);
assert.match(html, /<meta property="og:title"/i);
assert.match(html, /<title>[^<]+<\/title>/i);
for (const heading of ["أهداف التعلم","من الادعاء إلى فرضية","اكتشاف العملاء","بحث السوق والمنافسة","دراسة الجدوى","لا تقارن حلاً واحداً","المخاطر والافتراضات","دراسة حالة تعليمية","ورقة عمل","اختبار الفهم","خلاصة المحاضرة","المراجع الأساسية"]) {
  assert.ok(html.includes(heading), "missing lesson section: " + heading);
}
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, "HTML IDs must be unique");
for (const id of ["main-content","idea","problem","hypothesis","test","threshold","options","showWorksheet","worksheetResult","quizForm","quizResult"]) {
  assert.ok(ids.includes(id), "missing interactive element #" + id);
}
assert.match(html, /worksheetFields/);
assert.match(html, /output\.textContent\s*=\s*result/);
assert.match(html, /result\.textContent\s*=\s*"نتيجتك:/);
assert.match(html, /لا تُرسل إلى خادم/);
const quiz = html.match(/<form\b[^>]*id="quizForm"[^>]*>([\s\S]*?)<\/form>/i);
assert.ok(quiz, "quiz form missing");
const fields = [...quiz[1].matchAll(/<fieldset\b[^>]*class="question"[^>]*>([\s\S]*?)<\/fieldset>/gi)];
assert.equal(fields.length, 5, "quiz must have five questions");
fields.forEach((field,index) => {
  const radios = [...field[1].matchAll(/<input\b[^>]*type="radio"[^>]*>/gi)];
  assert.equal(radios.length, 3, "question " + (index+1) + " must have three choices");
  assert.match(field[1], /<legend>/i);
  assert.match(field[1], new RegExp('name="q' + (index+1) + '"'));
});
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
assert.ok(scripts.length >= 1);
for (const [index,match] of scripts.entries()) new Script(match[1], {filename:"lesson-02-inline-" + (index+1) + ".js"});
const external = [...html.matchAll(/<a\b[^>]*href="https:\/\/[^"]+"[^>]*>/gi)].map(match=>match[0]);
assert.ok(external.length >= 4, "lesson must cite four official sources");
for (const anchor of external) {
  assert.match(anchor, /target="_blank"/i);
  assert.match(anchor, /rel="noopener"/i);
}
const local = [...html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/gi)].map(match=>match[1]);
for (const href of local) {
  const target = href === "/" ? "index.html" : href.endsWith("/") ? href.slice(1)+"index.html" : href.slice(1);
  try { readFileSync(new URL("../website/" + target, import.meta.url)); }
  catch { assert.fail("broken internal link: " + href); }
}
console.log("PEIA lesson 02 content, structure, links, quiz and script syntax checks passed.");
