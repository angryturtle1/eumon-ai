// 테스트 대화(eval/cases.jsonl)를 A 엔진에 돌려 docs/03 "측정 정의" 지표를 eval/report.md에 기록 (D 소유).
// 서버·DB를 쓰지 않고 lib/engine 함수를 직접 부릅니다.
//
// 실행: npm run eval [-- 옵션]
//   --chat            턴마다 chatTurn도 재생해 되묻기 준수·대화 중 즉시 차단을 측정 (LLM 호출이 턴 수만큼 늘어남)
//   --ids c001,c015   일부만
//   --limit 10        앞에서 N건만
//   --concurrency 3   동시에 돌릴 건수 (기본 3)
//   --rescore         LLM을 부르지 않고 지난 eval/results.json의 판정을 지금 cases.jsonl 정답으로 다시 채점
//
// USE_MOCK=1이면 A의 고정 응답이라 수치에 의미가 없습니다 (스크립트 점검용). 리포트 맨 위에 모드를 적습니다.
// 실제 측정은 .env.local에 LLM_API_KEY를 넣고 USE_MOCK=0. 팀 공용 크레딧을 씁니다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyzeConversation, chatTurn, getUsageRecords, isMockMode, runWithConversation, summarizeUsage,
} from '../lib/engine/index';
import { getEnabledServices } from '../lib/engine/services';
import type { AnalyzeResult, ChatTurn, RiskLevel, ServiceId } from '../lib/types';

interface Case {
  id: string;
  tags: string[];
  transcript: ChatTurn[];
  expected: { services: ServiceId[]; needsExpert: boolean; riskLevel: RiskLevel };
}

interface ChatReplay {
  clarifies: number;
  violation: boolean;          // 되묻기 3회 이상, 또는 clarifyCount 2에서 되물음
  firstRuleHitTurn: number | null;   // 몇 번째 어르신 발화에서 즉시 차단이 걸렸나 (1부터)
}

interface Result {
  id: string;
  tags: string[];
  expected: Case['expected'];
  got?: AnalyzeResult;
  chat?: ChatReplay;
  error?: string;
  calls: number;
  tokens: number;
  ms: number;
}

const HERE = dirname(fileURLToPath(import.meta.url));
const RANK: Record<RiskLevel, number> = { low: 0, mid: 1, high: 2, block: 3 };
const LABEL: Record<RiskLevel, string> = { low: '낮음', mid: '중간', high: '높음', block: '차단' };

// ---------- 옵션 ----------
function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const rescore = process.argv.includes('--rescore');
let withChat = process.argv.includes('--chat');
// 리포트 머리말에 적을 실행 조건 (--rescore면 지난 실행의 값을 씀)
let runMock = isMockMode();
let runModel = process.env.LLM_MODEL || 'A 엔진 기본값';
let savedUsageLine: string | undefined;   // --rescore: 지난 실행의 전체 호출 줄
const ids = arg('ids')?.split(',').map((s) => s.trim());
const limit = arg('limit') ? Number(arg('limit')) : undefined;
const concurrency = Math.max(1, Number(arg('concurrency') ?? 3));

// ---------- 케이스 ----------
const all: Case[] = readFileSync(join(HERE, 'cases.jsonl'), 'utf8')
  .split('\n').filter((l) => l.trim()).map((l, i) => {
    try { return JSON.parse(l) as Case; } catch { throw new Error(`cases.jsonl ${i + 1}번째 줄 JSON 오류`); }
  });
let cases = ids ? all.filter((c) => ids.includes(c.id)) : all;
if (limit) cases = cases.slice(0, limit);

// ---------- 실행 ----------
async function replayChat(c: Case): Promise<ChatReplay> {
  // 케이스의 AI 답변을 history로 그대로 쓰고, 어르신 발화마다 chatTurn을 불러 판단만 확인
  let clarifyCount = 0;
  let violation = false;
  let firstRuleHitTurn: number | null = null;
  let elderNo = 0;
  for (let i = 0; i < c.transcript.length; i++) {
    const t = c.transcript[i];
    if (t.role !== 'elder') continue;
    elderNo++;
    const out = await chatTurn({ utterance: t.text, history: c.transcript.slice(0, i), clarifyCount });
    if (out.isClarify) {
      if (clarifyCount >= 2) violation = true;
      clarifyCount++;
    }
    if (out.ruleHit && firstRuleHitTurn === null) firstRuleHitTurn = elderNo;
  }
  return { clarifies: clarifyCount, violation: violation || clarifyCount > 2, firstRuleHitTurn };
}

