/* ============================================================
   payjump.test.cjs — PRO 배지·잠긴 금액 클릭 → 결제 카드 이동 (절세진단기)
   실행: JSDOM_PATH=<jsdom> node test/payjump.test.cjs
   검증: PRO를 누르면 결제 카드(#reportTeaser)로 부드럽게 스크롤 + 강조,
         잠금 해제 뒤에는 결제 카드가 아니라 열린 리포트로 이동,
         리틀리 직링크(href)는 그대로 유지
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || '/workspace/work/jsdom_env/node_modules/jsdom');

const DIR = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const html = read('index.html').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const scripts = ['calc.js', 'report.js', 'app.js'].map(read);

async function boot() {
  const dom = new JSDOM(html, {
    url: 'https://rhdejrgus95-ai.github.io/tax-check/',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  const scrolls = [];
  w.scrollTo = (a, b) => { scrolls.push(typeof a === 'object' && a !== null ? Object.assign({}, a) : { top: b }); };
  scripts.forEach(s => w.eval(s));
  await new Promise(r => setTimeout(r, 80));
  const d = w.document;
  return {
    w, d, scrolls,
    click: sel => d.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })),
    key: (sel, key) => d.querySelector(sel).dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    input: (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    txt: id => (d.getElementById(id).textContent || '').trim()
  };
}

let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL ' + name, extra === undefined ? '' : extra); } };

(async () => {
  /* ============ A. 잠금 상태 — PRO → 결제 카드 ============ */
  const a = await boot();

  t('A 초기 잠금', a.w.TaxReport.isUnlocked() === false);
  t('A 결제 카드 표시', a.d.getElementById('reportTeaser').hidden === false);
  t('A PRO 배지 3개', a.d.querySelectorAll('.diag .pro-tag').length === 3);
  t('A PRO 배지 = 버튼 역할', a.d.querySelector('.diag .pro-tag').getAttribute('role') === 'button');
  t('A PRO 배지 = 탭 정지', a.d.querySelector('.diag .pro-tag').getAttribute('tabindex') === '0');

  /* PRO 배지를 눌렀을 때 */
  a.click('.diag .pro-tag');
  t('A PRO 클릭 → 스크롤 1회', a.scrolls.length === 1, a.scrolls.length);
  t('A PRO 클릭 → 부드러운 스크롤', a.scrolls[0] && a.scrolls[0].behavior === 'smooth', JSON.stringify(a.scrolls[0]));
  t('A PRO 클릭 → 스크롤 위치 숫자', a.scrolls[0] && typeof a.scrolls[0].top === 'number' && a.scrolls[0].top >= 0, JSON.stringify(a.scrolls[0]));
  t('A PRO 클릭 → 결제 카드 강조', a.d.getElementById('reportTeaser').classList.contains('pay-flash'));
  t('A PRO 클릭 → 결제 안내 토스트', /결제/.test(a.txt('toast')), a.txt('toast'));

  /* 잠금 안내 줄 */
  a.click('.lock-line');
  t('A 잠금 줄 클릭 → 스크롤', a.scrolls.length === 2, a.scrolls.length);

  /* 항목별 금액(PRO) */
  a.click('#splitPension');
  t('A 잠긴 금액 클릭 → 스크롤', a.scrolls.length === 3, a.scrolls.length);

  /* 키보드 Enter — 결제 버튼으로 포커스 */
  a.key('.diag .pro-tag', 'Enter');
  t('A Enter → 스크롤', a.scrolls.length === 4, a.scrolls.length);
  t('A Enter → 결제 버튼 포커스', a.d.activeElement && a.d.activeElement.id === 'openPayTop', a.d.activeElement && a.d.activeElement.id);

  /* 리틀리 직링크는 그대로 */
  t('A 결제 버튼 = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(a.d.getElementById('openPayTop').getAttribute('href') || ''), a.d.getElementById('openPayTop').getAttribute('href'));
  t('A 스티키 결제 = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(a.d.getElementById('openPaySticky').getAttribute('href') || ''), a.d.getElementById('openPaySticky').getAttribute('href'));

  /* ============ B. 잠금 해제 뒤 — 결제 카드가 아니라 리포트로 ============ */
  a.w.TaxReport.unlock();
  a.input('psValue', '500');
  await new Promise(r => setTimeout(r, 80));

  t('B 해제 후 리포트 표시', a.d.getElementById('report').hidden === false);
  t('B 해제 후 결제 카드 숨김', a.d.getElementById('reportTeaser').hidden === true);
  t('B 해제 후 PRO 배지 역할 해제', a.d.querySelector('.diag .pro-tag').getAttribute('role') === null);
  t('B 해제 후 탭 정지 해제', a.d.querySelector('.diag .pro-tag').getAttribute('tabindex') === null);

  const before = a.scrolls.length;
  a.d.getElementById('reportTeaser').classList.remove('pay-flash');
  a.click('.diag .pro-tag');
  t('B 해제 후 클릭 → 스크롤은 리포트로', a.scrolls.length === before + 1, a.scrolls.length - before);
  t('B 해제 후 클릭 → 리포트 강조', a.d.getElementById('report').classList.contains('pay-flash'));
  t('B 해제 후 클릭 → 결제 카드 강조 없음', a.d.getElementById('reportTeaser').classList.contains('pay-flash') === false);

  console.log('\nPAYJUMP(tax-check) PASS ' + pass + ' / FAIL ' + fail);
  process.exit(fail ? 1 : 0);
})();
