import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callLLM, setLLMMock, parseJsonLoose } from '../llm';

test('USE_MOCK=1이면 네트워크 없이 mock 문자열', async () => {
  process.env.USE_MOCK = '1';
  const text = await callLLM({ system: 's', user: 'u' });
  assert.ok(text.length > 0);
  const json = await callLLM({ system: 's', user: 'u', json: true });
  assert.deepEqual(JSON.parse(json), { mock: true });
  delete process.env.USE_MOCK;
});

test('setLLMMock으로 응답 주입', async () => {
  setLLMMock((o) => `echo:${o.user}`);
  assert.equal(await callLLM({ system: 's', user: 'hi' }), 'echo:hi');
  setLLMMock(null);
});

test('키가 없으면 예외 (호출한 쪽이 처리)', async () => {
  delete process.env.USE_MOCK;
  const saved = process.env.LLM_API_KEY;
  delete process.env.LLM_API_KEY;
  await assert.rejects(() => callLLM({ system: 's', user: 'u' }), /LLM_API_KEY/);
  if (saved) process.env.LLM_API_KEY = saved;
});

test('재시도 1회 후 실패하면 예외', async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => { calls++; return new Response('err', { status: 500 }); }) as typeof fetch;
  process.env.LLM_API_KEY = 'test';
  await assert.rejects(() => callLLM({ system: 's', user: 'u' }));
  assert.equal(calls, 2);
  globalThis.fetch = (async () => new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }))) as typeof fetch;
  assert.equal(await callLLM({ system: 's', user: 'u' }), 'ok');
  globalThis.fetch = realFetch;
  delete process.env.LLM_API_KEY;
});

test('parseJsonLoose: 코드블록 껍데기 제거', () => {
  assert.deepEqual(parseJsonLoose('```json\n{"a":1}\n```'), { a: 1 });
  assert.equal(parseJsonLoose('nope'), null);
});

test('callLLM은 user를 마스킹해서 보낸다', async () => {
  let seen = '';
  setLLMMock((o) => { seen = o.user; return 'ok'; });
  await callLLM({ system: 's', user: '제 번호는 010-1234-5678 이에요' });
  assert.ok(!seen.includes('5678'));
  setLLMMock(null);
});

test('모델이 response_format을 거부하면 그 옵션만 빼고 한 번 더 보낸다', async () => {
  const realFetch = globalThis.fetch;
  const bodies: Record<string, unknown>[] = [];
  globalThis.fetch = (async (_u: string, init: RequestInit) => {
    const b = JSON.parse(String(init.body));
    bodies.push(b);
    return b.response_format
      ? new Response(`{"detail":"response_format.type: Input should be 'json_schema'"}`, { status: 400 })
      : new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
  }) as typeof fetch;
  process.env.LLM_API_KEY = 'test';
  assert.equal(await callLLM({ system: 's', user: 'u', json: true }), '{"ok":true}');
  assert.equal(bodies.length, 2);
  assert.ok(bodies[0].response_format);
  assert.ok(!bodies[1].response_format);
  globalThis.fetch = realFetch;
  delete process.env.LLM_API_KEY;
});
