import { notFound } from "next/navigation";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { getLesson } from "@/lib/content";
import { TableOfContents } from "@/components/wiki/table-of-contents";
import { NextUpCard, PrereqCard } from "@/components/wiki/lesson-nav";
import { findLesson, prereqItems } from "@/lib/lesson-graph";
import type { LessonNode } from "@/lib/lesson-graph";
import { catalog } from "@/content/catalog";
import type { Metadata } from "next";

export const dynamicParams = false;

export async function generateStaticParams() {
  return catalog.flatMap((ch) =>
    ch.lessons.map((l) => ({ chapter: ch.slug, lesson: l.slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: { chapter: string; lesson: string };
}): Promise<Metadata> {
  const node = findLesson(params.chapter, params.lesson);
  if (node && !node.skeleton) {
    const { meta } = await getLesson(params.chapter, params.lesson);
    return { title: `${meta.title} | 控制宇宙` };
  }
  return { title: node ? `${node.title} | 控制宇宙` : "未找到 | 控制宇宙" };
}

type H1Props = { children?: ReactNode; id?: string; className?: string };

// 保留 MDX 生成的标题文本和锚点，只在首个标题后插入先修链接。
function h1WithCard(card: ReactNode) {
  let injected = false;
  return function H1({ children, id, className }: H1Props) {
    if (injected) {
      return (
        <h1 id={id} className={className}>
          {children}
        </h1>
      );
    }
    injected = true;
    return (
      <>
        <h1 id={id} className={className}>
          {children}
        </h1>
        {card}
      </>
    );
  };
}

function LessonPlaceholder({ node }: { node: LessonNode }) {
  return (
    <div className="unavailable">
      <p className="lesson-index">{node.chapterTitle}</p>
      <h1>{node.title}</h1>
      <p>本课暂未开放。</p>
      <PrereqCard items={prereqItems(node)} />
      <Link href="/">返回课程目录 →</Link>
    </div>
  );
}

function LessonTable(props: ComponentProps<"table">) {
  return (
    <div className="reading-table" tabIndex={0} role="region" aria-label="表格">
      <table {...props} />
    </div>
  );
}

export default async function LessonPage({
  params,
}: {
  params: { chapter: string; lesson: string };
}) {
  const node = findLesson(params.chapter, params.lesson);
  // 只有目录外地址是404；已登记课程的读取/编译故障必须上抛，让预渲染构建失败。
  if (!node) notFound();
  // 目录明确标记 status="empty" 的课程正常显示占位页，不尝试读取MDX。
  if (node.skeleton) {
    return <LessonPlaceholder node={node} />;
  }

  const card = <PrereqCard items={prereqItems(node)} />;
  const data = await getLesson(params.chapter, params.lesson, {
    h1: h1WithCard(card),
    table: LessonTable,
  });

  return (
    <div className="lesson-layout">
      <div className="lesson-sheet">
        <div className="lesson-index">
          <Link href={`/#chapter-${node.chapter}`}>第 {node.chapterIndex + 1} 章　{node.chapterTitle}</Link>
          <span>/</span> 第 {node.position} 课
        </div>
        <article className="prose textbook">{data.content}</article>
        <NextUpCard href={node.href} />
      </div>
      <aside className="section-rail">
        <TableOfContents key={node.key} />
      </aside>
    </div>
  );
}
