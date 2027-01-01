"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, Maximize, Minimize, Search, X } from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import { lessonPath } from "@/lib/deployment";
import { readingOrder, searchLessons } from "@/lib/reading";
import { NavigationDrawer } from "./mobile-header";
import { Sidebar } from "./sidebar";

function CourseSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  const hits = query.trim() ? searchLessons(query) : [];

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen} onOpenChangeComplete={visible => { if (!visible) setQuery(""); }}>
      <Dialog.Trigger className="search-trigger tool" aria-label="搜索课程">
        <Search size={18} /><span>搜索课程</span><kbd>Ctrl K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="search-shade" />
        <Dialog.Popup className="course-search" initialFocus={field}>
          <Dialog.Title className="sr-only">搜索课程</Dialog.Title>
          <div className="search-field">
            <Search size={20} aria-hidden />
            <input ref={field} value={query} onKeyDown={event => {
              if (!event.nativeEvent.isComposing && event.key === "Enter") {
                first.current?.click();
              }
            }} onChange={e => setQuery(e.target.value)}
              aria-label="搜索章节、课程或小节" placeholder="搜索章节、课程或小节" />
            <Dialog.Close className="tool" aria-label="关闭搜索"><X size={19} /></Dialog.Close>
          </div>
          {query.trim() && (hits.length ?
            <ul key={query}>
              {hits.map((hit, i) => <li key={hit.href}>
                <Link ref={i === 0 ? first : undefined} href={hit.href} prefetch={false} onClick={() => setOpen(false)}>
                  <small>{hit.chapter}{hit.section && " / " + hit.title}</small>
                  {hit.section || hit.title}
                </Link>
              </li>)}
            </ul> : <p role="status">没有找到相关课程，试试更短的关键词。</p>)}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Both raw JSX and Markdown images occur in the lessons. Leave linked figures
// and custom interactive widgets in charge of their own keyboard handling.
function FigureViewer() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const figures = Array.from(document.querySelectorAll<HTMLImageElement>(
      "article img[alt]:not(a *,button *,.not-prose *,[role=button] *,[tabindex],[alt=''])"
    ));
    function show(event: Event) {
      if (event instanceof KeyboardEvent) {
        if (!["Enter", " "].includes(event.key)) return;
        event.preventDefault();
      }
      setImage(event.currentTarget as HTMLImageElement);
    }
    for (const img of figures) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", "放大图片，" + img.alt);
      img.addEventListener("click", show);
      img.addEventListener("keydown", show);
    }
    return () => {
      for (const img of figures) {
        img.removeEventListener("click", show);
        img.removeEventListener("keydown", show);
        img.removeAttribute("role");
        img.removeAttribute("aria-label");
        img.removeAttribute("tabindex");
      }
    };
  }, []);
  return (
    <Dialog.Root open={!!image} onOpenChange={open => { if (!open) setImage(null); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="search-shade" />
        <Dialog.Popup className="large-figure">
          <Dialog.Title className="sr-only">查看大图</Dialog.Title>
          <Dialog.Close className="tool" aria-label="关闭大图"><X size={21} /></Dialog.Close>
          {image && <div tabIndex={0}>
            {/* Same verified lesson asset, including its deployment prefix. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.currentSrc || image.src} alt={image.alt} />
          </div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Progress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function update() {
      const length = document.documentElement.scrollHeight - window.innerHeight;
      const progress = length > 0 ? Math.min(Math.max(0, window.scrollY / length), 1) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
    }
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return <div className="reading-progress" ref={bar} aria-hidden />;
}

export function ReadingLayout({ children }: { children: ReactNode }) {
  const pathname = lessonPath(usePathname());
  const current = readingOrder.find(lesson => lesson.href === pathname);
  const [focus, setFocus] = useState(false);
  const [size, setSize] = useState("标准");
  const sizes = ["标准", "大", "特大"];
  useEffect(() => {
    try {
      const saved = localStorage.getItem("wiki-font");
      if (saved && ["大", "特大"].includes(saved)) setSize(saved);
    } catch { /* Reading also works with storage disabled. */ }
  }, []);

  function cycleSize() {
    const next = sizes[(sizes.indexOf(size) + 1) % sizes.length];
    setSize(next);
    try { localStorage.setItem("wiki-font", next); } catch { /* session only */ }
  }
  const mode = focus ? "退出专注阅读" : "专注阅读";
  return (
    <div id="reading-start" className="reading" data-size={size} data-focus={!!current && focus}>
      <a className="skip" href="#reading-main">跳到正文</a>
      <header className="reading-header">
        <div className="reading-bar">
          {pathname !== "/" && <NavigationDrawer pathname={pathname} />}
          <Link href="/" className="brand">
            <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden fill="none">
              <circle cx="20" cy="20" r="14" stroke="currentColor" strokeWidth="2.6" />
              <ellipse cx="20" cy="20" rx="21" ry="7" transform="rotate(-34 20 20)" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="20" cy="20" r="4" fill="currentColor" />
              <circle cx="32" cy="11" r="3.8" fill="#eb8739" stroke="white" strokeWidth="1.6" />
            </svg>控制宇宙
          </Link>
          {pathname !== "/" && <Link href="/" className="all-courses"><BookOpen size={16} />课程目录</Link>}
          {current && <span className="chapter-label"><ChevronRight size={14} />{current.chapter}</span>}
          <div className="tools">
            <CourseSearch />
            {current && <>
              <button className="tool font-tool" title="切换正文字号" aria-label={`切换字号，当前${size}`} onClick={cycleSize}>
                <span aria-hidden>A<small>A</small></span>
              </button>
              <button className="tool focus-tool" title={mode} aria-label={mode} aria-pressed={focus}
                onClick={() => setFocus(!focus)}>
                {focus ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
              <NavigationDrawer pathname={pathname} sections />
            </>}
          </div>
        </div>
        {current && <Progress key={pathname} />}
      </header>
      <div className={pathname === "/" ? "home-frame" : "reading-frame"}>
        {pathname !== "/" && <aside className="chapter-rail">
          <div className="rail-title"><BookOpen size={17} aria-hidden />课程目录</div>
          <Sidebar pathname={pathname} />
        </aside>}
        <main id="reading-main">{children}</main>
        {current && <FigureViewer key={pathname} />}
      </div>
    </div>
  );
}
