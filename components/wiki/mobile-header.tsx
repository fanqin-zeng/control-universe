"use client";

import { useState } from "react";
import { List, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";
import { TableOfContents } from "./table-of-contents";

export function NavigationDrawer({ pathname, sections = false }: { pathname: string; sections?: boolean }) {
  const [open, setOpen] = useState(false);
  const title = sections ? "本课目录" : "课程目录";
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger aria-label={`打开${title}`} className={sections ? "open-sections tool" : "open-course-list tool"}>
        {sections ? <List size={21} /> : <Menu size={21} />}
      </SheetTrigger>
      <SheetContent side={sections ? "right" : "left"} className="reading-drawer">
        <SheetTitle className={sections ? "sr-only" : "rail-title"}>{title}</SheetTitle>
        {sections ? <TableOfContents onNavigate={close} /> : <Sidebar pathname={pathname} onNavigate={close} />}
      </SheetContent>
    </Sheet>
  );
}
