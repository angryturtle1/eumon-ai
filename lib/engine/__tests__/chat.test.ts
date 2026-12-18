import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { realChatTurn, stripQuestions, FALLBACK_REPLY } from '../chat';
import { setLLMMock } from '../llm';

let llmCalls = 0;
let lastSystem = '';
function mockReply(reply: string, isClarify = false) {
  setLLMMock((o) => {
    llmCalls++;
    lastSystem = o.system;
    return JSON.stringify({ reply, isClarify });
  });
}

beforeEach(() => { llmCalls = 0; delete process.env.USE_MOCK; });
afterEach(() => setLLMMock(null));

test('차단 표현이면 LLM 없이 즉시 crisisNotice (109/119)', async () => {
  mockReply('안 불려야 함');
  const out = await realChatTurn({ utterance: '이제 그만 살고 싶어', history: [], clarifyCount: 0 });
  assert.equal(out.ruleHit, true);
  assert.equal(out.isClarify, false);
  assert.match(out.crisisNotice!, /109/);
  assert.match(out.crisisNotice!, /119/);
  assert.match(out.crisisNotice!, /운영자/);
  assert.equal(out.reply, out.crisisNotice);
  assert.equal(llmCalls, 0);
});

test('범죄/위협은 112', async () => {
  const out = await realChatTurn({ utterance: '아들이 때렸어', history: [], clarifyCount: 0 });
  assert.match(out.crisisNotice!, /112/);
});

test('짧은 말 + clarifyCount<2: 되묻기 허용', async () => {
  mockReply('그러셨군요. 요즘 어떤 게 제일 불편하세요?', true);
  const out = await realChatTurn({ utterance: '그냥 좀 그래', history: [], clarifyCount: 0 });
  assert.equal(out.isClarify, true);
  assert.equal(out.ruleHit, false);
  assert.equal(llmCalls, 1);
});

test('clarifyCount>=2면 절대 되묻지 않는다 (LLM이 물어도 질문 제거)', async () => {
  mockReply('많이 적적하셨겠어요. 가족분들은 자주 오세요?', true);
  const out = await realChatTurn({ utterance: '그냥 좀 그래', history: [], clarifyCount: 2 });
  assert.equal(out.isClarify, false);
  assert.ok(!out.reply.includes('?'));
  assert.equal(out.reply, '많이 적적하셨겠어요.');
  assert.match(lastSystem, /절대 질문하지 않는다/);
});

test('긴 독백에는 되묻지 않는다', async () => {
  mockReply('그런 일이 있으셨군요? 더 말씀해 주세요?', true);
  const long = '아침에 일어나서 밥을 먹고 동네 한 바퀴 돌고 왔는데 아무도 없더라고. 예전에는 경로당에 사람이 많았는데 요즘은 다들 아파서 못 나와. 그래서 집에 와서 또 텔레비전을 봤지.';
  const out = await realChatTurn({ utterance: long, history: [], clarifyCount: 0 });
  assert.equal(out.isClarify, false);
  assert.equal(out.reply, FALLBACK_REPLY);
  assert.match(lastSystem, /되묻지 말고/);
});

test('질문이 있으면 LLM이 false라 해도 되묻기로 센다', async () => {
  mockReply('식사는 하셨어요?', false);
  const out = await realChatTurn({ utterance: '심심해', history: [], clarifyCount: 1 });
  assert.equal(out.isClarify, true);
});

test('LLM 실패 시 고정 경청 문장, 예외를 던지지 않음', async () => {
  setLLMMock(() => { throw new Error('down'); });
  const out = await realChatTurn({ utterance: '오늘 날씨 좋네', history: [], clarifyCount: 0 });
  assert.equal(out.reply, FALLBACK_REPLY);
  assert.equal(out.isClarify, false);
});

test('LLM에는 마스킹된 대화가 간다', async () => {
  let user = '';
  setLLMMock((o) => { user = o.user; return '{"reply":"네.","isClarify":false}'; });
  await realChatTurn({ utterance: '내 번호는 010-1234-5678이야', history: [{ role: 'elder', text: '나는 김순자야' }], clarifyCount: 0 });
  assert.ok(!user.includes('5678'));
  assert.ok(!user.includes('순자'));
});

test('stripQuestions', () => {
  assert.equal(stripQuestions('좋아요. 뭐 드셨어요? 다행이에요!'), '좋아요. 다행이에요!');
  assert.equal(stripQuestions('어디 가세요?'), '');
});

test('되묻기 준수: LLM이 매번 질문해도 대화당 되묻기는 최대 2회 (D의 측정 방식 그대로)', async () => {
  mockReply('그러셨군요. 더 자세히 말씀해 주실래요?', true);
  const history: { role: 'elder' | 'ai'; text: string }[] = [];
  let clarifyCount = 0;
  let clarifies = 0;
  for (const u of ['심심해', '그냥 그래', '몰라', '응', '아니', '그래', '음']) {
    const out = await realChatTurn({ utterance: u, history, clarifyCount });
    if (out.isClarify) { clarifyCount++; clarifies++; }
    if (clarifyCount >= 2) assert.ok(!out.reply.includes('?') || out.isClarify);
    history.push({ role: 'elder', text: u }, { role: 'ai', text: out.reply });
  }
  assert.equal(clarifies, 2);
  // 2회 이후 AI 답에는 질문이 없다
  const afterTwo = history.filter((t) => t.role === 'ai').slice(2);
  for (const t of afterTwo) assert.ok(!t.text.includes('?'), t.text);
});
