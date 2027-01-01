import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { chapters, readingOrder } from "@/lib/reading";

// Unit step responses of a second-order system with different damping ratios.
function ResponsePlot() {
  const curves = [0.13, 0.22, 0.34, 0.48, 0.65, 0.92];
  return (
    <svg className="response-plot" viewBox="0 0 570 270" fill="none" aria-hidden>
      <defs>
        <pattern id="graph-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" stroke="#8ccfc4" strokeOpacity=".21" />
        </pattern>
      </defs>
      <rect width="570" height="270" fill="url(#graph-grid)" />
      <path d="M0 216H570M48 0V270" stroke="#8ccfc4" opacity=".55" />
      <path d="M48 216V120H570" stroke="#f7c684" strokeDasharray="5 6" />
      {curves.map((z, i) => {
        const w = Math.sqrt(1 - z * z);
        const points = Array.from({ length: 262 }, (_, j) => {
          const t = j / 13;
          const y = 120 + 96 * Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
          return `${48 + j * 2},${y.toFixed(2)}`;
        });
        return <polyline key={z} points={points.join(" ")} stroke={i === 1 ? "#ffd298" : "#71e1cf"}
          strokeWidth={i === 1 ? 2.8 : 1.5} opacity={i === 1 ? 1 : 0.78 - i * 0.08} />;
      })}
      <circle cx="131.7" cy="72.7" r="4.5" fill="#ffd298" />
      <path d="M132 73V216" stroke="#ffd298" strokeDasharray="2 5" opacity=".6" />
      <g fill="#cadfda" fontFamily="Georgia, serif" fontStyle="italic" fontSize="16">
        <text x="12" y="31">y(t)</text><text x="23" y="125">1</text><text x="23" y="221">0</text><text x="534" y="239">t</text>
      </g>
    </svg>
  );
}

export default function WikiHome() {
  const first = readingOrder[0];
  return (
    <>
      <section className="cover">
        <div>
          <p>{chapters.length} 章　/　{readingOrder.length} 课</p>
          <h1>控制理论</h1>
          {first && <Link href={first.href}>从《{first.title}》开始<ArrowRight size={17} /></Link>}
        </div>
        <ResponsePlot />
      </section>
      <div className="shelf">
        <nav aria-label="章节索引" className="shelf-index">
          {chapters.map(ch => <a key={ch.slug} href={`#chapter-${ch.slug}`}>
            <span className="num">{String(ch.number).padStart(2, "0")}</span>{ch.title}
          </a>)}
        </nav>
        <div>
          <div className="shelf-title">
            <h2>课程目录</h2>
            <details>
              <summary>跳到章节</summary>
              <nav aria-label="章节索引">
                {chapters.map(ch => <a key={ch.slug} href={`#chapter-${ch.slug}`}>{ch.title}</a>)}
              </nav>
            </details>
          </div>
          {chapters.map(ch => (
            <section key={ch.slug} id={`chapter-${ch.slug}`} className="shelf-chapter">
              <h3><span className="num">{String(ch.number).padStart(2, "0")}</span>{ch.title}</h3>
              <ul>
                {ch.lessons.map(lesson => (
                  <li key={lesson.href}>
                    <Link href={lesson.href} prefetch={false}>
                      <span className="num">{String(lesson.number).padStart(2, "0")}</span>{lesson.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
