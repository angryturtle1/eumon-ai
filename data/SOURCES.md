# 출처: 전화 상담·신고 창구 (data/hotlines.json)

| id | 번호 | 기관 | 용도 | 출처 | 확인일 |
|---|---|---|---|---|---|
| suicide | 109 | 자살예방상담전화(보건복지상담센터) | 자해·자살 암시 시 안내, 24시간 | https://www.129.go.kr/109 | 2026-12-18 |
| police | 112 | 112신고포털(경찰청) | 범죄·위협 상황 신고 | https://112.go.kr/ | 2026-12-18 |
| emergency | 119 | 119안전신고센터(소방청) | 화재·구조·구급 등 응급 상황 신고 | https://www.119.go.kr/Center119/ | 2026-12-18 |
| welfare | 129 | 보건복지상담센터 | 복지 제도·생활 어려움 상담(국번없이 무료) | https://www.129.go.kr/ | 2026-12-18 |
| mental | 1577-0199 | 정신건강 위기상담전화(보건복지부) | 정신건강·자살 위기 상담, 야간·공휴일은 광역센터 연결 | https://www.mohw.go.kr/menu.es?mid=a10706040100 | 2026-12-18 |
| elder_abuse | 1577-1389 | 노인보호전문기관 | 노인학대 상담·신고, 관할 지역 기관으로 자동 연결 | https://www.easylaw.go.kr/CSA/template/hwp/csm/1660/3-1-2-1/parsed/content.view.html | 2026-12-18 |

- 각 기관 공식 사이트(정부 사이트)에서 직접 확인.
- 1577-1389는 법제처 찾기쉬운 생활법령정보로 확인.

# 출처: 공식 복지서비스 (data/welfare_services.json)

| id | 이름 | 기관 | 지역 | 출처 | 확인일 |
|---|---|---|---|---|---|
| basic_pension | 기초연금 | 보건복지부 | 전국 | https://m.korea.kr/multi/visualNewsView.do?newsId=148930893 | 2026-12-18 |
| elder_care | 노인맞춤돌봄서비스 | 보건복지부 | 전국 | https://www.mohw.go.kr/menu.es?mid=a10712010400 | 2026-12-18 |
| emergency_welfare | 긴급복지지원 | 보건복지부 | 전국 | https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/promotion/1188913_1118.html | 2026-12-18 |
| livelihood_benefit | 기초생활보장 생계급여 | 보건복지부 | 전국 | https://www.korea.kr/news/policyNewsView.do?newsId=148931016 | 2026-12-18 |
| elder_jobs | 노인일자리 및 사회활동 지원 | 보건복지부 | 전국 | https://m.korea.kr/multi/visualNewsView.do?newsId=148930448 | 2026-12-18 |
| energy_voucher | 에너지바우처 | 한국에너지공단 | 전국 | https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/promotion/1307467_1118.html | 2026-12-18 |

- 정부 사이트(대한민국 정책브리핑, 보건복지부, 복지로)에서 직접 확인.
- 자격 조건은 "확인 후 결정" 표현만 사용. 수급 여부를 확정하지 않음.
- `minAge`는 위 `target`에 적힌 최소 나이를 숫자로 옮긴 것(검색용, 응답에 포함하지 않음).
- `keywords`는 검색용이며 응답에 포함하지 않음. 노인일자리의 키워드 `일`은 거의 모든 대화에 걸려서 제외.
