# 第四学期 D01 · 非线性系统

起点 master 41223e4。只交一节理论课，复用原 slug 和组件注册。技术样稿供用户审读，D02 待定。未发布。完整[课堂记录](../../../docs/discuss-log/semester-04/05-nonlinear/01-nonlinear-characteristics.md)为虚拟角色讨论，实际测试单列。

## 复查入口

查看第一节的两个回中按钮。把手位置都为 0.0 mm，抽屉中心分别为 −0.3 和 0.3 mm。按方向键移动一格，换向后抽屉先停在原地。再看第六节的绝对误差列，0.0062 满足 0.01 的要求，超出 0.006 的要求。第八节区分指令 4.23 与实际速度 0.3。五个实验可以按需展开。

## 验收命令

在独立工作目录执行，内核端口 25445、Next 25425、静态版 25435、单课浏览器复算 25455。下表中的 ID 为 nonlinear/nonlinear-characteristics，目录为 .agent/semester-04/nonlinear-01。数值脚本从仓库根目录启动，复用学期三的 reference.py，仅读取上期存档。

| 命令 | 退出 | 结果及文件 |
|---|---:|---|
| npm run check | 0 | check.log，PASS 21 / WARN 2 / FAIL 0。原有 motion-planning 跨章重名、分布式预测控制缺日志 |
| node scripts/check-semester03.mjs | 0 | semester03.log，132 课，W15 结案后任务 59/70 |
| node scripts/check-fix-logs.mjs | 0 | fixes.log，90 条，另有两个历史预留号 |
| node .agent/semester-04/nonlinear-01/verify.mjs 25445 | 0 | audit.log、results.json，30 组真实曲线、315 组投影、五份原始 cell 和 52 个旧 ID 全过 |
| node scripts/nb-cells.mjs verify nonlinear/nonlinear-characteristics --require-kernel --port 25445 --out .agent/semester-04/nonlinear-01/notebooks.json | 0 | kernel.log、notebooks.json，5/5 实跑、无错 |
| npm run math:check | 0 | math.log，无需修复的展示公式 |
| npm run glossary:check | 0 | glossary.log，4 PASS，2 WARN 为既有 C1b 和 C2b 未命中项 |
| node scripts/prepare-python-expansion.mjs | 0 | 134 课、541 实验、840 cell。仅用浏览器的 lesson 参数重跑当前 5 个实验，原始下载为 pyodide.json |
| node scripts/finalize-python-support.mjs .agent/semester-04/nonlinear-01/pyodide.json --merge | 0 | 本课更新后恢复原有其他课程键序，深比较 JSON 内容相同 |
| node scripts/check-python-support.mjs | 0 | policy.log，enabled 541、codeOnly 0，全站清单检查不等于重跑全站 |
| npm run build | 0 | Generating static pages (210/210)，无 MDX 编译错误。保留其他组件已存在的 ESLint 提醒 |
| npm run verify -- nonlinear/nonlinear-characteristics | 0 | verify.log，9 PASS、0 WARN、0 FAIL，HTTP 200、H2 11/11、公式错误 0、7 题与答案配对 |
| node --test scripts/lesson-route.test.mjs scripts/pages.test.mjs | 0 | tests.log，12/12 |
| npm run build:pages | 0 | pass true，lessons 205，legacyRoutes 9，basePath /control-universe。仅本地静态导出 |

## 浏览器实测

在 Chromium 的响应式视口检查。先用原生页试读，再对最终静态导出复验。宽度均为 CSS 像素，留出的 15 像素是浏览器滚动条。

| 视口宽度 | 网页可见宽度 / 内容宽度 | 四张表各自宽度 / 容器宽度 | 需横滚的行内 / 独立公式 |
|---:|---:|---:|---:|
| 320 | 305 / 305 | 271 / 271 | 0 / 0 |
| 375 | 360 / 360 | 320 / 320 | 0 / 0 |
| 430 | 415 / 415 | 369 / 369 | 0 / 0 |
| 1280 | 1265 / 1265 | 696 / 696 | 0 / 0 |

320px 初稿有 3 个展示公式溢出，误差表 440px 宽。最终版按推导换行并仅为本课数值表缩减列距。抽屉两按钮、移动一步的空程、六类切换、死区 A=0.2、恢复默认及手机目录跳转可用。静态版 11 个小节均有目录链接、47 个兼容别名、重复 ID 0。旧开头书签已试跳。窄屏从课程页面逐个展开五份 Python 并点“全部运行”，均显示“运行完成”，一张 SVG 和三张绘图已加载，控制台未见 warn/error。未用物理手机测试。
