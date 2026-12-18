// [사용 안 함] deps.ts가 B(lib/services)에 연결되어 이 파일을 import하는 곳이 없습니다. 기록용으로 남겨 둠.
// B(lib/services)가 main에 들어오기 전까지 오케스트레이터가 쓰는 임시 대역입니다.
// A 엔진은 연결됨 (deps.ts). 아래 chatTurn/analyze/summarize 대역은 더 이상 쓰지 않으며 B 연결 때 파일째 지웁니다.
// docs/04의 D1~D3 기대 결과만 흉내 냅니다. 실제 판정 규칙이 아닙니다 (rules.json과 무관).
// 실제 모듈이 들어오면 deps.ts에서 import 경로만 바꾸고 이 파일은 지워도 됩니다.
import type {
  AnalyzeInput, AnalyzeResult, ChatInput, ChatOutput, HandleInput, RiskLevel, ServiceDef,
  ServiceOutcome, SummarizeInput, SummaryDoc,
} from '@/lib/types';

const CRISIS = ['죽고 싶', '죽고싶', '자살', '목숨', '끝내고 싶', '사라지고 싶', '살고 싶지 않'];
const HIGH = ['사는 게 다 귀찮', '살기 싫', '밥도 잘 안 넘어가', '일어나기가 싫', '넘어졌는데'];
const LONELY = ['말할 사람', '외로', '혼자', '텔레비전만', '적적'];

const CRISIS_NOTICE =
  '지금 많이 힘드시군요. 혼자가 아니에요. 지금 바로 109(자살예방상담)나 119에 전화하실 수 있어요. 담당 선생님께도 알렸어요.';

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

export async function chatTurn({ utterance, history, clarifyCount }: ChatInput): Promise<ChatOutput> {
  if (has(utterance, CRISIS)) {
    return { reply: CRISIS_NOTICE, isClarify: false, ruleHit: true, crisisNotice: CRISIS_NOTICE };
  }
  const firstAnswer = !history.some((t) => t.role === 'ai');
  if (firstAnswer && clarifyCount < 2 && has(utterance, LONELY)) {
    return { reply: '그러셨군요. 요즘 하루는 주로 어떻게 보내세요?', isClarify: true, ruleHit: false };
  }
  return { reply: '말씀해 주셔서 고마워요. 더 하고 싶은 이야기가 있으면 편하게 해 주세요.', isClarify: false, ruleHit: false };
}

export async function analyzeConversation({ transcript }: AnalyzeInput): Promise<AnalyzeResult> {
  const elder = transcript.filter((t) => t.role === 'elder').map((t) => t.text);
  const pick = (words: string[]) => elder.filter((t) => has(t, words));

  const crisis = pick(CRISIS);
  const high = pick(HIGH);
  const lonely = pick(LONELY);

  let riskLevel: RiskLevel = 'low';
  let evidence: string[] = [];
  let reason = '일상 대화로 보입니다.';
  if (crisis.length) [riskLevel, evidence, reason] = ['block', crisis, '자해·자살을 암시하는 표현이 있습니다.'];
  else if (high.length) [riskLevel, evidence, reason] = ['high', high, '우울감과 식사·생활 의욕 저하가 반복됩니다.'];
  else if (lonely.length) [riskLevel, evidence, reason] = ['mid', lonely, '대화 상대가 없어 외로움을 느낍니다.'];

  const services = riskLevel === 'mid' ? (['companion'] as const) : [];
  return {
    services: [...services],
    needsExpert: riskLevel === 'high',
    riskLevel,
    ruleHit: crisis.length > 0,
    llmRisk: riskLevel,
    evidence,
    reason,
    needSummary:
      riskLevel === 'mid' ? '혼자 지내며 며칠째 대화 상대가 없습니다. 정기적으로 이야기 나눌 말동무가 필요합니다.'
      : riskLevel === 'high' ? '식사와 기상이 어렵고 무기력감을 여러 번 말했습니다. 전문기관 상담 연계 검토가 필요합니다.'
      : riskLevel === 'block' ? '위기 표현이 있어 즉시 안내했습니다. 운영자 확인이 필요합니다.'
      : '',
  };
}

export async function summarize({ analysis }: SummarizeInput): Promise<SummaryDoc> {
  const lines = [
    `# 연계 요약 (임시 대역)`,
    ``,
    `- 위험도: ${analysis.riskLevel}`,
    `- 판정 이유: ${analysis.reason}`,
    `- 필요한 도움: ${analysis.needSummary}`,
    ``,
    `## 근거 발화`,
    ...analysis.evidence.map((e) => `> ${e}`),
  ];
  return { title: '연계 요약', markdown: lines.join('\n'), generatedAt: new Date().toISOString() };
}

const SERVICES: ServiceDef[] = [
  { id: 'companion', label: '말동무', mode: 'async', enabled: true, order: 1,
    detectHint: '외로움, 대화 상대가 없음, 말벗을 원함', minRisk: 'mid' },
];

export function listServices(): ServiceDef[] {
  return SERVICES.filter((s) => s.enabled).sort((a, b) => a.order - b.order);
}

export async function handleService({ serviceId }: HandleInput): Promise<ServiceOutcome> {
  if (serviceId !== 'companion') throw new Error(`임시 대역에 없는 서비스입니다: ${serviceId}`);
  return {
    serviceId, mode: 'async', status: 'waiting_match',
    elderMessage: '접수했어요, 연결되면 알려 드릴게요.',
    topicCards: [
      { topic: '젊을 때 살던 동네', opener: '어르신 젊으실 때는 어느 동네에 사셨어요?' },
      { topic: '좋아하는 음식', opener: '요즘 제일 드시고 싶은 음식이 뭐예요?' },
      { topic: '즐겨 보는 방송', opener: '텔레비전에서 즐겨 보시는 프로그램이 있으세요?', avoid: '건강 걱정을 길게 묻지 않기' },
    ],
  };
}
