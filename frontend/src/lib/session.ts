// 가입 후 elderId를 이 기기에 기억한다 (탭을 닫아도 초대코드를 다시 넣지 않게).
// elderId는 식별용 키일 뿐, 이름·연락처는 저장하지 않는다.
const KEY = 'eumon.elderId'

export function getElderId(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function setElderId(id: string) {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* 저장이 안 되면 이번 방문 동안만 쓴다 */
  }
}

export function clearElderId() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* 무시 */
  }
}
