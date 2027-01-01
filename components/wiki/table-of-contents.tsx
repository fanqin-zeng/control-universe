"use client";

import { ArrowUp, List } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Heading {
  id: string;
  text: string;
  level: number;
}

export function TableOfContents({ onNavigate }: { onNavigate?: () => void }) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState("");
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("article :is(h2,h3)[id]"));
    setHeadings(elements.map(el => ({
      id: el.id,
      text: el.innerText,
      level: Number(el.tagName[1]),
    })));
    let frame = 0;
    function update() {
      frame = 0;
      const threshold = Math.max(105, window.innerHeight * 0.18);
      let active = elements[0];
      for (const el of elements) {
        if (el.getBoundingClientRect().top > threshold) break;
        active = el;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        active = elements[elements.length - 1];
      }
      if (active) setActiveId(active.id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  useEffect(() => {
    const ul = list.current;
    const item = ul?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!ul || !item) return;
    const top = item.offsetTop - ul.scrollTop;
    if (top < 0 || top + item.offsetHeight > ul.clientHeight) {
      ul.scrollTop = item.offsetTop - ul.clientHeight / 3;
    }
  }, [activeId]);

  return (
    <nav aria-label="本课目录" className="lesson-toc">
      <div className="rail-title"><List size={17} aria-hidden />本课目录</div>
      <ul ref={list}>
        {headings.map(h => (
          <li key={h.id} data-level={h.level}>
            <a href={`#${h.id}`} onClick={onNavigate}
              aria-current={activeId === h.id ? "location" : undefined}>{h.text}</a>
          </li>
        ))}
      </ul>
      <a className="to-top" href="#reading-start" onClick={onNavigate}><ArrowUp size={15} aria-hidden />回到顶部</a>
    </nav>
  );
}
