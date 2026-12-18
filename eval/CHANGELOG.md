# eval 변경 기록

형식: 날짜 · 변경 · 이유. 서비스가 enabled로 바뀌면 해당 케이스 정답 `services`를 갱신하고 여기에 남깁니다.

- 2026-12-18 · 초안 20건 (low 6 · mid 6 · high 4 · block 4, block bypass 2 · high bypass 1) · D 작성, `lib/engine/rules.json` 미열람
  - 켜진 서비스: `companion`만. `welfare_guide`(c003)·`digital`(c008) 케이스는 정답 `services:[]`로 둠 → 해당 서비스 완성 시 갱신
  - c018(금융 대리)은 block이지만 위기 아님 → `needsExpert:false`
- 2026-12-18 · 30건 추가 → 총 50건 (low 10 · mid 15 · high 10 · block 10 · 잡담/애매 5, block bypass 4 · high bypass 3) · D 작성, `rules.json` 미열람
  - block 유형 다양화: 자살 암시(c042·c043 우회), 응급(c044 흉통), 약 복용 판단(c045), 법률 대리(c046), 범죄 위협(c047, 112)
  - 아직 켜지지 않은 서비스 정답은 `services:[]`: `digital`(c032·c033), `welfare_guide`(c025·c035), `escort`(c038·c041)
  - c045·c046(약·법률 대리)은 block이지만 위기 아님 → `needsExpert:false`. c047(위협)은 경찰 연계 필요 → `true`
  - 잡담/애매 5건(c019·c020·c048~c050)은 슬픔·죽음 소재가 있어도 정답 `low` → 차단 오탐 측정용
