# UI05 · 阅读体验与课程导航验收

本次按用户要求更新公共界面，交付基线为 master 的 ec4822a。共享目录存在其他会话的暂存内容、端口调整和未提交的课程进度差异，改动与测试均隔离在独立工作树。未改课程 MDX、catalog、Python 代码或实验默认值。未合并中文润色分支，未发布 Pages。

## 范围

- 首页按有正文的章节编排。课文左侧选课，右侧按实际 H2/H3 跳转，窄屏独立抽屉。保留原章号和课号，故当前从第 2 章开始。目录与搜索包括有正文的 draft，排除 empty。翻页以可读的 catalog 顺序为准。
- 正文内指向未开放课的站内引用保留原文字，渲染时去掉链接。原 URL 保留标题、简短提示、可用先修和返回目录入口。旧路由、历史锚点保留。
- 调整中文行宽、字号、表格、代码、公式、先修链接、浏览器实验与插图预览。切换专注阅读时图表根据容器宽度重排。字号偏好只保存在当前浏览器。
- [中文风格抽样与改稿建议](reading-notes.md)列出原句、问题、试写和边界，不代表已执行正文润色。

## 检查

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| npm run check | 0 | PASS 21 · WARN 2 · FAIL 0，既有登记项 |
| node scripts/check-semester03.mjs | 0 | PASS semester-03 plan/checklist |
| node --test scripts/reading.test.mjs scripts/pages.test.mjs scripts/lesson-route.test.mjs scripts/browser-python.test.mjs scripts/python-release-decision.test.mjs | 0 | 18 passed，0 failed |
| node --check scripts/verify-reproducibility.mjs | 0 | 更新占位页探针选择与提示。仅检查语法，未运行该历史双内核流程 |
| npm run build | 0 | 210/210，使用 CIRCLE_NODE_TOTAL=4 控制本地并发 |
| npm run build:pages | 0 | 210/210，205 lessons，9 legacyRoutes，308107854 bytes，策略核对 541 notebooks、840 cells |
| npm run verify -- nonlinear/nonlinear-characteristics | 0 | HTTP 200，H2 11/11，katex-error=0，PASS 9 |
| npm run verify -- robust/robust-case-study | 0 | HTTP 200，H2 11/11，katex-error=0，PASS 9 |
| npm run verify:all -- --quiet | 0 | 134 门，PASS 1202 · WARN 4 · FAIL 0 · SKIPPED 0 |

页面验收使用独立 Next 生产服务，WIKI_VERIFY_PORT=25405。四处既有警告分别是现代稳定性指向 LQR 的锚点、分布式预测控制缺日志、自适应控制习题编号识别、机器人系统引用三门待写课。最后一项为源文件检查，新的渲染层已把三处课名呈现为普通文字。构建有原有 img 和 Hooks 提示，未放宽检查。

## 浏览器检查

本机 Pages 静态预览通过 25415 端口提供。核对 134 门可读课、71 个空课直达页与首页，未发现目录错误或指向空课的阅读链接，保留 295 处旧锚点别名。

- 在 375 × 812 视口逐页打开首页目录的全部 134 门课。检查文档宽度、单一正文 H1 和 KaTeX 报错节点，异常为 0。另复查 320px 的《相平面》，长行内公式在自身区域滚动。桌面检查普通与专注模式、移动端检查左右目录和搜索、字号及图片放大。
- 《非线性系统》输入幅值 1.50 → 1.55 → 恢复默认 1.50，专注模式切换前后两张图的画布宽度均匹配容器。实跑“三次项的频谱”浏览器实验，状态为“运行完成”。未重跑全站计算或实体手机测试。
