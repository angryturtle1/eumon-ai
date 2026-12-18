'use client';
// 운영자 경보 상세: 근거 발화 하이라이트, 위험도, 이유, 필요 요약, 조치 3개(연계 / 오탐 종료 / 지켜보기)
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import type { AlertItem, ConversationRecord } from '@/lib/types';
import { AGENCIES, DEFAULT_AGENCY } from '@/lib/orchestrator/agencies';
import {
  ALERT_STATUS_LABEL, CONVERSATION_STATUS_LABEL, REASON_LABEL, RISK_LABEL, RISK_STYLE, formatTime,
} from './labels';

type Action = NonNullable<AlertItem['action']>;

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? '요청을 처리하지 못했어요.');
  return body as T;
}

async function loadDetail(alertId: string) {
  const all = await getJson<AlertItem[]>('/api/alerts');
  const alert = all.find((a) => a.id === alertId);
  if (!alert) throw new Error('경보를 찾을 수 없어요 (만료되었을 수 있어요).');
  const conv = await getJson<ConversationRecord>(`/api/conversations/${alert.conversationId}`);
  return { alert, conv };
}

/** 어르신 발화 안의 근거 발화를 <mark>로 감쌈 */
function highlight(text: string, evidence: string[]): ReactNode {
  const hits = evidence.filter((e) => e && text.includes(e)).sort((a, b) => b.length - a.length);
  if (hits.length === 0) return text;
  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest) {
    let best: { i: number; e: string } | null = null;
    for (const e of hits) {
      const i = rest.indexOf(e);
      if (i >= 0 && (!best || i < best.i)) best = { i, e };
    }
    if (!best) { parts.push(rest); break; }
    if (best.i > 0) parts.push(rest.slice(0, best.i));
    parts.push(<mark key={key++} className="rounded bg-yellow-200 px-0.5 font-semibold text-neutral-900">{best.e}</mark>);
    rest = rest.slice(best.i + best.e.length);
  }
  return parts;
}

