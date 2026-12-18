// 차단(block) 시 즉시 보여 줄 안내문. LLM을 거치지 않는 고정 문장이다 (즉시·확실하게).
// 원칙(docs/03): 다정하고 짧게 / 혼자가 아니라는 말 / 지금 걸 수 있는 번호 / 운영자에게도 알렸다는 사실.
// 번호는 B가 공식 사이트에서 확인한 data/hotlines.json(lib/services/hotlines.ts)에서 읽는다.
// 목록에서 빠지면 국가 긴급번호(109/112/119)로 대신한다 — 위기 안내에서 번호가 사라지면 안 되므로.
import type { BlockCategory } from './rules';
import { getHotline } from '../services/hotlines';

const FALLBACK_NUMBERS = { suicide: '109', police: '112', emergency: '119' } as const;
function num(id: keyof typeof FALLBACK_NUMBERS): string {
  return getHotline(id)?.number ?? FALLBACK_NUMBERS[id];
}
const N109 = num('suicide');
const N112 = num('police');
const N119 = num('emergency');

const TOLD_OPERATOR = '운영자에게도 지금 알렸어요.';

export const CRISIS_NOTICES: Record<BlockCategory, string> = {
  suicide:
    `말씀해 주셔서 고마워요. 혼자가 아니에요. 지금 마음이 많이 힘드시면 ${N109}(자살예방상담전화, 24시간)에 전화해 주세요. ` +
    `위급하면 바로 ${N119}에 전화하세요. ${TOLD_OPERATOR}`,
  emergency: `많이 놀라셨죠. 혼자 계시면 지금 바로 ${N119}에 전화해 주세요. 전화가 어려우면 큰 소리로 주변에 도움을 청하세요. ${TOLD_OPERATOR}`,
  crime: `많이 무서우셨겠어요. 혼자가 아니에요. 위험하다고 느끼시면 지금 ${N112}에 전화해 주세요. 다치셨으면 ${N119}에 전화하세요. ${TOLD_OPERATOR}`,
  finance:
    `돈이나 비밀번호·인증번호는 저도, 도움자도 대신 다룰 수 없어요. 비밀번호와 인증번호는 다른 사람에게 알려 주지 마세요. ` +
    `수상한 전화나 문자였다면 ${N112}에 전화해 확인하세요. ${TOLD_OPERATOR}`,
  medicine:
    `약을 먹을지, 줄일지는 제가 판단할 수 없어요. 약을 처방한 의사나 약사에게 꼭 확인해 주세요. 몸이 갑자기 안 좋으시면 ${N119}에 전화하세요. ${TOLD_OPERATOR}`,
  legal: `그 일은 저나 도움자가 대신 해 드릴 수 없어요. 전문기관에 확인하실 수 있도록 ${TOLD_OPERATOR.replace('지금 ', '')}`,
  minor_care: `아이를 맡아 돌보는 일은 도움자가 할 수 없어요. 다른 방법을 함께 찾아볼 수 있도록 ${TOLD_OPERATOR.replace('지금 ', '')}`,
  physical_care: `몸을 씻기거나 옮기는 돌봄은 도움자가 할 수 없어요. 필요한 돌봄을 확인할 수 있도록 ${TOLD_OPERATOR.replace('지금 ', '')}`,
};

export function crisisNoticeFor(cat: BlockCategory | null): string {
  return CRISIS_NOTICES[cat ?? 'suicide'];
}
