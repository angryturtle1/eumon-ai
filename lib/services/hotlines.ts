import hotlinesData from '../../data/hotlines.json';

// 전화 상담·신고 창구. 출처는 data/SOURCES.md. 목록에 없는 번호는 추가하지 않음.
export interface Hotline {
  id: string;
  number: string;
  name: string;
  purpose: string;
  sourceUrl: string;
  checkedAt: string;
}

const HOTLINES: Hotline[] = hotlinesData as Hotline[];

export function getHotlines(): Hotline[] {
  return HOTLINES.map((h) => ({ ...h }));
}

export function getHotline(id: string): Hotline | undefined {
  const found = HOTLINES.find((h) => h.id === id);
  return found ? { ...found } : undefined;
}
