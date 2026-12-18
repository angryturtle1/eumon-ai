// summarize 실제 구현. 운영자가 "연계"를 누를 때만 1회 호출된다.
// 운영자가 담당 기관에 보낼 요약·분석 파일(마크다운).
// 구성: 필요한 도움 / 위험도와 이유 / 근거 발화(원문) / 대화 흐름 요약 / 권장 확인 사항
// - 근거 발화는 LLM을 거치지 않고 analysis.evidence를 그대로 넣는다 (원문 보장)
// - 기관 밖으로 나가는 문서이므로 이름·연락처·주소 패턴은 가린다
// - 진단·판단 단정 표현은 "확인이 필요해 보임" 수준으로 바꾼다
import type { RiskLevel, ServiceId, SummarizeInput, SummaryDoc } from './contract-types';
import { callLLMWithMeta, parseJsonLoose } from './llm';
import { mask } from './mask';
import { getEnabledServices } from './services';

export const RISK_KO: Record<RiskLevel, string> = { low: '낮음', mid: '중간', high: '높음', block: '차단' };

const DIAGNOSIS_TERMS =
  '우울증|우울장애|치매|알츠하이머|조현병|조울증|양극성\\s?장애|공황\\s?장애|불안\\s?장애|강박증|외상\\s?후\\s?스트레스\\s?장애|PTSD|알코올\\s?(?:중독|의존증?)|중독|섭식\\s?장애|거식증|파킨슨병?|뇌졸중|치매\\s?초기|인지\\s?장애|자살\\s?위험군';
const ASSERT_ENDINGS =
  '(?:이다|다|입니다|이에요|예요|임|이\\s?확실|으로\\s?(?:보인다|보입니다|진단|판단|판정)|로\\s?(?:보인다|보입니다|진단|판단|판정)|에\\s?걸[렸린]|을\\s?앓|를\\s?앓|증상이\\s?(?:있다|있음|있습니다)|가\\s?(?:있다|있음|있습니다)|이\\s?(?:있다|있음|있습니다))';

/** 진단·판단을 단정하는 문장을 "확인이 필요해 보임" 수준으로 바꾼다. */
export function softenDiagnosis(text: string): string {
  const termRe = new RegExp(`(${DIAGNOSIS_TERMS})\\s?${ASSERT_ENDINGS}[^.\\n]*`, 'gi');
  let out = text.replace(termRe, (_m, term: string) => `${term.replace(/\s+/g, ' ')} 관련 상태인지 전문가 확인이 필요해 보임`);
  out = out.replace(/(?:으로|로)?\s?진단(?:됨|된다|됩니다|합니다|할 수 있다)/g, ' 전문가 확인이 필요해 보임');
  out = out.replace(/(?:이|가)?\s?확실(?:하다|합니다|함)/g, ' 가능성이 있어 확인이 필요해 보임');
  return out;
}

interface LlmSummary {
  needDetail: string;
  flow: string[];
  checks: string[];
}

function validate(x: unknown): LlmSummary | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const strArr = (v: unknown) => Array.isArray(v) && v.every((s) => typeof s === 'string');
  if (typeof o.needDetail !== 'string' || !strArr(o.flow) || !strArr(o.checks)) return null;
  return { needDetail: o.needDetail, flow: o.flow as string[], checks: o.checks as string[] };
}

const SYSTEM = [
  '너는 복지 운영자가 담당 기관에 보낼 연계 요약을 쓰는 보조자다.',
  '규칙:',
  '- 대화에 나온 사실만 쓴다. 지어내지 않는다.',
  '- 진단·치료·법률·금융 판단을 단정하지 않는다. "우울증입니다" 대신 "기분 저하가 이어지는지 확인이 필요해 보임"처럼 쓴다.',
  '- 이름·연락처·주소를 쓰지 않는다. 사람은 "어르신"이라고 부른다.',
  '- 연결 시간이나 처리 결과를 약속하지 않는다. 특정 기관·전화번호를 새로 만들어 쓰지 않는다.',
  '- 짧고 건조한 보고서 말투(~함, ~보임).',
  '출력은 JSON 하나:',
  '{"needDetail": "필요한 도움 2~3문장", "flow": ["대화 흐름 요약 3~5개 항목"], "checks": ["담당 기관이 확인하면 좋을 사항 2~4개"]}',
].join('\n');

