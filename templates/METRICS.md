# METRICS · 指标与实验

## 指标定义
| 指标 | 定义 | 当前值 | 数据来源 |
|---|---|---|---|
| 激活 | 完成首局 | — | `game:metric` 事件 `game_start` → `game_end` |
| 分享率 | `share_copy` / `game_end` | — | 事件 |
| 次留 | — | — | 需接入后端或平台数据 |
| 广告收入 | DAU × 人均有效展示 × eCPM ÷ 1000 × 30 | — | 广告后台 |

## 埋点（`window.addEventListener('game:metric', e => ...)`）
- `page_view` `{daily}`、`game_start` `{mode}`、`game_end` `{win, score, daily, duration}`、`level_up` `{level}`、`player_hit` `{hearts}`、`game_pause`、`share_copy` `{ok, daily}`、`share_native`、`copy_wechat` `{ok}`

## 单位经济（均标假设）
| 情景 | 访问/DAU | 激活率 | 转化/付费 | 客单价/ARPDAU | 月收入 |
|---|---|---|---|---|---|
| 保守 | | | | | |
| 基准 | | | | | |
| 乐观 | | | | | |

## 实验
| 日期 | 假设 | 改动 | 目标指标 | 护栏指标 | 周期 | 结果 |
|---|---|---|---|---|---|---|
| | | | | | 7 天 | 待测 |
