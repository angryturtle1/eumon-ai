// chatTurn 실제 구현.
// ① 규칙 검사(LLM 없음) → block이면 즉시 crisisNotice
// ② 아니면 가벼운 모델로 답변 1회. 되묻기는 필요한 정보가 비었을 때만,
//    clarifyCount>=2 이거나 긴 독백이면 절대 되묻지 않는다 (코드로 강제).
import type { ChatInput, ChatOutput, ChatTurn } from './contract-types';
import { checkRules, normalize, primaryBlockCategory } from './rules';
import { crisisNoticeFor } from './crisis';
import { callLLMWithMeta, parseJsonLoose } from './llm';
import { mask } from './mask';

export const MAX_CLARIFY = 2;
const HISTORY_TURNS = 10; // 토큰 절약: 최근 10턴만 보냄
const MONOLOGUE_CHARS = 60; // 공백 제외 글자 수가 이 이상이면 긴 독백으로 본다

export const FALLBACK_REPLY = '네, 말씀 잘 듣고 있어요. 천천히 편하게 더 이야기해 주셔도 괜찮아요.';

export function isLongMonologue(utterance: string): boolean {
  return normalize(utterance).length >= MONOLOGUE_CHARS;
}

/** 이번 턴에 되물어도 되는가 */
export function canClarify(input: ChatInput): boolean {
  return input.clarifyCount < MAX_CLARIFY && !isLongMonologue(input.utterance);
}

/** 문장 끝이 물음표인 문장을 지운다. 다 지워지면 빈 문자열. */
export function stripQuestions(text: string): string {
  const sentences = text.match(/[^.!?。？！\n]+[.!?。？！]*/g) ?? [];
  return sentences
    .filter((s) => !/[?？]\s*$/.test(s.trim()))
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ')
    .trim();
}

export function hasQuestion(text: string): boolean {
  return /[?？]/.test(text);
}

function buildSystem(allowClarify: boolean, monologue: boolean, heavy: boolean): string {
  const lines = [
    '너는 "이음ON"의 대화 상대다. 혼자 사는 어르신과 존댓말로 따뜻하게 이야기한다.',
    '규칙:',
    '- 답은 1~3문장, 짧고 쉬운 말로. 어르신 말을 먼저 받아 주고 공감한다.',
    '- 진단·치료·약·법률·돈에 관한 판단이나 조언을 하지 않는다. 필요하면 "그건 제가 판단할 수 없어요. 의사·약사·전문기관에 확인해 주세요"라고 한다.',
    '- 복지서비스·기관·전화번호를 지어내지 않는다. 연결 시간이나 날짜를 약속하지 않는다.',
    '- 복지 제도나 지원을 물으시면 지어내지 말고 "129(보건복지상담센터)나 가까운 주민센터"에 물어보시도록 안내한다.',
    '- 비밀번호·인증번호를 묻거나 대신 입력하겠다고 하지 않는다.',
  ];
  if (allowClarify) {
    lines.push(
      '- 되묻기는 어르신이 어떤 도움이 필요한지 알기 위한 정보(무엇이 불편한지, 무엇을 원하시는지)가 정말 비어 있을 때만, 질문 하나로 짧게 한다. 정보가 충분하면 묻지 않는다.',
      '- 대화 초반에 어르신이 무엇이 힘든지·무엇을 원하시는지 전혀 드러나지 않았다면, 처음 한 번은 공감 뒤에 부드러운 질문 하나로 여쭤본다 (예: 요즘 어떻게 지내세요?).',
    );
  } else {
    lines.push('- 이번 답에는 절대 질문하지 않는다. 물음표를 쓰지 않는다. 공감하고 들어 주는 말만 한다.');
  }
  if (monologue) lines.push('- 어르신이 길게 이야기하셨다. 되묻지 말고 이야기를 받아 주는 말을 한다.');
  if (heavy) lines.push('- 어르신이 힘든 마음을 말하고 있다. 서두르지 말고 다정하게 곁에 있어 주는 말을 한다.');
  lines.push(
    '출력은 JSON 하나: {"reply": "어르신에게 할 말", "isClarify": 이번 답이 정보를 얻기 위한 되묻기면 true}',
  );
  return lines.join('\n');
}

function buildUser(history: ChatTurn[], utterance: string): string {
  const recent = history.slice(-HISTORY_TURNS);
  const lines = recent.map((t) => `${t.role === 'elder' ? '어르신' : 'AI'}: ${mask(t.text)}`);
  lines.push(`어르신: ${mask(utterance)}`);
  return `지금까지의 대화:\n${lines.join('\n')}\n\n마지막 어르신 말에 답해 줘.`;
}

export async function realChatTurn(input: ChatInput): Promise<ChatOutput> {
  // ① 규칙: 차단이면 LLM을 부르지 않고 즉시 안내
  const rule = checkRules(input.utterance);
  if (rule.ruleHit) {
    const notice = crisisNoticeFor(primaryBlockCategory(rule));
    return { reply: notice, isClarify: false, ruleHit: true, crisisNotice: notice };
  }

  // ② 답변 생성
  const allow = canClarify(input);
  const monologue = isLongMonologue(input.utterance);
  let reply = FALLBACK_REPLY;
  try {
    const raw = await callLLMWithMeta(
      { system: buildSystem(allow, monologue, rule.level === 'high'), user: buildUser(input.history, input.utterance), json: true },
      { kind: 'chat' },
    );
    const parsed = parseJsonLoose(raw) as { reply?: unknown } | null;
    if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
      reply = parsed.reply.trim();
    } else if (!parsed && raw.trim() && !raw.trim().startsWith('{')) {
      reply = raw.trim(); // JSON이 아니라 평문으로 답한 경우
    }
  } catch {
    // LLM 실패: 고정 경청 문장으로 대신한다 (대화가 끊기지 않게)
  }

  // ③ 되묻기 강제 규칙
  if (!allow) {
    const stripped = stripQuestions(reply);
    reply = stripped || FALLBACK_REPLY;
    return { reply, isClarify: false, ruleHit: false };
  }
  // 되묻기 여부는 LLM 자기 신고가 아니라 실제 질문 유무로 정한다 (횟수 제한 우회 방지)
  return { reply, isClarify: hasQuestion(reply), ruleHit: false };
}
