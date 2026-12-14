# Newspaper Headline · 报纸头版生成器

把照片排成一张黑白报纸头版：照片占据版面主视觉，报头、标题、图注和一小段正文围着它排，输出 2400×3200 PNG。

## 一、解决什么问题

想让一张照片"上头条"，通常有两条路，都不好用：

- **用图像生成模型直接出图**：风格像，但正文是小字乱码，放大全糊，报头和标题也经常拼错，没法交付。
- **手工在 Figma / PS 里排版**：每次改标题、换照片都要重来一遍，四张照片四种版式更是体力活。

这个项目把版式固化成 HTML/CSS 模板，**文字由浏览器真实排版**，所以输出的每一个字都是清晰可读的；同时把"几张照片用哪种版式"变成一条命令就能跑完的事。

## 二、主要功能

| 功能 | 说明 |
|---|---|
| 读照片定版式 | 1 张→通栏巨幅，2 张→左大右窄，3 张→左大右二叠，4 张→横幅加三联，不需要用户选 |
| 真排版文字 | 报头、标题、导语、正文、图注、简讯全部由 Chromium 渲染，逐字清晰 |
| 报头自适应 | 按实际文本宽度二分试探字号，4–18 个字符都能撑满版心且不溢出 |
| 黑白印刷处理 | 转灰度 + 提对比 + 3px 网点纹理正片叠底 |
| 裁切焦点可调 | 竖图进横幅位时用 `position` 指定保留哪一段，避免切掉人脸 |
| 图片底边对齐 | 同一版内所有图位定高，图注一起算高度，多图底边严格齐平 |
| 文案稀薄自动补偿 | 正文和简讯都为空时标题自动放大（84 / 72），不让文字半边塌掉 |
| 离线可跑 | 字体随包内置，无 npm 依赖，全程不联网 |
| 输入校验 | 缺标题、张数超限、段落超限、中文文案、图片路径错误，渲染前直接拒绝并给出中文原因 |

四版实测图片占比：**52.3% / 51.9% / 53.0% / 50.3%**（图片面积 ÷ 版心面积，从渲染后的 DOM 实测，不是估算）。

## 三、安装方法

**依赖**：Node 18+，以及任意 Chromium 内核浏览器（Chrome 或 Edge）。不需要 `npm install`，字体已随包提供。

```bash
git clone <repo> newspaper-headline
```

把 `newspaper-headline/` 整个目录放进对应运行时的技能目录：

| 运行时 | 技能目录 |
|---|---|
| WorkBuddy | `~/.workbuddy/skills/` |
| CodeBuddy | `~/.codebuddy/skills/` |
| Codex | `~/.agents/skills/`，或项目内的 `.agents/skills/` |

`agents/openai.yaml` 是 Codex 的界面元数据（显示名、调用策略），其他运行时忽略它。目录名必须与 `SKILL.md` 里的 `name` 一致，即 `newspaper-headline`；技能栏显示的友好名是 **Newspaper Headline**。

不想装成技能也可以，直接当命令行工具跑，见下一节。

## 四、使用方法

### 方式 A：在对话里用（装了技能之后）

发照片给 Agent，说"做成报纸头版 / 上头条 / newspaper front page"即可触发。技能会自己数照片张数、选版式、写文案、跑渲染。

### 方式 B：命令行

```bash
cd newspaper-headline
node scripts/render.mjs job.json --out out/front-page.png
```

- 第一个参数是 job 文件（必填），`--out` 省略时输出到 job 文件同目录、同名 `.png`。
- `job.json` 里 `photos[].src` 支持绝对路径；相对路径依次按「job 文件所在目录 → 技能根目录」查找。
- 照片只被复制到临时目录，**不会移动或修改原图**。
- 渲染中间产物在 `assets/.work/`，每次重建，可随时删。

如果命令行找不到浏览器，设置环境变量指定：

```bash
CHROME_PATH="C:/Program Files/Google/Chrome/Application/msedge.exe" node scripts/render.mjs job.json
```

### 字段

| 字段 | 必填 | 说明 |
|---|---|---|
| `photos` | 是 | 1–4 项，每项 `src` + `caption` |
| `photos[].caption` | 是 | 图注，8 词以内，每张图一条 |
| `photos[].position` | 否 | 裁切焦点，默认居中；可填 `center top`、`center bottom` 等 CSS 值 |
| `headline` | 是 | 主标题，8 词以内 |
| `masthead` | 否 | 报头，默认 `THE LEDGER`，4–18 字符，只用虚构名 |
| `dateline` | 否 | 期号 / 日期 / 价格三段 |
| `deck` | 否 | 导语，20 词以内，省略则整块隐藏 |
| `body` | 否 | 1–3 段，每段 45 词以内；1 段单栏，2 段以上双栏 |
| `briefs` | 否 | 底部简讯，最多 3 条，标题 5 词、正文 15 词以内 |
| `headSize` | 否 | 主标题字号，单图默认 64、多图 50；无正文无简讯时自动用 84 / 72 |

