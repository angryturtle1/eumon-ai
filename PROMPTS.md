# 시작 프롬프트 (각자 자기 것만 복사해서 AI에 한 번 붙여넣기)

저장소를 clone한 뒤, **저장소 루트 폴더에서** AI(Claude Code 등)를 엽니다.
이 파일(`PROMPTS.md`)은 사람이 보는 용도입니다. AI에게 읽힐 필요는 없습니다.

세션이 끊기면 같은 프롬프트 끝에 `이어서 체크되지 않은 항목부터 진행해`를 붙입니다.

---

## A (엔진)
```
나는 이음ON 팀의 A(엔진) 담당이야.
CLAUDE.md를 읽고, docs/01~05 전부와 tasks/A-engine.md를 읽어.
그다음 tasks/A-engine.md 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더(lib/engine, app/api/analyze) 밖은 수정하지 마.
아직 프로젝트 뼈대(package.json 등)가 없으면 D가 올릴 때까지 기다리지 말고, 내 폴더 안에서 mock과 순수 함수부터 만들어.
다른 사람 결과물은 docs/02-contract.md 타입대로 mock을 써.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## B (데이터·매칭)
```
나는 이음ON 팀의 B(데이터·매칭) 담당이야.
CLAUDE.md를 읽고, docs/01~05 전부와 tasks/B-data-matching.md를 읽어.
그다음 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더(lib/welfare, lib/matching, data, app/api/guide, app/api/match) 밖은 수정하지 마.
아직 프로젝트 뼈대가 없으면 D가 올릴 때까지 기다리지 말고, data/ 정제와 순수 함수부터 만들어.
공공데이터를 못 구하면 확인 가능한 정보로 작은 정제 데이터셋을 만들고 출처를 data/SOURCES.md에 남겨.
확인되지 않은 서비스나 주소는 지어내지 마.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## C (화면)
```
나는 이음ON 팀의 C(화면) 담당이야.
CLAUDE.md를 읽고, docs/01~05 전부와 tasks/C-ui.md를 읽어.
그다음 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더(app/(elder), app/(helper), components/elder, components/helper, lib/voice) 밖은 수정하지 마.
아직 프로젝트 뼈대가 없으면 D가 올릴 때까지 기다리지 말고, 컴포넌트와 lib/voice부터 만들어.
API가 아직 없으면 docs/02-contract.md 타입대로 mock 데이터로 화면을 먼저 만들어.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```

## D (운영·인프라)
```
나는 이음ON 팀의 D(운영·인프라) 담당이야.
CLAUDE.md를 읽고, docs/01~05 전부와 tasks/D-ops-infra.md를 읽어.
먼저 "먼저 할 일(0~2시간)" 0-1~0-6을 최우선으로 끝내.
(Next.js TypeScript 프로젝트, lib/types.ts, 폴더 뼈대, 배포, Supabase 스키마)
저장소에 이미 파일이 있으니, 임시 폴더에 create-next-app으로 만든 뒤 기존 파일을 덮어쓰지 않게 합쳐.
뼈대가 끝나면 즉시 커밋하고 나에게 알려서 팀원이 pull 하게 해.
그다음 체크리스트를 위에서부터 순서대로 구현해.
내 소유 폴더 밖은 수정하지 마.
테스트 대화 50건을 쓸 때는 lib/engine/rules.json을 절대 열지 마.
항목 하나가 끝날 때마다 체크박스를 [x]로 바꾸고 한 줄로 보고해.
```
