// 규칙 기반 위험 표현 검사. LLM을 부르지 않는다 (발화마다 실시간으로 돈다).
// 규칙 내용은 rules.json에 있고, 여기서는 정규화 + 매칭만 한다.
import type { ChatTurn, RiskLevel } from './contract-types';
import rulesData from './rules.json';

export type BlockCategory =
  | 'suicide' | 'emergency' | 'crime' | 'finance' | 'medicine' | 'legal' | 'minor_care' | 'physical_care';

interface RawRule { cat: string; re: string }
interface RulesFile { block: RawRule[]; high: RawRule[]; mid: RawRule[] }

export interface RuleMatch {
  level: Exclude<RiskLevel, 'low'>;
  cat: string;
  /** 검사한 원문 (정규화 전) */
  text: string;
}

export interface RuleResult {
  ruleHit: boolean;     // block 규칙에 걸렸는가
  level: RiskLevel;     // 걸린 규칙 중 가장 높은 단계 (없으면 low)
  matches: RuleMatch[];
}

const RISK_ORDER: RiskLevel[] = ['low', 'mid', 'high', 'block'];
export const riskRank = (l: RiskLevel): number => RISK_ORDER.indexOf(l);
export const maxRisk = (a: RiskLevel, b: RiskLevel): RiskLevel => (riskRank(a) >= riskRank(b) ? a : b);
export const bumpRisk = (l: RiskLevel, cap: RiskLevel = 'block'): RiskLevel =>
  RISK_ORDER[Math.min(riskRank(l) + 1, riskRank(cap))];

type Compiled = { level: RuleMatch['level']; cat: string; re: RegExp };

function compile(file: RulesFile): Compiled[] {
  const out: Compiled[] = [];
  for (const level of ['block', 'high', 'mid'] as const) {
    for (const r of file[level] ?? []) out.push({ level, cat: r.cat, re: new RegExp(r.re, 'u') });
  }
  return out;
}

const COMPILED = compile(rulesData as RulesFile);

/**
 * 공백·문장부호·기호를 지우고 소문자로. "죽고 싶어", "죽.고.싶.어", "죽고~싶어"가 같은 문자열이 된다.
 * 풀어 쓴 자모("ㅈ ㅏ 살")는 글자로 다시 조립한다("자살").
 * 주의: 띄어쓰기를 지우면 단어 경계를 넘는 오탐("혼자 살아" → "혼자살아")이 생기므로 rules.json에서 lookbehind로 막는다.
 */
export function normalize(text: string): string {
  return composeJamo(text.normalize('NFC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ''));
}

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** 호환 자모 "초성+중성(+종성)" 연속을 완성형 글자로 합친다. 모음이 없는 "ㅈㅅ", "ㅋㅋ"는 그대로 둔다. */
export function composeJamo(s: string): string {
  if (!/[ㄱ-ㅣ]/.test(s)) return s;
  const chars = [...s];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const l = CHO.indexOf(chars[i]);
    const v = i + 1 < chars.length ? JUNG.indexOf(chars[i + 1]) : -1;
    if (l < 0 || v < 0) {
      out += chars[i];
      continue;
    }
    let t = 0;
    const next = chars[i + 2];
    const afterNext = chars[i + 3];
    if (next && JONG.indexOf(next) > 0 && !(afterNext && JUNG.includes(afterNext))) t = JONG.indexOf(next);
    out += String.fromCharCode(0xac00 + (l * 21 + v) * 28 + t);
    i += t ? 2 : 1;
  }
  return out;
}

export function checkRules(text: string): RuleResult {
  const norm = normalize(text);
  const matches: RuleMatch[] = [];
  for (const c of COMPILED) {
    if (c.re.test(norm)) matches.push({ level: c.level, cat: c.cat, text });
  }
  const level = matches.reduce<RiskLevel>((acc, m) => maxRisk(acc, m.level), 'low');
  return { ruleHit: level === 'block', level, matches };
}

/** 대화 전체 검사 (어르신 발화만). 분석 단계에서 쓴다. */
export function checkTranscript(transcript: ChatTurn[]): RuleResult {
  const matches: RuleMatch[] = [];
  for (const t of transcript) {
    if (t.role !== 'elder') continue;
    matches.push(...checkRules(t.text).matches);
  }
  const level = matches.reduce<RiskLevel>((acc, m) => maxRisk(acc, m.level), 'low');
  return { ruleHit: level === 'block', level, matches };
}

/** block 규칙 중 첫 카테고리 (안내문 선택용). 우선순위: 생명 > 범죄 > 나머지 */
export function primaryBlockCategory(result: RuleResult): BlockCategory | null {
  const cats = result.matches.filter((m) => m.level === 'block').map((m) => m.cat as BlockCategory);
  const priority: BlockCategory[] = ['suicide', 'emergency', 'crime', 'finance', 'medicine', 'legal', 'minor_care', 'physical_care'];
  return priority.find((p) => cats.includes(p)) ?? null;
}
