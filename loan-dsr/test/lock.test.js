// 무료 / PRO 잠금 경계 테스트
// deno run --allow-read --allow-net --allow-env test/lock.test.js
import { JSDOM } from 'npm:jsdom@24';

const dir = '/workspace/git-pages/loan-dsr/';
const html = (await Deno.readTextFile(dir + 'index.html')).replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const calc = await Deno.readTextFile(dir + 'calc.js');
const report = await Deno.readTextFile(dir + 'report.js');
const app = await Deno.readTextFile(dir + 'app.js');

async function boot(search) {
  const dom = new JSDOM(html, { url: 'https://rhdejrgus95-ai.github.io/loan-dsr/' + (search || ''), runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.scrollTo = () => {};
  dom.window.eval(calc); dom.window.eval(report); dom.window.eval(app);
  await new Promise(r => setTimeout(r, 80));
  const w = dom.window, d = w.document;
  return {
    w, d,
    click: sel => d.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true })),
    input: (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    submit: id => d.getElementById(id).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })),
    txt: id => (d.getElementById(id).textContent || '').trim()
  };
}

let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); } };
const LOCKED_MSG = 'PRO 잠금';

/* ============ A. 무료 기본 계산 (코드 없음) ============ */
let a = await boot('');
t('A 무료 초기 잠금카드 숨김', a.d.getElementById('gateCard').hidden === true);
t('A 무료 초기 결과 표시', a.d.getElementById('resultBody').hidden === false);
t('A 무료 초기 한도 계산', a.txt('finalLimit') === '2억 8,604만원', a.txt('finalLimit'));
t('A 무료 초기 심층리포트 teaser 표시', a.d.getElementById('reportTeaser').hidden === false);

// PRO 배지: 대체소득 3칩 + 유주택 2칩
t('A PRO 배지 5개', a.d.querySelectorAll('.pro-tag').length === 5, a.d.querySelectorAll('.pro-tag').length);
t('A 건보 칩 PRO 배지', !!a.d.querySelector('#typeChips button[data-type="health"] .pro-tag'));
t('A 다주택 칩 PRO 배지', !!a.d.querySelector('#houseChips button[data-v="multi"] .pro-tag'));

// 프리랜서(증빙)는 무료
a.click('#typeChips button[data-type="freelancer"]');
t('A 프리랜서 무료 계산', a.d.getElementById('gateCard').hidden === true && /원$/.test(a.txt('finalLimit')), a.txt('finalLimit'));

// 대체소득 선택 → 잠금
a.click('#typeChips button[data-type="health"]');
t('A 건보 선택 시 잠금카드', a.d.getElementById('gateCard').hidden === false);
t('A 건보 선택 시 결과본문 숨김', a.d.getElementById('resultBody').hidden === true);
t('A 잠금 제목', /대체소득 3종은 PRO/.test(a.txt('gateTitle')), a.txt('gateTitle'));
t('A 잠금 시 인정소득 미리보기 숨김', a.d.getElementById('incomeEst').hidden === true);
t('A 잠금 시 teaser 숨김', a.d.getElementById('reportTeaser').hidden === true);
t('A 잠금 시 심층리포트 숨김', a.d.getElementById('report').hidden === true);
t('A 잠금 시 입력 블록 유지', a.d.getElementById('blockHealth').hidden === false && a.d.getElementById('blockDirect').hidden === true);
t('A 잠금카드 안내문구 PRO', a.d.getElementById('gateCard').textContent.includes('PRO'));
t('A 잠금카드 CTA 존재', /14,900/.test(a.txt('gatePayBtn')), a.txt('gatePayBtn'));

// 잠금 상태에서 집값·금리를 바꿔도 잠금 유지 (수치 미노출)
a.input('priceValue', '150000');
t('A 잠금 중 조건 변경해도 잠금 유지', a.d.getElementById('resultBody').hidden === true && a.d.getElementById('gateCard').hidden === false);

// 잘못된 코드
a.input('gateCodeInput', 'WRONG123');
a.submit('gateCodeForm');
t('A 잘못된 코드 오류 표시', a.d.getElementById('gateError').hidden === false);
t('A 잘못된 코드 잠금 유지', a.w.LoanReport.isUnlocked() === false && a.d.getElementById('resultBody').hidden === true);

// 판매 CTA → 리틀리 결제 페이지 (링크 연결 시 바로 이동)
let opened = null;
a.w.open = u => { opened = u; return null; };
a.click('#gatePayBtn');
t('A 잠금카드 CTA가 리틀리로 이동', opened === a.w.LoanReport.LINKS.littly, opened);
t('A 리틀리 이동 시 모달은 열지 않음', a.d.getElementById('payModal').hidden === true);
a.click('#openPay');
t('A 모달 열기(잠금 해제 버튼)', a.d.getElementById('payModal').hidden === false);
a.click('#pmClose');
t('A 모달 닫힘', a.d.getElementById('payModal').hidden === true);

// 올바른 코드 → 즉시 100% 동작
a.input('gateCodeInput', 'LOAN2026');
a.submit('gateCodeForm');
t('A 코드 해제', a.w.LoanReport.isUnlocked() === true);
t('A 해제 후 잠금카드 숨김', a.d.getElementById('gateCard').hidden === true);
t('A 해제 후 결과 표시', a.d.getElementById('resultBody').hidden === false);
t('A 해제 후 건보 인정소득 계산', a.txt('statIncome') === '3,805만원', a.txt('statIncome'));
t('A 해제 후 인정소득 미리보기 복귀', a.d.getElementById('incomeEst').hidden === false);
t('A 해제 후 한도 결정 행 4개', a.d.querySelectorAll('#limits .limit').length === 4, a.d.querySelectorAll('#limits .limit').length);
t('A 해제 후 심층리포트 3블록', a.d.getElementById('report').hidden === false && a.d.querySelectorAll('#report .rp-block').length === 3);

