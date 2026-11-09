import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/common/Icon'

type Props = { children: ReactNode }
type State = { error: Error | null }

/** 路由级错误边界：渲染异常不再白屏，提供重试与回首页（清单 6.3 / 10 节） */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // 仅开发环境输出，避免生产控制台噪声
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info.componentStack)
    }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-canvas px-page text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-chip bg-brand-light text-brand">
          <Icon name="heart" size={30} />
        </span>
        <div>
          <h1 className="text-pageTitle text-ink">页面出了点小状况</h1>
          <p className="mt-2 max-w-md text-body text-secondary">
            可以刷新重试；如果反复出现，请把当前页面路径告诉我们。
          </p>
          {import.meta.env.DEV ? (
            <pre className="mt-4 max-w-xl overflow-auto rounded-input bg-softPink p-4 text-left text-caption text-error">
              {error.message}
            </pre>
          ) : null}
        </div>
        <div className="flex gap-3">
          <Button onClick={() => window.location.reload()}>刷新页面</Button>
          <Button variant="secondary" onClick={() => window.location.assign('/couple')}>
            回到首页
          </Button>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
