# 设计 Token

> 本目录内 `tokens.css` / `tokens.ts` / 本文件均由 `scripts/gen-tokens.mjs` 生成，**请勿手工编辑**。

## 单一来源

`lovespace-ui/变量信息.json`（设计稿导出）→ `npm run gen:tokens` → `tokens.css`（CSS 变量）+ `tokens.ts`（JS 常量）。

- 样式与 Tailwind 类一律消费 CSS 变量；ECharts / canvas 消费 `tokens.ts`。
- 全项目除 `tokens.css` 与 `tokens.ts` 外不得出现 hex / rgba 色值，由 `npm run check:colors` 校验。
- 唯一阴影 `0 8 32 rgba(196,125,148,0.10)` 来自 `00 设计系统规范` 画板文案，JSON 未导出，固定写在生成器中。

## 变量命名

| 类别 | CSS 变量                   | TS 导出               |
| ---- | -------------------------- | --------------------- |
| 色   | `--ls-color-brand-primary` | `colors.brandPrimary` |
| 间距 | `--ls-space-card-gap`      | `spacing.cardGap`     |
| 圆角 | `--ls-radius-card`         | `radius.card`         |
| 字级 | `--ls-text-page-title`     | `fontSize.pageTitle`  |
| 阴影 | `--ls-shadow-card`         | `shadows.card`        |

## 已知差异（不视为缺陷）

`00 设计系统规范` 画板**文案**中的色值是设计工具显示用的近似值（如 `#E4789B`、`#FDF8F7`），与 `变量信息.json` 的导出值（`#E3789C`、`#FCF7F7`）相差 1 个色阶。按清单第 4 节「token 单一来源」约定，**一律以 JSON 为准**，Showcase 也显示 JSON 值。

## 色板

| `canvas` | #FCF7F7 | `var(--ls-color-canvas)` |
| `surface` | #FFFFFF | `var(--ls-color-surface)` |
| `softPink` | #FFF2F5 | `var(--ls-color-soft-pink)` |
| `brandPrimary` | #E3789C | `var(--ls-color-brand-primary)` |
| `brandDeep` | #C95980 | `var(--ls-color-brand-deep)` |
| `brandLight` | #FFE8F0 | `var(--ls-color-brand-light)` |
| `glowPink` | #FFDBE8 | `var(--ls-color-glow-pink)` |
| `glowPeach` | #FFE8D6 | `var(--ls-color-glow-peach)` |
| `textPrimary` | #2E2629 | `var(--ls-color-text-primary)` |
| `textSecondary` | #8C7A82 | `var(--ls-color-text-secondary)` |
| `textMuted` | #B5A6AB | `var(--ls-color-text-muted)` |
| `borderSubtle` | #F2E5E8 | `var(--ls-color-border-subtle)` |
| `accentPeach` | #F2B082 | `var(--ls-color-accent-peach)` |
| `accentSage` | #8FB5A3 | `var(--ls-color-accent-sage)` |
| `success` | #7AAD94 | `var(--ls-color-success)` |
| `warning` | #E3AB6B | `var(--ls-color-warning)` |
| `error` | #D97070 | `var(--ls-color-error)` |

| 类别 | 值                                                                                             |
| ---- | ---------------------------------------------------------------------------------------------- |
| 间距 | base 8px · cardGap 24px · section 32px · page 48px                                             |
| 圆角 | card 24px · button 50px · input 16px · image 20px · chip 999px                                 |
| 字级 | display 32/40 · pageTitle 26/34 · cardTitle 18/26 · body 14/24 · caption 12/18 · numeral 44/52 |
