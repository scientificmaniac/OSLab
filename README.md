# OSLab · 操作系统学习站

OSLab 是一个面向操作系统课程和期末复习的中文交互学习平台。通过动画预测下一步，用同一组数据比较不同算法，再跟着推演练习手算。课程覆盖进程、同步与通信、调度与死锁、存储、设备和文件管理。

**[在线体验 OSLab](https://scientificmaniac.github.io/OSLab/)** · 打开网页即可使用，无需安装。

![OSLab 首页](docs/screenshots/home.png)

## 快速开始

需要 Node.js 22.13+ 和 npm。

```sh
git clone https://github.com/scientificmaniac/OSLab.git
cd OSLab
npm ci
npm run dev
```

打开终端显示的本地地址。第一次使用可以进入「算法实验室 → 页面置换」，用两个页框、访问序列 `1 2 1 3 1`，对比 FIFO 和 LRU 在第 4 次访问时淘汰哪一页。

## 功能

- **学知识**。55 个知识点配有例子、易错提醒和 110 道原创随堂题。「考前速查」可遮住答案自测或打印。
- **期末复习**。填写考试日期和每日题量，一键开始当天任务。优先安排到期错题和薄弱项，随答题进度更新未来一周安排。也可按八组专题加练。
- **练大题**。8 道分步计算、6 道主观题可独立作答。A、B 两套原创模拟卷各 60 分钟、100 分，支持自动收卷、逐项自评和失分重练。
- **做实验**。10 个实验提供动画入门和自定义参数。处理机调度、页面置换、磁盘调度、动态分区、文件分配和有界信箱支持用同一组数据同步对照。
- **练手算**。当前实验步骤可展开计算过程，也可用当前参数出题，答完跳回原步骤核对。
- **教材练习**。在「题库管理」导入有权使用的 `.extended.json` 完整包，按教材章节、模拟卷和题型选练，支持多空判分、限时考试和错题重练。公开站不附带私有教材。
- **换设备**。在「学习设置」导出明文 JSON 备份。在另一浏览器预览、确认后整体恢复，包括每日计划、未完成的作答和计时。可读取 v1 和 v2 备份。

![自由实验中的双算法对照](docs/screenshots/live-compare.png)

## 离线使用与静态部署

运行 `npm run build` 后，可用桌面 Chrome 直接打开 `dist/OSLab.html`。这是内嵌脚本、样式、图像和题库模板的单文件，可单独复制使用。

有权本地使用的教材包可通过 `npm run build:private -- private/book.extended.json` 打包。将文件名换成实际路径，打开生成的 `private/OSLab.html`。详见[教材导入与离线题图](docs/bank.md)。该文件包含全部题目和答案，请勿上传。

GitHub Pages 通过 GitHub Actions 构建 `main` 分支并发布 `dist/`。自行部署时，发布整个 `dist/` 目录，入口为 `index.html`。应用使用相对资源路径和 hash 路由，支持部署到站点子目录。可先用 `npm run preview` 本地预览。学习、推演和判分均在浏览器内完成，无需账号、后端或 API 密钥。

## 文档

| 文档 | 内容 |
| --- | --- |
| [学习指南](docs/usage.md) | 入门动画、30 分钟复习流程、各章实验和本地数据 |
| [算法实验室](docs/labs.md) | 自定义参数、十类实验和双屏同步规则 |
| [题库格式](docs/bank.md) | 导入流程、字段约束和示例 |
| [教材映射与设计调研](docs/research.md) | 第 0～10 章的范围及教学设计来源 |
| [验证记录](docs/verification.md) | 算法算例、浏览器回归与测试范围 |

课程范围参考郁红英等编著的《计算机操作系统（第4版·微课视频版）》。内置讲解、题目、模拟参数和图形均为自编。 [出版社课程目录](https://www.tup.tsinghua.edu.cn/bookscenter/bookcatalog?id=08804101)

## 开发与验证

每次新建、更新或重新打开 PR，以及进入合并队列时，[OSLab CI](.github/workflows/ci.yml) 都会执行单元测试、类型检查、生产构建和 Chromium 浏览器测试。主分支发布复用这些检查，全部通过才向 Pages 部署同一份构建产物。

技术栈为 React、TypeScript、Vite、Zod、Lucide、Vitest 和 Playwright。应用逻辑不读真实进程、物理磁盘或系统资源。图示、实验和评分都在浏览器内计算。

| 目录 | 责任 |
|---|---|
| `src/engine/` | 输入约束、各类纯函数模拟器、逐帧状态与指标 |
| `src/live/` | 参数编辑、动态场景、同步时间轴、差异定位和原始步骤映射 |
| `src/guide/` | 原创分镜、SVG 动画、点图预测、并排对照与手算提示 |
| `src/course/` | 讲解与题目、组卷和复习策略、手算挑战、导入校验 |
| `src/ui/`、`src/styles/` | 章节、速查、图表播放器、练习、错题和本地题库 |
| `scripts/` | 生成原创像素画、Schema、离线文件和实机截图 |
| `tests/` | 独立算例与不变量验证、浏览器端到端回归 |

```sh
npm test
npm run build
npm run test:e2e
```

`npm run check` 顺序执行以上三项。浏览器测试默认使用本机安装的 Google Chrome，并在 127.0.0.1 的 4173 端口启动临时预览。若用 Playwright 自带的 Chromium，先运行 `npx playwright install chromium` 并设置环境变量 `OSLAB_BROWSER=chromium`。测试前关闭占用同端口的手动预览。也可用环境变量 `OSLAB_EXECUTABLE_PATH` 指定现有 Chromium 的绝对路径。完整验证范围和限制见[测试记录](docs/verification.md)。

`npm run art` 重绘项目内像素素材，`npm run schema` 更新机器可读规范，`npm run screenshots` 从生产构建生成截图。构建时将运行依赖的许可文本写入 `dist/third-party-notices.txt` 并嵌入单文件。源码中的依赖版本由锁文件固定。
