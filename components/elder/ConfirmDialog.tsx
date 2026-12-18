import { useId } from 'react'
import { Dialog } from './Dialog'

interface Props {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/** 되돌리기 어려운 동작 전 확인. 안전한 쪽(취소)을 먼저 두고 먼저 포커스한다. */
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel }: Props) {
  const titleId = useId()
  return (
    <Dialog open={open} onClose={onCancel} labelledBy={titleId}>
      <h2 id={titleId}>{title}</h2>
      <p>{body}</p>
      <button type="button" className="btn btn--primary btn--block" data-autofocus onClick={onCancel}>
        {cancelLabel}
      </button>
      <button type="button" className="btn btn--secondary btn--block" onClick={onConfirm}>
        {confirmLabel}
      </button>
    </Dialog>
  )
}
