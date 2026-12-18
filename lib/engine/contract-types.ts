// 임시 타입 파일 (A 소유).
// D가 `lib/types.ts`를 커밋하기 전까지 docs/02-contract.md의 타입을 그대로 옮겨 둔 것이다.
// D가 `lib/types.ts`를 올리면 이 파일 내용 전체를 아래 한 줄로 바꾼다:
//   export type * from '../types';
// 엔진 코드는 모두 이 파일에서만 타입을 import하므로 교체는 이 파일 하나로 끝난다.

export type RiskLevel = 'low' | 'mid' | 'high' | 'block';
export type ServiceId = 'companion' | 'welfare_guide' | 'digital' | 'escort';
export type ServiceMode = 'instant' | 'async';

export interface ChatTurn { role: 'elder' | 'ai'; text: string }

export interface ServiceDef {
  id: ServiceId;
  label: string;
  mode: ServiceMode;
  enabled: boolean;
  order: number;
  detectHint: string;
  minRisk: RiskLevel;
}

export interface ChatInput {
  utterance: string;
  history: ChatTurn[];
  clarifyCount: number;
}
export interface ChatOutput {
  reply: string;
  isClarify: boolean;
  ruleHit: boolean;
  crisisNotice?: string;
}
export interface AnalyzeInput { transcript: ChatTurn[] }
export interface AnalyzeResult {
  services: ServiceId[];
  needsExpert: boolean;
  riskLevel: RiskLevel;
  ruleHit: boolean;
  llmRisk: RiskLevel;
  evidence: string[];
  reason: string;
  needSummary: string;
}
export interface SummarizeInput { transcript: ChatTurn[]; analysis: AnalyzeResult }
export interface SummaryDoc {
  title: string;
  markdown: string;
  generatedAt: string;
}
