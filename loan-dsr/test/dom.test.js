// deno run --allow-read --allow-net --allow-env test/dom.test.js
import { JSDOM } from 'npm:jsdom@24';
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
t('심층 리포트 즉시 표시', d.getElementById('report').hidden === false && d.getElementById('report').textContent.includes('대체소득 최적 비교'));
t('잠금·결제 UI 없음', !d.getElementById('payModal') && !d.getElementById('gateCard') && !d.getElementById('reportTeaser') && !d.getElementById('stickyCta') && !d.querySelector('.pro-tag'));
t('리포트 NaN 없음', !/NaN/.test(d.getElementById('report').textContent));
t('리포트 undefined 없음', !/undefined/.test(d.getElementById('report').textContent));
t('리포트 3블록', d.querySelectorAll('#report .rp-block').length === 3, d.querySelectorAll('#report .rp-block').length);
t('리포트 체크박스', d.querySelectorAll('#report .rp-check input').length >= 8, d.querySelectorAll('#report .rp-check input').length);

// 지역 변경 → 지방
const regionBtns = d.querySelectorAll('#regionSeg button');
regionBtns[2].dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
t('지방 stress 0.75', txt('statStress') === '+0.75%p', txt('statStress'));
t('지방 금액상한·DTI 행 없음(2개)', d.querySelectorAll('#limits .limit').length === 2, d.querySelectorAll('#limits .limit').length);
regionBtns[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

// 소득 유형 건보료 — 대체소득 3종도 무료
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

console.log(`\nDOM PASS ${pass} / FAIL ${fail}`);
if (fail) Deno.exit(1);
