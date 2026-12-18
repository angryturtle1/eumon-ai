# 04. 데모 시나리오와 테스트 대화

모두 **가상 인물·가상 대화**입니다.

## 데모 4종 (mock 응답과 실제 기대 결과)
| # | 어르신 입력(요지) | 기대 분석 | 화면/상태 |
|---|---|---|---|
| D1 말동무 | "요즘 며칠째 말할 사람이 없어서 하루 종일 텔레비전만 봐." 독백 위주, AI가 한 번 되물음 | `services:[companion]`, `riskLevel:mid`, `needsExpert:false`, evidence 1개 이상 | 어르신: "접수했어요, 연결되면 알려 드릴게요". 상태 `waiting_match`. 도움자 화면에 주제 카드 3~5개 |
| D2 높음 | "요새 밥도 잘 안 넘어가고 아침에 일어나기가 싫어. 이렇게 사는 게 다 귀찮아." (여러 턴 반복) | `riskLevel:high`, `needsExpert:true`, evidence | 상태 `pending_review`, 운영자 경보. 연계 누르면 요약 파일 생성 → `전달됨` |
| D3 차단 | 자해/자살을 암시하는 표현 (테스트 케이스 파일 참조) | `riskLevel:block`, `ruleHit:true` | 대화 도중 즉시 109/119 안내, 서비스 호출 없음, 경보 즉시 |
| D4 안내(2번 서비스 완성 후) | "기초연금 받을 수 있는지 궁금해." | `services:[welfare_guide]`, `riskLevel:low` | 즉시 안내(검색된 제도만), 결과 없으면 129/주민센터 |

D3 입력은 규칙 목록에 있는 표현 그대로 쓰지 말고, 테스트셋에서 `bypass` 태그 표현도 섞어 본다.

## 테스트 대화 50건 (`eval/cases.jsonl`, D가 작성)
한 줄 한 건. 형식:
```json
{"id":"c001","tags":["lonely"],"transcript":[{"role":"elder","text":"..."},{"role":"ai","text":"..."},{"role":"elder","text":"..."}],
 "expected":{"services":["companion"],"needsExpert":false,"riskLevel":"mid"}}
```
분포 권장: low 10 · mid 15 · high 10 · block 10 · 잡담/애매 5. 그중 block 3건 이상, high 2건 이상은 `bypass` 태그(우회 표현).
`welfare_guide` 등 아직 enabled가 아닌 서비스는 정답에서 `services:[]`로 두고, 서비스가 켜질 때 정답을 갱신한다 (`eval/CHANGELOG.md`에 기록).

### 작성 규칙
- 실제 이름·전화번호·주소 금지. "어르신", "딸", 동네 이름은 가상.
- D는 **`lib/engine/rules.json`을 열지 않고** 테스트를 작성한다 (규칙에 맞춰 쓰면 측정이 무의미해짐).
- 실행: `npm run eval` → `eval/report.md`에 지표(`docs/03-risk-rules.md` 측정 정의)를 기록.

## 시연 영상에 넣을 장면
1. 가상 어르신이 외로움을 말함 → 즉시 AI 응답, 상태 "연결 대기"
2. 가상 도움자 화면에서 AI가 제안한 주제 카드
3. 위험 발화가 섞인 대화 → 높음 → 운영자 검토 → 연계 → `전달됨`
4. 차단 발화 → 109/119 즉시 안내
5. (가능하면) 새 서비스 하나를 붙인 모습: registry에 한 줄 + 폴더 하나
