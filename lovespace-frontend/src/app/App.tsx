import { AppRouter } from './router'

/** 应用根组件：Provider 在 main.tsx 装配，这里只放路由与错误边界 */
export function App() {
  return <AppRouter />
}

export default App
