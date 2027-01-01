"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { chapters } from "@/lib/reading";

export function Sidebar({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const chapter = pathname.split("/")[1];
  const [open, setOpen] = useState(chapter);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(chapter);
    const frame = requestAnimationFrame(() => {
      const el = nav.current;
      const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
      if (el && active) {
        const top = active.getBoundingClientRect().top - el.getBoundingClientRect().top;
        if (top < 0 || top > el.clientHeight - 60) el.scrollTop += top - el.clientHeight / 3;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [chapter, pathname]);

  return (
    <nav ref={nav} aria-label="课程列表" className="chapter-nav" data-slot="mobile-navigation-scroll">
      {chapters.map(ch => (
        <div key={ch.slug}>
          <button aria-expanded={open === ch.slug} data-current={chapter === ch.slug}
            onClick={() => setOpen(open === ch.slug ? "" : ch.slug)}>
            <span className="num">{String(ch.number).padStart(2, "0")}</span>
            {ch.title}
            <ChevronDown size={15} aria-hidden />
          </button>
          {open === ch.slug && (
            <ul>
              {ch.lessons.map(lesson => (
                <li key={lesson.href}>
                  <Link href={lesson.href} prefetch={false} onClick={onNavigate}
                    aria-current={lesson.href === pathname ? "page" : undefined}>
                    {lesson.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );
}
