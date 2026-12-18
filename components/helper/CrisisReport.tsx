import { Dialog } from '@/components/elder/Dialog'
import { PhoneIcon } from '@/components/elder/icons'

const LINES = [
  { tel: '119', label: '119 응급' },
  { tel: '109', label: '109 자살예방 상담' },
  { tel: '112', label: '112 범죄·위협' },
]

export function CrisisReport({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="crisis-report-title">
      <h2 id="crisis-report-title" tabIndex={-1} data-autofocus>
        위기 상황 대응
      </h2>
      <div className="calls">
        {LINES.map((l) => (
          <a key={l.tel} className="btn btn--danger" href={`tel:${l.tel}`}>
            <PhoneIcon /> {l.label} 전화하기
          </a>
        ))}
      </div>
      <h3>대응 매뉴얼</h3>
      <ol className="manual">
        <li>어르신의 안전이 먼저입니다. 응급이면 바로 119에 전화해 주세요.</li>
        <li>자해·자살 이야기가 나오면 혼자 판단하지 말고 109에 연결해 주세요.</li>
        <li>약 복용, 돈 문제, 법률 문제는 대신 판단하거나 처리하지 않습니다. 의사·약사·전문기관에 확인하시도록 안내해 주세요.</li>
        <li>비밀번호와 인증번호는 어르신이 직접 입력하시게 하고, 대신 입력하지 않습니다.</li>
        <li>신체 접촉이 필요한 돌봄은 하지 않습니다.</li>
        <li>상황이 정리되면 운영팀에 알려 주세요.</li>
      </ol>
      <button type="button" className="btn btn--secondary btn--block" onClick={onClose}>
        닫기
      </button>
    </Dialog>
  )
}
