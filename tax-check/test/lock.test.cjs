/* ============================================================
   lock.test.cjs — 무료 / PRO 잠금 경계 테스트 (절세진단기)
   실행: JSDOM_PATH=<jsdom> node test/lock.test.cjs
   검증: 무료 상태에서 항목별 금액 미노출 · 코드 해제 · ?code= 원클릭 해제 · 다시 잠그기
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || '/workspace/work/jsdom_env/node_modules/jsdom');

const DIR = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const html = read('index.html').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const scripts = ['calc.js', 'report.js', 'app.js'].map(read);

const CODE_OK = process.env.TAX_CODE || '';   // 실제 코드는 공개 파일에 쓰지 않는다(환경변수로 주입)

async function boot(search) {
  const dom = new JSDOM(html, {
    url: 'https://rhdejrgus95-ai.github.io/tax-check/' + (search || ''),
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  w.scrollTo = () => {};
  scripts.forEach(s => w.eval(s));
  await new Promise(r => setTimeout(r, 80));
  const d = w.document;
  return {
    w, d,
    click: sel => d.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true })),
    input: (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    submit: id => d.getElementById(id).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })),
    txt: id => (d.getElementById(id).textContent || '').trim(),
    body: () => d.body.textContent
  };
}

let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL ' + name, extra === undefined ? '' : extra); } };

(async () => {
  if (!CODE_OK) {
    console.log('TAX_CODE 환경변수가 필요합니다 — 실제 코드 없이 잠금 해제 경로는 검증할 수 없습니다.');
    process.exit(2);
  }

  /* ============ A. 무료 상태 = 잠금 ============ */
  const a = await boot('');
  t('A 초기 잠금', a.w.TaxReport.isUnlocked() === false);
  t('A 잠금 카드 표시', a.d.getElementById('reportTeaser').hidden === false);
  t('A 리포트 숨김', a.d.getElementById('report').hidden === true);
  t('A 총액은 무료로 표시', /^[\d,]+$/.test(a.txt('totalSaving')), a.txt('totalSaving'));
  t('A 항목별 금액 잠금(split)', a.txt('splitPension') === 'PRO' && a.txt('splitOverseas') === 'PRO', a.txt('splitPension') + '/' + a.txt('splitOverseas'));
  t('A 잠금 클래스', a.d.getElementById('splitPension').className === 'locked');
  t('A 카드 금액 숨김 3개', a.d.getElementById('pensionAmount').hidden && a.d.getElementById('overseasAmount').hidden && a.d.getElementById('finAmount').hidden);
  t('A PRO 배지 3개', a.d.querySelectorAll('.diag .pro-tag').length === 3, a.d.querySelectorAll('.diag .pro-tag').length);
  t('A 잠금 카드 코드 입력 존재', !!a.d.getElementById('gateCodeInput') && !!a.d.getElementById('gateCodeForm'));
  t('A 잠금 카드 CTA 금액', /3,900/.test(a.txt('openPayTop')), a.txt('openPayTop'));
  t('A 잠금 카드 CTA = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(a.d.getElementById('openPayTop').getAttribute('href') || ''), a.d.getElementById('openPayTop').getAttribute('href'));

  // 금액을 넣어도 무료 화면에 항목별 금액이 새지 않는다
  a.input('psValue', '500');
  a.input('gainValue', '3000');
  await new Promise(r => setTimeout(r, 700));
  t('A 총액은 갱신', a.txt('totalSaving') !== '0', a.txt('totalSaving'));
  t('A 항목 금액 요소 비움', a.txt('pensionAmount') === '' && a.txt('overseasAmount') === '');
  t('A 배분·통산 상세 라인 미노출', !/남은 한도 [\d,]+만원 = 연금저축/.test(a.body()) && !/통산 → 과세/.test(a.body()));
  t('A 금액 넣어도 잠금 유지', a.d.getElementById('reportTeaser').hidden === false && a.d.getElementById('splitPension').textContent === 'PRO');

  // 잘못된 코드
  a.input('gateCodeInput', 'WRONG-CODE-1234');
  a.submit('gateCodeForm');
  t('A 잘못된 코드 오류', a.d.getElementById('gateError').hidden === false);
  t('A 잘못된 코드 잠금 유지', a.w.TaxReport.isUnlocked() === false && a.d.getElementById('reportTeaser').hidden === false);

  // 결제 모달
  a.click('#openPay');
  t('A 결제 모달 열림', a.d.getElementById('payModal').hidden === false);
  a.click('#pmClose');
  t('A 결제 모달 닫힘', a.d.getElementById('payModal').hidden === true);

  // 올바른 코드 → 열림
  a.input('gateCodeInput', CODE_OK.toLowerCase());
  a.submit('gateCodeForm');
  await new Promise(r => setTimeout(r, 700));
  t('A 소문자 코드도 해제', a.w.TaxReport.isUnlocked() === true);
  t('A 해제 후 항목 금액 표시', /원$/.test(a.txt('splitPension')) && /원$/.test(a.txt('splitOverseas')), a.txt('splitPension') + '/' + a.txt('splitOverseas'));
  t('A 해제 후 카드 금액 복귀', a.d.getElementById('pensionAmount').hidden === false && a.d.getElementById('finAmount').hidden === false);
  t('A 해제 후 리포트 8블록', a.d.getElementById('report').hidden === false && a.d.querySelectorAll('#report .rp-block').length === 8, a.d.querySelectorAll('#report .rp-block').length);
  t('A 해제 후 잠금카드 숨김', a.d.getElementById('reportTeaser').hidden === true);
  t('A 리포트 NaN 없음', !/NaN|undefined/.test(a.txt('report')));

  // 다시 잠그기 → 금액 다시 가림
  a.click('#lockAgain');
  t('A 다시 잠그기', a.w.TaxReport.isUnlocked() === false);
  t('A 다시 잠그면 금액 가림', a.txt('splitPension') === 'PRO' && a.d.getElementById('pensionAmount').hidden === true);
  t('A 다시 잠그면 잠금카드 복귀', a.d.getElementById('reportTeaser').hidden === false);

  /* ============ B. ?code= 원클릭 해제 ============ */
  const b = await boot('?code=' + CODE_OK);
  t('B URL 코드 해제', b.w.TaxReport.isUnlocked() === true);
  t('B URL 코드 해제 시 리포트 열림', b.d.getElementById('report').hidden === false);
  t('B URL 코드 해제 시 잠금카드 숨김', b.d.getElementById('reportTeaser').hidden === true);
  t('B 주소창 코드 제거', b.w.location.search.indexOf('code=') === -1, b.w.location.search);

  const b2 = await boot('?code=NOT-A-REAL-CODE-9999');
  t('B 틀린 URL 코드는 잠금 유지', b2.w.TaxReport.isUnlocked() === false);
  t('B 틀린 코드 주소 유지', b2.w.location.search.indexOf('code=') > -1, b2.w.location.search);

  console.log('\nLOCK(tax-check) PASS ' + pass + ' / FAIL ' + fail);
  if (fail) process.exit(1);
})();
