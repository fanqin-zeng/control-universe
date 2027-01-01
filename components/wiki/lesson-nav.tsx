import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Library } from "lucide-react";
import type { PrereqItem } from "@/lib/lesson-graph";
import { readingOrder } from "@/lib/reading";

export function PrereqCard({ items }: { items: PrereqItem[] }) {
  const readable = items.filter(item => !item.missing && item.status.tone !== "skeleton");
  if (!readable.length) return null;
  return (
    <div className="prereq not-prose" data-lesson-nav="prereq">
      <span><BookOpen size={15} aria-hidden />先修课程</span>
      <div data-prereq="list">
        {readable.map(item => <Link key={item.key} href={item.href}>{item.title}</Link>)}
      </div>
    </div>
  );
}

export function NextUpCard({ href }: { href: string }) {
  const index = readingOrder.findIndex(item => item.href === href);
  if (index < 0) return null;
  const current = readingOrder[index];
  const prev = readingOrder[index - 1];
  const next = readingOrder[index + 1];
  return (
    <nav aria-label="课程翻页" className="page-turn" data-lesson-nav="next">
      {prev && <Link href={prev.href}>
        <span><ArrowLeft size={16} aria-hidden />上一课{prev.chapter !== current.chapter && " · " + prev.chapter}</span>
        {prev.title}
      </Link>}
      {next ? <Link href={next.href}>
        <span>下一课{next.chapter !== current.chapter && " · " + next.chapter}<ArrowRight size={16} aria-hidden /></span>
        {next.title}
      </Link> : <Link href="/"><span><Library size={16} aria-hidden />全部课程</span>返回课程目录</Link>}
    </nav>
  );
}
