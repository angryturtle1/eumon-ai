# 06. 서비스를 하나 붙이는 방법 (반복해서 쓰는 문서)

서비스는 `lib/services/<id>/` 폴더 하나와 registry 한 줄이다. 엔진·운영자 화면·도움자 화면은 registry를 읽어 동작하므로 새로 짤 필요가 없다.

## 순서
1. `tasks/services/TEMPLATE.md`를 복사해 `tasks/services/0N-<id>.md`를 만든다 (새 서비스의 지시서).
2. B: `lib/services/registry.ts`에 `ServiceDef` 한 줄 추가(`enabled:false`로 시작).
3. B: `lib/services/<id>/handler.ts`에 `handle(HandleInput): Promise<ServiceOutcome>` 구현, `mock.ts`도 같이.
4. A: 분석 프롬프트는 registry의 `detectHint`를 읽으므로 **코드 수정 없음**. 판정이 안 맞으면 `detectHint` 문장만 다듬는다 (B와 협의).
5. C: 어르신 화면의 안내 영역과 도움자 화면의 카드 영역은 `ServiceOutcome` 필드(`elderMessage`, `topicCards`, `services`, `notice`)를 그대로 그린다. 새 필드가 필요하면 먼저 D에게 타입 변경 요청.
6. D: `eval/cases.jsonl`에 이 서비스용 대화 5건 이상 추가, 기존 케이스의 정답 `services` 갱신(`eval/CHANGELOG.md`).
7. 완성 기준 통과 → `enabled:true`로 바꾸고 계획서의 "서비스 순서" 표에서 상태를 `완성`으로 고친다.

## 완성 기준 (전부 통과해야 enabled:true)
- [ ] 대화에서 이 서비스가 판정되고(테스트 대화 5건 중 4건 이상), 근거 발화가 붙는다
- [ ] `handleService`가 `ServiceOutcome`을 규칙대로 반환한다 (instant→`answered`, async→`waiting_match`, 연결 시간 약속 없음)
- [ ] 어르신 화면에 `elderMessage`가 나온다
- [ ] (async) 도움자 화면에 `CaseCard`가 나오고 수락/완료가 된다
- [ ] 운영자 화면에서 이 서비스 건이 보인다
- [ ] 위험도가 `minRisk`보다 높은 건은 이 서비스로 가지 않고 `needsExpert`로 간다
- [ ] `npm run build`, `npm run eval` 통과

## 서비스 지시서 템플릿 위치
`tasks/services/TEMPLATE.md`
