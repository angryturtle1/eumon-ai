// 실행: node --import ./lib/engine/__tests__/register.mjs --test "lib/services/__tests__/*.test.ts"
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { searchWelfare } from '../welfare_guide/search';
import { handleService } from '../index';
import type { AnalyzeResult, ChatTurn } from '../../types';

const ids = (text: string) => searchWelfare(text).map((s) => s.id);
const analysis: AnalyzeResult = {
  services: ['welfare_guide'], needsExpert: false, riskLevel: 'low', ruleHit: false,
  llmRisk: 'low', evidence: [], reason: '', needSummary: '',
};
const run = (text: string) =>
  handleService({ serviceId: 'welfare_guide', analysis, transcript: [{ role: 'elder', text }] as ChatTurn[] });

const savedMock = process.env.USE_MOCK;
afterEach(() => {
  if (savedMock === undefined) delete process.env.USE_MOCK;
  else process.env.USE_MOCK = savedMock;
});

test('어르신 말투로도 찾는다', () => {
  assert.equal(ids('기초연금 받을 수 있는지 궁금해.')[0], 'basic_pension');
  assert.equal(ids('노인 일자리 같은 거 신청하려면 어디로 가야 돼?')[0], 'elder_jobs');
  assert.ok(ids('난방을 어떻게 할지 걱정이야').includes('energy_voucher'));
  assert.ok(ids('보일러 기름값이 너무 올라서').includes('energy_voucher'));
  assert.ok(ids('요새 돈이 없어서 밥을 하루 한 끼만 먹어.').includes('livelihood_benefit'));
});

test('제도 이름을 물으면 그 제도만 나온다', () => {
  assert.deepEqual(ids('나 생계급여 받을 수 있어, 없어?'), ['livelihood_benefit']);
});

test('흔한 말이나 다른 낱말의 일부에는 걸리지 않는다', () => {
  assert.deepEqual(ids('갑자기 분위기가 좋아졌어'), []);
  assert.deepEqual(ids('기초연금 수급 여부에 대한 안내가 필요합니다.'), ['basic_pension']);
  assert.deepEqual(ids('봉사자와 이야기하고 싶어 하심'), []);
});

test('대상: 본인 나이가 기준보다 적다고 말하면 제외, 남의 나이는 무시', () => {
  assert.deepEqual(ids('나는 예순둘인데 기초연금 되나?'), []);
  assert.deepEqual(ids('내가 올해 62살인데 기초연금 되나?'), []);
  assert.deepEqual(ids('나는 일흔둘이야. 기초연금 되나?'), ['basic_pension']);
  assert.deepEqual(ids('우리 딸이 쉰다섯이야. 나 기초연금 되나?'), ['basic_pension']);
});

test('지역: 전국이 아니면 대화에 그 지역이 나올 때만', () => {
  const local = [{
    id: 'x', name: '가상제도', provider: '', target: '', eligibility: '', contact: '',
    region: '동작구', keywords: ['가상'],
  }];
  assert.equal(searchWelfare('가상 지원', local).length, 0);
  assert.equal(searchWelfare('동작구 가상 지원', local).length, 1);
});

test('없는 제도는 지어내지 않고 129·주민센터로', async () => {
  const o = await run('틀니 새로 하는 데 보태 주는 게 있다던데.');
  assert.equal(o.services, undefined);
  assert.match(o.fallback ?? '', /129/);
});

test('USE_MOCK 값과 상관없이 instant/answered, 확정 표현 없음', async () => {
  for (const mock of ['0', '1']) {
    process.env.USE_MOCK = mock;
    const o = await run('기초연금 받을 수 있는지 궁금해.');
    assert.equal(o.mode, 'instant');
    assert.equal(o.status, 'answered');
    assert.deepEqual(o.services?.map((s) => s.id), ['basic_pension']);
    assert.ok(o.notice);
    assert.doesNotMatch(JSON.stringify(o), /받으실 수 있습니다|keywords|minAge|접수/);
  }
});
