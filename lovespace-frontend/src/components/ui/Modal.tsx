import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Icon } from '../common/Icon'

export type ModalProps = {
  open: boolean
  onClose: () => void
  title?: ReactNode
  footer?: ReactNode
  children: ReactNode
  width?: number | string
  closeOnOverlay?: boolean
  className?: string
}

/** 自建 Modal：ESC 关闭、遮罩点击、滚动锁定、焦点归还，零依赖 */
export function Modal({
  open,
  onClose,
  title,
  footer,
  children,
  width = 480,
  closeOnOverlay = true,
  className,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  // 焦点管理只应随 open 变化重跑：onClose 每次父组件渲染都是新引用，
  // 若放进依赖数组，弹窗内每敲一个字符都会重跑 effect 并把焦点抢回面板（输入框失焦根因）。
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement as HTMLElement | null
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      {/* 遮罩独立成层：opacity 不影响弹窗内容，避免引入 rgba 硬编码色值 */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-ink opacity-40"
        onMouseDown={closeOnOverlay ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        style={{ width }}
        className={cx(
          'relative max-h-[85vh] overflow-auto rounded-card bg-surface p-card shadow-card outline-none animate-modal-in',
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          {title ? <h2 className="text-cardTitle text-ink">{title}</h2> : <span />}
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-chip text-secondary hover:bg-softPink hover:text-ink"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="text-body text-ink">{children}</div>
        {footer ? <div className="mt-6 flex justify-end gap-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export default Modal
