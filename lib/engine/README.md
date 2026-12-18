# lib/engine — 대화·분석 엔진 (A 소유)

서버 전용 모듈입니다 (`node:async_hooks` 사용). 클라이언트 컴포넌트에서 import하지 마세요.

## 다른 사람이 쓰는 것
| 누가 | import | 설명 |
|---|---|---|
| D (오케스트레이터) | `chatTurn`, `analyzeConversation`, `summarize` from `lib/engine` | 시그니처는 `docs/02-contract.md` 그대로 |
| B (주제 카드) | `callLLM` from `lib/engine/llm` | `callLLM({system, user, json?, model?}): Promise<string>`. 실패 시 재시도 1회 후 예외 → 호출한 쪽이 폴백. `user`는 자동 마스킹 |
| D (선택) | `runWithConversation(id, fn)`, `summarizeUsage(getUsageRecords(id))` | 대화 단위 LLM 호출 수·토큰 집계 |

- `USE_MOCK=1`이면 세 함수 모두 `mock.ts` 고정 응답(D1~D3), `callLLM`도 네트워크 없이 mock 문자열.
- 환경변수: `LLM_API_KEY`, `LLM_BASE_URL`(기본 OpenRouter), `LLM_MODEL`(기본 가벼운 모델), `LLM_USAGE_LOG=0`(사용량 로그 끄기).

## 파일
| 파일 | 내용 |
|---|---|
| `index.ts` | 공개 입구, mock/real 전환 |
| `llm.ts` | LLM 호출 유일 지점 (마스킹·재시도·사용량 기록·`data_collection: deny`) |
| `mask.ts` | 이름·전화·주소 등 마스킹 |
| `rules.json` / `rules.ts` | 위험 표현 규칙 (`block`은 늘리는 쪽으로만), `checkRules(text)` |
| `crisis.ts` | 차단 시 고정 안내문 (109/112/119) |
| `chat.ts` / `analyze.ts` / `summarize.ts` | 세 함수 실제 구현 |
| `combine.ts` | 규칙+AI 결합, 근거 검증, 서비스 후처리 (순수 함수) |
| `usage.ts` | LLM 호출 수·토큰 기록 (내용은 남기지 않음) |
| `contract-types.ts` | **임시** 계약 타입 사본 |
| `services.ts` / `mock-services.ts` | 서비스 목록 통로 (**임시** mock) |

## 다른 사람 결과물이 올라오면 바꿀 곳 (A가 함)
1. D가 `lib/types.ts`를 올리면 → `contract-types.ts` 내용을 `export type * from '../types';` 한 줄로.
2. B가 `lib/services/index.ts`를 올리면 → `services.ts`에서 `listServices()`를 쓰도록 교체.
3. B가 `lib/services/hotlines.ts`를 올리면 → `crisis.ts` 번호를 거기서 읽도록 교체.

## 단독 테스트 (의존성 없음, Node 22.18+/24)
```bash
node --import ./lib/engine/__tests__/register.mjs --test "lib/engine/__tests__/*.test.ts"
# 실제 LLM으로 D1~D3 확인 (분석 3회 호출, 크레딧 사용)
RUN_LIVE=1 LLM_API_KEY=... node --import ./lib/engine/__tests__/register.mjs --test lib/engine/__tests__/demo.test.ts
```
`package.json`이 생기면 D에게 `"test:engine"` 스크립트로 위 명령을 넣어 달라고 요청.