export function AlertDetail({ alertId }: { alertId: string }) {
  const [alert, setAlert] = useState<AlertItem | null>(null);
  const [conv, setConv] = useState<ConversationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [copied, setCopied] = useState(false);
  const [agency, setAgency] = useState<string>(DEFAULT_AGENCY);   // 연계할 담당 기관 (데모 문자열)

  const [version, setVersion] = useState(0);   // 조치 후 다시 불러오기용

  useEffect(() => {
    let alive = true;
    loadDetail(alertId)
      .then(({ alert, conv }) => { if (alive) { setAlert(alert); setConv(conv); setError(null); } })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, [alertId, version]);

  const act = async (action: Action) => {
    if (action === 'link' && !window.confirm(`${agency}에 요약 파일을 만들어 전달할까요?`)) return;
    setBusy(action);
    try {
      await getJson<AlertItem>(`/api/alerts/${alertId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'link' ? { action, agency } : { action }),
      });
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  if (error && !alert) return <p className="rounded border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>;
  if (!alert) return <p className="text-neutral-500">불러오는 중…</p>;

  const evidence = [...new Set([...alert.evidence, ...(conv?.analysis?.evidence ?? [])])];
  const closed = alert.status === 'linked' || alert.status === 'dismissed';
  const summary = conv?.referral?.summary;

  const download = () => {
    if (!summary) return;
    const url = URL.createObjectURL(new Blob([summary.markdown], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `연계요약-${alert.conversationId.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const copy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <Link href="/operator" className="text-sm text-neutral-600 underline">← 경보 목록</Link>

      {error && <p className="rounded border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>}

      <header className="flex flex-wrap items-center gap-2">
        <span className={`rounded border px-2.5 py-1 font-semibold ${RISK_STYLE[alert.riskLevel]}`}>
          위험도 {RISK_LABEL[alert.riskLevel]}
        </span>
        <span className="text-neutral-700">{REASON_LABEL[alert.reasonKind]}</span>
        <span className="rounded bg-neutral-100 px-2 py-0.5 text-sm text-neutral-700">{ALERT_STATUS_LABEL[alert.status]}</span>
        {conv && <span className="rounded bg-neutral-100 px-2 py-0.5 text-sm text-neutral-700">대화: {CONVERSATION_STATUS_LABEL[conv.status]}</span>}
        <span className="ml-auto text-sm text-neutral-500">{formatTime(alert.createdAt)}</span>
      </header>

      <section className="rounded-lg border border-neutral-200 bg-white p-4">
        <h2 className="mb-2 font-semibold">근거 발화 (원문)</h2>
        <ul className="list-disc space-y-1 pl-5">
          {evidence.map((e) => <li key={e} className="text-neutral-900">“{e}”</li>)}
        </ul>
        {conv?.analysis && (
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-[7rem_1fr]">
            <dt className="text-neutral-500">판정 이유</dt><dd>{conv.analysis.reason}</dd>
            <dt className="text-neutral-500">필요한 도움</dt><dd>{conv.analysis.needSummary || '—'}</dd>
            <dt className="text-neutral-500">규칙 / AI</dt>
            <dd>{conv.analysis.ruleHit ? '차단 표현 걸림' : '차단 표현 없음'} · AI 단독 {RISK_LABEL[conv.analysis.llmRisk]}</dd>
          </dl>
        )}
      </section>

      {!closed && (
        <section className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            담당 기관
            <select value={agency} onChange={(e) => setAgency(e.target.value)} disabled={busy !== null}
              className="rounded-lg border border-neutral-400 bg-white px-3 py-2.5 text-base text-neutral-900">
              {AGENCIES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <button onClick={() => act('link')} disabled={busy !== null}
            className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white disabled:opacity-50">
            {busy === 'link' ? '요약 만드는 중…' : '연계'}
          </button>
          <button onClick={() => act('false_positive')} disabled={busy !== null}
            className="rounded-lg border border-neutral-400 bg-white px-5 py-2.5 text-neutral-800 disabled:opacity-50">
            오탐 종료
          </button>
          {alert.status !== 'watching' && (
            <button onClick={() => act('watch')} disabled={busy !== null}
              className="rounded-lg border border-neutral-400 bg-white px-5 py-2.5 text-neutral-800 disabled:opacity-50">
              지켜보기
            </button>
          )}
        </section>
      )}

      {conv?.referral && summary && (
        <section className="rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">{summary.title}</h2>
            <span className="rounded bg-blue-700 px-2 py-0.5 text-sm text-white">전달됨</span>
            <span className="text-sm text-neutral-600">{conv.referral.agency} · {formatTime(conv.referral.deliveredAt)}</span>
            <span className="ml-auto flex gap-2">
              <button onClick={copy} className="rounded border border-neutral-400 bg-white px-3 py-1 text-sm">{copied ? '복사됨' : '복사'}</button>
              <button onClick={download} className="rounded border border-neutral-400 bg-white px-3 py-1 text-sm">다운로드(.md)</button>
            </span>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded bg-white p-3 text-sm text-neutral-900">{summary.markdown}</pre>
        </section>
      )}

      {conv && (
        <section className="rounded-lg border border-neutral-200 bg-white p-4">
          <h2 className="mb-3 font-semibold">대화 기록 (STT 텍스트)</h2>
          <ol className="space-y-2">
            {conv.transcript.map((t, i) => (
              <li key={i} className={`flex ${t.role === 'elder' ? '' : 'justify-end'}`}>
                <p className={`max-w-[85%] rounded-lg px-3 py-2 ${t.role === 'elder' ? 'bg-neutral-100 text-neutral-900' : 'bg-blue-50 text-neutral-700'}`}>
                  <span className="mr-1 text-xs text-neutral-500">{t.role === 'elder' ? '어르신' : 'AI'}</span>
                  {t.role === 'elder' ? highlight(t.text, evidence) : t.text}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
