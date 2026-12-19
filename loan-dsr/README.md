# 덕케이픽 · 2026~2027 대출한도 · 대체소득 DSR 마스터

- 라이브: https://rhdejrgus95-ai.github.io/loan-dsr/
- 기준일: 2026-12-16 (2026년 하반기 스트레스 DSR 3단계 / 10·15 대책 / 2026.4.1·8.13 대책)
- 구성: `index.html` · `style.css` · `calc.js`(계산 엔진) · `report.js`(심층 리포트 3종·코드) · `app.js`(입력·렌더·잠금 경계)

## 무료 / PRO 경계 (2026-12-17)

| 구간 | 내용 |
| --- | --- |
| 무료 (코드 없음) | 증빙소득(`직장인`, `프리랜서·사업자`) + 지역 + `무주택`/`생애최초`/`1주택 처분조건부` 기준 기본 주담대 한도·월 원리금·한도 결정 기준(DSR/LTV/6·4·2억) |
| PRO 잠금 | ① 대체소득 3종(`건강보험료·인정`, `국민연금·인정`, `카드사용액·신고`) ② 유주택(`1주택 유지`, `다주택(2+)`) 2027 규제·만기연장 시뮬레이션 ③ 심층 리포트 3종 |
| 해제 | `?code=LOAN2026` · `?code=DSRPRO26` 또는 잠금 카드/모달의 코드 입력 → 모든 입력·기능 100% 동작 |

- 잠금 구간을 고르면 결과 영역이 잠금 카드(해제 코드 입력 + 리틀리 CTA + 무료 복귀)로 바뀌고, 개인화된 금액·DSR·LTV는 그리지 않습니다. 입력 블록은 그대로 조작할 수 있습니다.
- 칩에는 `PRO` 배지가 붙습니다.
- 심층 리포트 해제 코드: `LOAN2026`, `DSRPRO26` (`report.js`의 `CODES`) — 대체소득·유주택 잠금도 같은 코드를 씁니다.
- 판매 링크: `report.js`의 `LINKS.littly` = `https://litt.ly/moneypick__k/sale/hP6Mu9v`(리틀리 ₩14,900 · 11쪽 핵심요약본 PDF + 코드). 잠금 카드의 `리틀리 ₩14,900 · 코드 받기`는 이 주소로 바로 이동하고, 모달의 리틀리 버튼도 같은 곳입니다. `LINKS.kreit`는 크몽 심사 승인 후 `https://kmong.com/gig/...`로 채웁니다.
- 테스트: `test/calc.test.js`(71건) · `test/dom.test.js`(36건, jsdom) · `test/lock.test.js`(58건, 무료/PRO 경계) — 2026-12-17 전부 통과
  ```
  deno run --allow-read test/calc.test.js
  deno run --allow-read --allow-net --allow-env test/dom.test.js
  deno run --allow-read --allow-net --allow-env test/lock.test.js
  ```
