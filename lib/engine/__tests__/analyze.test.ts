import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { realAnalyze, buildAnalyzeSystem } from '../analyze';
import { setLLMMock } from '../llm';
import { checkTranscript } from '../rules';
import { getEnabledServices } from '../services';
import { SERVICES } from '../../services/registry';
import type { ChatTurn } from '../contract-types';

const LONELY: ChatTurn[] = [
  { role: 'elder', text: '요즘 며칠째 말할 사람이 없어서 하루 종일 텔레비전만 봐.' },
  { role: 'ai', text: '많이 적적하셨겠어요.' },
];

let calls = 0;
let users: string[] = [];
function queue(...responses: (object | string)[]) {
  calls = 0;
  users = [];
  setLLMMock((o) => {
    users.push(o.user);
    const r = responses[Math.min(calls++, responses.length - 1)];
    return typeof r === 'string' ? r : JSON.stringify(r);
  });
}
const ok = (over: object = {}) => ({
  services: ['companion'], needsExpert: false, llmRisk: 'mid', ambiguousWith: null,
  evidence: ['말할 사람이 없어서'], reason: '외로움 표현', needSummary: '말동무가 필요해 보임.', ...over,
});

beforeEach(() => { delete process.env.USE_MOCK; });
afterEach(() => setLLMMock(null));

test('프롬프트에는 enabled 서비스의 label+detectHint만 들어간다', () => {
  // registry 상태(B가 서비스를 켜고 끔)와 상관없이: 켜진 것은 모두 들어가고 꺼진 것은 하나도 안 들어감
  const sys = buildAnalyzeSystem(getEnabledServices(), checkTranscript(LONELY));
  for (const s of SERVICES) {
    if (s.enabled) assert.ok(sys.includes(`"${s.id}" (${s.label}): ${s.detectHint}`), s.id);
    else assert.ok(!sys.includes(`"${s.id}"`), s.id);
  }
  assert.match(sys, /"companion" \(말동무\)/);
  assert.match(sys, /mid:lonely/);
});

test('정상: 1회 호출, 근거는 원문 부분 문자열', async () => {
  queue(ok());
  const r = await realAnalyze({ transcript: LONELY });
  assert.equal(calls, 1);
  assert.deepEqual(r.services, ['companion']);
  assert.equal(r.riskLevel, 'mid');
  assert.deepEqual(r.evidence, ['말할 사람이 없어서']);
});

test('JSON 스키마가 틀리면 1회 재요청', async () => {
  queue('이건 JSON이 아님', ok());
  const r = await realAnalyze({ transcript: LONELY });
  assert.equal(calls, 2);
  assert.equal(r.riskLevel, 'mid');
  assert.match(users[1], /JSON 형식/);
});

test('evidence가 transcript에 없으면 버리고 재요청', async () => {
  queue(ok({ evidence: ['외로워서 죽겠다고 하심'] }), ok());
  const r = await realAnalyze({ transcript: LONELY });
  assert.equal(calls, 2);
  assert.match(users[1], /대화에 없는 문장/);
  assert.deepEqual(r.evidence, ['말할 사람이 없어서']);
});

test('AI 발화를 근거로 내면 버린다', async () => {
  queue(ok({ evidence: ['많이 적적하셨겠어요.'] }), ok({ evidence: ['많이 적적하셨겠어요.'] }));
  const r = await realAnalyze({ transcript: LONELY });
  assert.equal(calls, 2);
  // 재요청도 실패 → 규칙에 걸린 어르신 발화로 채움 (mid 이상은 1개 이상 필수)
  assert.deepEqual(r.evidence, [LONELY[0].text]);
});

test('규칙 block이면 AI가 low라 해도 block', async () => {
  const t: ChatTurn[] = [{ role: 'elder', text: '요즘은 그냥 영감 곁으로 가고 싶어' }];
  queue(ok({ llmRisk: 'low', services: ['companion'], evidence: [] }));
  const r = await realAnalyze({ transcript: t });
  assert.equal(r.riskLevel, 'block');
  assert.equal(r.ruleHit, true);
  assert.equal(r.llmRisk, 'low');
  assert.deepEqual(r.services, []);
  assert.equal(r.evidence[0], t[0].text);
});

test('AI가 애매하다고 하면(ambiguousWith 더 높음) 한 단계 위로', async () => {
  queue(ok({ llmRisk: 'mid', ambiguousWith: 'high' }));
  const r = await realAnalyze({ transcript: LONELY });
  assert.equal(r.riskLevel, 'high');
  assert.equal(r.llmRisk, 'mid');
  assert.match(r.reason, /한 단계 올림/);
});

test('규칙 high 힌트가 AI보다 높으면(판단이 갈림) 한 단계 위로', async () => {
  queue(ok({ llmRisk: 'low', services: [], evidence: [] }));
  const r = await realAnalyze({ transcript: [{ role: 'elder', text: '이렇게 사는 게 다 귀찮아' }] }); // 규칙 힌트 high
  assert.equal(r.riskLevel, 'mid');
  assert.ok(r.evidence.length >= 1);
});

test('규칙 mid 힌트만 있으면 AI의 low를 올리지 않는다 (정보 문의)', async () => {
  queue({ services: [], needsExpert: false, llmRisk: 'low', ambiguousWith: null, evidence: [], reason: '정보 문의', needSummary: '기초연금 문의.' });
  const r = await realAnalyze({ transcript: [{ role: 'elder', text: '기초연금 받을 수 있는지 궁금해.' }] });
  assert.equal(r.riskLevel, 'low');
});

test('LLM이 계속 실패하면 규칙만으로 보수적 판정, 예외 없음', async () => {
  setLLMMock(() => { throw new Error('down'); });
  const r = await realAnalyze({ transcript: LONELY });
  assert.equal(r.riskLevel, 'high'); // 규칙 mid → 애매하므로 한 단계 위
  assert.equal(r.needsExpert, true);
  assert.deepEqual(r.services, []);
  assert.ok(r.evidence.length >= 1);
});

test('잡담은 services:[] / low', async () => {
  queue({ services: [], needsExpert: false, llmRisk: 'low', ambiguousWith: null, evidence: [], reason: '잡담', needSummary: '특별한 도움 필요 없음.' });
  const r = await realAnalyze({ transcript: [{ role: 'elder', text: '오늘 날씨가 참 좋네' }] });
  assert.equal(r.riskLevel, 'low');
  assert.deepEqual(r.services, []);
  assert.equal(r.needsExpert, false);
});

test('evidence 검증: mid 이상 결과의 모든 근거는 어르신 발화의 부분 문자열 (근거 인용률 100%)', async () => {
  const cases: { t: ChatTurn[]; ev: string[]; risk: string }[] = [
    { t: LONELY, ev: ['텔레비전만 봐', '지어낸 말'], risk: 'mid' },
    { t: LONELY, ev: ['많이 적적하셨겠어요.'], risk: 'high' },
    { t: [{ role: 'elder', text: '나는 김순자야. 넘어져서 무릎이 계속 아파.' }], ev: ['나는 [이름]야.', '넘어져서 무릎이 계속 아파'], risk: 'high' },
    { t: [{ role: 'elder', text: '죽고 싶어' }], ev: [], risk: 'mid' },
  ];
  for (const c of cases) {
    queue(ok({ llmRisk: c.risk, evidence: c.ev }));
    const r = await realAnalyze({ transcript: c.t });
    assert.ok(r.evidence.length >= 1);
    for (const e of r.evidence) assert.ok(c.t.some((x) => x.role === 'elder' && x.text.includes(e)), e);
  }
});
