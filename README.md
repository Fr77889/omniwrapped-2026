# 音轨合一 · OmniWrapped 2026

> 合并 **网易云音乐 · QQ音乐 · Spotify · Apple Music** 年度听歌报告，一键生成跨平台年度歌曲 & 歌手 TOP 10 分享海报。

**在线体验（Live Demo）**：[https://omniwrapped-2026.vercel.app](https://omniwrapped-2026.vercel.app)

![音轨合一 · OmniWrapped 2026](./public/og-cover.jpg)

---

## 五款实体风海报预览

支持 **声波海报 / 合账小票 / 黑胶封底 / 复古磁带 / 登机牌** 5 套实体版式，均提供多套配色、`3:4` 与 `9:16` 比例、自定义署名及「仅展示排名」隐私模式：

![五款实体风海报展示](./docs/poster-styles-showcase.jpg)

---

## 功能特性

- **双榜并行**：同时支持制作 **年度歌曲总榜（TOP 10）** 与 **年度歌手总榜（TOP 10）**，数据自动保存在浏览器本地，防止手机切后台刷新丢失。
- **截图批量导入 + 文本录入**：
  - 支持一次多选最多 8 张年度报告截图，前端本地压缩后并发识别；
  - 内置两级曲库纠错（本地高频繁体/生僻字规则 + 文本模型校对），识别后仍可随时修改所属平台、歌名、歌手、次数、时长与原榜名次。
- **跨平台去重合并与无时长顺位校准**：
  - 基于 `opencc-js` 繁简转换、异体字归一化、括号版本标签清洗（可开关合并 Live / Remix）与中英日韩歌手别名映射；
  - 支持 AI 跨语种查重与勾选手动合并；
  - 针对 Spotify 等「只展示名次、不含具体时长/次数」的截图，内置四级自适应顺位校准与同平台重叠去重，并支持在明细页微调「无时长顺位权重」。
- **五款实体质感海报模板**：
  - **声波海报**（酸橙漩涡 / 紫电声波 / 赤热余晖 / 冰川声纹 / 冬日落雪）
  - **合账小票**（暖白热敏 / 便利店白 / 暗黑票根）
  - **黑胶封底**（牛皮纸套 / 雾面黑胶 / 奶白初版）
  - **复古磁带**（TDK 暖白 / Sony 银灰 / 暗黑铬带）
  - **登机牌**（航司白红 / 国际蓝白 / 头等舱黑）
  - 均支持 `3:4` 与 `9:16` 比例、自定义 ID 署名、**仅展示排名（隐藏时长与次数）**隐私模式与站点直达二维码。
- **编辑榜单自由微调**：支持手机触摸与鼠标**按住 `↑↓` 实时拖动调序**（整列平滑让位，可将候补项直接拖进榜单）、隐藏/恢复任意条目、修改数值与手动新增自定义曲目/歌手。
- **移动端分享适配**：导出采用 `<canvas>` 分层合成（兼容 iOS Safari 导出），优先检测系统原生分享（`navigator.share`）并兜底长按图片保存，同时配置完整 Open Graph 转发卡片。
- **双视觉主题**：全局同步切换「声波暗黑」与「冬日落雪（含 Canvas 飘雪）」。

---

## 技术栈

- **框架**：Next.js 15 (App Router) + React 19 + TypeScript
- **样式与图标**：Tailwind CSS 3.4 + `lucide-react`
- **合并与导出**：`opencc-js` + `html-to-image` + `qrcode`
- **识图与纠错**：任意 OpenAI 兼容多模态/文本接口（默认服务端代理，前端不暴露 API 配置）

---

## 本地运行

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env.local` 并填入你的 API Key：

```bash
cp .env.example .env.local
```

| 变量名 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `AI_API_KEY` | 是（识图/AI查重） | — | OpenAI 或兼容平台（如智谱开放平台）的 API Key |
| `AI_BASE_URL` | 否 | `https://open.bigmodel.cn/api/paas/v4` | OpenAI 兼容接口地址（使用 OpenAI 填 `https://api.openai.com/v1`） |
| `AI_MODEL` | 否 | `glm-4v-flash` | 截图识别使用的视觉模型（如 `gpt-4.1-mini` / `glm-4v-flash`） |
| `AI_TEXT_MODEL` | 否 | 复用 `AI_MODEL` | 曲库纠错与跨语种查重使用的文本模型 |
| `FREE_DAILY_OCR_LIMIT` | 否 | `15` | 单 IP 每日最大免费识图张数 |
| `FREE_DAILY_DEDUPE_LIMIT` | 否 | `20` | 单 IP 每日最大跨语种 AI 查重次数 |
| `NEXT_PUBLIC_SITE_URL` | 否 | 自动读取 Vercel 域名 | 站点正式域名，用于海报二维码与 Open Graph 分享卡片绝对地址 |

> 若暂不配置 `AI_API_KEY`，仍可直接使用「粘贴/手录」导入数据并体验全部合并、拖拽排位与海报导出功能。

### 3. 启动开发服务

```bash
npm run dev
```

浏览器访问 `http://localhost:3000` 即可使用。

---

## 部署到 Vercel

1. 将本项目 Fork 或推送至你的 GitHub 仓库；
2. 在 [Vercel](https://vercel.com) 导入该仓库，框架自动识别为 Next.js；
3. 在 Project Settings → **Environment Variables** 中添加上述环境变量；
4. 点击 **Deploy**，绑定自定义域名后即可供手机端直连使用。

> 提示：当前内置的单 IP 限流基于进程内存 `Map`，适合个人自用与小规模分享；如需面向公开大流量传播，建议将限流存储替换为 Upstash Redis 等持久化方案。

---

## 目录结构

```text
src/
├── app/
│   ├── page.tsx                     # 开场页（/）
│   ├── studio/page.tsx              # 制作台（/studio）
│   └── api/
│       ├── parse-screenshot/        # 截图识别 + 两级曲库纠错接口
│       └── ai-dedupe/               # 跨语种同名曲/歌手查重接口
├── components/
│   ├── LandingView.tsx              # 首页视图与 5 风格交互画廊
│   ├── ImportWorkbench.tsx          # 歌曲导入工作台
│   ├── ArtistImportWorkbench.tsx    # 歌手导入工作台
│   ├── ReportDashboard.tsx          # 歌曲合并明细与去重控制
│   ├── ArtistReportDashboard.tsx    # 歌手合并明细与去重控制
│   ├── PosterStudio.tsx             # 歌曲海报工坊
│   ├── ArtistPosterStudio.tsx       # 歌手海报工坊
│   ├── BoardEditorModal.tsx         # 榜单编辑与触摸拖拽排序弹窗
│   └── *Poster.tsx                  # 小票 / 黑胶 / 磁带 / 登机牌模板
├── lib/
│   ├── merge-engine.ts              # 繁简清洗、别名对齐与四级无时长顺位校准
│   ├── track-proofread.ts           # 两级曲库纠错审核
│   ├── poster-export.ts             # Canvas 分层合成高清导出
│   ├── poster-share.ts              # 移动端原生分享适配
│   └── studio-storage.ts            # 本地状态自动持久化
└── types/                           # TypeScript 类型定义
```

---

## 声明与开源协议

- 作者：**[ISO7](https://github.com/Fr77889)**
- 仓库地址：[github.com/Fr77889/omniwrapped-2026](https://github.com/Fr77889/omniwrapped-2026)
- 本项目基于 [MIT License](./LICENSE) 开源。
- 网易云音乐、QQ音乐、Spotify、Apple Music 等平台名称与图标版权归其各自权利人所有，本项目为独立开源工具，与上述平台无任何官方隶属关系。
