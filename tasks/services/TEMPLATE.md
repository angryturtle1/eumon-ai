# 서비스 지시서 템플릿: <서비스 이름> (`<id>`)

복사해서 `tasks/services/0N-<id>.md`로 저장하고 빈칸을 채운다. 담당자는 이 파일과 `docs/06-add-service.md`만 읽고 시작할 수 있어야 한다.

## 정의
- id / label / mode(instant | async) / minRisk
- `detectHint` (분석 프롬프트에 그대로 들어가는 한두 문장):
- 어르신에게 보이는 말(`elderMessage`) 초안:

## 처리
- 핸들러가 하는 일:
- LLM 호출 여부와 횟수(없으면 없음):
- 쓰는 데이터와 출처(확인된 것만):

## 화면
- 어르신 화면에 추가로 보이는 것(없으면 `ServiceOutcome` 기본 필드만):
- 도움자 화면에 보이는 것(async만):
- 운영자 화면에 추가로 보이는 것:

## 안전
- 이 서비스가 다루지 않는 것(차단으로 넘기는 것):
- 위험도 상한(`minRisk`)과 넘을 때 동작:

## 테스트
- `eval/cases.jsonl`에 추가할 대화 5건(요지):

## 완성 기준
`docs/06-add-service.md`의 완성 기준 7개를 그대로 적용.
