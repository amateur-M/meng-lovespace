#!/usr/bin/env node
/**
 * 硬编码色值检查（清单 4 节 / 10 节 / P1 门禁）
 *
 * 规则：除 src/design/tokens.css 与 src/design/tokens.ts 外，不得出现 hex / rgb(a) 色值。
 * 口径：
 *  - 相对 main 已改动的文件：只扫描 diff 的新增行；
 *  - 未跟踪的新文件：全文扫描；
 *  - 存量色值在 P3–P6 逐页清理，不阻断 P1。
 * 用法：npm run check:colors
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../..')
const prefix = 'lovespace-frontend/'
const git = (args) => execFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8' })

const ALLOWED = new Set(['src/design/tokens.css', 'src/design/tokens.ts'])
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/g
const SCAN_RE = /\.(ts|tsx|css|html|js|jsx)$/

function isTarget(repoPath) {
  if (!repoPath.startsWith(prefix)) return false
  const local = repoPath.slice(prefix.length)
  if (!SCAN_RE.test(local) || ALLOWED.has(local)) return false
  return existsSync(resolve(repoRoot, repoPath))
}

const tracked = git(['diff', '--name-only', 'main']).trim().split('\n').filter(isTarget)
const untracked = git(['ls-files', '--others', '--exclude-standard'])
  .trim()
  .split('\n')
  .filter(isTarget)

const findings = []
const record = (repoPath, lineNo, text) => {
  for (const match of text.matchAll(COLOR_RE)) {
    findings.push({ file: repoPath, line: lineNo, value: match[0], text: text.trim().slice(0, 90) })
  }
}

for (const repoPath of tracked) {
  const diff = git(['diff', 'main', '--unified=0', '--', repoPath])
  let lineNo = 0
  for (const line of diff.split('\n')) {
    const hunk = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
    if (hunk) {
      lineNo = Number(hunk[1])
      continue
    }
    if (!line.startsWith('+') || line.startsWith('+++')) continue
    record(repoPath, lineNo, line.slice(1))
    lineNo += 1
  }
}

for (const repoPath of untracked) {
  readFileSync(resolve(repoRoot, repoPath), 'utf8')
    .split('\n')
    .forEach((text, index) => record(repoPath, index + 1, text))
}

if (findings.length) {
  console.error(`check:colors 失败 —— 新增 ${findings.length} 处硬编码色值：`)
  for (const item of findings) {
    console.error(`  ${item.file}:${item.line}  ${item.value}  ${item.text}`)
  }
  process.exit(1)
}

console.log(
  `check:colors 通过 —— 相对 main 检查 ${tracked.length} 个改动文件的新增行 + ${untracked.length} 个新文件，新增硬编码色值 0 处。`,
)