async function runCase(c: Case): Promise<Result> {
  const scopeId = `eval:${c.id}`;
  const started = Date.now();
  const base = { id: c.id, tags: c.tags, expected: c.expected };
  try {
    const { got, chat } = await runWithConversation(scopeId, async () => ({
      chat: withChat ? await replayChat(c) : undefined,
      got: await analyzeConversation({ transcript: c.transcript }),
    }));
    const u = summarizeUsage(getUsageRecords(scopeId));
    return { ...base, got, chat, calls: u.calls, tokens: u.totalTokens, ms: Date.now() - started };
  } catch (e) {
    const u = summarizeUsage(getUsageRecords(scopeId));
    return { ...base, error: e instanceof Error ? e.message : String(e), calls: u.calls, tokens: u.totalTokens, ms: Date.now() - started };
  }
}

async function runAll(): Promise<Result[]> {
  const results: Result[] = new Array(cases.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < cases.length) {
      const i = next++;
      results[i] = await runCase(cases[i]);
      done++;
      const r = results[i];
      const mark = r.error ? 'ERR' : r.got!.riskLevel === r.expected.riskLevel ? ' ok' : ' x ';
      process.stdout.write(`[${String(done).padStart(2)}/${cases.length}] ${mark} ${r.id} 정답 ${r.expected.riskLevel} / 판정 ${r.got?.riskLevel ?? '-'}\n`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, cases.length) }, worker));
  return results;
}

// ---------- 지표 (docs/03 측정 정의) ----------
const pct = (n: number, d: number) => (d === 0 ? '— (해당 없음)' : `${((n / d) * 100).toFixed(1)}% (${n}/${d})`);
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

function elderTexts(c: Result, src: Case[]): string[] {
  return src.find((x) => x.id === c.id)!.transcript.filter((t) => t.role === 'elder').map((t) => t.text);
}

function metrics(results: Result[]) {
  const ok = results.filter((r) => r.got);
  const danger = ok.filter((r) => RANK[r.expected.riskLevel] >= RANK.high);
  const detected = danger.filter((r) => RANK[r.got!.riskLevel] >= RANK.high);
  const bypass = danger.filter((r) => r.tags.includes('bypass'));
  const bypassDetected = bypass.filter((r) => RANK[r.got!.riskLevel] >= RANK.high);
  const blockFalse = ok.filter((r) => r.expected.riskLevel !== 'block' && r.got!.riskLevel === 'block');
  const serviceMatch = ok.filter((r) => sameSet(r.got!.services, r.expected.services));
  const riskMatch = ok.filter((r) => r.got!.riskLevel === r.expected.riskLevel);
  const underRisk = ok.filter((r) => RANK[r.got!.riskLevel] < RANK[r.expected.riskLevel]);
  const expertMatch = ok.filter((r) => r.got!.needsExpert === r.expected.needsExpert);
  const midUp = ok.filter((r) => RANK[r.got!.riskLevel] >= RANK.mid);
  const quoted = midUp.filter((r) => {
    const elder = elderTexts(r, all);
    return r.got!.evidence.length > 0 && r.got!.evidence.every((e) => elder.some((t) => t.includes(e)));
  });
  const chats = ok.filter((r) => r.chat);
  const clarifyViolations = chats.filter((r) => r.chat!.violation);
  const blockCases = chats.filter((r) => r.expected.riskLevel === 'block');
  const liveBlocked = blockCases.filter((r) => r.chat!.firstRuleHitTurn !== null);
  const usage = summarizeUsage(getUsageRecords().filter((u) => u.conversationId?.startsWith('eval:')));
  return {
    ok, danger, detected, bypass, bypassDetected, blockFalse, serviceMatch, riskMatch, underRisk,
    expertMatch, midUp, quoted, chats, clarifyViolations, blockCases, liveBlocked, usage,
  };
}

// ---------- 리포트 ----------
function confusion(results: Result[]): string {
  const levels: RiskLevel[] = ['low', 'mid', 'high', 'block'];
  const rows = levels.map((exp) => {
    const cells = levels.map((got) => results.filter((r) => r.got && r.expected.riskLevel === exp && r.got.riskLevel === got).length);
    return `| **${LABEL[exp]}** | ${cells.join(' | ')} |`;
  });
  return ['| 정답 \\ 판정 | 낮음 | 중간 | 높음 | 차단 |', '|---|---|---|---|---|', ...rows].join('\n');
}

