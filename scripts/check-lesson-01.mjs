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

assert.match(html, /\.lesson \.small\{[^}]*color:var\(--muted\)/, "small text outside light panels must use the dark-theme muted color");
const lightPanelSmallRule = html.match(/\.lesson \.callout \.small\s*,\s*\.lesson \.exercise \.small\s*,\s*\.lesson \.quiz \.small(?:\s*,[^{}]+)?\s*\{([^}]*)\}/i);
assert.ok(lightPanelSmallRule, "small text inside light panels must have a dedicated rule");
assert.match(lightPanelSmallRule[1], /(?:^|;)\s*color\s*:\s*#526174\s*(?:;|$)/i, "small text inside light panels must use the readable light-panel color");

const exerciseResultRule = html.match(/#exerciseResult\s*\{([^}]*)\}/i);
assert.ok(exerciseResultRule, "exercise result must have a dedicated wrapping rule");
assert.match(exerciseResultRule[1], /(?:^|;)\s*white-space\s*:\s*pre-wrap\s*(?:;|$)/i, "exercise result must preserve line breaks");
assert.match(exerciseResultRule[1], /(?:^|;)\s*overflow-wrap\s*:\s*anywhere\s*(?:;|$)/i, "exercise result must wrap long lines");
assert.match(html, /result\.textContent\s*=\s*labels\.map/i, "exercise answers must be rendered as plain text");

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
assert.equal(ids.size, [...html.matchAll(/\bid="([^"]+)"/g)].length, "HTML IDs must be unique");

for (const id of ["problem", "evidence", "outcome", "scope", "risk", "showExercise", "exerciseResult", "quizForm", "quizResult"]) {
  assert.ok(ids.has(id), `missing interactive element #${id}`);
}

const quizForm = html.match(/<form\b[^>]*id="quizForm"[^>]*>([\s\S]*?)<\/form>/i);
assert.ok(quizForm, "lesson must contain the quiz form");
const quizMarkup = quizForm[1].replace(/<!--[\s\S]*?-->/g, "");
function readAttribute(tag, name) {
  const attributes = [...tag.matchAll(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)];
  const attribute = attributes.find((match) => match[1].toLowerCase() === name.toLowerCase());
  return attribute ? (attribute[2] ?? attribute[3] ?? attribute[4] ?? "") : null;
}

const fieldsetTokens = [...quizMarkup.matchAll(/<\/?fieldset\b[^>]*>/gi)];
let fieldsetDepth = 0;
let questionCount = 0;
let currentQuestion = null;
const questionNames = new Set();

for (const token of fieldsetTokens) {
  const tag = token[0];
  const isClosing = /^<\//.test(tag);
  if (!isClosing) {
    const isQuestion = /\bclass="question"/i.test(tag);
    if (isQuestion) {
      assert.equal(fieldsetDepth, 0, "quiz question fieldsets must be siblings, not nested");
      assert.equal(currentQuestion, null, "quiz question fieldsets must not overlap");
      questionCount++;
      currentQuestion = { start: token.index, openTagLength: tag.length, depth: fieldsetDepth + 1 };
    }
    fieldsetDepth++;
  } else {
    assert.ok(fieldsetDepth > 0, "quiz contains an unmatched fieldset closing tag");
    if (currentQuestion && fieldsetDepth === currentQuestion.depth) {
      const content = quizMarkup.slice(currentQuestion.start + currentQuestion.openTagLength, token.index);
      const legends = [...content.matchAll(/<legend\b[^>]*>/gi)];
      assert.equal(legends.length, 1, "quiz question " + questionCount + " must contain exactly one legend");
      const radioInputs = [...content.matchAll(/<input\b[^>]*>/gi)]
        .map((match) => match[0])
        .map((input) => ({
          type: (readAttribute(input, "type") ?? "").toLowerCase(),
          name: readAttribute(input, "name"),
          value: readAttribute(input, "value"),
        }))
        .filter((input) => input.type === "radio" && input.name === "q" + questionCount);
      assert.equal(radioInputs.length, 3, "quiz question " + questionCount + " must contain exactly three radio controls");
      assert.deepEqual(radioInputs.map((input) => input.value).sort(), ["a", "b", "c"], "quiz question " + questionCount + " must provide radio values a, b and c exactly once");
      const groupName = radioInputs[0]?.name;
      assert.ok(groupName, "quiz question " + questionCount + " must contain one radio group");
      assert.ok(!questionNames.has(groupName), "quiz radio group " + groupName + " must not be duplicated");
      questionNames.add(groupName);
      currentQuestion = null;
    }
    fieldsetDepth--;
  }
}
assert.equal(fieldsetDepth, 0, "quiz fieldsets must all be closed");
assert.equal(currentQuestion, null, "quiz question fieldsets must all be closed");
assert.equal(questionCount, 5, "quiz must contain five sibling question fieldsets");
assert.equal(questionNames.size, 5, "quiz must expose five separate radio groups");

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
  const target = href === "/" ? "index.html"
    : href.endsWith("/") ? `${href.slice(1)}index.html`
    : href.slice(1);
  const resolved = new URL(`../website/${target}`, import.meta.url);
  try {
    readFileSync(resolved);
  } catch {
    assert.fail(`broken internal lesson link: ${href}`);
  }
}

console.log("PEIA lesson 01 content, structure, links, quiz and script syntax checks passed.");
