import type { WelfareService } from '@/lib/types';
import raw from '../../../data/welfare_services.json';

// data/welfare_services.json 한 건. WelfareService 필드 + 검색용 keywords·minAge(응답에는 넣지 않음).
// 공식 사이트에서 확인한 항목만 넣는다. 출처·확인일은 data/SOURCES.md.
export interface WelfareRecord extends WelfareService {
  keywords: string[];
  minAge?: number;   // 대상 최소 나이. target에 적힌 나이와 같아야 함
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

const TENS: Record<string, number> = { 마흔: 40, 쉰: 50, 예순: 60, 일흔: 70, 여든: 80, 아흔: 90 };
const ONES: Record<string, number> = { 하나: 1, 한: 1, 둘: 2, 두: 2, 셋: 3, 세: 3, 넷: 4, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9 };
const OWN_AGE = new RegExp(
  `(?:^|\\s)(?:나는|난|나|내가|저는|전|제가)\\s*(?:올해|이제|지금)?\\s*(?:만\\s*)?(?:(\\d{2,3})\\s*(?:살|세)|(${Object.keys(TENS).join('|')})(${Object.keys(ONES).join('|')})?)`,
);

/** 본인 나이를 분명히 말한 경우만. 가족 나이를 잘못 읽지 않도록 애매하면 undefined(거르지 않음). */
function ownAge(text: string): number | undefined {
  const m = OWN_AGE.exec(text);
  if (!m) return undefined;
  return m[1] ? Number(m[1]) : TENS[m[2]] + (m[3] ? ONES[m[3]] : 0);
}

/** 키워드 일치 수로 점수. 대상 나이에 못 미친다고 본인이 말한 제도는 제외. 지역은 '전국'이거나 대화에 지역명이 나온 경우만. LLM 없음. */
export function searchWelfare(text: string, records: WelfareRecord[] = RECORDS): WelfareService[] {
  if (!text) return [];
  const age = ownAge(text);
  return records
    .filter((r) => age === undefined || r.minAge === undefined || age >= r.minAge)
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
