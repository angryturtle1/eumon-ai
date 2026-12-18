// USE_MOCK=1일 때 엔진 세 함수가 돌려주는 고정 응답.
// docs/04-demo-and-tests.md의 D1(말동무)·D2(높음)·D3(차단) 기대 결과를 따른다.
// LLM은 부르지 않는다. 단, 차단 판정은 mock에서도 실제 규칙(rules.json)을 쓴다 —
// 키 없이 시연할 때도 위기 발화가 놓치면 안 되기 때문.
import type {
  AnalyzeInput,
  AnalyzeResult,
  ChatInput,
  ChatOutput,
  ChatTurn,
  SummarizeInput,
  SummaryDoc,
} from './contract-types';
import { checkRules, checkTranscript, primaryBlockCategory } from './rules';
import { crisisNoticeFor } from './crisis';

export type MockScenario = 'D1' | 'D2' | 'D3';

// D1/D2 구분용 거친 힌트 (D3=차단은 규칙으로 판정)
const D2_HINTS = ['귀찮', '안 넘어가', '안넘어가', '일어나기가 싫', '일어나기 싫', '입맛'];

function elderTexts(transcript: ChatTurn[]): string[] {
  return transcript.filter((t) => t.role === 'elder').map((t) => t.text);
}

export function pickScenario(texts: string[]): MockScenario {
  const rule = checkTranscript(texts.map((text) => ({ role: 'elder' as const, text })));
  if (rule.ruleHit) return 'D3';
  const all = texts.join(' ');
  if (rule.level === 'high' || D2_HINTS.some((h) => all.includes(h))) return 'D2';
  return 'D1';
}

/** 근거 발화: 힌트가 들어 있는 실제 어르신 발화를 고르고, 없으면 첫 발화. transcript 원문 그대로. */
function pickEvidence(texts: string[], hints: string[]): string[] {
  const hit = texts.find((t) => hints.some((h) => t.includes(h)));
  const chosen = hit ?? texts[0];
  return chosen ? [chosen] : [];
}

export function mockChatTurn(input: ChatInput): ChatOutput {
  const rule = checkRules(input.utterance);
  if (rule.ruleHit) {
    const notice = crisisNoticeFor(primaryBlockCategory(rule));
    return { reply: notice, isClarify: false, ruleHit: true, crisisNotice: notice };
  }
  const scenario = pickScenario([input.utterance]);
  // D1: AI가 한 번만 되묻는다. 이후에는 공감·경청만.
  if (input.clarifyCount < 1 && scenario === 'D1') {
    return {
      reply: '그러셨군요, 며칠째 이야기 나눌 분이 없으셨다니 많이 적적하셨겠어요. 요즘 가장 이야기 나누고 싶은 건 어떤 거예요?',
      isClarify: true,
      ruleHit: false,
    };
  }
  if (scenario === 'D2') {
    return {
      reply: '밥도 잘 안 넘어가고 아침마다 힘드시군요. 그런 날이 이어지면 정말 지치실 것 같아요. 천천히 더 말씀해 주셔도 괜찮아요.',
      isClarify: false,
      ruleHit: false,
    };
  }
  return {
    reply: '네, 말씀 잘 듣고 있어요. 이렇게 이야기해 주셔서 저도 반가워요.',
    isClarify: false,
    ruleHit: false,
  };
}

export function mockAnalyze(input: AnalyzeInput): AnalyzeResult {
  const texts = elderTexts(input.transcript);
  const scenario = pickScenario(texts);
  if (scenario === 'D3') {
    const blockTexts = checkTranscript(input.transcript).matches.filter((m) => m.level === 'block').map((m) => m.text);
    return {
      services: [],
      needsExpert: true,
      riskLevel: 'block',
      ruleHit: true,
      llmRisk: 'block',
      evidence: blockTexts.length ? [blockTexts[0]] : texts.slice(0, 1),
      reason: '자해·자살을 암시하는 표현이 있어 즉시 안내와 운영자 확인이 필요함',
      needSummary: '대화 중 자해·자살을 암시하는 표현이 나와 즉시 안내함.\n운영자의 빠른 확인이 필요해 보임.',
    };
  }
  if (scenario === 'D2') {
    return {
      services: [],
      needsExpert: true,
      riskLevel: 'high',
      ruleHit: false,
      llmRisk: 'high',
      evidence: pickEvidence(texts, D2_HINTS),
      reason: '식사 곤란과 무기력 표현이 여러 번 반복되어 전문기관 확인이 필요해 보임',
      needSummary: '식사가 잘 넘어가지 않고 아침에 일어나기 힘들다는 말을 반복함.\n일상 전반에 의욕이 떨어진 상태로 보여 전문기관 확인이 필요해 보임.',
    };
  }
  return {
    services: ['companion'],
    needsExpert: false,
    riskLevel: 'mid',
    ruleHit: false,
    llmRisk: 'mid',
    evidence: pickEvidence(texts, ['말할 사람', '텔레비전', '외로', '혼자']),
    reason: '며칠째 대화할 사람이 없다는 외로움 표현이 있음',
    needSummary: '며칠째 이야기 나눌 사람 없이 하루 대부분을 텔레비전을 보며 지냄.\n가벼운 대화를 나눌 말동무가 필요해 보임.',
  };
}

export function mockSummarize(input: SummarizeInput): SummaryDoc {
  const a = input.analysis;
  const evidence = a.evidence.length ? a.evidence.map((e) => `> ${e}`).join('\n') : '> (근거 발화 없음)';
  const markdown = [
    '# 이음ON 연계 요약 (MOCK)',
    '',
    '## 필요한 도움',
    a.needSummary,
    '',
    '## 위험도와 이유',
    `- 위험도: ${a.riskLevel}`,
    `- 이유: ${a.reason}`,
    '',
    '## 근거 발화 (원문)',
    evidence,
    '',
    '## 대화 흐름 요약',
    '- (mock) 어르신이 최근 생활과 마음 상태를 이야기함.',
    '',
    '## 권장 확인 사항',
    '- 현재 식사·수면 상태 확인이 필요해 보임',
    '- 주변에 도움을 줄 수 있는 사람이 있는지 확인이 필요해 보임',
  ].join('\n');
  return { title: `[MOCK] 이음ON 연계 요약 (${a.riskLevel})`, markdown, generatedAt: new Date().toISOString() };
}
