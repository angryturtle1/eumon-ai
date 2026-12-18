import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  /** Esc 키나 뒤로 닫기 */
  onClose: () => void
  labelledBy: string
  children: ReactNode
}

/**
 * native <dialog>. 포커스 가두기, Esc 닫기, 뒤 화면 비활성은 브라우저가 처리한다.
 * 열리면 [data-autofocus] 요소에 포커스한다 (없으면 브라우저 기본: 첫 번째 버튼).
 */
export function Dialog({ open, onClose, labelledBy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && d.open) {
      d.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault() // 닫기는 상태로만 제어
        onClose()
      }}
    >
      {open && <div className="dialog__body">{children}</div>}
    </dialog>
  )
}
