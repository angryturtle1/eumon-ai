// 운영자 화면 공통 표시 문구
import type { AlertItem, AlertStatus, ConversationStatus, RiskLevel } from '@/lib/types';

export const RISK_LABEL: Record<RiskLevel, string> = { low: '낮음', mid: '중간', high: '높음', block: '차단' };

export const RISK_STYLE: Record<RiskLevel, string> = {
  low: 'bg-neutral-100 text-neutral-700 border-neutral-300',
  mid: 'bg-amber-50 text-amber-800 border-amber-300',
  high: 'bg-orange-100 text-orange-900 border-orange-400',
  block: 'bg-red-600 text-white border-red-700',
};

export const REASON_LABEL: Record<AlertItem['reasonKind'], string> = {
  crisis: '위기 표현(즉시 안내함)',
  risk: '높음 판정',
  expert: '전문기관 필요',
};

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  open: '검토 대기',
  watching: '지켜보는 중',
  linked: '연계함',
  dismissed: '오탐 종료',
};

export const CONVERSATION_STATUS_LABEL: Record<ConversationStatus, string> = {
  active: '대화 중',
  analyzed: '분석 완료',
  waiting_match: '연결 대기',
  pending_review: '운영자 검토',
  matched: '도움자 연결됨',
  linked: '전달됨',
  done: '완료',
  blocked: '차단(즉시 안내)',
};

/** 생성 후 지난 근무일 수 (주말 제외, 공휴일은 고려하지 않음) */
export function businessDaysSince(iso: string, now = new Date()): number {
  const start = new Date(iso);
  let days = 0;
  const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  while (d <= now) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) days++;
    d.setDate(d.getDate() + 1);
  }
  return days;
}

/** 내부 처리 기준: 높음 건 2근무일 (어르신에게는 시간을 약속하지 않음) */
export const REVIEW_LIMIT_BUSINESS_DAYS = 2;

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
