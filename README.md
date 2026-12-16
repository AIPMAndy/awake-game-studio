# awake-game-studio · 星觉游戏工作室开源套件

把「一款小游戏从 0 到上线」需要的东西装进一个仓库：**一套可执行的研发与增长方法（Skill）+ 一款能直接玩的零依赖网页游戏模板 + 五份项目文档骨架 + 一条命令开新游戏**。

MIT 开源，复制即用。

![桌面端预览](docs/preview-desktop.png)

| 实机画面 | 手机端 |
|---|---|
| ![游戏画面](docs/preview-game.png) | ![手机端](docs/preview-mobile.png) |

## 30 秒试玩

```sh
cd starter
node build.mjs
python3 -m http.server 8080 --directory dist   # 打开 http://localhost:8080
```

也可以直接双击 `starter/index.html`（无需构建即可试玩，`brand.config.js` 与 `js/game.js` 是分离文件）。

模板内置一款完整的 60 秒小游戏《星灯守夜 · Star Lantern》：拖动 / WASD 移动，自动收集金色星火，连击加分，躲开紫色雾灵，三颗心用完结束；带升级清场、每日同种子挑战（`?daily=1`，×1.15）、中英切换、本地最佳成绩、分享挑战文案、WebAudio 音效、减少动效偏好适配和 360–1440 自适应。

## 一条命令开新游戏（方便复制）

```sh
node scripts/new-game.mjs ../我的新游戏 --name "我的新游戏" --name-en "My New Game" --slug my-new-game
```

脚本会复制 `starter/` 与 `templates/`，并把游戏名、英文名、slug 全部替换好；可选参数：`--channel web|minigame`、`--wechat`、`--personal`、`--company`。

然后：

```sh
cd ../我的新游戏
node build.mjs            # → dist/index.html（单文件，CSS/JS/品牌配置全内联）+ 静态资源
node tests/smoke.mjs      # 28 项冒烟检查（浏览器流程需 playwright-core，可用 PW_MODULE / CHROME_PATH 指定）
```

接下来只改两处：`brand.config.js`（品牌与链接）、`js/game.js`（玩法）。

## 目录结构

```
awake-game-studio/
├── SKILL.md                 # 世界顶级游戏工作室·研发与增长 Skill（Agent 可直接加载）
├── references/              # 爆款研究 / 指标与单位经济 / 渠道品牌规则 / 验收清单 / 文档骨架
├── starter/                 # 可运行、可复制的游戏模板（零依赖 Canvas 2D）
│   ├── index.html           # 语义化结构 + 中英 data-i18n + OG/SEO
│   ├── styles.css           # 设计变量、响应式、focus-visible、prefers-reduced-motion
│   ├── brand.config.js      # 渠道与品牌配置（开新游戏只改这里）
│   ├── js/game.js           # 完整玩法 + i18n + 埋点钩子 + window.StarLantern API
│   ├── build.mjs            # 内联构建 → dist/
│   ├── tests/smoke.mjs      # 静态 + 浏览器全流程冒烟测试
│   └── assets/              # 图标、manifest、robots
├── templates/               # PLAN / RESEARCH / METRICS / CHANGELOG / TEST
├── scripts/new-game.mjs     # 复制模板并替换名称
├── docs/                    # 预览截图
└── LICENSE                  # MIT
```

## 品牌入口与渠道隔离

`brand.config.js` 里只有一个开关决定品牌入口：

```js
channel: 'web'        // 独立站：页脚展示 微信 AIPMAndy（点击复制）/ 个人官网 / 公司官网 / 更多游戏
channel: 'minigame'   // 微信小游戏等受限渠道：品牌条为空，DOM 不渲染任何站外链接
```

- 独立站入口集中在页脚「品牌条」，不抢「开始游戏」主任务，加微信不是使用前置条件。
- 受限渠道默认关闭，测试里包含 `channel: 'minigame'` 的断言（`#brandStrip` 为空）。
- 默认作者与入口：**AI酋长Andy** · 微信 `AIPMAndy` · 个人网站 <https://metaver.vip/> · 星觉科技 <https://www.a6no1.cn/> · 聚合站 <https://game.a6no1.cn/>。换成自己的只需改 `brand.config.js`。
- 微信小游戏内不要植入站外入口；规则要点见 `references/channel-brand.md`。

## 埋点钩子

游戏内所有关键事件通过 `window.dispatchEvent(new CustomEvent('game:metric', { detail }))` 发出，如果页面定义了 `window.track(name, props)` 也会同步调用：

`page_view`、`game_start`、`game_end`、`level_up`、`player_hit`、`game_pause`、`share_copy`、`share_native`、`copy_wechat`。

接入任意分析脚本只需一行：

```html
<script>
  window.track = (name, props) => { /* 上报到你的统计 */ };
  window.addEventListener('game:metric', (e) => console.log(e.detail));
</script>
```

## 质量与验收

- **自动化**：`node tests/smoke.mjs` 覆盖构建、三处品牌入口、微信一键复制、开始→计时→结算→分享文案、中英切换、360/390/768/1440 无横向溢出、无 JS 报错、受限渠道隐藏品牌条（本地 28/28 通过，2026-12-16）。
- **可复现**：`build.mjs` 零依赖；测试默认只依赖 Node，浏览器流程在未安装 `playwright-core` 时自动跳过并说明。
- **方法**：每轮迭代的研究 → 审计 → 改动 → 验证 → 文档流程写在 `SKILL.md` 与 `references/`。

## 部署

`dist/` 是纯静态站点，推到 GitHub 后在仓库 **Settings → Pages** 选择 `main` / `/ (root)`（把 `dist/` 内容放到根目录）即可得到免费 HTTPS 地址；也可以把 `dist/` 直接丢到任何静态托管或自己的服务器。上线前把 `index.html` 的 OG/canonical 补成正式域名。

## 安装 Skill

把 `SKILL.md` 与 `references/` 复制到 Agent 的 skills 目录：

```sh
cp -R SKILL.md references "<skills-dir>/world-class-game-studio/"
```

## 许可与致谢

- 代码与文档：MIT（见 `LICENSE`），版权归 AI酋长Andy 所有。
- 方法论参考了公开可查的休闲游戏与平台产品实践，未使用任何第三方受版权保护的素材；模板内所有美术、音效均由代码生成或原创 SVG。

## 联系作者

- 微信：`AIPMAndy`（点击复制）
- 个人网站：<https://metaver.vip/>
- 公司网站：<https://www.a6no1.cn/>
- 聚合站：<https://game.a6no1.cn/> · GitHub：<https://github.com/AIPMAndy>