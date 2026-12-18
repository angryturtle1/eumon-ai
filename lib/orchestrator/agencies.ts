// 연계 대상 기관 이름 (데모 문자열). 실제 기관과 연동하지 않고, 전화번호를 붙이지 않음.
// "전달"은 운영자가 담당 기관에 보내는 것으로 표현하고, 데모에서는 `전달됨` 상태만 표시.
// 서버 모듈을 import하지 않음: 운영자 화면(클라이언트)에서도 같이 씀.
export const AGENCIES = [
  '정신건강복지센터',
  '노인보호전문기관',
  '노인맞춤돌봄 수행기관',
  '협력 복지관',
  '행정복지센터(주민센터)',
] as const;

export const DEFAULT_AGENCY: string = AGENCIES[0];

/** 목록에 있는 이름만 받음. 비었거나 목록 밖이면 null */
export function pickAgency(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return DEFAULT_AGENCY;
  return typeof value === 'string' && (AGENCIES as readonly string[]).includes(value) ? value : null;
}
