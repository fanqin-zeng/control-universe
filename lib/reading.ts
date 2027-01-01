import { catalog } from "@/content/catalog";

// Preserve the published chapter and lesson numbers even when empty lessons are hidden.
export const chapters = catalog.map((chapter, i) => ({
  slug: chapter.slug,
  number: i + 1,
  title: chapter.title,
  lessons: chapter.lessons.map((lesson, j) => ({
    ...lesson,
    number: j + 1,
    href: `/${chapter.slug}/${lesson.slug}`,
  })).filter(lesson => lesson.status !== "empty"),
})).filter(chapter => chapter.lessons.length > 0);

export const readingOrder = chapters.flatMap(chapter =>
  chapter.lessons.map(lesson => ({ ...lesson, chapter: chapter.title }))
);

export function searchLessons(query: string) {
  const keywords = query.toLowerCase().trim().split(/\s+/);
  return readingOrder.flatMap(lesson => {
    const title = lesson.chapter + " " + lesson.title;
    const matches = (text: string) => keywords.every(word => text.toLowerCase().includes(word));
    if (matches(title)) return [{ ...lesson, section: "" }];
    const section = lesson.subsections?.find(sub => matches(title + " " + sub.title));
    return section ? [{ ...lesson, href: lesson.href + "#" + section.slug, section: section.title }] : [];
  });
}
