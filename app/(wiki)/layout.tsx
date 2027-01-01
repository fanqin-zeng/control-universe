import { ReadingLayout } from "@/components/wiki/reading-layout";
import { AnnotationProvider } from "@/components/wiki/text-annotator";
import "./reading.css";

export default function WikiLayout({ children }: { children: React.ReactNode }) {
  return (
    <AnnotationProvider>
      <ReadingLayout>{children}</ReadingLayout>
    </AnnotationProvider>
  );
}