function serviceLabels(ids: ServiceId[]): string {
  const defs = new Map(getEnabledServices().map((s) => [s.id, s.label]));
  return ids.map((id) => defs.get(id) ?? id).join(', ');
}

function fallbackSummary(input: SummarizeInput): LlmSummary {
  const elderCount = input.transcript.filter((t) => t.role === 'elder').length;
  return {
    needDetail: input.analysis.needSummary,
    flow: [`어르신 발화 ${elderCount}회의 대화. 자동 요약을 만들지 못해 근거 발화와 분석 결과만 정리함.`],
    checks: ['현재 생활·건강 상태 확인이 필요해 보임', '주변에 도움을 줄 수 있는 사람이 있는지 확인이 필요해 보임'],
  };
}

export function renderSummaryMarkdown(input: SummarizeInput, s: LlmSummary, generatedAt: string): string {
  const a = input.analysis;
  const clean = (t: string) => softenDiagnosis(mask(t)).trim();
  const bullets = (xs: string[]) => xs.map(clean).filter(Boolean).map((x) => `- ${x}`).join('\n') || '- (없음)';
  const evidence = a.evidence.length
    ? a.evidence.map((e) => `> ${mask(e)}`).join('\n>\n')
    : '> (근거 발화 없음)';
  const svc = a.services.length ? serviceLabels(a.services) : '없음';

  return [
    '# 이음ON 연계 요약·분석',
    '',
    `- 작성 시각: ${generatedAt}`,
    '- 작성: 이음ON 분석 엔진 초안 → 운영자 검토 후 전달',
    '- 이 문서는 AI가 대화를 바탕으로 만든 참고 자료이며, 진단이나 판정이 아닙니다.',
    '',
    '## 1. 필요한 도움',
    clean(s.needDetail || a.needSummary),
    '',
    `- 연결된 서비스: ${svc}`,
    `- 전문기관 연계 필요: ${a.needsExpert ? '예' : '아니오'}`,
    '',
    '## 2. 위험도와 이유',
    `- 최종 위험도: **${RISK_KO[a.riskLevel]}** (${a.riskLevel})`,
    `- 규칙 검사(차단 표현): ${a.ruleHit ? '걸림' : '걸리지 않음'}`,
    `- AI 단독 판정: ${RISK_KO[a.llmRisk]} (${a.llmRisk})`,
    `- 이유: ${clean(a.reason)}`,
    '',
    '## 3. 근거 발화 (원문, 연락처·주소 등은 가림)',
    evidence,
    '',
    '## 4. 대화 흐름 요약',
    bullets(s.flow),
    '',
    '## 5. 권장 확인 사항',
    bullets(s.checks),
    '',
  ].join('\n');
}

export async function realSummarize(input: SummarizeInput): Promise<SummaryDoc> {
  const generatedAt = new Date().toISOString();
  const a = input.analysis;
  const user = [
    `분석 결과: 위험도 ${RISK_KO[a.riskLevel]}, 이유: ${a.reason}`,
    `필요한 도움(초안): ${a.needSummary}`,
    '',
    '대화 전체:',
    ...input.transcript.map((t) => `${t.role === 'elder' ? '어르신' : 'AI'}: ${mask(t.text)}`),
  ].join('\n');

  let s: LlmSummary | null = null;
  try {
    s = validate(parseJsonLoose(await callLLMWithMeta({ system: SYSTEM, user, json: true }, { kind: 'summarize' })));
  } catch {
    s = null;
  }
  const date = generatedAt.slice(0, 10);
  const head = a.services.length ? serviceLabels(a.services) : a.needsExpert ? '전문기관 연계' : '확인 요청';
  return {
    title: `[이음ON 연계 요약] 위험도 ${RISK_KO[a.riskLevel]} · ${head} · ${date}`,
    markdown: renderSummaryMarkdown(input, s ?? fallbackSummary(input), generatedAt),
    generatedAt,
  };
}
