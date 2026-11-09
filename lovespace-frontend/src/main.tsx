import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/index.css'
import { App } from './app/App'
import { AppProviders } from './app/providers'

// theme-color 从 token 变量注入，避免 index.html 出现 token 之外的硬编码色值
const canvasColor = getComputedStyle(document.documentElement)
  .getPropertyValue('--ls-color-canvas')
  .trim()
if (canvasColor) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvasColor)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppProviders>
  </StrictMode>,
)
