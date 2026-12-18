'use client';
// 운영자 경보 목록. GET /api/alerts?status=...
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { AlertItem, AlertStatus } from '@/lib/types';
import {
  ALERT_STATUS_LABEL, REASON_LABEL, REVIEW_LIMIT_BUSINESS_DAYS, RISK_LABEL, RISK_STYLE,
  businessDaysSince, formatTime,
} from './labels';

const TABS: AlertStatus[] = ['open', 'watching', 'linked', 'dismissed'];
const ORDER = { block: 0, high: 1, mid: 2, low: 3 } as const;

export function AlertList() {
  const [tab, setTab] = useState<AlertStatus>('open');
  const [alerts, setAlerts] = useState<AlertItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/alerts?status=${tab}`, { cache: 'no-store' });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? '불러오지 못했어요.');
        if (alive) {
          setAlerts((body as AlertItem[]).sort((a, b) => ORDER[a.riskLevel] - ORDER[b.riskLevel] || b.createdAt.localeCompare(a.createdAt)));
          setError(null);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      }
    };
    load();
    const timer = setInterval(load, 10_000);   // 차단 건이 바로 보이도록 10초마다 새로고침
    return () => { alive = false; clearInterval(timer); };
  }, [tab]);

  return (
    <section>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => { if (t !== tab) { setAlerts(null); setTab(t); } }}
            className={`rounded-full border px-4 py-1.5 text-sm ${tab === t ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 bg-white text-neutral-700'}`}
          >
            {ALERT_STATUS_LABEL[t]}
          </button>
        ))}
      </div>

      {error && <p className="rounded border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>}
      {!error && alerts === null && <p className="text-neutral-500">불러오는 중…</p>}
      {alerts?.length === 0 && <p className="text-neutral-500">{ALERT_STATUS_LABEL[tab]} 경보가 없어요.</p>}

      <ul className="space-y-3">
        {alerts?.map((a) => {
          const waited = businessDaysSince(a.createdAt);
          const overdue = a.status === 'open' && a.riskLevel !== 'mid' && waited > REVIEW_LIMIT_BUSINESS_DAYS;
          return (
            <li key={a.id}>
              <Link
                href={`/operator/${a.id}`}
                className={`block rounded-lg border bg-white p-4 shadow-sm hover:border-neutral-500 ${overdue ? 'border-red-500 ring-2 ring-red-200' : 'border-neutral-200'}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded border px-2 py-0.5 text-sm font-semibold ${RISK_STYLE[a.riskLevel]}`}>
                    {RISK_LABEL[a.riskLevel]}
                  </span>
                  <span className="text-sm text-neutral-700">{REASON_LABEL[a.reasonKind]}</span>
                  <span className="ml-auto text-sm text-neutral-500">{formatTime(a.createdAt)}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-neutral-900">“{a.evidence[0] ?? '근거 발화 없음'}”</p>
                {a.status === 'open' && (
                  <p className={`mt-1 text-xs ${overdue ? 'font-semibold text-red-700' : 'text-neutral-500'}`}>
                    대기 {waited}근무일{overdue ? ` · 내부 기준 ${REVIEW_LIMIT_BUSINESS_DAYS}근무일 초과` : ''}
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
