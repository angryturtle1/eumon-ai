import type { WelfareService } from '@/lib/types';
import raw from '../../../data/welfare_services.json';

// data/welfare_services.json 한 건. WelfareService 필드 + 검색용 keywords(응답에는 넣지 않음).
// 공식 사이트에서 확인한 항목만 넣는다. 출처·확인일은 data/SOURCES.md.
export interface WelfareRecord extends WelfareService {
  keywords: string[];
}

const RECORDS: WelfareRecord[] = (raw as unknown as WelfareRecord[]).filter(
  (r) => r && typeof r.id === 'string' && typeof r.name === 'string' && Array.isArray(r.keywords),
);

const NATIONWIDE = '전국';
const MAX_RESULTS = 3;

function toService(r: WelfareRecord): WelfareService {
  const s: WelfareService = {
    id: r.id,
    name: r.name,
    provider: r.provider,
    target: r.target,
    eligibility: r.eligibility,
    contact: r.contact,
    region: r.region,
  };
  if (r.url) s.url = r.url;
  return s;
}

/** 키워드 일치 수로 점수. 지역은 '전국'이거나 대화에 지역명이 나온 경우만. LLM 없음. */
export function searchWelfare(text: string, records: WelfareRecord[] = RECORDS): WelfareService[] {
  if (!text) return [];
  return records
    .filter((r) => r.region === NATIONWIDE || text.includes(r.region))
    .map((r) => ({
      r,
      score: [r.name, ...r.keywords].filter((k) => k && text.includes(k)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((x) => toService(x.r));
}