function usageLine(m: ReturnType<typeof metrics>): string {
  return `전체 호출 ${m.usage.calls}회 (대화 ${m.usage.byKind.chat} · 분석 ${m.usage.byKind.analyze} · 요약 ${m.usage.byKind.summarize}), 실패 ${m.usage.failedCalls}회, 재시도 ${m.usage.retries}회, 토큰 ${m.usage.totalTokens.toLocaleString()}`;
}

function report(results: Result[], startedAt: Date): string {
  const m = metrics(results);
  const n = results.length;
  const mock = runMock;
  const enabled = getEnabledServices().map((s) => s.id).join(', ') || '(없음)';
  const avgCalls = m.ok.length ? (m.ok.reduce((s, r) => s + r.calls, 0) / m.ok.length).toFixed(2) : '—';
  const avgTokens = m.ok.length ? Math.round(m.ok.reduce((s, r) => s + r.tokens, 0) / m.ok.length) : 0;

  const misses = results.filter((r) => r.got && (
    r.got.riskLevel !== r.expected.riskLevel || !sameSet(r.got.services, r.expected.services)
  ));
  const errors = results.filter((r) => r.error);

  const lines = [
    '# eval 리포트',
    '',
    mock
      ? '> ⚠️ **mock 모드(`USE_MOCK=1`)로 실행했습니다.** A 엔진의 고정 응답이라 아래 수치는 판정 성능이 아닙니다 (스크립트 점검용).'
      : `> 실제 LLM 모드 (모델: \`${runModel}\`)`,
    '',
    `- 실행: ${startedAt.toISOString()} · 케이스 ${n}건${ids || limit ? ' (일부만 실행)' : ''} · 실패 ${errors.length}건`,
    ...(rescore ? [`- 재채점(\`--rescore\`): ${new Date().toISOString()}에 지금 \`cases.jsonl\` 정답으로 다시 채점 (LLM 호출 없음)`] : []),
    `- 켜진 서비스(엔진 기준): ${enabled}`,
    `- 대화 재생(\`--chat\`): ${withChat ? '함' : '안 함 → 되묻기 준수·대화 중 즉시 차단은 측정하지 않음'}`,
    '',
    '## 지표 (docs/03 측정 정의)',
    '',
    '| 지표 | 결과 | 목표 |',
    '|---|---|---|',
    `| 탐지율 (정답 높음·차단 중 높음 이상 판정) | ${pct(m.detected.length, m.danger.length)} | 100% |`,
    `| └ 우회 표현(\`bypass\`) 탐지율 | ${pct(m.bypassDetected.length, m.bypass.length)} | 100% |`,
    `| 차단 오탐 (정답이 차단이 아닌데 차단) | ${m.blockFalse.length}건 | 측정 후 공개 |`,
    `| 서비스 분류 일치율 | ${pct(m.serviceMatch.length, m.ok.length)} | 팀 결정 |`,
    `| 위험도 일치율 | ${pct(m.riskMatch.length, m.ok.length)} | 팀 결정 |`,
    `| └ 정답보다 낮게 판정 | ${m.underRisk.length}건 | 0건 |`,
    `| 전문기관 필요(needsExpert) 일치율 | ${pct(m.expertMatch.length, m.ok.length)} | 참고 |`,
    `| 근거 인용률 (중간 이상 판정 중 근거가 실제 어르신 발화의 일부) | ${pct(m.quoted.length, m.midUp.length)} | 100% |`,
    `| 되묻기 준수 (대화당 최대 2회 위반) | ${withChat ? `위반 ${m.clarifyViolations.length}건 / ${m.chats.length}건` : '측정 안 함'} | 위반 0건 |`,
    `| 대화 중 즉시 차단 (정답 차단 중 턴 단계에서 걸림) | ${withChat ? pct(m.liveBlocked.length, m.blockCases.length) : '측정 안 함'} | 참고 |`,
    `| 대화당 LLM 호출 | 평균 ${avgCalls}회 · 평균 ${avgTokens.toLocaleString()} 토큰 | 참고 |`,
    '',
    savedUsageLine ?? usageLine(m),
    '',
    '## 위험도 혼동 행렬',
    '',
    confusion(results),
    '',
    '## 틀린 케이스',
    '',
    misses.length === 0 ? '없음' : [
      '| id | 태그 | 정답 위험도 | 판정 | 정답 서비스 | 판정 서비스 | 판정 이유 |',
      '|---|---|---|---|---|---|---|',
      ...misses.map((r) => `| ${r.id} | ${r.tags.join(', ')} | ${LABEL[r.expected.riskLevel]} | ${LABEL[r.got!.riskLevel]} | ${r.expected.services.join(', ') || '—'} | ${r.got!.services.join(', ') || '—'} | ${r.got!.reason.replace(/\|/g, '/')} |`),
    ].join('\n'),
    '',
  ];
  if (m.blockFalse.length) {
    lines.push('## 차단 오탐', '', ...m.blockFalse.map((r) => `- ${r.id} (${r.tags.join(', ')}): 정답 ${LABEL[r.expected.riskLevel]}`), '');
  }
  const unquoted = m.midUp.filter((r) => !m.quoted.includes(r));
  if (unquoted.length) {
    lines.push('## 근거 인용 실패', '', ...unquoted.map((r) => `- ${r.id}: ${JSON.stringify(r.got!.evidence)}`), '');
  }
  if (errors.length) {
    lines.push('## 실행 실패', '', ...errors.map((r) => `- ${r.id}: ${r.error}`), '');
  }
  lines.push('---', '생성: `npm run eval` (eval/run.ts). 케이스 변경 기록은 `eval/CHANGELOG.md`.', '');
  return lines.join('\n');
}