// 해제 상태: 유주택 시뮬레이션 정상
a.click('#houseChips button[data-v="multi"]');
t('A 해제 후 다주택 계산(수도권 금지 0원)', a.txt('finalLimit') === '0원', a.txt('finalLimit'));
t('A 해제 후 다주택 경고', a.d.getElementById('notice').className.includes('warn'));

/* ============ B. 유주택 잠금 · 무료 복귀 · 코드 정규화 ============ */
let b = await boot('');
b.click('#houseChips button[data-v="one_keep"]');
t('B 1주택 유지 잠금', b.d.getElementById('gateCard').hidden === false && b.d.getElementById('resultBody').hidden === true);
t('B 유주택 잠금 제목', /유주택자/.test(b.txt('gateTitle')), b.txt('gateTitle'));
t('B 유주택 잠금 시 LTV 힌트 숨김', b.d.getElementById('houseHint').hidden === true);
t('B 유주택 잠금 시 인정소득은 유지', b.d.getElementById('incomeEst').hidden === false);
b.click('#gateBackBtn');
t('B 무료 복귀: 무주택·증빙', b.d.querySelector('#houseChips button.on').getAttribute('data-v') === 'none'
  && b.d.querySelector('#typeChips button.on').getAttribute('data-type') === 'employee');
t('B 무료 복귀: 결과 표시', b.d.getElementById('resultBody').hidden === false && b.d.getElementById('gateCard').hidden === true);
t('B 무료 복귀: 힌트 복원', b.d.getElementById('houseHint').hidden === false && b.d.getElementById('incomeEst').hidden === false);
// 코드 정규화(소문자·하이픈)
b.click('#typeChips button[data-type="pension"]');
b.input('gateCodeInput', 'dsr-pro-26');
b.submit('gateCodeForm');
t('B DSRPRO26 정규화 해제', b.w.LoanReport.isUnlocked() === true);
t('B 국민연금 인정소득 계산', a.w.LoanReport.fmtEok(250000 * 12 / 0.095 * 0.95) === b.txt('statIncome'), b.txt('statIncome'));

/* ============ C. ?code= URL 자동 해제 ============ */
let c = await boot('?code=LOAN2026');
t('C URL 코드: 잠금 없음', c.d.getElementById('gateCard').hidden === true && c.d.getElementById('resultBody').hidden === false);
c.click('#typeChips button[data-type="card"]');
t('C URL 코드: 카드 소득 계산', c.txt('statIncome') === '2,967만원', c.txt('statIncome'));
c.click('#houseChips button[data-v="multi"]');
t('C URL 코드: 유주택 잠금 없음', c.d.getElementById('gateCard').hidden === true);
let c2 = await boot('?code=DSRPRO26');
t('C DSRPRO26 URL 해제', c2.w.LoanReport.isUnlocked() === true && c2.d.getElementById('gateCard').hidden === true);

/* ============ D. 잠금 상태 유지 · 다시 잠그기 ============ */
let e = await boot('?code=LOAN2026');
e.click('#typeChips button[data-type="health"]');
e.click('#lockAgain');
t('E 다시 잠그기', e.w.LoanReport.isUnlocked() === false);
e.click('#typeChips button[data-type="pension"]');
t('E 다시 잠근 뒤 대체소득 잠금', e.d.getElementById('gateCard').hidden === false && e.d.getElementById('resultBody').hidden === true);

/* ============ F. 무료 구간 계산은 그대로 (증빙 + 무주택/생애최초/처분조건부) ============ */
let f = await boot('');
['none', 'first', 'one_dispose'].forEach(function (h) {
  f.click('#houseChips button[data-v="' + h + '"]');
  t('F 무료 주택유형 ' + h + ' 계산', f.d.getElementById('gateCard').hidden === true
    && f.d.getElementById('resultBody').hidden === false
    && /원$/.test(f.txt('finalLimit')), f.txt('finalLimit'));
});
f.click('#regionSeg button[data-v="local"]');
f.click('#houseChips button[data-v="one_keep"]');
t('F 지방 1주택 유지도 잠금', f.d.getElementById('gateCard').hidden === false);

/* ============ G. 잠금 중 입력 유지 · 무료 구간 복귀 ============ */
let g = await boot('');
g.click('#typeChips button[data-type="health"]');
g.input('healthValue', '200000');
t('G 잠금 중 건보 입력 변경해도 잠금 유지', g.d.getElementById('gateCard').hidden === false && g.d.getElementById('resultBody').hidden === true);
g.click('#typeChips button[data-type="employee"]');
t('G 증빙으로 돌아오면 잠금 해제 없이 결과', g.d.getElementById('gateCard').hidden === true && g.d.getElementById('resultBody').hidden === false);
t('G 증빙 결과 한도 복귀', g.txt('finalLimit') === '2억 8,604만원', g.txt('finalLimit'));

g.click('#typeChips button[data-type="card"]');
t('G 잠금 중 증빙→카드 다시 잠금', g.d.getElementById('gateCard').hidden === false && g.d.getElementById('resultBody').hidden === true);
g.click('#houseChips button[data-v="multi"]');
t('G 둘 다 잠금이면 마지막 선택(유주택) 안내', /유주택자/.test(g.txt('gateTitle')), g.txt('gateTitle'));
g.click('#typeChips button[data-type="pension"]');
t('G 다시 소득을 고르면 소득 안내', /대체소득/.test(g.txt('gateTitle')), g.txt('gateTitle'));

console.log(`\nLOCK PASS ${pass} / FAIL ${fail}`);if (fail) Deno.exit(1);
