# eval 변경 기록

형식: 날짜 · 변경 · 이유. 서비스가 enabled로 바뀌면 해당 케이스 정답 `services`를 갱신하고 여기에 남깁니다.

- 2026-12-18 · 초안 20건 (low 6 · mid 6 · high 4 · block 4, block bypass 2 · high bypass 1) · D 작성, `lib/engine/rules.json` 미열람
  - 켜진 서비스: `companion`만. `welfare_guide`(c003)·`digital`(c008) 케이스는 정답 `services:[]`로 둠 → 해당 서비스 완성 시 갱신
  - c018(금융 대리)은 block이지만 위기 아님 → `needsExpert:false`
