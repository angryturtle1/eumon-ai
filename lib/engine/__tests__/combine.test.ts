import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeNeedSummary, filterServices, applyRiskToServices, combineRisk, resolveEvidence } from '../combine';
import { checkRules } from '../rules';
import type { ServiceDef } from '../contract-types';

const DEFS: ServiceDef[] = [
  { id: 'companion', label: '말동무', mode: 'async', enabled: true, order: 1, detectHint: '', minRisk: 'mid' },
  { id: 'welfare_guide', label: '공식 복지서비스 안내', mode: 'instant', enabled: true, order: 2, detectHint: '', minRisk: 'high' },
];

test('needSummary: 이름·연락처·주소 제거, 최대 3줄', () => {
  const s = sanitizeNeedSummary('김순자 할머니가 외로움을 호소함. 010-1234-5678로 연락 원함. 행복로 12에 혼자 삶. 말동무가 필요해 보임.', 'x');
  assert.ok(!/순자|5678|행복로/.test(s));
  assert.ok(s.split('\n').length <= 3);
  assert.ok(s.length > 0);
  assert.equal(sanitizeNeedSummary('', '대체 문장'), '대체 문장');
  assert.equal(sanitizeNeedSummary('한 줄.\n두 줄.\n세 줄.\n네 줄.', 'x').split('\n').length, 3);
});

test('enabled에 없는 서비스 id는 걸러내고 order순 정렬', () => {
  const enabled = DEFS.slice(0, 1); // companion만 enabled
  assert.deepEqual(filterServices(['escort', 'companion', 'hacked', 3, 'companion'], enabled), ['companion']);
  assert.deepEqual(filterServices(['welfare_guide', 'companion'], DEFS), ['companion', 'welfare_guide']);
  assert.deepEqual(filterServices([], DEFS), []);
});

test('minRisk보다 위험도가 높으면 그 서비스를 빼고 needsExpert=true', () => {
  assert.deepEqual(applyRiskToServices(['companion'], 'mid', false, DEFS), { services: ['companion'], needsExpert: false });
  assert.deepEqual(applyRiskToServices(['companion', 'welfare_guide'], 'high', false, DEFS), { services: ['welfare_guide'], needsExpert: true });
  assert.deepEqual(applyRiskToServices(['companion', 'welfare_guide'], 'block', false, DEFS), { services: [], needsExpert: true });
  assert.deepEqual(applyRiskToServices([], 'low', false, DEFS), { services: [], needsExpert: false });
  // mid라도 AI가 전문기관 필요하다고 보면 유지
  assert.equal(applyRiskToServices(['companion'], 'mid', true, DEFS).needsExpert, true);
});

test('combineRisk 표', () => {
  const none = checkRules('오늘 날씨 좋네');
  const mid = checkRules('혼자 사니까 적적해');
  const block = checkRules('죽고 싶어');
  assert.equal(combineRisk(block, 'low', null), 'block');
  assert.equal(combineRisk(none, 'block', null), 'block');
  assert.equal(combineRisk(none, 'mid', null), 'mid');
  assert.equal(combineRisk(none, 'mid', 'high'), 'high');
  assert.equal(combineRisk(none, 'high', 'mid'), 'high'); // 더 낮은 후보는 무시
  assert.equal(combineRisk(none, 'high', 'block'), 'block');
  const high = checkRules('요새 밥도 잘 안 넘어가고 사는 게 다 귀찮아');
  assert.equal(combineRisk(mid, 'low', null), 'low'); // mid 힌트는 상향 근거가 아님 (정보 문의 오탐 방지)
  assert.equal(combineRisk(mid, 'low', 'mid'), 'mid'); // AI가 스스로 애매하다고 하면 상향
  assert.equal(combineRisk(high, 'mid', null), 'high'); // high 힌트와 갈리면 상향
  assert.equal(combineRisk(high, 'low', 'mid'), 'mid'); // 상향은 한 번만
  assert.equal(combineRisk(checkRules('기초연금 받을 수 있는지 궁금해'), 'low', null), 'low');
});

test('resolveEvidence: 원문 부분 문자열만, 따옴표 제거, 마스킹 인용 복원', () => {
  const t = [
    { role: 'elder' as const, text: '나는 김순자야. 며칠째 아무랑도 말을 안 했어.' },
    { role: 'ai' as const, text: '많이 외로우셨겠어요.' },
  ];
  assert.deepEqual(resolveEvidence(['"며칠째 아무랑도 말을 안 했어."'], t), ['며칠째 아무랑도 말을 안 했어.']);
  assert.deepEqual(resolveEvidence(['많이 외로우셨겠어요.'], t), []);
  assert.deepEqual(resolveEvidence(['외롭다고 하심'], t), []);
  assert.deepEqual(resolveEvidence(['나는 [이름]야.'], t), ['나는 김순자야.']);
});
