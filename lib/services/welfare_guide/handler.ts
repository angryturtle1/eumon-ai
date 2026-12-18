import type { HandleInput, ServiceOutcome, WelfareService } from '@/lib/types';
import { searchWelfare } from './search';

// 공식 복지서비스 안내: 바로 답함(instant). LLM 호출 없음. 어떤 경우에도 throw하지 않음.
// 수급 자격을 확정하지 않고, 데이터에 없는 제도·번호는 내보내지 않는다.

export const WELFARE_MESSAGE = '이런 제도가 있어요. 대상인지 확인해 보시면 좋겠어요.';
export const WELFARE_EMPTY_MESSAGE = '지금 바로 알려 드릴 제도를 찾지 못했어요.';
export const WELFARE_NOTICE =
  '대상인지 확인해 볼 서비스입니다. 자격 조건과 문의처를 함께 확인하세요.';
export const WELFARE_FALLBACK = '129와 주민센터에 문의해 보세요.';

function searchText(input: HandleInput): string {
  const need = input?.analysis?.needSummary ?? '';
  const elder = (input?.transcript ?? [])
    .filter((t) => t?.role === 'elder' && typeof t.text === 'string')
    .map((t) => t.text)
    .join('\n');
  return `${need}\n${elder}`;
}

export async function handle(input: HandleInput): Promise<ServiceOutcome> {
  let services: WelfareService[] = [];
  try {
    services = searchWelfare(searchText(input));
  } catch {
    services = [];
  }

  if (services.length === 0) {
    return {
      serviceId: 'welfare_guide',
      mode: 'instant',
      status: 'answered',
      elderMessage: WELFARE_EMPTY_MESSAGE,
      fallback: WELFARE_FALLBACK,
    };
  }
  return {
    serviceId: 'welfare_guide',
    mode: 'instant',
    status: 'answered',
    elderMessage: WELFARE_MESSAGE,
    services,
    notice: WELFARE_NOTICE,
  };
}
