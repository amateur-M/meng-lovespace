import { StyleProvider } from '@ant-design/cssinjs'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import 'antd/dist/reset.css'
import './index.css'
import App from './App.tsx'
import { AppProviders } from './app/providers'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <StyleProvider hashPriority="high">
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StyleProvider>
    </AppProviders>
  </StrictMode>,
)
