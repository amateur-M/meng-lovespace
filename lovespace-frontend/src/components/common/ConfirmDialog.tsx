import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { Dialog } from '../ui/Dialog'

export type ConfirmOptions = {
  title: string
  content?: ReactNode
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>
type Pending = { options: ConfirmOptions; resolve: (value: boolean) => void }

const ConfirmContext = createContext<ConfirmFn | null>(null)

/** 命令式 confirm（替代 antd Modal.confirm），返回 Promise<boolean> */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null)

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setPending({ options, resolve })),
    [],
  )

  const settle = (value: boolean) => {
    pending?.resolve(value)
    setPending(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={Boolean(pending)}
        title={pending?.options.title ?? ''}
        content={pending?.options.content}
        confirmText={pending?.options.confirmText}
        cancelText={pending?.options.cancelText}
        danger={pending?.options.danger}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): ConfirmFn {
  const fn = useContext(ConfirmContext)
  if (!fn) throw new Error('useConfirm 必须在 ConfirmProvider 内使用')
  return fn
}
