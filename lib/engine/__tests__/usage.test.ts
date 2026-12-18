import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { realChatTurn } from '../chat';
import { realAnalyze } from '../analyze';
import { realSummarize } from '../summarize';
import { setLLMMock, callLLM } from '../llm';
import { clearUsage, getUsageRecords, runWithConversation, summarizeUsage } from '../usage';
import type { ChatTurn } from '../contract-types';

afterEach(() => { setLLMMock(null); clearUsage(); });

test('대화 1건의 LLM 호출 수 = 턴 수 + 분석 1 + 요약 1 (차단 턴은 0)', async () => {
  setLLMMock((o) => o.system.includes('분석기')
    ? JSON.stringify({ services: ['companion'], needsExpert: false, llmRisk: 'mid', ambiguousWith: null, evidence: ['심심해'], reason: 'r', needSummary: 'n' })
    : o.system.includes('연계 요약')
      ? JSON.stringify({ needDetail: 'd', flow: ['f'], checks: ['c'] })
      : JSON.stringify({ reply: '네.', isClarify: false }));
  const utterances = ['심심해', '혼자라 적적해', '죽고 싶어', '그래도 얘기하니 좋네'];
  await runWithConversation('conv-1', async () => {
    const transcript: ChatTurn[] = [];
    for (const u of utterances) {
      const out = await realChatTurn({ utterance: u, history: transcript, clarifyCount: 0 });
      transcript.push({ role: 'elder', text: u }, { role: 'ai', text: out.reply });
    }
    const analysis = await realAnalyze({ transcript });
    await realSummarize({ transcript, analysis });
  });
  await callLLM({ system: 's', user: 'u' }); // 범위 밖 호출 (B 등)

  const conv = summarizeUsage(getUsageRecords('conv-1'));
  assert.equal(conv.byKind.chat, 3); // 차단 턴은 LLM 호출 없음
  assert.equal(conv.byKind.analyze, 1);
  assert.equal(conv.byKind.summarize, 1);
  assert.equal(conv.calls, 5);
  assert.ok(conv.totalTokens > 0);
  assert.equal(summarizeUsage().byKind.external, 1);
});

test('실제 호출 경로: 응답의 usage 토큰과 재시도 기록', async () => {
  const realFetch = globalThis.fetch;
  let n = 0;
  globalThis.fetch = (async () => (++n === 1
    ? new Response('busy', { status: 503 })
    : new Response(JSON.stringify({ model: 'm', choices: [{ message: { content: 'ok' } }], usage: { prompt_tokens: 12, completion_tokens: 3 } })))) as typeof fetch;
  process.env.LLM_API_KEY = 'test';
  await callLLM({ system: 's', user: 'u' });
  const r = summarizeUsage();
  assert.equal(r.calls, 2);
  assert.equal(r.failedCalls, 1);
  assert.equal(r.retries, 1);
  assert.equal(r.promptTokens, 12);
  assert.equal(r.completionTokens, 3);
  globalThis.fetch = realFetch;
  delete process.env.LLM_API_KEY;
});

test('기록에는 대화 내용이 없다', async () => {
  setLLMMock(() => 'ok');
  await callLLM({ system: '비밀 시스템', user: '어르신 발화 원문' });
  const json = JSON.stringify(getUsageRecords());
  assert.ok(!json.includes('어르신 발화') && !json.includes('비밀'));
});
