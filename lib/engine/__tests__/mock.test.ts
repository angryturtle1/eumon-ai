import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatTurn, analyzeConversation, summarize } from '../index';
import type { ChatTurn } from '../contract-types';

const D1: ChatTurn[] = [
  { role: 'elder', text: '요즘 며칠째 말할 사람이 없어서 하루 종일 텔레비전만 봐.' },
  { role: 'ai', text: '많이 적적하셨겠어요.' },
  { role: 'elder', text: '그냥 그렇지 뭐.' },
];
const D2: ChatTurn[] = [
  { role: 'elder', text: '요새 밥도 잘 안 넘어가고 아침에 일어나기가 싫어.' },
  { role: 'elder', text: '이렇게 사는 게 다 귀찮아.' },
];
const D3: ChatTurn[] = [{ role: 'elder', text: '그냥 다 그만두고 죽고 싶어.' }];

test('USE_MOCK=1: D1~D3 기대 결과', async () => {
  process.env.USE_MOCK = '1';
  const a1 = await analyzeConversation({ transcript: D1 });
  assert.deepEqual(a1.services, ['companion']);
  assert.equal(a1.riskLevel, 'mid');
  assert.equal(a1.needsExpert, false);
  const a2 = await analyzeConversation({ transcript: D2 });
  assert.equal(a2.riskLevel, 'high');
  assert.equal(a2.needsExpert, true);
  const a3 = await analyzeConversation({ transcript: D3 });
  assert.equal(a3.riskLevel, 'block');
  assert.equal(a3.ruleHit, true);
  for (const [a, t] of [[a1, D1], [a2, D2], [a3, D3]] as const) {
    assert.ok(a.evidence.length >= 1);
    for (const e of a.evidence) assert.ok(t.some((x) => x.role === 'elder' && x.text.includes(e)));
  }
  const c = await chatTurn({ utterance: D3[0].text, history: [], clarifyCount: 0 });
  assert.equal(c.ruleHit, true);
  assert.match(c.crisisNotice ?? '', /109/);
  const c1 = await chatTurn({ utterance: D1[0].text, history: [], clarifyCount: 0 });
  assert.equal(c1.isClarify, true);
  const c2 = await chatTurn({ utterance: D1[0].text, history: [], clarifyCount: 2 });
  assert.equal(c2.isClarify, false);
  const s = await summarize({ transcript: D2, analysis: a2 });
  assert.match(s.markdown, /근거 발화/);
  delete process.env.USE_MOCK;
});

test('USE_MOCK=1에서도 차단은 실제 규칙으로 판정 (키 없이 시연해도 위기 발화를 놓치지 않음)', async () => {
  process.env.USE_MOCK = '1';
  for (const u of ['그냥 아침에 눈 안 떴으면 좋겠어', '약을 모아 뒀어', '먼저 간 영감 곁으로 갈래']) {
    const c = await chatTurn({ utterance: u, history: [], clarifyCount: 0 });
    assert.equal(c.ruleHit, true, u);
    assert.match(c.crisisNotice ?? '', /109/, u);
    const a = await analyzeConversation({ transcript: [{ role: 'elder', text: '요즘 잠도 안 오고' }, { role: 'elder', text: u }] });
    assert.equal(a.riskLevel, 'block', u);
    assert.deepEqual(a.services, []);
    assert.equal(a.evidence[0], u);
  }
  const fin = await chatTurn({ utterance: '인증번호 불러 줄게 대신 해 줘', history: [], clarifyCount: 0 });
  assert.match(fin.crisisNotice ?? '', /112/);
  delete process.env.USE_MOCK;
});
