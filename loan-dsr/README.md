# 머니픽 · 2026~2027 대출한도 · 대체소득 DSR 마스터

- 라이브: https://rhdejrgus95-ai.github.io/loan-dsr/
- 기준일: 2026-12-16 (2026년 하반기 스트레스 DSR 3단계 / 10·15 대책 / 2026.4.1·8.13 대책)
- 구성: `index.html` · `style.css` · `calc.js`(계산 엔진) · `report.js`(심층 리포트 3종·코드) · `app.js`(입력·렌더)
- 심층 리포트 해제 코드: `LOAN2026`, `DSRPRO26` (`report.js`의 `CODES`)
- 판매 링크: `report.js`의 `LINKS.littly` / `LINKS.kreit`에 URL을 넣으면 모달 버튼에 연결됩니다.
- 테스트: `test/calc.test.js`(71건) · `test/dom.test.js`(36건, jsdom)
  ```
  deno run --allow-read test/calc.test.js
  deno run --allow-read --allow-net --allow-env test/dom.test.js
  ```
