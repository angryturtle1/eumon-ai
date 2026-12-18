// 판정 결합·근거 검증·후처리. 모두 순수 함수 (LLM 없음) → 단독 테스트 대상.
import type { ChatTurn, RiskLevel, ServiceDef, ServiceId } from './contract-types';
import { bumpRisk, riskRank, type RuleResult } from './rules';
import { mask, unmaskInOriginal, MASK } from './mask';

export const RISK_LEVELS: RiskLevel[] = ['low', 'mid', 'high', 'block'];
export const isRiskLevel = (x: unknown): x is RiskLevel => typeof x === 'string' && (RISK_LEVELS as string[]).includes(x);

/**
 * 규칙 + AI 결합 (docs/03 2중 가드레일)
 * 1) 규칙 block 또는 AI block → block (AI가 낮출 수 없음)
 * 2) 아니면 llmRisk. 애매하면 한 단계 위로 (한 번만):
 *    - AI가 스스로 더 높은 후보(ambiguousWith)를 댔을 때
 *    - 규칙의 high 힌트가 AI 판정보다 높을 때 (둘의 판단이 갈림 = 애매)
 *      mid 힌트(외로움·복지·휴대폰 같은 단어)는 단순 정보 문의에도 걸리므로 상향 근거로 쓰지 않는다.
 *      (eval 2026-12-19: 기초연금·노인 일자리 문의가 이 때문에 low→mid로 올라감)
 */
export function combineRisk(rule: RuleResult, llmRisk: RiskLevel, ambiguousWith: RiskLevel | null): RiskLevel {
  if (rule.ruleHit || llmRisk === 'block') return 'block';
  const aiUnsure = ambiguousWith !== null && riskRank(ambiguousWith) > riskRank(llmRisk);
  const disagree = rule.level === 'high' && riskRank(llmRisk) < riskRank('high');
  return aiUnsure || disagree ? bumpRisk(llmRisk) : llmRisk;
}

/**
 * LLM이 낸 근거 후보를 실제 어르신 발화의 원문 부분 문자열로 바꾼다.
 * transcript에 없는 문장(지어낸 것, AI 발화)은 버린다. 마스킹된 인용은 원문으로 되돌린다.
 */
export function resolveEvidence(candidates: string[], transcript: ChatTurn[], limit = 3): string[] {
  const elder = transcript.filter((t) => t.role === 'elder').map((t) => t.text);
  const out: string[] = [];
  for (const raw of candidates) {
    const c = raw.trim().replace(/^["'“”‘’「]+|["'“”‘’」]+$/g, '').trim();
    if (c.length < 2) continue;
    let found: string | null = null;
    for (const original of elder) {
      found = unmaskInOriginal(c, original);
      if (found) break;
    }
    if (found && !out.includes(found)) out.push(found);
    if (out.length >= limit) break;
  }
  return out;
}

/** 근거가 모자랄 때 규칙에 걸린 발화 → 가장 긴 어르신 발화 순으로 채운다 (mid 이상은 1개 이상 필수). */
export function fallbackEvidence(rule: RuleResult, transcript: ChatTurn[]): string[] {
  const byLevel = [...rule.matches].sort((a, b) => riskRank(b.level) - riskRank(a.level));
  if (byLevel[0]) return [byLevel[0].text];
  const elder = transcript.filter((t) => t.role === 'elder').map((t) => t.text).filter((t) => t.trim());
  const longest = elder.sort((a, b) => b.length - a.length)[0];
  return longest ? [longest] : [];
}

/** 차단 규칙에 걸린 발화는 근거 맨 앞에 반드시 넣는다. */
export function withBlockEvidence(evidence: string[], rule: RuleResult, limit = 3): string[] {
  const blocks = rule.matches.filter((m) => m.level === 'block').map((m) => m.text);
  const merged = [...new Set([...blocks.slice(0, 1), ...evidence])];
  return merged.slice(0, limit);
}

/** enabled 서비스에 없는 id를 걸러내고 registry order 순으로 정렬. */
export function filterServices(ids: unknown[], enabled: ServiceDef[]): ServiceId[] {
  const order = new Map(enabled.map((s) => [s.id as string, s.order]));
  const picked = [...new Set(ids.filter((x): x is ServiceId => typeof x === 'string' && order.has(x)))];
  return picked.sort((a, b) => order.get(a)! - order.get(b)!);
}

/**
 * 위험도가 서비스의 minRisk(다룰 수 있는 최대 위험도)보다 높으면 그 서비스를 빼고 needsExpert=true.
 * high 이상은 운영자 검토 대상이므로 needsExpert=true. block은 서비스 호출 없음.
 */
export function applyRiskToServices(
  services: ServiceId[],
  riskLevel: RiskLevel,
  needsExpert: boolean,
  enabled: ServiceDef[],
): { services: ServiceId[]; needsExpert: boolean } {
  if (riskLevel === 'block') return { services: [], needsExpert: true };
  const defs = new Map(enabled.map((s) => [s.id, s]));
  let expert = needsExpert || riskRank(riskLevel) >= riskRank('high');
  const kept = services.filter((id) => {
    const def = defs.get(id);
    if (!def) return false;
    if (riskRank(riskLevel) > riskRank(def.minRisk)) {
      expert = true;
      return false;
    }
    return true;
  });
  return { services: kept, needsExpert: expert };
}

/** needSummary: 개인정보 없이 두세 줄. */
export function sanitizeNeedSummary(text: string, fallback: string): string {
  let s = mask(text || '')
    .replaceAll(MASK.name, '어르신')
    .replace(/\[(전화번호|주소|주민번호|이메일|계좌번호)\]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
  if (!s) s = fallback;
  let lines = s.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 1) {
    // 한 줄로 길게 온 경우 문장 단위로 나눠 최대 3줄
    lines = (lines[0].match(/[^.!?]+[.!?]?/g) ?? [lines[0]]).map((l) => l.trim()).filter(Boolean);
  }
  return lines.slice(0, 3).join('\n');
}
