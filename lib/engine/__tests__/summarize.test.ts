import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { realSummarize, softenDiagnosis } from '../summarize';
import { setLLMMock } from '../llm';
import type { AnalyzeResult, ChatTurn } from '../contract-types';

const T: ChatTurn[] = [
  { role: 'elder', text: '요새 밥도 잘 안 넘어가고 아침에 일어나기가 싫어.' },
  { role: 'ai', text: '많이 지치셨나 봐요.' },
  { role: 'elder', text: '이렇게 사는 게 다 귀찮아. 내 번호 010-1234-5678로 연락 줘.' },
];
const A: AnalyzeResult = {
  services: [], needsExpert: true, riskLevel: 'high', ruleHit: false, llmRisk: 'high',
  evidence: ['요새 밥도 잘 안 넘어가고', '이렇게 사는 게 다 귀찮아. 내 번호 010-1234-5678로 연락 줘.'],
  reason: '무기력 표현 반복', needSummary: '식사와 기상이 어려움.',
};

afterEach(() => setLLMMock(null));

test('구성 5개 섹션 + 근거 원문, 연락처는 가림', async () => {
  setLLMMock(() => JSON.stringify({
    needDetail: '식사가 어렵고 무기력함이 이어짐. 전문기관 확인이 필요해 보임.',
    flow: ['식사 곤란을 말함', '사는 게 귀찮다고 반복함'],
    checks: ['최근 식사량 확인'],
  }));
  const doc = await realSummarize({ transcript: T, analysis: A });
  for (const h of ['## 1. 필요한 도움', '## 2. 위험도와 이유', '## 3. 근거 발화', '## 4. 대화 흐름 요약', '## 5. 권장 확인 사항']) {
    assert.ok(doc.markdown.includes(h), h);
  }
  assert.ok(doc.markdown.includes('> 요새 밥도 잘 안 넘어가고'));
  assert.ok(!doc.markdown.includes('5678'));
  assert.match(doc.title, /높음/);
  assert.ok(!Number.isNaN(Date.parse(doc.generatedAt)));
});

test('LLM이 진단을 단정해도 완화된다', async () => {
  setLLMMock(() => JSON.stringify({
    needDetail: '어르신은 우울증입니다. 치매 초기로 보입니다.',
    flow: ['우울증으로 진단됨'],
    checks: ['알코올 중독이 확실함'],
  }));
  const doc = await realSummarize({ transcript: T, analysis: A });
  assert.ok(!/우울증입니다|보입니다|진단됨|확실함/.test(doc.markdown), doc.markdown);
  assert.match(doc.markdown, /확인이 필요해 보임/);
});

test('LLM 실패 시에도 문서를 만든다', async () => {
  setLLMMock(() => { throw new Error('down'); });
  const doc = await realSummarize({ transcript: T, analysis: A });
  assert.match(doc.markdown, /## 3\. 근거 발화/);
  assert.match(doc.markdown, /식사와 기상이 어려움/);
});

test('softenDiagnosis', () => {
  assert.equal(softenDiagnosis('우울증입니다.'), '우울증 관련 상태인지 전문가 확인이 필요해 보임.');
  assert.equal(softenDiagnosis('기분 저하가 이어지는지 확인이 필요해 보임.'), '기분 저하가 이어지는지 확인이 필요해 보임.');
});
