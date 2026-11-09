#!/usr/bin/env node
/**
 * D1 图标生成器 —— 零图标库
 *
 * 输入：../../lovespace-ui/index.html（13 个画板的设计稿）
 * 输出：../src/design/icons.ts
 *
 * 流程：
 *  1. 抽取 <path id="pN" d="..."/> 定义（设计稿把图标 path 放在 defs 中，用 <use> 引用）。
 *  2. 按 data-name="图标 · *" 归类，收集每个图标节点内所有 <use href="#pN">。
 *  3. 归一化：忽略纯白镂空层，按 path 数字包围盒把图形映射进 24×24 画布（留 2px 内边距）。
 *  4. 补一组语义几何图标（低频图标允许几何占位，清单 D1 / R-D1）。
 *
 * 全部图标统一 currentColor，由 components/common/Icon.tsx 渲染。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'

const here = dirname(fileURLToPath(import.meta.url))
const sourcePath = resolve(here, '../../lovespace-ui/index.html')
const outDir = resolve(here, '../src/design')
const html = readFileSync(sourcePath, 'utf8')

/** 设计稿图标名 -> 语义 key；泛称（搜索图标 / 图标 / 助手图标）含插画混合层，交给几何占位 */
const NAME_MAP = {
  '图标 · 首页': 'home',
  '图标 · 时间轴': 'timeline',
  '图标 · 相册': 'album',
  '图标 · 消息': 'chat',
  '图标 · 计划': 'plan',
  '图标 · 纪念日': 'memorial',
  '图标 · 问答': 'loveqa',
  '图标 · 情书': 'letter',
  '图标 · 个人中心': 'profile',
  '图标 · 写回忆': 'writeMemory',
  '图标 · 传照片': 'uploadPhoto',
  '图标 · 定计划': 'makePlan',
  '图标 · 问一问': 'ask',
}

