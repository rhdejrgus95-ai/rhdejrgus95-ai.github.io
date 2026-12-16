// deno eval --allow-read test/calc.test.js  (또는 deno run)
import 'file:///workspace/git-pages/loan-dsr/calc.js';
import 'file:///workspace/git-pages/loan-dsr/report.js';
const L = globalThis.LoanCalc, R = globalThis.LoanReport;
let pass = 0, fail = 0;
function eq(name, a, b, tol) {
  const ok = (typeof b === 'number' && typeof a === 'number') ? Math.abs(a - b) <= (tol || 1) : a === b;
  if (ok) pass++; else { fail++; console.log('FAIL', name, '| got', a, '| want', b); }
}
const base = { incomeType: 'employee', annualIncome: 60000000, region: 'metro_reg', house: 'none', price: 800000000, rate: 4, termYears: 30, rateType: 'var', lender: 'bank' };

// 1) 기준 예시 (기준계산소: 연소득 6천, 시가 8억, 규제지역 무주택, 4%, 30년 변동)
let r = L.compute(base);
eq('DSR한도', r.dsrLimit, 300615135, 2);
eq('LTV한도', r.ltvLimit, 320000000, 1);
eq('DTI한도', r.dtiLimit, 418922480, 2);
eq('최종한도', r.finalLimit, 300615135, 2);
eq('결정요인', r.binding, 'dsr');
eq('스트레스가산', r.stress.addOn, 3.0, 1e-9);
eq('DSR산정금리', r.stress.dsrRate, 7.0, 1e-9);

// 2) 수도권/지방 변동형 30년 (두루고: 25,051만 / 31,950만)
r = L.compute({ ...base, annualIncome: 50000000, price: 2000000000 });
eq('수도권 5000한도', Math.round(r.dsrLimit / 10000), 25051, 1);
r = L.compute({ ...base, region: 'local', annualIncome: 50000000, price: 2000000000 });
eq('지방 5000한도', Math.round(r.dsrLimit / 10000), 31950, 1);
eq('지방 가산', r.stress.addOn, 0.75, 1e-9);
eq('지방 DTI없음', r.dtiLimit, null);

// 3) 금리유형별 (30년 만기)
r = L.compute({ ...base, annualIncome: 50000000, price: 2000000000, rateType: 'mixed', fixedYears: 5 });
eq('혼합5 가산', r.stress.addOn, 2.4, 1e-9); eq('혼합5 한도', Math.round(r.dsrLimit / 10000), 26645, 1);
r = L.compute({ ...base, annualIncome: 50000000, price: 2000000000, rateType: 'cycle', fixedYears: 5 });
eq('주기5 가산', r.stress.addOn, 1.2, 1e-9); eq('주기5 한도', Math.round(r.dsrLimit / 10000), 30352, 1);
r = L.compute({ ...base, annualIncome: 50000000, price: 2000000000, rateType: 'mixed', fixedYears: 21 });
eq('혼합21 가산', r.stress.addOn, 0, 1e-9); eq('혼합21 한도', Math.round(r.dsrLimit / 10000), 34910, 1);
r = L.compute({ ...base, region: 'local', annualIncome: 50000000, price: 1000000000, rateType: 'mixed', fixedYears: 15 });
eq('지방 혼합15 2단계', r.stress.addOn, 0.15, 1e-9);

// 4) LTV 표
eq('규제 무주택', L.ltvRatioFor('metro_reg', 'none'), 0.40);
eq('규제 생애최초', L.ltvRatioFor('metro_reg', 'first'), 0.70);
eq('수도권비규제 1주택유지', L.ltvRatioFor('metro_free', 'one_keep'), 0);
eq('지방 생애최초', L.ltvRatioFor('local', 'first'), 0.80);
eq('지방 다주택', L.ltvRatioFor('local', 'multi'), 0.60);
// 금액 상한
eq('상한 15억이하', L.priceCapFor('metro_reg', 'none', 1500000000).amount, 600000000);
eq('상한 15~25억', L.priceCapFor('metro_free', 'none', 1800000000).amount, 400000000);
eq('상한 25억초과', L.priceCapFor('metro_reg', 'none', 2600000000).amount, 200000000);
eq('지방 상한 없음', L.priceCapFor('local', 'none', 2000000000), null);
eq('지방 생애최초 상한', L.priceCapFor('local', 'first', 2000000000).amount, 600000000);

