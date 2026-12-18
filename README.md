# 이음ON 개발 킷 (4명 동시 개발용)

## 시작 순서 (전원 공통)
1. 이 폴더 전체를 저장소 루트에 넣고 `git init` 후 첫 커밋 (D가 진행, 나머지는 clone)
2. 각자 역할을 정함 (아래 표에 이름 적기)
3. 각자 자기 AI(Claude Code 등)를 저장소 루트에서 열고, 아래 **시작 프롬프트**를 붙여넣기
4. D가 0~2시간 안에 저장소/DB/배포/`lib/types.ts`를 먼저 올림. 나머지는 mock으로 바로 시작

## 역할
| 역할 | 이름 | 한 줄 설명 | 지시서 |
|---|---|---|---|
| A 엔진 | | 요청 정리, 과제카드, 위험도 판정, 2중 가드레일 | `tasks/A-engine.md` |
| B 데이터·매칭 | | 동작구 데이터 정제, 복지서비스 검색(RAG), GIS 매칭 | `tasks/B-data-matching.md` |
| C 화면 | | 어르신 음성 화면, 도움자 모바일 화면, 음성 입출력 | `tasks/C-ui.md` |
| D 운영·인프라 | | DB/배포/오케스트레이션, 운영자 화면, 테스트 50건·측정 | `tasks/D-ops-infra.md` |

## 시작 프롬프트 (자세한 역할별 전체 프롬프트는 `PROMPTS.md`)
`<역할>`만 A/B/C/D로 바꿉니다.

```
나는 이음ON 팀의 <역할> 담당이야.
CLAUDE.md를 읽고, docs/01~05 전부와 tasks/<역할 파일>.md를 읽어.
그다음 tasks 파일의 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더 밖은 수정하지 말고, 다른 사람 결과물은 docs/02-contract.md 타입대로 mock을 만들어 쓰고,
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## 문서 구성
```
CLAUDE.md / AGENTS.md        공통 규칙 (AI가 자동으로 읽음)
docs/01-product.md           제품 정의, 범위
docs/02-contract.md          타입, API, DB 계약 (가장 중요)
docs/03-risk-rules.md        위험도 판정 규칙
docs/04-demo-and-tests.md    데모 3종, 테스트 대화 50건 형식
docs/05-schedule.md          24시간 일정, 동기화 지점
tasks/A-engine.md            A 지시서
tasks/B-data-matching.md     B 지시서
tasks/C-ui.md                C 지시서
tasks/D-ops-infra.md         D 지시서
```

## 합치는 시점 (동기화)
- 2시간: D가 저장소, DB, 배포, `lib/types.ts` 완료 → 전원 pull
- 8시간: 각자 mock 기반 완성 → D가 오케스트레이션(`/api/requests`)에 실제 모듈 연결 시작
- 12시간: 글 입력으로 데모 3종 전체 동작
- 16시간: 음성 연결, 운영자 검토 포함 동작
- 20시간: 기능 동결. 측정/버그 수정만
- 24시간: 최종 배포, 시연 영상, 발표 연습
