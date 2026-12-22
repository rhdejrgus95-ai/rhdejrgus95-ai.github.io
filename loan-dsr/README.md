# 덕케이픽 · 2026~2027 대출한도 · 대체소득 DSR 마스터

- 라이브: https://rhdejrgus95-ai.github.io/loan-dsr/
- 기준일: 2026-12-16 (2026년 하반기 스트레스 DSR 3단계 / 10·15 대책 / 2026.4.1·8.13 대책)
- 구성: `index.html` · `style.css` · `calc.js`(계산 엔진) · `report.js`(심층 리포트 3종) · `app.js`(입력·렌더)

## 전면 무료 개방 (2026-12-22)

- PRO 잠금·결제(₩14,900)·해제 코드(`LOAN2026`/`DSRPRO26`)·리틀리 판매 링크를 제거하고 **모든 기능을 무료로 열었습니다.**
  대체소득 3종(건강보험료·국민연금·카드 사용액), 유주택(1주택 유지·다주택 2+) 2027 시뮬레이션, 심층 리포트 3종 모두 코드 없이 바로 계산됩니다.
- 이전 유료 구조는 git 히스토리에서 되돌릴 수 있습니다(`git revert` 대상 커밋 메시지: `feat(free): 배당·절세·대출 DSR 계산기 3종 PRO 잠금·유료 결제 전면 해제(100% 무료 공개)`).
- 테스트: `test/calc.test.js` · `test/dom.test.js` (jsdom)
  ```
  deno run --allow-read test/calc.test.js
  deno run --allow-read --allow-net --allow-env test/dom.test.js
  ```
