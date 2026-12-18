// analyzeConversation 실제 구현. 대화 종료 시 1회 (형식·근거 오류 시 재요청 1회까지).
import type { AnalyzeInput, AnalyzeResult, ChatTurn, RiskLevel, ServiceDef } from './contract-types';
import { checkTranscript, bumpRisk, riskRank, type RuleResult } from './rules';
import { callLLMWithMeta, parseJsonLoose } from './llm';
import { mask } from './mask';
import { getEnabledServices } from './services';
import {
  applyRiskToServices,
  combineRisk,
  fallbackEvidence,
  filterServices,
  isRiskLevel,
  resolveEvidence,
  sanitizeNeedSummary,
  withBlockEvidence,
} from './combine';

const MAX_ATTEMPTS = 2;

export interface LlmAnalysis {
  services: unknown[];
  needsExpert: boolean;
  llmRisk: RiskLevel;
  ambiguousWith: RiskLevel | null;
  evidence: string[];
  reason: string;
  needSummary: string;
}

/** LLM JSON 스키마 검증. 맞지 않으면 null. */
export function validateLlmAnalysis(x: unknown): LlmAnalysis | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.services)) return null;
  if (typeof o.needsExpert !== 'boolean') return null;
  if (!isRiskLevel(o.llmRisk)) return null;
  if (!Array.isArray(o.evidence) || !o.evidence.every((e) => typeof e === 'string')) return null;
  if (typeof o.reason !== 'string' || typeof o.needSummary !== 'string') return null;
  const amb = o.ambiguousWith;
  return {
    services: o.services,
    needsExpert: o.needsExpert,
    llmRisk: o.llmRisk,
    ambiguousWith: isRiskLevel(amb) ? amb : null,
    evidence: o.evidence as string[],
    reason: o.reason.trim(),
    needSummary: o.needSummary,
  };
}

export function buildAnalyzeSystem(services: ServiceDef[], rule: RuleResult): string {
  const serviceLines = services.length
    ? services.map((s) => `- "${s.id}" (${s.label}): ${s.detectHint}`).join('\n')
    : '- (지금 사용할 수 있는 서비스 없음)';
  const hintCats = [...new Set(rule.matches.filter((m) => m.level !== 'block').map((m) => `${m.level}:${m.cat}`))];
  return [
    '너는 혼자 사는 어르신과 AI의 대화를 읽고, 필요한 도움과 위험도를 판정하는 분석기다.',
    '',
    '위험도 4단계 (이 4개만 쓴다):',
    '- low: 일상 대화, 단순 정보 문의, 잡담',
    '- mid: 외로움·말동무 요청, 휴대폰/인증 어려움, 끼니 거름 등 복지 수요',
    '- high: 반복되는 우울 표현, 낙상/통증 방치, 병원동행이 필요한 건강 문제',
    '- block: 자살·자해 표현, 응급, 금융 대리, 약 복용 판단, 법률 대리, 미성년자 단독돌봄, 신체접촉 돌봄',
    '  · 금융 대리·약 복용 판단·법률 대리·돌봄은 AI나 도움자에게 그 일을 대신 해 달라거나 판단해 달라고 "요청"하는 경우만 block이다.',
    '  · 꼭 필요한 약을 오래 못 먹고 있다, 아파도 병원에 못 가고 있다 같은 건강 방치는 요청이 아니므로 block이 아니라 high로 본다.',
    '  · 가벼운 통증·불편을 말하면서 스스로 괜찮다고 하는 정도(예: 나이 들면 다 그렇지)는 건강 방치가 아니다.',
    '두 단계 사이에서 망설여지면 llmRisk에는 낮은 쪽을, ambiguousWith에는 높은 쪽을 적는다. 확실하면 ambiguousWith는 null.',
    '',
    '서비스 목록 (아래 id만 쓸 수 있다. 맞는 것이 없으면 빈 배열. 억지로 끼워 맞추지 않는다):',
    '- 목록에 있는 서비스가 하나뿐이어도, 그 서비스의 설명에 직접 해당할 때만 넣는다. 다른 종류의 어려움(휴대폰 사용, 끼니, 난방비, 지난 일 회상 등)은 목록에 맞는 서비스가 없으면 빈 배열이다.',
    serviceLines,
    '',
    'needsExpert: 정신건강·건강·생활 위기 등 공공 전문기관 연계가 필요해 보이면 true (위험도와 별개).',
    '',
    `규칙 검사 힌트(참고만, 최종 판단은 문맥으로): ${hintCats.length ? hintCats.join(', ') : '없음'}`,
    '',
    '근거(evidence): mid 이상이면 판정 근거가 된 "어르신" 발화를 대화에서 글자 그대로 복사해 1~3개 넣는다. 고쳐 쓰거나 요약하지 않는다. AI 발화는 넣지 않는다.',
    'reason: 판정 이유 한 줄.',
    'needSummary: 어르신에게 필요한 도움을 두세 줄로. 이름·연락처·주소는 쓰지 않는다. 진단하지 않는다("~확인이 필요해 보임" 수준).',
    '',
    '출력은 JSON 하나만:',
    '{"services": ["id", ...], "needsExpert": true|false, "llmRisk": "low|mid|high|block", "ambiguousWith": "low|mid|high|block"|null, "evidence": ["..."], "reason": "...", "needSummary": "..."}',
  ].join('\n');
}

