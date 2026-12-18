// 이름·전화번호·주소 등 개인정보 패턴 마스킹. LLM에 보내기 전에 항상 통과시킨다.
// 과하게 가리는 쪽(오탐)이 덜 가리는 쪽(누락)보다 낫다는 기준으로 만든다.
// 마스킹은 여러 번 해도 결과가 같다(멱등).

export const MASK = {
  name: '[이름]',
  phone: '[전화번호]',
  address: '[주소]',
  rrn: '[주민번호]',
  email: '[이메일]',
  account: '[계좌번호]',
} as const;

const SURNAMES =
  '김이박최정강조윤장임한오서신권황안송류유홍전고문양손배백허남심노하곽성차주우구민나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예경봉';

type Rule = { re: RegExp; to: string | ((...m: string[]) => string) };

const RULES: Rule[] = [
  // 주민등록번호 (전화번호보다 먼저)
  { re: /\d{6}\s?-\s?[1-4]\d{6}/g, to: MASK.rrn },
  // 이메일
  { re: /[\w.+-]+@[\w-]+(\.[\w-]+)+/g, to: MASK.email },
  // 휴대전화/지역번호 전화: 010-1234-5678, 010 1234 5678, 01012345678, 02-123-4567, 031)123-4567
  { re: /(?<!\d)0\d{1,2}[\s).-]{0,2}\d{3,4}[\s.-]?\d{4}(?!\d)/g, to: MASK.phone },
  // 계좌번호 형태 (숫자-숫자-숫자, 10자리 이상)
  { re: /(?<!\d)\d{2,6}-\d{2,6}-\d{2,8}(?!\d)/g, to: MASK.account },
  // 도로명 주소: ○○로 12, ○○길 3-4, ○○로12번길 5
  { re: /[가-힣0-9]+(?:로|길)\s?\d+(?:번길)?(?:\s?\d+)?(?:-\d+)?(?:번지)?/g, to: MASK.address },
  // 지번 주소: ○○동 123-4, ○○리 56번지
  { re: /[가-힣]+(?:동|리|가)\s?\d+(?:-\d+)?\s?번지?/g, to: MASK.address },
  { re: /[가-힣]+(?:동|리)\s\d+-\d+/g, to: MASK.address },
  // 아파트 동·호수: 101동 1203호, 3층 302호
  { re: /\d+\s?동\s?\d+\s?호/g, to: MASK.address },
  { re: /\d+\s?호(?:실)?(?=\s|$|[에서은는이가,.])/g, to: MASK.address },
  // 자기소개 속 이름: "제 이름은 김순자예요", "나는 박영철이야", "이름이 순자라고"
  {
    re: /(이름은|이름이|성함은|저는|나는|난|전)\s?([가-힣]{2,4}?)(이에요|예요|이야|이요|야|입니다|이라고|라고|이라|인데|이고)/g,
    to: (_m, pre, name, post) => (isLikelyName(name) ? `${pre} ${MASK.name}${post}` : _m),
  },
  // 성+이름+호칭: 김순자 할머니, 박영철씨, 이민수 님
  {
    re: new RegExp(`(?<![가-힣])[${SURNAMES}][가-힣]{1,2}\\s?(?=씨|님|할머니|할아버지|어르신|선생|여사)`, 'g'),
    to: MASK.name,
  },
];

// "저는 요즘이에요" 같은 오탐을 줄이기 위한 최소 거름망
const NOT_NAMES = new Set(['요즘', '그냥', '정말', '혼자', '괜찮', '어제', '오늘', '내일', '아직', '이제', '원래', '지금', '여기', '거기', '무슨', '누구', '사람', '할머니', '할아버지', '노인', '환자', '엄마', '아빠']);
function isLikelyName(word: string): boolean {
  if (NOT_NAMES.has(word)) return false;
  return SURNAMES.includes(word[0]) && word.length >= 2;
}

export function mask(text: string): string {
  let out = text;
  for (const r of RULES) {
    out = typeof r.to === 'string' ? out.replace(r.re, r.to) : out.replace(r.re, r.to as (...a: string[]) => string);
  }
  return out;
}

export function hasMaskToken(text: string): boolean {
  return Object.values(MASK).some((t) => text.includes(t));
}

/**
 * 마스킹된 문장 조각(LLM이 인용한 근거)을 원문 문장에서 다시 찾는다.
 * 마스크 토큰 자리는 임의 문자열로 보고 원문에서 대응 부분을 돌려준다. 못 찾으면 null.
 */
export function unmaskInOriginal(maskedFragment: string, original: string): string | null {
  if (!hasMaskToken(maskedFragment)) return original.includes(maskedFragment) ? maskedFragment : null;
  const tokenRe = new RegExp(Object.values(MASK).map(escapeRe).join('|'), 'g');
  const pattern = maskedFragment
    .split(tokenRe)
    .map(escapeRe)
    .join('.+?');
  const m = original.match(new RegExp(pattern, 's'));
  return m ? m[0] : null;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
