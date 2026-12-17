/* 리포트 렌더 스모크 테스트 — node test/report.test.cjs */
const fs = require('fs'), path = require('path');
const calcSrc = fs.readFileSync(path.join(__dirname, '..', 'calc.js'), 'utf8');
const repSrc = fs.readFileSync(path.join(__dirname, '..', 'report.js'), 'utf8');

const g = {};
new Function('module', 'globalThis', calcSrc)({ exports: {} }, g);
// report.js는 globalThis에 붙는다
new Function('globalThis', 'window', repSrc)(g, g);

const T = g.TaxCalc, R = g.TaxReport;
let pass = 0, fail = 0;
function ok(name, cond, extra = '') {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

const scenarios = [
  { name: '기본(5,000만 · 0원)', s: { salary: 50000000, pensionSaving: 0, irp: 0, gain: 0, hasLoss: false, loss: 0, finIncome: 0 } },
  { name: '올인(5,000만 · 900만 · 손실 300)', s: { salary: 50000000, pensionSaving: 6000000, irp: 3000000, gain: 8000000, hasLoss: true, loss: 3000000, finIncome: 15000000 } },
  { name: '저소득(3,000만 · 0원)', s: { salary: 30000000, pensionSaving: 0, irp: 0, gain: 0, hasLoss: false, loss: 0, finIncome: 0 } },
  { name: '금융소득 위험(7,000만 · 3,000만)', s: { salary: 70000000, pensionSaving: 4000000, irp: 0, gain: 12000000, hasLoss: true, loss: 5000000, finIncome: 30000000 } },
  { name: '이익 250만 미만(5,500만)', s: { salary: 55000000, pensionSaving: 9000000, irp: 0, gain: 2000000, hasLoss: true, loss: 1000000, finIncome: 0 } },
  { name: '고소득(1억 · 900만 소진)', s: { salary: 100000000, pensionSaving: 6000000, irp: 3000000, gain: 0, hasLoss: false, loss: 0, finIncome: 5000000 } }
];

for (const { name, s } of scenarios) {
  const r = T.compute(s);
  const html = R.render(s, r);
  const bad = /undefined|NaN|\[object|Infinity/.test(html);
  ok(`${name} — 렌더 길이 ${html.length}`, html.length > 4000 && !bad, bad ? 'contains undefined/NaN' : '');
  ok(`${name} — 필수 블록 8개`, (html.match(/class="rp-block"/g) || []).length === 8);
  ok(`${name} — 실행 순서 표`, html.includes('실행 순서'));
  ok(`${name} — 계산 근거 포함`, html.includes('2026년 현행 세법'));
}

// 금액 포맷
ok('won 포맷', R.fmt.won(1485000) === '1,485,000원', R.fmt.won(1485000));
ok('man 포맷', R.fmt.man(9000000) === '900만원', R.fmt.man(9000000));
ok('D-day 숫자', typeof R.fmt.daysLeft() === 'number');
ok('마지막 매도일이 12월', R.fmt.lastSellDate().getMonth() === 11, R.fmt.fmtDate(R.fmt.lastSellDate()));

// 코드 검증 — 실제 코드는 공개 파일에 쓰지 않는다(환경변수 TAX_CODE로 주입)
const SAMPLE = process.env.TAX_CODE || '';
if (SAMPLE) {
  ok('실코드 통과', R.checkCode(SAMPLE) === true);
  ok('소문자·구분자 무시', R.checkCode(' ' + SAMPLE.toLowerCase().replace(/-/g, ' ') + ' ') === true);
} else {
  console.log('  (TAX_CODE 미설정 — 실코드 검증 생략)');
}

// 폐기 코드 거부 — 로컬 러너가 환경변수 TAX_RETIRED(JSON 배열)로 주입, 공개 파일엔 코드·해시 없음
let RETIRED = [];
try { RETIRED = JSON.parse(process.env.TAX_RETIRED || '[]'); } catch (e) { RETIRED = []; }
if (RETIRED.length) {
  RETIRED.forEach(c => ok('폐기 코드 #' + c.no + ' 거부', R.checkCode(c.code) === false,
    R.checkCode(c.code)));
} else {
  console.log('  (TAX_RETIRED 미설정 — 폐기 코드 거부 검증 생략)');
}
ok('가짜 코드 거부', R.checkCode('TAX-2026-AAAA-AAAA') === false);
ok('짧은 코드 거부', R.checkCode('TAX') === false);
ok('마스터 코드 없음', R.checkCode('TAX-MASTER-2026') === false);

// ?code= 원클릭 해제 — 주소에서 코드 추출
ok('URL 코드 추출', R.codeFromSearch('?code=TAX-2026-XXXX-YYYY') === 'TAX-2026-XXXX-YYYY');
ok('URL 코드 없음', R.codeFromSearch('') === '' && R.codeFromSearch(null) === '');
ok('URL 다른 파라미터 혼재', R.codeFromSearch('?utm=ig&code=TAX-2026-XXXX-YYYY&x=1') === 'TAX-2026-XXXX-YYYY');
ok('URL 인코딩 코드', R.codeFromSearch('?code=TAX%2D2026%2DXXXX%2DYYYY') === 'TAX-2026-XXXX-YYYY');
if (SAMPLE) {
  ok('URL 코드로 바로 해제 가능', R.checkCode(R.codeFromSearch('?code=' + encodeURIComponent(SAMPLE))) === true);
}

// 개인화 확인: 입력이 리포트 본문에 반영되는가
const r1 = T.compute(scenarios[1].s);
const h1 = R.render(scenarios[1].s, r1);
ok('개인화 — 총급여 5,000만', h1.includes('총급여 5,000만원'));
ok('개인화 — 연금저축 배분 표(0원 시나리오)', R.render(scenarios[0].s, T.compute(scenarios[0].s)).includes('중도인출이 상대적으로 자유로움'));
ok('개인화 — 손실 300만', h1.includes('300만원'));
ok('개인화 — 금융소득 1,500만', h1.includes('1,500만원'));

// 이익 800만 · 손실 없음 → 과세 발생 분기 (250만 이하 문구가 나오면 버그)
const gOnly = T.compute({ salary: 70000000, pensionSaving: 0, irp: 0, gain: 8000000, hasLoss: false, loss: 0, finIncome: 0 });
const gHtml = R.render({ salary: 70000000, pensionSaving: 0, irp: 0, gain: 8000000, hasLoss: false, loss: 0, finIncome: 0 }, gOnly);
ok('이익 800만 → 과세 안내', gHtml.includes('5월에 낼 세금') && !gHtml.includes('기본공제 250만원 이하라'), '');
ok('이익 800만 → 세금 121만원', gHtml.includes('1,210,000'), '');

// 시나리오 표 단위 (만원 표기)
const z = R.render(scenarios[0].s, T.compute(scenarios[0].s));
ok('시나리오 표 +300만원', z.includes('+300만원</td><td>300만원'), '');
ok('시나리오 표에 원-만원 혼용 없음', !/\d{4,}만원/.test(z.replace(/[\d,]+원/g, '')), '');
const six = R.render({ salary: 50000000, pensionSaving: 6000000, irp: 0, gain: 0, hasLoss: false, loss: 0, finIncome: 0 }, T.compute({ salary: 50000000, pensionSaving: 6000000, irp: 0, gain: 0, hasLoss: false, loss: 0, finIncome: 0 }));
ok('연금저축 600만 → +300만 행', six.includes('+300만원</td><td>900만원'), '');

// 저소득: 세액 여력 없음 분기
const low = { salary: 25000000, pensionSaving: 0, irp: 0, gain: 0, hasLoss: false, loss: 0, finIncome: 0 };
const lowHtml = R.render(low, T.compute(low));
ok('저소득 → 세액 여력만큼만 배분', lowHtml.includes('내 세액 여력(') && lowHtml.includes('까지만 반영했습니다') && lowHtml.includes('연금저축</b><br>'), '');
ok('저소득 → IRP 행 없음', !lowHtml.includes('법정 사유에만 인출 가능'), '');

// 한도 소진 분기
const full = { salary: 50000000, pensionSaving: 6000000, irp: 3000000, gain: 0, hasLoss: false, loss: 0, finIncome: 0 };
ok('한도 소진 → 내년 안내', R.render(full, T.compute(full)).includes('모두 채웠습니다'), '');

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
if (fail > 0) process.exit(1);
