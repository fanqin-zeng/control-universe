import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import ts from "typescript";
import { parseCatalog } from "./lib-catalog.mjs";

const require = createRequire(import.meta.url);
function load(file, mocks) {
  const js = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
  }).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", js)(name => mocks[name] ?? require(name), module, module.exports);
  return module.exports;
}

const catalog = parseCatalog(readFileSync("content/catalog.ts", "utf8"));
const reading = load("lib/reading.ts", { "@/content/catalog": { catalog } });

test("the reader directory follows catalog order and includes every lesson with text", () => {
  const links = catalog.flatMap(ch => ch.lessons.filter(l => l.status !== "empty").map(l => "/" + ch.slug + "/" + l.slug));
  assert.deepEqual(reading.readingOrder.map(l => l.href), links);
  assert.ok(reading.chapters.every(ch => ch.lessons.length && catalog[ch.number - 1].slug === ch.slug));
  for (const ch of reading.chapters) {
    for (const lesson of ch.lessons) {
      assert.equal(catalog[ch.number - 1].lessons[lesson.number - 1].slug, lesson.slug);
    }
  }
});

const sample = load("lib/reading.ts", { "@/content/catalog": { catalog: [
  { slug: "a", title: "第一章", lessons: [
    { slug: "p", title: "PID", status: "v1.3", subsections: [{ title: "积分饱和", slug: "积分饱和" }] },
    { slug: "q", title: "空课", status: "empty" },
  ] },
  { slug: "b", title: "空章", lessons: [{ slug: "r", title: "空课", status: "empty" }] },
  { slug: "c", title: "第三章", lessons: [{ slug: "s", title: "案例", status: "draft" }] },
] } });

test("search is case-insensitive, supports section fragments, and skips unavailable entries", () => {
  assert.equal(sample.searchLessons(" pid ")[0].href, "/a/p");
  assert.equal(sample.searchLessons("第一章 饱和")[0].href, "/a/p#积分饱和");
  assert.equal(sample.searchLessons("空").length, 0);
});

test("navigation skips unavailable lessons and chapters in both directions", () => {
  const { NextUpCard, PrereqCard } = load("components/wiki/lesson-nav.tsx", {
    "@/lib/reading": sample, "next/link": { default: "a" }
  });
  const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
  assert.match(render(NextUpCard, { href: "/a/p" }), /href="\/c\/s"/);
  assert.match(render(NextUpCard, { href: "/c/s" }), /href="\/a\/p"/);
  assert.equal(render(PrereqCard, { items: [{ status: { tone: "skeleton" } }, { missing: true }] }), "");
});

test("Markdown and JSX retain future lesson names without empty-page links", async () => {
  const { compileMDX } = await import("next-mdx-remote/rsc");
  const { rehypeBasePath } = await import("../lib/mdx-base-path.mjs");
  const options = { basePath: "/repo", unavailable: new Set(["/robot/future"]) };
  const { content } = await compileMDX({
    source: '[甲](/robot/future#part) <a href="/robot/future/">乙</a> [丙](/robot/ready)',
    options: { mdxOptions: { rehypePlugins: [[rehypeBasePath, options]] } },
  });
  const html = renderToStaticMarkup(content);
  assert.match(html, /<span>甲<\/span> <span>乙<\/span>/);
  assert.match(html, /href="\/repo\/robot\/ready"/);
  assert.doesNotMatch(html, /future/);
});
