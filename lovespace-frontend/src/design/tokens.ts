/* 由 scripts/gen-tokens.mjs 生成，请勿手工编辑。
 * 唯一来源：lovespace-ui/变量信息.json
 * 用途：ECharts / canvas / 内联计算等无法读取 CSS 变量的场景。
 */
export const colors = {
  canvas: '#FCF7F7',
  surface: '#FFFFFF',
  softPink: '#FFF2F5',
  brandPrimary: '#E3789C',
  brandDeep: '#C95980',
  brandLight: '#FFE8F0',
  glowPink: '#FFDBE8',
  glowPeach: '#FFE8D6',
  textPrimary: '#2E2629',
  textSecondary: '#8C7A82',
  textMuted: '#B5A6AB',
  borderSubtle: '#F2E5E8',
  accentPeach: '#F2B082',
  accentSage: '#8FB5A3',
  success: '#7AAD94',
  warning: '#E3AB6B',
  error: '#D97070',
} as const

export const spacing = {
  base: 8,
  cardGap: 24,
  section: 32,
  page: 48,
} as const

export const radius = {
  card: 24,
  button: 50,
  input: 16,
  image: 20,
  chip: 999,
} as const

export const fontSize = {
  display: 32,
  pageTitle: 26,
  cardTitle: 18,
  body: 14,
  caption: 12,
  numeral: 44,
} as const

export const lineHeight = {
  display: 40,
  pageTitle: 34,
  cardTitle: 26,
  body: 24,
  caption: 18,
  numeral: 52,
} as const

export const shadows = {
  card: '0 8 32 rgba(196,125,148,0.10)',
} as const

export const tokens = { colors, spacing, radius, fontSize, lineHeight, shadows } as const

export type ColorToken = keyof typeof colors
export type SpacingToken = keyof typeof spacing
export type RadiusToken = keyof typeof radius
export type FontSizeToken = keyof typeof fontSize
