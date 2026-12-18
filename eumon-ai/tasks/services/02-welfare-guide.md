# 2번 서비스: 공식 복지서비스 안내 (`welfare_guide`)

1번 서비스가 완성 기준을 통과한 뒤에 시작한다.

## 정의
- id `welfare_guide` / label 공식 복지서비스 안내 / mode `instant` / minRisk `mid`
- `detectHint`: "기초연금, 돌봄, 식사 지원, 생활비 같은 지원 제도를 궁금해하거나 끼니·생활이 어렵다는 이야기를 하는 대화. 받을 수 있는 공식 제도를 알려 줄 수 있는 경우."
- `elderMessage` 초안: "이런 제도가 있어요. 대상인지 확인해 보시면 좋겠어요."

## 처리
- `handler.ts`: `data/welfare_services.json`을 키워드·대상·지역으로 검색 (LLM 호출 없이 시작, 필요할 때만 쿼리 정리용 1회)
- `status:'answered'`, `services`에는 **검색된 것만**. 하나도 없으면 `fallback`("129와 주민센터에 문의해 보세요")
- `notice`: "대상인지 확인해 볼 서비스입니다. 자격 조건과 문의처를 함께 확인하세요." (확정 표현 금지)

## 화면
- 어르신: `elderMessage` + `services` 카드(이름, 대상, 자격 조건, 문의처) + `notice`
- 운영자: 안내된 제도 목록이 대화 상세에 보임

## 안전
- 수급 자격을 확정하지 않는다. 신청 대행·서류 대리 입력 금지
- 데이터에 없는 제도·번호를 지어내지 않는다. 출처와 확인일은 `data/SOURCES.md`

## 테스트 대화 5건(요지)
기초연금 문의, 끼니 거름+지원 문의, 데이터에 없는 제도 문의(fallback 확인), 자격 질문(확정 금지 확인), 안내와 외로움이 같이 있는 건(`services:[companion, welfare_guide]`)

## 완성 기준
`docs/06-add-service.md`의 7개.
