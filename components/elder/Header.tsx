import { useId, useState, type ReactNode } from 'react'
import { loadFontScale, saveFontScale, SIZES } from './fontScale'
import { TextSizeIcon } from './icons'

interface Props {
  title: string
  step?: { now: number; total: number; label: string }
  /** 설정 버튼이 여는 항목 이름 (화면 낭독용, 예: "글자 크기 · 소리") */
  settingsLabel?: string
  /** 설정 패널에 추가로 넣을 항목 (예: 읽어 주기) */
  extraSettings?: ReactNode
}

// 설정은 버튼 하나 뒤에 접어 둔다 → 화면마다 할 일이 늘지 않게.
export function Header({ title, step, settingsLabel = '글자 크기', extraSettings }: Props) {
  const [scale, setScale] = useState(loadFontScale)
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const choose = (v: number) => {
    setScale(v)
    saveFontScale(v)
  }

  return (
    <header className="app-header">
      <div className="app-header__row">
        <strong className="brand" translate="no">{title}</strong>
        <button
          type="button"
          className="btn btn--plain"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? '완료' : <><TextSizeIcon /> 설정</>}
          <span className="sr-only"> ({settingsLabel})</span>
        </button>
      </div>

      <div id={panelId} className="settings" hidden={!open}>
        <div className="settings__group" role="group" aria-labelledby={`${panelId}-size`}>
          <span id={`${panelId}-size`} className="settings__label">글자 크기</span>
          <div className="seg">
            {SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                className="btn btn--ghost"
                aria-pressed={scale === s.value}
                onClick={() => choose(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        {extraSettings}
      </div>

      {step && (
        <div className="progress">
          <div
            className="progress__bar"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={step.total}
            aria-valuenow={step.now}
            aria-valuetext={`${step.total}단계 중 ${step.now}단계, ${step.label}`}
          >
            <span style={{ transform: `scaleX(${step.now / step.total})` }} />
          </div>
          <span className="progress__text" aria-hidden="true">
            {step.now}/{step.total} {step.label}
          </span>
        </div>
      )}
    </header>
  )
}
