import { StyleProvider } from '@ant-design/cssinjs'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import 'antd/dist/reset.css'
import './index.css'
import App from './App.tsx'
import { AppProviders } from './app/providers'
import { Showcase } from './components/ui/_showcase'

// theme-color 从 token 变量注入，避免 index.html 出现 token 之外的硬编码色值
const canvasColor = getComputedStyle(document.documentElement)
  .getPropertyValue('--ls-color-canvas')
  .trim()
if (canvasColor) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvasColor)
}

// P1 临时接线：/showcase 为 UI 验收页；P2 路由改造时收敛进 app/router.tsx
const isShowcase = window.location.pathname === '/showcase'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      {/* StyleProvider / antd reset 保留至 P6 物理移除 antd 时删除 */}
      <StyleProvider hashPriority="high">
        <BrowserRouter>{isShowcase ? <Showcase /> : <App />}</BrowserRouter>
      </StyleProvider>
    </AppProviders>
  </StrictMode>,
)
