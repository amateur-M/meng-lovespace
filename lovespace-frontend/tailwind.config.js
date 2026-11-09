/** @type {import('tailwindcss').Config} */
const token = (name) => `var(--ls-${name})`

export default {
  important: false,
  // D3：不新增 screens 断点；content 覆盖 V2 新增目录
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('color-canvas'),
        surface: token('color-surface'),
        softPink: token('color-soft-pink'),
        brand: {
          DEFAULT: token('color-brand-primary'),
          deep: token('color-brand-deep'),
          light: token('color-brand-light'),
        },
        glowPink: token('color-glow-pink'),
        glowPeach: token('color-glow-peach'),
        ink: token('color-text-primary'),
        secondary: token('color-text-secondary'),
        muted: token('color-text-muted'),
        subtle: token('color-border-subtle'),
        peach: token('color-accent-peach'),
        sage: token('color-accent-sage'),
        success: token('color-success'),
        warning: token('color-warning'),
        error: token('color-error'),
      },
      spacing: {
        base: token('space-base'),
        card: token('space-card-gap'),
        section: token('space-section'),
        page: token('space-page'),
      },
      borderRadius: {
        card: token('radius-card'),
        button: token('radius-button'),
        input: token('radius-input'),
        image: token('radius-image'),
        chip: token('radius-chip'),
      },
      fontSize: {
        display: ['var(--ls-text-display)', { lineHeight: '40px', fontWeight: '600' }],
        pageTitle: ['var(--ls-text-page-title)', { lineHeight: '34px', fontWeight: '600' }],
        cardTitle: ['var(--ls-text-card-title)', { lineHeight: '26px', fontWeight: '600' }],
        body: ['var(--ls-text-body)', { lineHeight: '24px' }],
        caption: ['var(--ls-text-caption)', { lineHeight: '18px' }],
        numeral: ['var(--ls-text-numeral)', { lineHeight: '52px', fontWeight: '600' }],
      },
      fontFamily: {
        sans: [
          '"Noto Sans SC"',
          '-apple-system',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
        numeral: ['Outfit', '"Noto Sans SC"', 'sans-serif'],
      },
      boxShadow: {
        card: token('shadow-card'),
      },
    },
  },
  plugins: [],
}