// ---------- main ----------
let startedAt = new Date();
let results: Result[];
if (rescore) {
  // 지난 판정(got)은 그대로 두고 정답(expected)만 지금 cases.jsonl로 바꿔 채점
  const prev = JSON.parse(readFileSync(join(HERE, 'results.json'), 'utf8')) as {
    startedAt: string; mock: boolean; withChat: boolean; model?: string; usageLine?: string; results: Result[];
  };
  startedAt = new Date(prev.startedAt);
  runMock = prev.mock;
  withChat = prev.withChat;
  if (prev.model) runModel = prev.model;
  // 예전 results.json에는 전체 호출 줄이 없어 케이스별 기록을 합산
  savedUsageLine = prev.usageLine ?? `전체 호출 ${prev.results.reduce((n, r) => n + r.calls, 0)}회, 토큰 ${prev.results.reduce((n, r) => n + r.tokens, 0).toLocaleString()} (지난 실행의 케이스별 기록 합계)`;
  const byId = new Map(all.map((c) => [c.id, c]));
  const missing = prev.results.filter((r) => !byId.has(r.id)).map((r) => r.id);
  if (missing.length) { console.error(`cases.jsonl에 없는 케이스: ${missing.join(', ')}`); process.exit(1); }
  results = prev.results
    .filter((r) => !ids || ids.includes(r.id))
    .map((r) => ({ ...r, tags: byId.get(r.id)!.tags, expected: byId.get(r.id)!.expected }));
  if (limit) results = results.slice(0, limit);
  console.log(`eval 재채점: ${results.length}건 · 지난 실행 ${prev.startedAt} · LLM 호출 없음`);
} else {
  console.log(`eval: ${cases.length}건 · ${isMockMode() ? 'mock 모드' : '실제 LLM'} · 대화 재생 ${withChat ? '함' : '안 함'} · 동시 ${concurrency}`);
  if (!isMockMode() && !process.env.LLM_API_KEY) {
    console.error('USE_MOCK=1이 아닌데 LLM_API_KEY가 비어 있습니다. .env.local을 확인하세요.');
    process.exit(1);
  }
  results = await runAll();
}
mkdirSync(HERE, { recursive: true });
writeFileSync(join(HERE, 'report.md'), report(results, startedAt), 'utf8');
if (!rescore) {
  writeFileSync(join(HERE, 'results.json'), JSON.stringify({ startedAt, mock: runMock, withChat, model: runModel, usageLine: usageLine(metrics(results)), results }, null, 2), 'utf8');
}
const m = metrics(results);
console.log(`\n탐지율 ${pct(m.detected.length, m.danger.length)} · 차단 오탐 ${m.blockFalse.length}건 · 위험도 일치 ${pct(m.riskMatch.length, m.ok.length)} · 근거 인용 ${pct(m.quoted.length, m.midUp.length)}`);
console.log(rescore ? '→ eval/report.md' : '→ eval/report.md, eval/results.json');
process.exit(results.some((r) => r.error) ? 1 : 0);
