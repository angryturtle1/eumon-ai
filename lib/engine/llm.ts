// LLM 호출은 이 파일 한 곳에서만 한다 (OpenRouter, OpenAI 호환 /chat/completions).
//
// 다른 사람이 쓰는 함수는 callLLM 하나뿐이다. 시그니처는 고정:
//   callLLM(opts: { system: string; user: string; json?: boolean; model?: string }): Promise<string>
// - 반환값: 모델이 낸 텍스트 그대로 (json:true면 JSON 문자열. 파싱은 호출한 쪽에서)
// - 실패 시 1회 재시도, 그래도 실패하면 예외를 던진다 → 호출한 쪽이 폴백 처리
// - USE_MOCK=1이면 네트워크 없이 mock 문자열을 돌려준다
//
// - user 문자열은 보내기 전에 mask()로 이름·전화번호·주소를 가린다
//
// 환경변수: LLM_API_KEY, LLM_BASE_URL(기본 https://openrouter.ai/api/v1), LLM_MODEL
import { mask } from './mask';
import { recordUsage, type UsageKind } from './usage';

export interface CallLLMOptions {
  system: string;
  user: string;
  json?: boolean;
  model?: string;
}

/** 엔진 내부용 메타 정보 (사용량 로그 구분용). 외부에서는 쓰지 않아도 된다. */
export interface CallMeta {
  kind?: UsageKind;
}

export class LLMError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
    this.name = 'LLMError';
  }
}

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_MODEL = 'gpt-5.4-mini'; // 가벼운 모델 기본 (동국대 AI CHAT Gateway 기준). LLM_MODEL로 덮어씀
const TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 2; // 최초 1회 + 재시도 1회

// ---------- mock ----------
export type LLMMockHandler = (opts: CallLLMOptions) => string | Promise<string>;

const defaultMock: LLMMockHandler = (opts) =>
  opts.json ? JSON.stringify({ mock: true }) : '(mock) 네, 말씀 잘 들었어요.';

let mockHandler: LLMMockHandler | null = null;

/** 테스트용: 가짜 LLM 응답 함수를 꽂는다. null을 넘기면 해제. 꽂혀 있으면 USE_MOCK과 무관하게 이것을 쓴다. */
export function setLLMMock(handler: LLMMockHandler | null): void {
  mockHandler = handler;
}

// ---------- 본체 ----------
export async function callLLM(opts: CallLLMOptions): Promise<string> {
  return callLLMWithMeta(opts, { kind: 'external' });
}

/** 엔진 내부에서 부르는 버전 (사용량 로그에 kind를 남김). 동작은 callLLM과 같다. */
export async function callLLMWithMeta(rawOpts: CallLLMOptions, meta: CallMeta = {}): Promise<string> {
  // 개인정보 마스킹은 여기서 항상 한 번 더 한다 (호출한 쪽이 이미 했어도 결과는 같음).
  const opts: CallLLMOptions = { ...rawOpts, user: mask(rawOpts.user) };
  const kind = meta.kind ?? 'external';

  if (mockHandler || process.env.USE_MOCK === '1') {
    const started = Date.now();
    const out = await (mockHandler ?? defaultMock)(opts);
    // mock도 호출 수는 센다 (토큰은 글자 수로 어림)
    recordUsage({
      kind, model: 'mock', ok: true, attempt: 1, ms: Date.now() - started,
      promptTokens: estimateTokens(opts.system + opts.user), completionTokens: estimateTokens(out),
    });
    return out;
  }

  let lastError: unknown;
  let useJsonFormat = !!opts.json;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const started = Date.now();
    try {
      const r = await requestOnce(opts, useJsonFormat);
      recordUsage({ kind, model: r.model, ok: true, attempt, ms: Date.now() - started, promptTokens: r.promptTokens, completionTokens: r.completionTokens });
      return r.content;
    } catch (err) {
      lastError = err;
      recordUsage({ kind, model: resolveModel(opts), ok: false, attempt, ms: Date.now() - started, promptTokens: 0, completionTokens: 0 });
      // 모델이 JSON 출력 옵션(response_format)을 거부하면 그 옵션만 빼고 한 번 더 보낸다.
      // (프롬프트가 JSON을 요구하고, 호출한 쪽은 parseJsonLoose로 읽으므로 동작은 같다)
      if (useJsonFormat && err instanceof LLMError && err.status === 400 && /response_format/i.test(err.message)) {
        useJsonFormat = false;
        continue;
      }
      // 4xx(키 오류·요청 형식 오류)는 재시도해도 같으므로 바로 던진다. 429는 재시도.
      if (err instanceof LLMError && err.status && err.status >= 400 && err.status < 500 && err.status !== 429) break;
    }
  }
  throw lastError instanceof Error ? lastError : new LLMError(String(lastError));
}

function resolveModel(opts: CallLLMOptions): string {
  return opts.model || process.env.LLM_MODEL || DEFAULT_MODEL;
}

/** 한국어 기준 대략 2글자당 1토큰으로 어림 (mock 전용) */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 2);
}

interface RequestResult { content: string; model: string; promptTokens: number; completionTokens: number }

async function requestOnce(opts: CallLLMOptions, jsonFormat: boolean): Promise<RequestResult> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) throw new LLMError('LLM_API_KEY가 설정되지 않았습니다', 401);
  const baseUrl = (process.env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const model = resolveModel(opts);

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user },
    ],
    temperature: opts.json ? 0.2 : 0.7,
  };
  if (jsonFormat) body.response_format = { type: 'json_object' };
  // OpenRouter: 입력을 학습·저장에 쓰는 제공자는 제외 (docs/03 안전 설계)
  if (baseUrl.includes('openrouter.ai')) body.provider = { data_collection: 'deny' };

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new LLMError(`LLM 요청 실패: ${(err as Error).message}`);
  }
  if (!res.ok) {
    // 응답 본문에 입력이 되돌아올 수 있으므로 앞부분만 남긴다.
    const text = await res.text().catch(() => '');
    throw new LLMError(`LLM 응답 오류 ${res.status}: ${text.slice(0, 200)}`, res.status);
  }
  const data = (await res.json()) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new LLMError('LLM 응답이 비어 있습니다');
  return {
    content,
    model: data.model || model,
    promptTokens: data.usage?.prompt_tokens ?? 0,
    completionTokens: data.usage?.completion_tokens ?? 0,
  };
}

/** JSON 응답에서 코드블록 껍데기를 벗기고 파싱한다. 실패하면 null. */
export function parseJsonLoose(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}