/** hand-authored 24×24 stroke 图标（currentColor，统一 1.8 描边） */
const GEOMETRIC = {
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.3-4.3'],
  plus: ['M12 5v14', 'M5 12h14'],
  heart: [
    'M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 2.4C20.5 15 12 20.5 12 20.5Z',
  ],
  calendar: ['M4 6.5h16v13H4z', 'M8 3v5', 'M16 3v5', 'M4 11h16'],
  image: ['M3.5 5h17v14h-17z', 'm4 17 5-5 4 4 3-3 4 4', 'M15.5 9.5h.01'],
  message: ['M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 2 1-4a7.5 7.5 0 1 1 15-5.5Z'],
  gift: [
    'M3.5 10h17v10h-17z',
    'M2.5 7h19v3h-19z',
    'M12 7v13',
    'M12 7S9 3 6.5 4.5 8 7 12 7Zm0 0s3-4 5.5-2.5S16 7 12 7Z',
  ],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
  bell: ['M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7Z', 'M10 20a2 2 0 0 0 4 0'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  send: ['m21 3-9 18-2.5-7.5L2 11l19-8Z'],
  paperclip: [
    'M20 11.5 12.5 19a4.5 4.5 0 0 1-6.4-6.4l8-8a3 3 0 1 1 4.2 4.2l-8 8a1.5 1.5 0 0 1-2.1-2.1l7.3-7.3',
  ],
  edit: ['M4 20h4l11-11-4-4L4 16v4Z', 'm13.5 6.5 4 4'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
  star: ['m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z'],
  play: ['M8 5.5 19 12 8 18.5v-13Z'],
  copy: ['M8 8h11v12H8z', 'M5 16H4V4h12v1'],
  download: ['M12 3v12', 'm8 11 4 4 4-4', 'M4 19h16'],
  upload: ['M12 17V4', 'm8 8 4-4 4 4', 'M4 19h16'],
  logout: ['M10 4H5v16h5', 'm14 8 4 4-4 4', 'M9 12h9'],
  arrowLeft: ['M19 12H5', 'm11 6-6 6 6 6'],
  arrowRight: ['M5 12h14', 'm13 6 6 6-6 6'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  check: ['m5 12 4.5 4.5L19 7'],
  filter: ['M3 5h18l-7 8v6l-4 2v-8L3 5Z'],
  sort: ['M7 4v16', 'm4 17 3 3 3-3', 'M17 20V4', 'm14 7 3-3 3 3'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3.5 2'],
  settings: [
    'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
    'M19.4 13.4a7.8 7.8 0 0 0 0-2.8l1.8-1.4-1.9-3.3-2.2.8a7.7 7.7 0 0 0-2.4-1.4L14.4 3H9.6l-.3 2.3a7.7 7.7 0 0 0-2.4 1.4l-2.2-.8-1.9 3.3 1.8 1.4a7.8 7.8 0 0 0 0 2.8l-1.8 1.4 1.9 3.3 2.2-.8a7.7 7.7 0 0 0 2.4 1.4l.3 2.3h4.8l.3-2.3a7.7 7.7 0 0 0 2.4-1.4l2.2.8 1.9-3.3-1.8-1.4Z',
  ],
  eye: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  lock: ['M5 11h14v9H5z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  sparkles: [
    'm12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z',
    'm18 15 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15Z',
  ],
}

// 1) 全部 path 定义
const defs = new Map()
for (const m of html.matchAll(/<path id="(p\d+)" d="([^"]+)"\/>/g)) defs.set(m[1], m[2])

// 2) 按 data-name 归类 use 引用
const marks = []
for (const m of html.matchAll(/data-name="([^"]*图标[^"]*)"/g))
  marks.push({ i: m.index, t: 'name', v: m[1] })
for (const m of html.matchAll(/<svg[^>]*viewBox="([^"]*)"[^>]*>/g))
  marks.push({ i: m.index, t: 'svg', v: m[1] })
for (const m of html.matchAll(/<use href="#(p\d+)"([^>]*)\/>/g)) {
  marks.push({ i: m.index, t: 'use', v: m[1], fill: (m[2].match(/fill="([^"]*)"/) || [])[1] || '' })
}
marks.sort((a, b) => a.i - b.i)

const byName = new Map()
let current = null
for (const mark of marks) {
  if (mark.t === 'name') current = mark.v
  else if (mark.t === 'use' && current) {
    const list = byName.get(current) || []
    if (!list.some((x) => x.id === mark.v) && defs.has(mark.v)) {
      list.push({ id: mark.v, fill: mark.fill })
    }
    byName.set(current, list)
  }
}

const round = (n) => Number(n.toFixed(4))
const numbersOf = (d) => (d.match(/[+-]?\d*\.?\d+(?:[eE][+-]?\d+)?/g) || []).map(Number)

/** 3) 归一化到 24×24：把所有 path 的共同包围盒映射进 [2, 22] */
function normalize(ids) {
  const ds = ids.map((id) => defs.get(id))
  const nums = ds.flatMap(numbersOf)
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const span = max - min || 1
  const scale = 20 / span
  const offset = 2 - min * scale
  return {
    viewBox: '0 0 24 24',
    mode: 'fill',
    paths: ds,
    transform: `translate(${round(offset)} ${round(offset)}) scale(${round(scale)})`,
  }
}

const extracted = {}
for (const [cnName, key] of Object.entries(NAME_MAP)) {
  const uses = (byName.get(cnName) || []).filter((u) => u.fill.toUpperCase() !== '#FFFFFF')
  if (!uses.length) throw new Error(`未在找到设计稿图标：${cnName}`)
  extracted[key] = normalize(uses.map((u) => u.id))
}

// 4) 合并几何占位
const all = { ...extracted }
for (const [key, paths] of Object.entries(GEOMETRIC)) {
  if (all[key]) throw new Error(`图标 key 冲突：${key}`)
  all[key] = { viewBox: '0 0 24 24', mode: 'stroke', paths, transform: undefined }
}

const quote = (s) => `'${s}'`
const serialize = (def) => {
  const lines = [
    `    viewBox: ${quote(def.viewBox)},`,
    `    mode: ${quote(def.mode)},`,
    `    paths: [${def.paths.map((d) => quote(d)).join(', ')}],`,
  ]
  if (def.transform) lines.push(`    transform: ${quote(def.transform)},`)
  return `{\n${lines.join('\n')}\n  }`
}

const header = `/* 由 scripts/extract-icons.mjs 生成，请勿手工编辑。
 * 来源：lovespace-ui/index.html 的 data-name="图标 · *" 节点（${Object.keys(extracted).length} 个）
 *      + 语义几何占位（${Object.keys(GEOMETRIC).length} 个，清单 D1 / R-D1 允许）
 * 全部 24×24 / currentColor；重新生成：npm run gen:icons
 */
export type IconMode = 'fill' | 'stroke'

export type IconDef = {
  viewBox: string
  mode: IconMode
  paths: readonly string[]
  transform?: string
}

export const icons = {
${Object.entries(all)
  .map(([key, def]) => `  ${key}: ${serialize(def)},`)
  .join('\n')}
} as const satisfies Record<string, IconDef>

export type IconName = keyof typeof icons

/** 导航 9 项（画板对照基准） */
export const navIconNames = [
  'home',
  'timeline',
  'album',
  'chat',
  'plan',
  'memorial',
  'loveqa',
  'letter',
  'profile',
] as const satisfies readonly IconName[]
`

mkdirSync(outDir, { recursive: true })
const target = resolve(outDir, 'icons.ts')
const config = (await resolveConfig(target)) ?? {}
writeFileSync(target, await format(header, { ...config, filepath: target }), 'utf8')
console.log(
  `gen-icons: ${Object.keys(extracted).length} from design + ${Object.keys(GEOMETRIC).length} geometric = ${Object.keys(all).length} icons -> src/design/icons.ts`,
)
