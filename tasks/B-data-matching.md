# B. 데이터·매칭 담당 (공공데이터 정제 · 복지서비스 검색 RAG · GIS 안전 매칭)

## 내 소유 폴더
`lib/welfare/**`, `lib/matching/**`, `data/**`, `app/api/guide/**`, `app/api/match/**`  (이 밖은 수정 금지)

## 만들 것
1. `POST /api/guide`: 요청에 맞는 **공식 복지서비스/기관**을 검색해서 안내 (`GuideResult`)
2. `POST /api/match`: 거리, 도움자 인증, 공공장소 여부를 점수화한 **매칭 후보** (`MatchCandidate[]`)
3. 동작구 정제 데이터셋 (복지서비스, 시설, 급식소, 경로당, 봉사 프로그램)

계약은 `docs/02-contract.md`.

## 사용 공공데이터 (제공기관)
| 데이터 | 쓰임 |
|---|---|
| 중앙부처/지자체 복지서비스 (한국사회보장정보원) | 지역/연령/수요 유형에 맞는 서비스 → 공식서비스 우선 안내, 자격 확인 항목 |
| 사회복지시설정보서비스 (한국사회보장정보원) | 가까운 공식 기관과 안전한 만남 장소 → 연계 기관, 공공장소 매칭 |
| 전국무료급식소표준데이터 (지자체) | 가까운 급식 지원 → 급식 안내. 동작구 정보가 부족하면 복지관 공개 정보로 보완 |
| 자원봉사 프로그램 및 캠페인 (행정안전부) | 말동무/동행 봉사 프로그램 → 인증 봉사 연결 |
| 마을회관/경로당 표준데이터 (공공데이터포털) | 가까운 노인 거점 → 공공장소 후보 |

> 이틀 안에 실시간 API에 의존하지 않는다. **동작구 데이터만 미리 정제해서 `data/`에 저장**하고 쓴다 (행사장에서 API 장애 방지, 좌표 누락/갱신 지연 대비).
> 인터넷에서 못 받으면 확인 가능한 공개 정보로 **작은 정제 데이터셋(서비스 20~30건, 시설 20~30곳)**을 직접 만들고, 출처 컬럼을 남긴다. 확인되지 않은 서비스/주소를 지어내지 않는다.

## 파일 구조
```
data/
  raw/                       받은 원본 (커밋 가능한 것만)
  dongjak-services.json      WelfareService[] 정제본 (tags 포함)
  dongjak-facilities.json    Facility[] 정제본 (lat/lng 필수)
  helpers.mock.json          Helper[] 가상 도움자 10~15명 (verified 섞기, 동작구 안 좌표)
  seed.sql                   D가 DB에 넣을 수 있게 (선택)
  SOURCES.md                 각 데이터의 출처/기준일/정제 방법
lib/welfare/
  search.ts                  searchServices(taskCard, requestType) → WelfareService[]
  guide.ts                   buildGuide(input) → GuideResult
  mock.ts
lib/matching/
  score.ts                   scoreCandidate(...)
  match.ts                   match(input) → MatchCandidate[] (상위 3)
  mock.ts
app/api/guide/route.ts
app/api/match/route.ts
```

## 체크리스트 (위에서부터)
- [ ] 1. `mock.ts` 2개 + route 2개 뼈대: `USE_MOCK=1`이면 데모 3종 기대 결과 반환 (**2시간 안에**)
- [ ] 2. `helpers.mock.json`: 가상 도움자 (말동무/디지털/동행 섞어서, `verified:false`도 몇 명 포함해 필터 시연). 실존 인물처럼 보이지 않게
- [ ] 3. 동작구 시설 정제 (`dongjak-facilities.json`): 좌표 없으면 주소로 보완하거나 제외. 경로당/복지관/주민센터/도서관/급식소
- [ ] 4. 복지서비스 정제 (`dongjak-services.json`): 노인돌봄/이동지원/급식/디지털 교육/말벗 프로그램 등. 각 항목에 `tags`(예: `meal`, `companion`, `digital`, `hospital`, `mobility`)
- [ ] 5. `searchServices`: **태그/지역/연령/수요 유형 조건 검색**이 기본. (임베딩이 필요 없으면 쓰지 말 것. 단순 조건 검색이 더 안정적). 결과가 없으면 빈 배열
- [ ] 6. `buildGuide`: 검색된 것만 담고, 없으면 `fallback`에 "129(보건복지상담센터)와 주민센터에 문의" 문구. `notice`는 "대상인지 확인해 볼 서비스입니다. 자격 조건과 문의처를 함께 확인하세요."
- [ ] 7. 점수 계산 (`score.ts`, 기본식):  
  `score = 0.5*거리점수 + 0.3*인증 + 0.2*공공장소`  
  거리점수 = `max(0, 1 - 거리m/3000)`, 인증 = 인증 도움자 1/아니면 0, 공공장소 = 시설 유형이 공공이면 1.  
  **`verified:false` 도움자는 후보에서 제외.** 도움자 종류가 요청 유형과 맞아야 함 (companion/digital/escort)
- [ ] 8. `match`: 어르신 좌표와 가까운 공공장소를 고르고, 그 장소에 갈 수 있는 도움자와 짝지어 상위 3개. 가정 방문 후보 절대 생성 금지
- [ ] 9. 병원동행(`hospital`)은 매칭 후보를 만들되 **흐름 시연용**이므로 `scoreBreakdown`만 정상이면 됨 (실제 예약/연동 없음)
- [ ] 10. `SOURCES.md` 작성 (발표/심사에서 출처 질문 대비)

## 완료 기준
- 데모 3종 입력에서 의미 있는 서비스/기관/도움자 후보가 나온다 (말동무→경로당·복지관, 디지털→주민센터·복지관, 병원동행→노인돌봄·이동지원)
- 검색 결과가 없는 입력에서 서비스를 지어내지 않고 `fallback`이 나온다
- 인증 안 된 도움자는 절대 후보에 안 나온다

## 다른 담당과의 접점
- **D**의 `/api/requests`가 내 `guide`, `match`를 호출한다. 시그니처 바꾸지 말 것.
- **D**가 DB 시드가 필요하면 `data/*.json` 또는 `data/seed.sql`을 가져간다.
- **C**의 도움자 화면은 `GuideResult.services`/`MatchCandidate.place`를 보여준다. 필드명 바꾸지 말 것.