超出字数上限会挤坏版面，版面没有溢出兜底。**宁少勿多**。

### 输入校验

渲染前会先校验 job 文件，以下情况**直接拒绝、不出图**，并打印中文原因：

| 会被拒绝的情况 | 提示 |
|---|---|
| 缺 `headline` 或为空 | 缺少必填字段 headline（主标题） |
| `photos` 不是 1–4 张，或某项缺 `src` | photos 必须是 1–4 张，当前 N 张 |
| `body` 超过 3 段 | body 最多 3 段，当前 N 段，请合并或删减 |
| `briefs` 超过 3 条 | briefs 最多 3 条，当前 N 条 |
| 任意文案字段含中文 | 检测到中文文案：当前版式只支持英文…… |
| 照片路径不存在 | 列出所有尝试过的路径 |
| JSON 语法错误 | 指出出错位置 |

拒绝时进程以非零码退出，**不会留下半成品图片**。之前缺 `headline` 会在浏览器里抛异常，导致只出报头、图片和正文全丢，而命令行还报告成功——这个坑已经堵上。

## 五、输入输出示例

### 示例 1：最小输入

```json
{
  "headline": "Night Shift, Harbour Front",
  "photos": [{ "src": "./photo.jpg", "caption": "The market empties at four." }]
}
```

输出：单图通栏巨幅版。没有正文和简讯，标题自动放大到 84px 顶住文字半边，实测图片占 58.4%，页面整体变短——这是预期行为，不会为了凑 50% 而编造正文。

### 示例 2：完整输入

```json
{
  "masthead": "THE LEDGER",
  "dateline": ["VOL. XII · NO. 208", "SATURDAY, MAY 3, 2025", "PRICE 25 CENTS"],
  "headline": "The First Warm Saturday at the Reservoir",
  "deck": "Two backpacks, a stone edge and the first warm Saturday of the year.",
  "photos": [
    {
      "src": "./reservoir.jpg",
      "caption": "At the reservoir, early on a Saturday afternoon.",
      "position": "center bottom"
    }
  ],
  "body": [
    "The road climbs for twenty minutes and then opens without warning onto flat green water.",
    "Nobody swims before noon. The water holds the cold of the hills."
  ],
  "briefs": [
    { "headline": "Ferry Adds Two Boats", "text": "Two more vessels will cover the morning crossing from June." }
  ]
}
```

输出：2400×3200 PNG，约 2.2–2.6MB。正文与简讯齐全时图片与文字大致各占一半（实测 50–53%），交付时会报具体数值。

### 四版输入输出对照

| 输入 | 版式 | 输出 | 图片占比 |
|---|---|---|---|
| 1 张照片 + 标题 + 3 段正文 + 3 条简讯 | V1 通栏巨幅 | ![](图片示例/v1.jpg) | 52.3% |
| 2 张照片 + 标题 + 3 段正文 + 2 条简讯 | V2 左大右窄 | ![](图片示例/v2.jpg) | 51.9% |
| 3 张照片 + 标题 + 1 段正文 + 3 条简讯 | V3 左大右二叠 | ![](图片示例/v3.jpg) | 53.0% |
| 4 张照片 + 标题 + 1 段正文 + 2 条简讯 | V4 横幅加三联 | ![](图片示例/v4.jpg) | 50.3% |

## 目录结构

```
github项目/
├── README.md                       本文件
├── newspaper-headline/             技能包
│   ├── SKILL.md                    技能定义：触发词、工作流、字数上限
│   ├── agents/openai.yaml          Codex 界面元数据
│   ├── assets/
│   │   ├── newspaper.html          四版共用版面模板
│   │   ├── fonts/                  Anton + Source Serif 4（SIL OFL）
│   │   └── photos/                 4 张自测素材
│   ├── references/layout-spec.md   网格、字阶、图像处理、job schema、实测占比
│   └── scripts/render.mjs          唯一脚本：装配 HTML + 截图
├── skill提示词/报纸头版提示词.md     版式与文案提示词
└── 图片示例/                        四版样张
```

## 限制与约定

- **中文排版正在开发中**。当前版本只输出英文版式：检测到中文文案会直接拒绝并提示，不会生成效果打折的图。中文需要另一套字体栈与栏宽（中文没有压缩显示体，标题得靠横向缩放模拟），**版本更新后即可使用**。
- 报头一律虚构，不复刻任何真实媒体的报头、logo 或标志性字体组合。
- 文案虚构或由使用者提供；不把可识别的真人写成负面新闻事件。
- `assets/photos/` 里的四张演示照片由图像模型生成，右下角带生成标记，仅供自测，换成自己的照片就没有。
- 字体 Anton 与 Source Serif 4 均为 SIL OFL 授权，可随包分发。

## 许可

MIT，全文见 [LICENSE](LICENSE)。

随包分发的字体 Anton 与 Source Serif 4 为 SIL Open Font License 1.1，与软件本体的 MIT 分开授权，同样允许商用与再分发。
