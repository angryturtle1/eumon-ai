// A 엔진의 공개 입구. 오케스트레이터(D)는 여기서만 import한다.
// USE_MOCK=1이면 mock.ts의 고정 응답, 아니면 실제 구현을 쓴다. (호출 시점마다 환경변수를 읽음)
import type {
  AnalyzeInput,
  AnalyzeResult,
  ChatInput,
  ChatOutput,
  SummarizeInput,
  SummaryDoc,
} from './contract-types';
import { mockAnalyze, mockChatTurn, mockSummarize } from './mock';
import { realChatTurn } from './chat';
import { realAnalyze } from './analyze';
import { realSummarize } from './summarize';

export { callLLM } from './llm';
export { checkRules } from './rules';
export { runWithConversation, getUsageRecords, summarizeUsage } from './usage';

export function isMockMode(): boolean {
  return process.env.USE_MOCK === '1';
}

export async function chatTurn(input: ChatInput): Promise<ChatOutput> {
  return isMockMode() ? mockChatTurn(input) : realChatTurn(input);
}

export async function analyzeConversation(input: AnalyzeInput): Promise<AnalyzeResult> {
  return isMockMode() ? mockAnalyze(input) : realAnalyze(input);
}

export async function summarize(input: SummarizeInput): Promise<SummaryDoc> {
  return isMockMode() ? mockSummarize(input) : realSummarize(input);
}