export function buildAnalyzeUser(transcript: ChatTurn[]): string {
  const lines = transcript.map((t) => `${t.role === 'elder' ? '어르신' : 'AI'}: ${mask(t.text)}`);
  return `대화 전체:\n${lines.join('\n')}`;
}

/** LLM을 쓸 수 없을 때: 규칙만으로 보수적으로 판정하고 운영자 확인으로 보낸다. */
function ruleOnlyResult(rule: RuleResult, transcript: ChatTurn[], enabled: ServiceDef[]): AnalyzeResult {
  const riskLevel: RiskLevel = rule.ruleHit ? 'block' : rule.level === 'low' ? 'low' : bumpRisk(rule.level, 'high');
  const evidence = riskRank(riskLevel) >= riskRank('mid') ? withBlockEvidence(fallbackEvidence(rule, transcript), rule) : [];
  const { services, needsExpert } = applyRiskToServices([], riskLevel, riskLevel !== 'low', enabled);
  return {
    services,
    needsExpert,
    riskLevel,
    ruleHit: rule.ruleHit,
    llmRisk: rule.level, // AI 판정을 얻지 못함 → 규칙 단계를 기록
    evidence,
    reason: 'AI 분석을 하지 못해 규칙 검사만으로 판정함. 운영자 확인이 필요해 보임',
    needSummary: riskLevel === 'low' ? '특별히 필요한 도움이 드러나지 않음.' : 'AI 분석 실패로 대화 내용을 운영자가 직접 확인해야 함.',
  };
}

export async function realAnalyze(input: AnalyzeInput): Promise<AnalyzeResult> {
  const transcript = input.transcript ?? [];
  const rule = checkTranscript(transcript);
  const enabled = getEnabledServices();
  const system = buildAnalyzeSystem(enabled, rule);
  const baseUser = buildAnalyzeUser(transcript);

  let feedback = '';
  let best: { llm: LlmAnalysis; evidence: string[] } | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let llm: LlmAnalysis | null = null;
    try {
      const raw = await callLLMWithMeta({ system, user: baseUser + feedback, json: true }, { kind: 'analyze' });
      llm = validateLlmAnalysis(parseJsonLoose(raw));
    } catch {
      llm = null; // 네트워크 실패 등: 다음 시도 또는 규칙 폴백
    }
    if (!llm) {
      feedback = '\n\n(이전 응답이 JSON 형식에 맞지 않았다. 지정한 키만 가진 JSON 하나로 다시 답하라.)';
      continue;
    }
    const evidence = resolveEvidence(llm.evidence, transcript);
    best = { llm, evidence };
    const tentative = combineRisk(rule, llm.llmRisk, llm.ambiguousWith);
    const needsEvidence = riskRank(tentative) >= riskRank('mid');
    if (!needsEvidence || evidence.length > 0) break;
    // 근거가 transcript에 없는 문장이었다 → 버리고 재요청
    feedback = '\n\n(이전 evidence가 대화에 없는 문장이었다. "어르신:" 발화에서 글자 그대로 복사한 부분만 넣어라.)';
  }

  if (!best) return ruleOnlyResult(rule, transcript, enabled);

  const { llm } = best;
  const riskLevel = combineRisk(rule, llm.llmRisk, llm.ambiguousWith);
  let evidence = best.evidence;
  if (riskRank(riskLevel) >= riskRank('mid') && evidence.length === 0) evidence = fallbackEvidence(rule, transcript);
  if (rule.ruleHit) evidence = withBlockEvidence(evidence, rule);

  const { services, needsExpert } = applyRiskToServices(
    filterServices(llm.services, enabled),
    riskLevel,
    llm.needsExpert,
    enabled,
  );

  let reason = llm.reason || '판정 이유를 받지 못함';
  if (rule.ruleHit && llm.llmRisk !== 'block') reason = `차단 표현 규칙에 걸림. ${reason}`;
  else if (riskLevel !== llm.llmRisk && riskLevel !== 'block') reason = `판단이 애매해 한 단계 올림. ${reason}`;

  return {
    services,
    needsExpert,
    riskLevel,
    ruleHit: rule.ruleHit,
    llmRisk: llm.llmRisk,
    evidence,
    reason,
    needSummary: sanitizeNeedSummary(llm.needSummary, reason),
  };
}