// 5) 소득 환산
eq('건보 94605', Math.round(L.incomeFromHealth(94605).recognized / 10000), 3000, 1);
eq('건보 157675', Math.round(L.incomeFromHealth(157675).recognized / 10000), 5000, 1);
eq('건보 상한', L.incomeFromHealth(300000).recognized, 50000000);
eq('연금 25만(9.5%)', Math.round(L.incomeFromPension(250000, 'full').recognized / 10000), 3000, 1);
eq('연금 416667 상한', L.incomeFromPension(416667, 'full').recognized, 50000000);
eq('연금 25만 self 4.75% 상한', L.incomeFromPension(250000, 'self').recognized, 50000000);
eq('연금 20만 self 4.75%', Math.round(L.incomeFromPension(200000, 'self').recognized / 10000), 4800, 1);
eq('카드 1500만', Math.round(L.incomeFromCard(15000000, 45.5).recognized / 10000), 2967, 1);
eq('카드 상한', L.incomeFromCard(100000000, 45.5).recognized, 50000000);

// 6) 기존 대출
r = L.compute({ ...base, creditBal: 30000000, creditRate: 5.5 });
eq('신용대출 연원리금 5년분할', Math.round(r.debt.creditAnnual), Math.round(30000000 / 5 + 30000000 * 0.055));
r = L.compute({ ...base, creditBal: 150000000, creditRate: 5.5 });
eq('신용 1억초과 스트레스', r.debt.creditStressApplied, true);
r = L.compute({ ...base, house: 'one_keep', region: 'metro_free', jeonseBal: 100000000, jeonseRate: 3.0 });
eq('1주택 전세 이자 DSR', r.debt.jeonseInDsr, true);
r = L.compute({ ...base, house: 'none', jeonseBal: 100000000, jeonseRate: 3.0 });
eq('무주택 전세 미반영', r.debt.jeonseInDsr, false);

// 7) 금지 케이스
r = L.compute({ ...base, house: 'multi' });
eq('규제 다주택 금지', r.finalLimit, 0); eq('binding banned', r.binding, 'banned');
r = L.compute({ ...base, region: 'local', house: 'multi', price: 500000000 });
eq('지방 다주택 한도>0', r.finalLimit > 0, true);

// 8) 금리 +1%p / risk
r = L.compute({ ...base, house: 'multi', region: 'local', price: 600000000, annualIncome: 80000000 });
eq('rate up 월증가>0', r.newMonthlyUpDelta > 0, true);
eq('dsrLimitUp<dsrLimit', r.dsrLimitUp < r.dsrLimit, true);
const d = L.riskDiagnosis(r);
eq('risk level', typeof d.level, 'string');

// 9) compareIncomes
const cmp = L.compareIncomes({ ...base, healthMonthly: 120000, pensionMonthly: 250000, cardAnnual: 15000000, cardRate: 45.5 });
eq('compare rows 3', cmp.rows.length, 3);
eq('compare best exists', !!cmp.best, true);

// 10) 리포트 렌더 문자열 검사
const targets = [
  base,
  { ...base, incomeType: 'health', healthMonthly: 120000, house: 'multi', region: 'metro_free', creditBal: 30000000, creditRate: 5, rateType: 'mixed', fixedYears: 5 },
  { ...base, incomeType: 'card', cardAnnual: 15000000, house: 'first', region: 'local', price: 450000000, rateType: 'cycle', fixedYears: 10 },
  { ...base, incomeType: 'pension', pensionMonthly: 250000, house: 'one_dispose', jeonseBal: 250000000, jeonseRate: 3.2, price: 1300000000 },
  { ...base, annualIncome: 0 },
  { ...base, rate: 0 }
];
for (const t of targets) {
  const rr = L.compute(t);
  let html = R.render(rr);
  eq('render no NaN', /NaN/.test(html), false);
  eq('render no undefined', /undefined/.test(html), false);
  eq('render no null', />null|:null|null</.test(html), false);
}
// 코드 검증
eq('code LOAN2026', R.checkCode('loan2026'), true);
eq('code DSRPRO26', R.checkCode('DSR-PRO-26'), true);
eq('code 정규화', R.normCode(' loan-2026 '), 'LOAN2026');
eq('code invalid', R.checkCode('LOAN2025'), false);

console.log(`\nPASS ${pass} / FAIL ${fail}`);
if (fail) Deno.exit(1);
