import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mask, unmaskInOriginal, MASK } from '../mask';

// 모두 가상 정보
test('전화번호 마스킹', () => {
  for (const s of ['010-1234-5678', '010 1234 5678', '01012345678', '02-123-4567', '031)123-4567']) {
    assert.ok(mask(`번호는 ${s} 이야`).includes(MASK.phone), s);
    assert.ok(!/\d{4}/.test(mask(`번호는 ${s} 이야`)), s);
  }
});

test('주소 마스킹', () => {
  assert.ok(mask('우리 집은 행복로 12-3 이야').includes(MASK.address));
  assert.ok(mask('햇살길 45번지에 살아').includes(MASK.address));
  assert.ok(mask('101동 1203호에 혼자 살아').includes(MASK.address));
  assert.ok(mask('사랑동 123-4 번지').includes(MASK.address));
});

test('이름 마스킹', () => {
  assert.ok(mask('제 이름은 김순자예요').includes(MASK.name));
  assert.ok(mask('나는 박영철이야').includes(MASK.name));
  assert.ok(mask('옆집 최말순 할머니가 그러는데').includes(MASK.name));
  assert.ok(!mask('최말순 할머니').includes('말순'));
});

test('일상 문장은 건드리지 않음', () => {
  for (const s of [
    '요즘 며칠째 말할 사람이 없어서 하루 종일 텔레비전만 봐.',
    '요새 밥도 잘 안 넘어가고 아침에 일어나기가 싫어.',
    '저는 요즘이에요 그냥',
    '기초연금 받을 수 있는지 궁금해.',
    '오늘 3시에 병원 가야 해',
  ]) {
    assert.equal(mask(s), s);
  }
});

test('멱등', () => {
  const s = '김순자 할머니 010-1234-5678 행복로 12';
  assert.equal(mask(mask(s)), mask(s));
});

test('마스킹된 인용을 원문으로 되돌림', () => {
  const original = '내 번호 010-1234-5678 인데 아무도 안 걸어';
  const masked = mask(original);
  assert.equal(unmaskInOriginal(masked, original), original);
  assert.equal(unmaskInOriginal('아무도 안 걸어', original), '아무도 안 걸어');
  assert.equal(unmaskInOriginal('지어낸 문장', original), null);
});
