#!/usr/bin/env node
/**
 * 设计 token 生成器 —— 唯一色值来源
 *
 * 输入：../../lovespace-ui/变量信息.json（设计稿导出的 Design Tokens）
 * 输出：../src/design/tokens.css / tokens.ts / README.md
 *
 * 约定：全项目除 tokens.css 与 tokens.ts 外不得出现 hex / rgba 色值。
 * 新增色值一律先改 变量信息.json，再执行 `npm run gen:tokens`。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'

const here = dirname(fileURLToPath(import.meta.url))
const sourcePath = resolve(here, '../../lovespace-ui/变量信息.json')
const outDir = resolve(here, '../src/design')

const raw = JSON.parse(readFileSync(sourcePath, 'utf8'))

const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const entries = (group) => Object.entries(raw[group] ?? {}).map(([k, v]) => [k, v.$value])
const colorHex = (value) => (value.slice(7).toUpperCase() === 'FF' ? value.slice(0, 7) : value)

const colors = Object.fromEntries(entries('Color').map(([k, v]) => [k, colorHex(v)]))
const spacing = Object.fromEntries(entries('Spacing'))
const radius = Object.fromEntries(entries('Radius'))
const type = Object.fromEntries(entries('Type'))

// 设计稿 00 规范页标注的唯一阴影，不在 JSON 内，按清单第 4 节固定。
const SHADOW_CARD = '0 8 32 rgba(196,125,148,0.10)'
// 字阶行高按 00 规范页：页面标题 26/34、卡片标题 18/26、正文 14/24、辅助 12/18。
const lineHeight = { display: 40, pageTitle: 34, cardTitle: 26, body: 24, caption: 18, numeral: 52 }

const cssVars = [
  ...Object.entries(colors).map(([k, v]) => `  --ls-color-${kebab(k)}: ${v};`),
  ...Object.entries(spacing).map(([k, v]) => `  --ls-space-${kebab(k)}: ${v}px;`),
  ...Object.entries(radius).map(([k, v]) => `  --ls-radius-${kebab(k)}: ${v}px;`),
  ...Object.entries(type).map(([k, v]) => `  --ls-text-${kebab(k)}: ${v}px;`),
  `  --ls-shadow-card: ${SHADOW_CARD};`,
]

const tokensCss = `/* 由 scripts/gen-tokens.mjs 生成，请勿手工编辑。
 * 唯一来源：lovespace-ui/变量信息.json
 * 重新生成：npm run gen:tokens
 */
:root {
${cssVars.join('\n')}
}
`

const tsObject = (name, obj, quote = true) =>
  `export const ${name} = {\n${Object.entries(obj)
    .map(([k, v]) => `  ${k}: ${quote ? `'${v}'` : v},`)
    .join('\n')}\n} as const\n`

const tokensTs = `/* 由 scripts/gen-tokens.mjs 生成，请勿手工编辑。
 * 唯一来源：lovespace-ui/变量信息.json
 * 用途：ECharts / canvas / 内联计算等无法读取 CSS 变量的场景。
 */
${tsObject('colors', colors)}
${tsObject('spacing', spacing, false)}
${tsObject('radius', radius, false)}
${tsObject('fontSize', type, false)}
${tsObject('lineHeight', lineHeight, false)}
export const shadows = {
  card: '${SHADOW_CARD}',
} as const

export const tokens = { colors, spacing, radius, fontSize, lineHeight, shadows } as const

export type ColorToken = keyof typeof colors
export type SpacingToken = keyof typeof spacing
export type RadiusToken = keyof typeof radius
export type FontSizeToken = keyof typeof fontSize
`

const readme = `# 设计 Token

> 本目录内 \`tokens.css\` / \`tokens.ts\` / 本文件均由 \`scripts/gen-tokens.mjs\` 生成，**请勿手工编辑**。

## 单一来源

\`lovespace-ui/变量信息.json\`（设计稿导出）→ \`npm run gen:tokens\` → \`tokens.css\`（CSS 变量）+ \`tokens.ts\`（JS 常量）。

- 样式与 Tailwind 类一律消费 CSS 变量；ECharts / canvas 消费 \`tokens.ts\`。
- 全项目除 \`tokens.css\` 与 \`tokens.ts\` 外不得出现 hex / rgba 色值，由 \`npm run check:colors\` 校验。
- 唯一阴影 \`0 8 32 rgba(196,125,148,0.10)\` 来自 \`00 设计系统规范\` 画板文案，JSON 未导出，固定写在生成器中。

## 变量命名

| 类别 | CSS 变量 | TS 导出 |
|---|---|---|
| 色 | \`--ls-color-brand-primary\` | \`colors.brandPrimary\` |
| 间距 | \`--ls-space-card-gap\` | \`spacing.cardGap\` |
| 圆角 | \`--ls-radius-card\` | \`radius.card\` |
| 字级 | \`--ls-text-page-title\` | \`fontSize.pageTitle\` |
| 阴影 | \`--ls-shadow-card\` | \`shadows.card\` |

## 已知差异（不视为缺陷）

\`00 设计系统规范\` 画板**文案**中的色值是设计工具显示用的近似值（如 \`#E4789B\`、\`#FDF8F7\`），与 \`变量信息.json\` 的导出值（\`#E3789C\`、\`#FCF7F7\`）相差 1 个色阶。按清单第 4 节「token 单一来源」约定，**一律以 JSON 为准**，Showcase 也显示 JSON 值。

## 色板

${Object.entries(colors)
  .map(([k, v]) => `| \`${k}\` | ${v} | \`var(--ls-color-${kebab(k)})\` |`)
  .join('\n')}

| 类别 | 值 |
|---|---|
| 间距 | ${Object.entries(spacing)
  .map(([k, v]) => `${k} ${v}px`)
  .join(' · ')} |
| 圆角 | ${Object.entries(radius)
  .map(([k, v]) => `${k} ${v}px`)
  .join(' · ')} |
| 字级 | ${Object.entries(type)
  .map(([k, v]) => `${k} ${v}/${lineHeight[k] ?? '—'}`)
  .join(' · ')} |
`

mkdirSync(outDir, { recursive: true })

/** 产物交给 prettier 格式化，保证 gen:tokens 后 lint 不新增告警 */
async function writeFormatted(target, content) {
  const config = (await resolveConfig(target)) ?? {}
  writeFileSync(target, await format(content, { ...config, filepath: target }), 'utf8')
}

await writeFormatted(resolve(outDir, 'tokens.css'), tokensCss)
await writeFormatted(resolve(outDir, 'tokens.ts'), tokensTs)
await writeFormatted(resolve(outDir, 'README.md'), readme)

console.log(
  `gen-tokens: ${Object.keys(colors).length} colors, ${Object.keys(spacing).length} spacing, ${Object.keys(radius).length} radius, ${Object.keys(type).length} font sizes -> src/design/`,
)
