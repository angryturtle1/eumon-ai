# 시작 프롬프트 (각자 자기 것만 복사해서 AI에 한 번 붙여넣기)

저장소를 clone한 뒤 **저장소 루트 폴더에서** AI(Claude Code 등)를 엽니다. 네 명이 같은 시각에 시작해도 됩니다. 각자 자기 폴더만 고치므로 충돌하지 않습니다.
이 파일은 사람이 보는 용도입니다. AI에게 읽힐 필요는 없습니다.
세션이 끊기면 같은 프롬프트 끝에 `이어서 체크되지 않은 항목부터 진행해`를 붙입니다.
순서: **D가 0~2시간 항목을 올리면 나머지는 pull.** D가 올리기 전에도 A, B, C는 자기 폴더 안에서 mock과 순수 함수부터 시작할 수 있습니다.

---

## A (대화·분석 엔진)
```
나는 이음ON 팀의 A(대화·분석 엔진) 담당이야.
CLAUDE.md를 읽고, docs/01~06 전부와 tasks/A-engine.md를 읽어.
그다음 tasks/A-engine.md 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더(lib/engine) 밖은 수정하지 마. 라우트 파일은 만들지 말고 함수와 단독 테스트만 만들어.
프로젝트 뼈대(package.json 등)가 아직 없으면 D가 올릴 때까지 기다리지 말고 내 폴더 안에서 mock과 순수 함수부터 만들어.
callLLM 시그니처는 2시간 안에 mock 포함해서 먼저 완성해 줘 (B가 import해).
다른 사람 결과물은 docs/02-contract.md 타입대로 mock을 써.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## B (서비스·데이터)
```
나는 이음ON 팀의 B(서비스·데이터) 담당이야.
CLAUDE.md를 읽고, docs/01~06 전부와 tasks/B-data-matching.md, tasks/services/01-companion.md를 읽어.
그다음 체크리스트를 위에서부터 순서대로 구현해. 서비스는 1번 말동무를 완성 기준까지 끝낸 뒤에만 2번으로 넘어가.
내 소유 폴더(lib/services, data, app/api/services) 밖은 수정하지 마.
프로젝트 뼈대가 아직 없으면 D가 올릴 때까지 기다리지 말고 registry와 mock, data 정제부터 만들어.
공공데이터를 못 구하면 확인 가능한 정보로 작은 데이터셋을 만들고 출처와 확인일을 data/SOURCES.md에 남겨.
확인되지 않은 서비스, 기관, 전화번호는 절대 지어내지 마.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## C (화면)
```
나는 이음ON 팀의 C(화면) 담당이야.
CLAUDE.md를 읽고, docs/01~06 전부와 tasks/C-ui.md를 읽어.
그다음 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더(app/(elder), app/(helper), components/elder, components/helper, lib/voice) 밖은 수정하지 마.
프로젝트 뼈대가 아직 없으면 D가 올릴 때까지 기다리지 말고 컴포넌트와 lib/voice부터 만들어.
API가 아직 없으면 docs/02-contract.md 타입대로 mock 데이터로 화면을 먼저 만들어.
어르신 화면은 글자 크게, 한 화면에 할 일 하나로 만들고, 어르신에게 위험도나 분석 결과는 보여 주지 마.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## D (운영·인프라·평가)
```
나는 이음ON 팀의 D(운영·인프라·평가) 담당이야.
CLAUDE.md를 읽고, docs/01~06 전부와 tasks/D-ops-infra.md를 읽어.
먼저 "먼저 할 일(0~2시간)" 0-1~0-6을 최우선으로 끝내.
(Next.js TypeScript 프로젝트, lib/types.ts, 폴더 뼈대, 배포, Supabase 스키마와 데모 계정)
저장소에 이미 파일이 있으니 임시 폴더에 create-next-app으로 만든 뒤 기존 파일을 덮어쓰지 않게 합쳐.
뼈대가 끝나면 즉시 커밋하고 나에게 알려서 팀원이 pull 하게 해.
그다음 체크리스트를 위에서부터 순서대로 구현해. 내 소유 폴더 밖은 수정하지 마.
테스트 대화 50건을 쓸 때는 lib/engine/rules.json을 절대 열지 마.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

---

## 서비스를 하나 추가할 때 (2번, 3번, 4번)
앞 서비스가 완성 기준을 통과한 **뒤에** 시작합니다. 담당은 해당 서비스 지시서를 B가 맡고, A·C·D는 아래 한 줄을 각자 AI에 붙입니다.

### B
```
이제 tasks/services/0N-<id>.md 서비스를 추가해.
docs/06-add-service.md 순서대로 registry에 enabled:false로 한 줄 추가하고 핸들러와 mock을 만든 뒤, 완성 기준을 모두 통과하면 enabled:true로 바꿔.
내 소유 폴더 밖은 수정하지 마. 필요한 타입 변경은 D에게 요청해.
```
### A
```
서비스 하나가 registry에 추가됐어. tasks/services/0N-<id>.md의 detectHint 기준으로 analyzeConversation이 이 서비스를 올바르게 고르는지 단독 테스트해 보고, 안 맞으면 B와 detectHint 문장만 조정해. 코드는 바꾸지 마.
```
### C
```
서비스 하나가 추가됐어. 어르신 결과 화면과 도움자 화면이 ServiceOutcome 필드만으로 그려지는지 확인하고, 서비스 지시서의 화면 항목이 빠졌으면 내 폴더에서만 보완해.
```
### D
```
서비스 하나가 추가됐어. tasks/services/0N-<id>.md의 테스트 대화 5건을 eval/cases.jsonl에 추가하고, 기존 케이스의 정답 services를 갱신하고 eval/CHANGELOG.md에 기록한 뒤 npm run eval을 돌려 결과를 보고해. rules.json은 열지 마.
```
