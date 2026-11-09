import type { ReactNode } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'

export type DialogProps = {
  open: boolean
  title: string
  content?: ReactNode
  confirmText?: string
  cancelText?: string
  danger?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** 替代 antd Modal.confirm 的受控确认弹窗；命令式用法见 common/ConfirmDialog */
export function Dialog({
  open,
  title,
  content,
  confirmText = '确定',
  cancelText = '取消',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: DialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      width={420}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmText}
          </Button>
        </>
      }
    >
      {content}
    </Modal>
  )
}

export default Dialog
