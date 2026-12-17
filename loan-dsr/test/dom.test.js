// deno run --allow-read --allow-net --allow-env test/dom.test.js
import { JSDOM } from 'npm:jsdom@24';
const base = 'file:///workspace/git-pages/loan-dsr/';
const html = await Deno.readTextFile('/workspace/git-pages/loan-dsr/index.html');
const calc = await Deno.readTextFile('/workspace/git-pages/loan-dsr/calc.js');
const report = await Deno.readTextFile('/workspace/git-pages/loan-dsr/report.js');
const app = await Deno.readTextFile('/workspace/git-pages/loan-dsr/app.js');

const dom = new JSDOM(html.replace(/<script[^>]*src=[^>]*><\/script>/g, ''), { url: 'https://rhdejrgus95-ai.github.io/loan-dsr/', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window; w.scrollTo = () => {};
w.eval(calc); w.eval(report); w.eval(app);
await new Promise(r => setTimeout(r, 80));
const d = w.document;
let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); } };
const txt = id => (d.getElementById(id).textContent || '').trim();

t('초기 finalLimit', /2억|3억/.test(txt('finalLimit')), txt('finalLimit'));
t('초기 finalLimit 값', txt('finalLimit') === '2억 8,604만원', txt('finalLimit'));
t('초기 binding', /결정/.test(txt('bindingLine')), txt('bindingLine'));
t('초기 income', txt('statIncome') === '6,000만원', txt('statIncome'));
t('초기 stress', txt('statStress') === '+3.00%p', txt('statStress'));
t('초기 dsr', txt('statDsr') === '40.0%', txt('statDsr'));
t('초기 limits 4개', d.querySelectorAll('#limits .limit').length === 4, d.querySelectorAll('#limits .limit').length);
t('bind 클래스 1개', d.querySelectorAll('#limits .limit.bind').length === 1);
t('teaser visible', d.getElementById('reportTeaser').hidden === false);
t('report hidden', d.getElementById('report').hidden === true);
t('sticky hidden at top', d.getElementById('stickyCta').hidden === true);

// 지역 변경 → 지방
const regionBtns = d.querySelectorAll('#regionSeg button');
regionBtns[2].dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('지방 stress 0.75', txt('statStress') === '+0.75%p', txt('statStress'));
t('지방 금액상한·DTI 행 없음(2개)', d.querySelectorAll('#limits .limit').length === 2, d.querySelectorAll('#limits .limit').length);
regionBtns[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

// 소득 유형 건보료 — 대체소득 3종은 PRO 구간이므로 해제 상태에서 동작을 검증한다(잠금 경계는 lock.test.js)
w.LoanReport.unlock();
d.querySelector('#typeChips button[data-type="health"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('건보 블록 표시', d.getElementById('blockHealth').hidden === false && d.getElementById('blockDirect').hidden === true);
t('건보 인정소득(월12만)', txt('statIncome') === '3,805만원', txt('statIncome'));

// 카드로 변경
d.querySelector('#typeChips button[data-type="card"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('카드 인정소득', txt('statIncome') === '2,967만원', txt('statIncome'));

// 다주택 + 수도권 규제 → 금지
d.querySelector('#houseChips button[data-v="multi"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('금지시 0원', txt('finalLimit') === '0원', txt('finalLimit'));
t('금지 notice warn', d.getElementById('notice').className.includes('warn'));
// 직장인 복귀, 무주택
d.querySelector('#typeChips button[data-type="employee"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
d.querySelector('#houseChips button[data-v="none"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('복귀 finalLimit', /원$/.test(txt('finalLimit')) && txt('finalLimit') !== '0원', txt('finalLimit'));

// 금리유형 혼합형 → fixedRow 표시, 가산 2.40
d.querySelector('#rateTypeSeg button[data-v="mixed"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('fixedRow 표시', d.getElementById('fixedRow').hidden === false);
t('혼합5 stress 2.40', txt('statStress') === '+2.40%p', txt('statStress'));
// 고정기간 15년으로
const fr = d.getElementById('fixedRange'); fr.value = '15'; fr.dispatchEvent(new w.Event('input', { bubbles: true }));
t('혼합15 stress 1.20', txt('statStress') === '+1.20%p', txt('statStress'));

// 기존 신용대출 입력
const cb = d.getElementById('creditBal'); cb.value = '3000'; cb.dispatchEvent(new w.Event('input', { bubbles: true }));
t('신용대출 반영 후 한도 감소', txt('finalLimit') !== '0원', txt('finalLimit'));
t('기존대출 note', /신용대출|기존 대출/.test(d.getElementById('notice').textContent), d.getElementById('notice').textContent.slice(-80));
cb.value = '0'; cb.dispatchEvent(new w.Event('input', { bubbles: true }));

// 모달 열기 + 잘못된 코드 + 맞는 코드
d.getElementById('openPayTop').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('모달 열림', d.getElementById('payModal').hidden === false);
const inp = d.getElementById('pmCodeInput'); inp.value = 'WRONG123';
d.getElementById('pmCodeForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
t('잘못된 코드 에러', d.getElementById('pmError').hidden === false);
inp.value = 'dsr-pro-26';
d.getElementById('pmCodeForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
t('코드로 잠금 해제', w.LoanReport.isUnlocked() === true);
t('리포트 표시', d.getElementById('report').hidden === false && d.getElementById('report').textContent.includes('대체소득 최적 비교'));
t('teaser 숨김', d.getElementById('reportTeaser').hidden === true);
const rp = d.getElementById('report').textContent;
t('리포트 NaN 없음', !/NaN/.test(rp));
t('리포트 undefined 없음', !/undefined/.test(rp));
t('리포트 3블록', d.querySelectorAll('#report .rp-block').length === 3, d.querySelectorAll('#report .rp-block').length);
t('리포트 체크박스', d.querySelectorAll('#report .rp-check input').length >= 8, d.querySelectorAll('#report .rp-check input').length);
// 다시 잠그기
d.getElementById('lockAgain').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('다시 잠금', w.LoanReport.isUnlocked() === false && d.getElementById('report').hidden === true);

// URL 코드 자동 해제 시나리오
const dom2 = new JSDOM(html.replace(/<script[^>]*src=[^>]*><\/script>/g, ''), { url: 'https://rhdejrgus95-ai.github.io/loan-dsr/?code=LOAN2026', runScripts: 'outside-only', pretendToBeVisual: true });
dom2.window.scrollTo = () => {}; dom2.window.eval(calc); dom2.window.eval(report); dom2.window.eval(app);
await new Promise(r => setTimeout(r, 80));
t('URL 코드 자동 해제', dom2.window.LoanReport.isUnlocked() === true && dom2.window.document.getElementById('report').hidden === false);

// 모달 판매 링크 placeholder 동작
const dom3 = new JSDOM(html.replace(/<script[^>]*src=[^>]*><\/script>/g, ''), { url: 'https://rhdejrgus95-ai.github.io/loan-dsr/', runScripts: 'outside-only', pretendToBeVisual: true });
dom3.window.scrollTo = () => {}; dom3.window.eval(calc); dom3.window.eval(report); dom3.window.eval(app);
await new Promise(r => setTimeout(r, 80));
t('Littly 판매 링크 연결', !dom3.window.document.getElementById('pmLittly').classList.contains('soon')
  && dom3.window.document.getElementById('pmLittly').getAttribute('href') === dom3.window.LoanReport.LINKS.littly
  && /litt\.ly\/moneypick__k\/sale\//.test(dom3.window.LoanReport.LINKS.littly));

console.log(`\nDOM PASS ${pass} / FAIL ${fail}`);
if (fail) Deno.exit(1);
