/* 2026 절세진단 계산 엔진 검증 — node test/calc.test.cjs */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'calc.js'), 'utf8');
const sandbox = { module: { exports: {} } };
new Function('module', 'globalThis', src)(sandbox.module, sandbox);
const C = sandbox.module.exports;

let pass = 0, fail = 0;
function eq(name, got, want, tol = 0) {
  const ok = Math.abs(got - want) <= tol;
  if (ok) { pass++; console.log(`  ok   ${name}  ${Math.round(got).toLocaleString('en-US')}`); }
  else { fail++; console.log(`  FAIL ${name}  got ${Math.round(got).toLocaleString('en-US')} want ${Math.round(want).toLocaleString('en-US')}`); }
}
function is(name, cond, extra = '') {
  if (cond) { pass++; console.log(`  ok   ${name} ${extra}`); }
  else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

console.log('\n[1] 연금계좌 세액공제 한도·공제율');
// 총급여 5,000만 · 900만 납입 → 148.5만원 (16.5%)
let p = C.pension(50000000, 6000000, 3000000);
eq('5,000만 / 900만 인정액', p.recognized, 9000000);
eq('5,000만 / 900만 공제액', p.creditPaid, 1485000);
// 총급여 7,000만 · 900만 납입 → 118.8만원 (13.2%)
p = C.pension(70000000, 6000000, 3000000);
eq('7,000만 / 900만 공제액', p.creditPaid, 1188000);
// 연금저축만 900만 → 600만까지만 인정
p = C.pension(50000000, 9000000, 0);
eq('연금저축만 900만 인정액', p.recognized, 6000000);
eq('연금저축만 900만 잔여한도', p.remaining, 3000000);
// IRP 단독 900만 → 전액 인정
p = C.pension(50000000, 0, 9000000);
eq('IRP 단독 900만 인정액', p.recognized, 9000000);
// 연금저축 400 + IRP 600 = 1000 → 900 인정
p = C.pension(50000000, 4000000, 6000000);
eq('400+600 인정액', p.recognized, 9000000);
eq('400+600 초과납입', p.overLimit, 1000000);
// 3,000만 · 0원 납입 → 남은 세금 한도 안에서만
p = C.pension(30000000, 0, 0);
eq('3,000만 잔여한도', p.remaining, 9000000);
is('3,000만 세액 여력 제한', p.capped === true, `taxLeft=${Math.round(p.taxLeft).toLocaleString('en-US')} 추가공제=${Math.round(p.additionalCredit).toLocaleString('en-US')}`);
is('3,000만 추가공제 < 148.5만', p.additionalCredit < 1485000, `${Math.round(p.additionalCredit)}`);
// 5,000만 · 0원 → 여력 충분
p = C.pension(50000000, 0, 0);
is('5,000만 여력 충분', p.capped === false);
eq('5,000만 추가공제 148.5만', p.additionalCredit, 1485000, 1000);
// 배분 순서: 연금저축 먼저
p = C.pension(50000000, 0, 0);
eq('0원 → 연금저축 우선 배분', p.toSaving, 6000000);
eq('0원 → IRP 배분', p.toIrp, 3000000);
p = C.pension(50000000, 6000000, 1000000);
eq('연금저축 찼을 때 → IRP로', p.toSaving, 0);
eq('연금저축 찼을 때 → IRP 200만', p.toIrp, 2000000);
p = C.pension(50000000, 3000000, 0);
eq('연금저축 300만 → 추가 300만', p.toSaving, 3000000);
eq('연금저축 300만 → IRP 300만', p.toIrp, 3000000);

console.log('\n[2] 해외주식 손익통산');
let o = C.overseas(50000000, 8000000, true, 3000000);
eq('이익 800 · 손실 300 과세표준', o.taxableNow, 5500000);
eq('손익통산 절세액', o.saving, 660000);
eq('통산 후 세금', o.taxAfter, 550000);
o = C.overseas(50000000, 2000000, true, 3000000);
eq('이익 250만 미만 → 절세 0', o.saving, 0);
is('이익 250만 미만 표시', o.belowDeduction === true);
o = C.overseas(50000000, 5000000, true, 10000000);
eq('손실이 이익보다 큼 → 통산 한도', o.offsettable, 2500000);
eq('소멸 손실 표시', o.leftoverLoss, 7500000);
o = C.overseas(50000000, 0, false, 0);
eq('이익 0 → 세금 0', o.taxNow, 0);

console.log('\n[3] 금융소득 1,000만 / 2,000만');
let f = C.financial(50000000, 9000000);
is('900만 → safe', f.status === 'safe', f.status);
eq('900만 건보 0', f.healthRegional, 0);
f = C.financial(50000000, 15000000);
is('1,500만 → caution', f.status === 'caution', f.status);
eq('1,500만 건보(지역) 추정', f.healthRegional, 15000000 * 0.0813, 1);
eq('1,500만 추가세 0', f.extraTax, 0);
f = C.financial(50000000, 30000000);
is('3,000만 → danger', f.status === 'danger', f.status);
eq('2,000만 초과분', f.overThreshold, 10000000);
is('3,000만 종합과세 추가세 > 0', f.extraTax > 0, `${Math.round(f.extraTax).toLocaleString('en-US')}`);
is('3,000만 직장가입자 건보', f.healthEmployee > 0, `${Math.round(f.healthEmployee).toLocaleString('en-US')}`);

console.log('\n[4] 종합 계산 (시나리오)');
let r = C.compute({ salary: 50000000, pensionSaving: 0, irp: 0, gain: 8000000, hasLoss: true, loss: 3000000, finIncome: 5000000 });
eq('종합 절세액 = 연금 + 해외', r.totalSaving, 1485000 + 660000, 1000);
r = C.compute({ salary: 70000000, pensionSaving: 6000000, irp: 0, gain: 0, hasLoss: false, loss: 0, finIncome: 0 });
eq('7,000만 연금저축 600 충족 → 잔여 300만', r.pension.remaining, 3000000);
eq('7,000만 잔여 300만 절세', r.pension.additionalCredit, 3000000 * 0.132, 500);

console.log('\n[5] 예상 결정세액 추정');
eq('5,000만 결정세액 추정', C.estimateDeterminedTax(50000000), 2772800, 60000);
eq('3,000만 결정세액 추정', C.estimateDeterminedTax(30000000), 446443, 60000);
is('총급여 ↑ → 세금 ↑', C.estimateDeterminedTax(80000000) > C.estimateDeterminedTax(40000000));

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
if (fail > 0) process.exit(1);
