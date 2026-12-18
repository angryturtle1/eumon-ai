// LLM 비용 점검용 사용량 기록. 호출 1번마다 한 줄 로그 + 메모리에 최근 기록 보관.
// 대화 내용(프롬프트·응답 본문)은 절대 남기지 않는다. 숫자와 종류만.
//
// 대화 단위로 묶고 싶으면 D가 오케스트레이터에서 이렇게 감싼다 (선택):
//   import { runWithConversation } from '@/lib/engine/usage';
//   await runWithConversation(conversationId, () => chatTurn(...));
// 감싸지 않아도 동작하며, 그때 conversationId는 비어 있다.
// LLM_USAGE_LOG=0이면 콘솔 출력을 끈다 (메모리 기록은 유지).
import { AsyncLocalStorage } from 'node:async_hooks';

export type UsageKind = 'chat' | 'analyze' | 'summarize' | 'external';

export interface UsageRecord {
  at: string;
  kind: UsageKind;
  model: string;
  ok: boolean;
  attempt: number;          // 1 = 첫 시도, 2 = 재시도
  promptTokens: number;
  completionTokens: number;
  ms: number;
  conversationId?: string;
}

const MAX_RECORDS = 1000;
const records: UsageRecord[] = [];
const scope = new AsyncLocalStorage<{ conversationId: string }>();

export function runWithConversation<T>(conversationId: string, fn: () => T): T {
  return scope.run({ conversationId }, fn);
}

export function recordUsage(r: Omit<UsageRecord, 'at' | 'conversationId'>): UsageRecord {
  const rec: UsageRecord = { at: new Date().toISOString(), ...r, conversationId: scope.getStore()?.conversationId };
  records.push(rec);
  if (records.length > MAX_RECORDS) records.splice(0, records.length - MAX_RECORDS);
  if (process.env.LLM_USAGE_LOG !== '0') console.info('[llm-usage]', JSON.stringify(rec));
  return rec;
}

export function getUsageRecords(conversationId?: string): UsageRecord[] {
  return conversationId ? records.filter((r) => r.conversationId === conversationId) : [...records];
}

export function clearUsage(): void {
  records.length = 0;
}

export interface UsageReport {
  calls: number;
  failedCalls: number;
  byKind: Record<UsageKind, number>;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  /** 기대 호출 수 = 턴 수 + 분석 1 + 요약(연계 시) 1. 재시도는 별도 집계 */
  retries: number;
}

export function summarizeUsage(rs: UsageRecord[] = records): UsageReport {
  const byKind: Record<UsageKind, number> = { chat: 0, analyze: 0, summarize: 0, external: 0 };
  let promptTokens = 0;
  let completionTokens = 0;
  let failedCalls = 0;
  let retries = 0;
  for (const r of rs) {
    byKind[r.kind]++;
    promptTokens += r.promptTokens;
    completionTokens += r.completionTokens;
    if (!r.ok) failedCalls++;
    if (r.attempt > 1) retries++;
  }
  return {
    calls: rs.length,
    failedCalls,
    byKind,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    retries,
  };
}
