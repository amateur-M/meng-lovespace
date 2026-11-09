import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import prettierPlugin from 'eslint-plugin-prettier'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettierConfig from 'eslint-config-prettier'
import { defineConfig, globalIgnores } from 'eslint/config'

/**
 * P6：antd 物理移除后，UI/图标/表单/日期库禁令提升为全局（清单 6.1 / 7 节 P6）。
 * 终态：UI 全部自建 + Tailwind，图标来自 design/icons.ts，表单与日期来自 hooks/useForm。
 */
const noUiLibraries = {
  'no-restricted-imports': [
    'error',
    {
      paths: [
        { name: 'antd', message: 'V2 UI 完全自建，禁止 antd' },
        { name: 'lucide-react', message: 'D1：图标来自 design/icons.ts，禁止图标库' },
        { name: 'react-hook-form', message: 'D6：表单使用 hooks/useForm，禁止表单库' },
        { name: 'zod', message: 'D6：校验使用 hooks/useForm，禁止校验库' },
      ],
      patterns: [
        { group: ['antd/*', '@ant-design/*'], message: 'V2 UI 完全自建，禁止 antd 相关包' },
        {
          group: ['lucide-react/*', 'react-icons/*', '@iconify/*', '@heroicons/*'],
          message: 'D1：图标来自 design/icons.ts，禁止图标库',
        },
        {
          group: ['@hookform/*', 'react-day-picker', 'react-datepicker', '@internationalized/date'],
          message: 'D6：表单与日期全自建，禁止表单/日历库',
        },
      ],
    },
  ],
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettierConfig,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      prettier: prettierPlugin,
    },
    rules: {
      'prettier/prettier': 'warn',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: noUiLibraries,
  },
  {
    // Context + Provider 同文件、纯工具模块与 barrel 导出不适用 react-refresh 组件规则
    files: [
      'src/components/ui/Toast.tsx',
      'src/components/ui/index.ts',
      'src/components/common/ConfirmDialog.tsx',
      'src/components/common/SurfaceCard.tsx',
      'src/design/**/*.{ts,tsx}',
      'src/hooks/**/*.{ts,tsx}',
      'src/lib/**/*.{ts,tsx}',
      'src/styles/**/*.{ts,tsx}',
    ],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
])
