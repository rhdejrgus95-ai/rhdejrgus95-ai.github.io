/* ============================================================
   app.js — 입력 · 즉시 진단 · 결제 모달 · 잠금 해제
   의존: calc.js (TaxCalc), report.js (TaxReport)
   ============================================================ */
(function () {
  'use strict';

  var T = window.TaxCalc;
  var R = window.TaxReport;
  var $ = function (id) { return document.getElementById(id); };
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  var MAN = 10000;

  var F = R.fmt;
  var fmtInt = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  var parseDigits = function (v) { return Number(String(v).replace(/[^0-9]/g, '')) || 0; };

  /* ---------------- 상태 ---------------- */
  var state = {
    salary: 50000000,
    pensionSaving: 0,
    irp: 0,
    gain: 0,
    hasLoss: false,
    loss: 0,
    finIncome: 0
  };

  var lastTotal = 0;

  /* ---------------- 슬라이더 · 입력 동기화 ---------------- */
  var PAIRS = [
    { range: 'salaryRange', value: 'salaryValue', key: 'salary', min: 2000, max: 20000, step: 100 },
    { range: 'psRange', value: 'psValue', key: 'pensionSaving', min: 0, max: 900, step: 10 },
    { range: 'irpRange', value: 'irpValue', key: 'irp', min: 0, max: 900, step: 10 },
    { range: 'gainRange', value: 'gainValue', key: 'gain', min: 0, max: 10000, step: 50 },
    { range: 'lossRange', value: 'lossValue', key: 'loss', min: 0, max: 5000, step: 50 },
    { range: 'finRange', value: 'finValue', key: 'finIncome', min: 0, max: 10000, step: 100 }
  ];

  function setState(key, manValue) {
    state[key] = Math.round(manValue) * MAN;
  }

  function syncInputsFromState() {
    PAIRS.forEach(function (p) {
      var manValue = state[p.key] / MAN;
      var rng = $(p.range), val = $(p.value);
      if (rng && num(rng.value) !== manValue) rng.value = manValue;
      if (val && document.activeElement !== val) val.value = fmtInt(manValue);
    });
    // 연봉 칩 활성 표시
    var chips = $('salaryChips').querySelectorAll('button');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('on', num(chips[i].getAttribute('data-v')) === state.salary);
    }
    // 평가손실 블록
    $('lossBlock').hidden = !state.hasLoss;
    var segs = document.querySelectorAll('.seg button');
    for (var j = 0; j < segs.length; j++) {
      segs[j].classList.toggle('on', (segs[j].getAttribute('data-loss') === '1') === state.hasLoss);
    }
  }

  function bindPairs() {
    PAIRS.forEach(function (p) {
      var rng = $(p.range), val = $(p.value);
      if (!rng || !val) return;

      rng.addEventListener('input', function () {
        setState(p.key, num(rng.value));
        val.value = fmtInt(state[p.key] / MAN);
        render();
      });
      val.addEventListener('input', function () {
        if (val.value === '') return;
        var v = parseDigits(val.value);
        v = Math.min(p.max, Math.max(p.min, v));
        setState(p.key, v);
        rng.value = state[p.key] / MAN;
        render();
      });
      val.addEventListener('blur', function () {
        var v = parseDigits(val.value);
        v = Math.min(p.max, Math.max(p.min, v));
        setState(p.key, v);
        val.value = fmtInt(state[p.key] / MAN);
        rng.value = state[p.key] / MAN;
        render();
      });
      val.addEventListener('focus', function () { setTimeout(function () { val.select(); }, 30); });
    });

    $('salaryChips').addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn) return;
      setState('salary', num(btn.getAttribute('data-v')) / MAN);
      syncInputsFromState();
      render();
    });

    var segWrap = document.querySelector('.seg');
    segWrap.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn) return;
      state.hasLoss = btn.getAttribute('data-loss') === '1';
      if (state.hasLoss && state.loss === 0) {
        state.loss = 300 * MAN; // 기본 제안값 — 바로 조절 가능
        $('lossRange').value = 300;
        $('lossValue').value = fmtInt(300);
      }
      syncInputsFromState();
      render();
    });
  }

  /* ---------------- 결과 렌더 ---------------- */
  function animateNumber(el, from, to) {
    var start = performance.now();
    var dur = 520;
    function step(t) {
      var k = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      var v = Math.round(from + (to - from) * e);
      el.textContent = v.toLocaleString('ko-KR');
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  /* 항목별 금액은 PRO 잠금 구간 — 잠금 상태에서는 DOM에 금액을 직접 넣지 않는다 */
  function setAmount(el, text, dim) {
    if (!el) return;
    if (!R.isUnlocked()) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = text;
    el.className = 'diag-amount' + (dim ? ' dim' : '');
  }

  function render() {
    var r = T.compute(state);
    var p = r.pension, o = r.overseas, f = r.financial;

    /* --- 공제율 힌트 --- */
    var ratePct = (p.rate * 100).toFixed(1).replace('.0', '');
    $('rateHint').innerHTML = r.salary <= T.P.SALARY_THRESHOLD
      ? '총급여 5,500만원 이하 → 세액공제율 <b>' + ratePct + '%</b>'
      : '총급여 5,500만원 초과 → 세액공제율 <b>' + ratePct + '%</b> (성과급 포함 총급여 기준)';

    /* --- 연금 힌트 --- */
    if (p.remaining > 0) {
      $('pensionHint').innerHTML = '인정 납입 <b>' + F.man(p.recognized) + '</b> · 남은 한도 <b>' + F.man(p.remaining) + '</b>';
    } else {
      $('pensionHint').innerHTML = '한도 <b>900만원</b>을 모두 채웠습니다';
    }

    /* --- 헤드라인 --- */
    var total = r.totalSaving;
    animateNumber($('totalSaving'), lastTotal, total);
    lastTotal = total;

    /* --- 항목별 금액 = PRO 잠금 --- */
    var locked = !R.isUnlocked();
    if (locked) {
      setText('splitPension', 'PRO');
      if ($('splitPension')) $('splitPension').className = 'locked';
      setText('splitOverseas', 'PRO');
      if ($('splitOverseas')) $('splitOverseas').className = 'locked';
    } else {
      setText('splitPension', F.won(p.additionalCredit));
      if ($('splitPension')) $('splitPension').className = '';
      setText('splitOverseas', F.won(o.saving));
      if ($('splitOverseas')) $('splitOverseas').className = '';
    }

    var barPct = Math.min(100, (total / 2000000) * 100);
    $('scoreBar').style.width = Math.max(total > 0 ? 4 : 0, barPct) + '%';

    var note = '예상 결정세액 ' + F.won(p.taxLeft) + ' 기준 · 부양가족·월세 등 다른 공제 전 추정';
    if (p.capped) note = '예상 결정세액이 ' + F.won(p.taxLeft) + '이라 한도를 다 채워도 일부만 환급됩니다';
    if (total === 0) note = '지금 조건에서는 추가로 챙길 절세분이 없습니다. 내년 1월 납입으로 넘기세요.';
    setText('scoreNote', note);

    /* --- 카드 1: 연금 --- */
    var pBadge = $('pensionBadge'), pAmount = $('pensionAmount');
    if (p.remaining === 0) {
      pBadge.textContent = '한도 소진';
      pBadge.className = 'diag-badge safe';
      setAmount(pAmount, '추가 절세 0원', true);
      setText('pensionLine', '900만원 한도를 모두 채웠습니다. 더 넣어도 세액공제는 늘지 않습니다.');
    } else if (p.additionalBase === 0) {
      pBadge.textContent = '여력 없음';
      pBadge.className = 'diag-badge caution';
      setAmount(pAmount, '추가 절세 0원', true);
      setText('pensionLine', '남은 한도는 있지만 낼 세금이 남아 있지 않습니다.');
    } else {
      pBadge.textContent = '한도 여유';
      pBadge.className = 'diag-badge caution';
      setAmount(pAmount, '+' + F.won(p.additionalCredit), false);
      setText('pensionLine', locked
        ? '아직 넣을 자리가 남아 있습니다. 어느 계좌에 얼마씩 넣을지는 리포트에 있습니다.'
        : (p.capped
          ? '남은 한도 ' + F.man(p.remaining) + ' · 내 세액 여력은 ' + F.man(p.additionalBase)
          : '남은 한도 ' + F.man(p.remaining) + ' = 연금저축 ' + F.man(p.planSaving) + (p.planIrp > 0 ? ' + IRP ' + F.man(p.planIrp) : '')));
    }

    /* --- 카드 2: 해외주식 --- */
    var oBadge = $('overseasBadge'), oAmount = $('overseasAmount');
    if (o.hasRoom) {
      oBadge.textContent = '통산 가능';
      oBadge.className = 'diag-badge caution';
      setAmount(oAmount, '+' + F.won(o.saving), false);
      setText('overseasLine', locked
        ? '올해 손실로 통산할 여지가 있습니다. 얼마를 언제 팔아야 하는지는 리포트에 있습니다.'
        : '실현이익 ' + F.man(o.gain) + ' · 손실 ' + F.man(o.offsettable) + ' 통산 → 과세 ' + F.man(o.taxableAfter));
    } else if (o.gain > 0 && o.belowDeduction) {
      oBadge.textContent = '공제 내';
      oBadge.className = 'diag-badge safe';
      setAmount(oAmount, '세금 0원', true);
      setText('overseasLine', locked
        ? '올해 실현이익은 250만원 기본공제 이하입니다.'
        : '실현이익 ' + F.man(o.gain) + '은 250만원 기본공제 이하입니다.');
    } else if (o.gain > 0) {
      oBadge.textContent = '과세 발생';
      oBadge.className = 'diag-badge caution';
      setAmount(oAmount, '예상 세금 ' + F.won(o.taxNow), true);
      setText('overseasLine', locked
        ? '올해 실현이익에 과세가 발생했습니다. 손실 통산으로 줄일 수 있는 금액은 리포트에 있습니다.'
        : '과세표준 ' + F.man(o.taxableNow) + ' · 22% → ' + F.won(o.taxNow) + '. 손실 종목이 있으면 연내 매도로 줄일 수 있습니다.');
    } else {
      oBadge.textContent = '해당 없음';
      oBadge.className = 'diag-badge';
      setAmount(oAmount, '통산 여지 없음', true);
      setText('overseasLine', '올해 실현이익이 없으면 손실을 확정해도 줄어들 세금이 없습니다.');
    }

    /* --- 카드 3: 금융소득 --- */
    var fBadge = $('finBadge'), fAmount = $('finAmount');
    if (f.status === 'danger') {
      fBadge.textContent = '위험';
      fBadge.className = 'diag-badge danger';
      setAmount(fAmount, '2,000만 초과 ' + F.man(f.overThreshold), true);
      setText('finLine', locked
        ? '2,000만원을 넘어 전액 종합과세 대상입니다. 추가 부담과 배치 순서는 리포트에 있습니다.'
        : '전액 종합과세 · 추가 부담 추정 ' + F.won(f.extraTax));
    } else if (f.status === 'caution') {
      fBadge.textContent = '주의';
      fBadge.className = 'diag-badge caution';
      setAmount(fAmount, '종합과세까지 ' + F.man(f.toThreshold), true);
      setText('finLine', '1,000만원 초과 — 건강보험료 반영 구간입니다.');
    } else {
      fBadge.textContent = '안전';
      fBadge.className = 'diag-badge safe';
      setAmount(fAmount, '여유 ' + F.man(f.toThreshold), true);
      setText('finLine', '15.4% 원천징수로 끝나고 건강보험료도 붙지 않습니다.');
    }

    /* --- 스티키 금액 --- */
    setText('stickyAmount', '+' + F.won(total));

    /* --- 열려 있으면 리포트도 즉시 갱신 --- */
    if (R.isUnlocked()) paintReport(r);

    syncPayTriggers();
    updateSticky();
  }

  /* ---------------- 스티키 CTA ---------------- */
  function updateSticky() {
    var el = $('stickyCta');
    var res = $('result');
    if (!el || !res) return;
    var show = !R.isUnlocked() && window.scrollY > res.offsetTop - 240;
    el.hidden = !show;
  }

  /* ---------------- PRO 잠금 → 결제 버튼 이동 ---------------- */
  /* DSR 계산기와 같은 동선: PRO 배지·잠긴 금액·잠금 안내를 누르면 결제 카드로 부드럽게 이동하고 한 번 강조한다 */
  var payFlashTimer = null;

  function payCard() {
    var gate = $('reportTeaser');
    if (gate && !gate.hidden) return gate;
    return null;
  }

  function flashCard(el) {
    if (!el) return;
    el.classList.remove('pay-flash');
    void el.offsetWidth;                 // 같은 카드를 다시 눌러도 애니메이션이 다시 돈다
    el.classList.add('pay-flash');
    clearTimeout(payFlashTimer);
    payFlashTimer = setTimeout(function () { el.classList.remove('pay-flash'); }, 1800);
  }

  /* 블록을 화면 가운데로 — 카드가 화면보다 길면 위쪽에 붙여 결제 버튼까지 보이게 한다 */
  function scrollToBlock(el, mustShow) {
    var vh = window.innerHeight || 0;
    var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
    var rect = el.getBoundingClientRect();
    var top = rect.top + sy;
    var y = (vh && rect.height > vh - 28) ? top - 14 : top - Math.max(14, (vh - rect.height) / 2);
    /* 결제 버튼이 화면 밖으로 밀렸으면 버튼이 보이는 만큼 더 내린다 (작은 화면) */
    if (mustShow && vh) {
      var mBottom = mustShow.getBoundingClientRect().bottom + sy;
      if (mBottom > y + vh - 16) y = mBottom - (vh - 16);
    }
    y = Math.max(0, Math.round(y));
    try { window.scrollTo({ top: y, behavior: 'smooth' }); }
    catch (e) { window.scrollTo(0, y); }
  }

  /* PRO 배지·잠긴 금액·잠금 안내가 부르는 이동 — focusBtn은 키보드 조작일 때만 true */
  function goToPay(focusBtn) {
    if (R.isUnlocked()) {
      /* 잠금을 이미 열었으면 열린 리포트로 */
      var rep = $('report');
      if (!rep || rep.hidden) return false;
      scrollToBlock(rep);
      flashCard(rep);
      return true;
    }
    var card = payCard();
    if (!card) return false;

    scrollToBlock(card, $('openPayTop'));
    flashCard(card);

    if (focusBtn) {
      var btn = $('openPayTop');
      if (btn && btn.focus) { try { btn.focus({ preventScroll: true }); } catch (e2) { } }
    }
    toast('PRO 잠금 구간 · 결제하면 코드가 바로 발송됩니다 (₩' + Number(R.PRICE || 0).toLocaleString('ko-KR') + ')');
    return true;
  }

  /* 잠금 상태에서만 누를 수 있는 것처럼 보이게 한다 */
  function syncPayTriggers() {
    var on = !R.isUnlocked();
    var tags = document.querySelectorAll('.diag .pro-tag');
    for (var i = 0; i < tags.length; i++) {
      if (on) {
        tags[i].setAttribute('role', 'button');
        tags[i].setAttribute('tabindex', '0');
        tags[i].setAttribute('title', 'PRO 잠금 · 결제하면 바로 열립니다');
      } else {
        tags[i].removeAttribute('role');
        tags[i].removeAttribute('tabindex');
        tags[i].removeAttribute('title');
      }
    }
  }

  function bindPayJump() {
    var i;

    /* PRO 배지 — 누르면 결제 카드로 */
    var tags = document.querySelectorAll('.diag .pro-tag');
    for (i = 0; i < tags.length; i++) {
      (function (el) {
        el.addEventListener('click', function () { goToPay(false); });
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            goToPay(true);
          }
        });
      })(tags[i]);
    }

    /* 잠금 안내 줄 · 잠긴 항목 금액(PRO) */
    var lines = document.querySelectorAll('.lock-line, .score-split b');
    for (i = 0; i < lines.length; i++) {
      (function (el) {
        el.addEventListener('click', function () { goToPay(false); });
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); goToPay(true); }
        });
      })(lines[i]);
    }
    syncPayTriggers();
  }

  /* ---------------- 리포트 ---------------- */
  function paintReport(r) {
    var box = $('report');
    if (!box) return;
    box.innerHTML = R.render(state, r);
    box.hidden = false;
    box.classList.add('open');
    $('reportTeaser').hidden = true;
    $('stickyCta').hidden = true;
    var again = $('lockAgain');
    if (again) {
      again.addEventListener('click', function () {
        R.lock();
        box.hidden = true;
        box.innerHTML = '';
        $('reportTeaser').hidden = false;
        render();
        toast('잠금 상태로 돌아갔습니다');
        updateSticky();
      });
    }
  }

  function showReport(scroll) {
    /* 해제 직후: render()가 금액·마스크를 되돌리고 리포트까지 그린다 */
    render();
    if (scroll !== false) {
      var box = $('report');
      var y = box.getBoundingClientRect().top + window.scrollY - 60;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  /* ---------------- 잠금 카드 코드 ---------------- */
  function submitGateCode() {
    var input = $('gateCodeInput');
    var err = $('gateError');
    if (!input || !err) return;
    var raw = input.value;
    if (!raw || raw.replace(/[^A-Za-z0-9]/g, '').length < 8) {
      err.textContent = '코드를 다시 확인해 주세요. (예: TAX-2026-XXXX-XXXX)';
      err.hidden = false;
      return;
    }
    if (!R.checkCode(raw)) {
      err.textContent = '코드가 맞지 않습니다. DM으로 받은 코드를 그대로 입력해 주세요.';
      err.hidden = false;
      input.select();
      return;
    }
    R.unlock();
    err.hidden = true;
    input.value = '';
    showReport(true);
    toast('잠금이 해제되었습니다');
  }

  /* ---------------- 결제 모달 ---------------- */
  var lastFocus = null;

  function openModal() {
    var m = $('payModal');
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.classList.add('pm-open');
    setTimeout(function () {
      var i = $('pmCodeInput');
      if (i) { try { i.focus({ preventScroll: true }); } catch (e) { } }
    }, 90);
  }

  function closeModal() {
    var m = $('payModal');
    m.hidden = true;
    document.body.classList.remove('pm-open');
    $('pmError').hidden = true;
    $('pmCodeInput').value = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
  }

  function submitCode() {
    var input = $('pmCodeInput');
    var err = $('pmError');
    var raw = input.value;
    if (!raw || raw.replace(/[^A-Za-z0-9]/g, '').length < 8) {
      err.textContent = '코드를 다시 확인해 주세요. (예: TAX-2026-XXXX-XXXX)';
      err.hidden = false;
      return;
    }
    if (!R.checkCode(raw)) {
      err.textContent = '코드가 맞지 않습니다. DM으로 받은 코드를 그대로 입력해 주세요.';
      err.hidden = false;
      input.select();
      return;
    }
    R.unlock();
    err.hidden = true;
    closeModal();
    showReport(true);
    toast('잠금이 해제되었습니다');
  }

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    // 결제 링크 (리틀리 자동결제)
    var payLinks = document.querySelectorAll('.js-pay');
    for (var pi = 0; pi < payLinks.length; pi++) payLinks[pi].setAttribute('href', R.PAY_URL);

    // URL ?code=... 원클릭 해제 (구매자 링크 입력 시 바로 잠금 해제)
    var urlCode = R.codeFromSearch(window.location.search);
    if (urlCode && R.checkCode(urlCode)) {
      R.unlock();
      R.stripCodeFromUrl();
    }

    bindPairs();
    syncInputsFromState();

    // 디데이
    var d = F.daysLeft();
    $('ddayTag').textContent = d > 0 ? 'D-' + d : '오늘 마감';

    // 모달 열기
    ['openPay'].forEach(function (id) {
      var b = $(id);
      if (b) b.addEventListener('click', openModal);
    });
    $('pmClose').addEventListener('click', closeModal);
    var backs = document.querySelectorAll('[data-pm-close]');
    for (var i = 0; i < backs.length; i++) backs[i].addEventListener('click', closeModal);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('payModal').hidden) closeModal();
    });

    $('pmCodeForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      submitCode();
    });
    $('pmCodeInput').addEventListener('input', function () { $('pmError').hidden = true; });

    // 잠금 카드 코드 폼
    if ($('gateCodeForm')) {
      $('gateCodeForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        submitGateCode();
      });
      $('gateCodeInput').addEventListener('input', function () { $('gateError').hidden = true; });
    }

    // 스크롤 · 리사이즈
    window.addEventListener('scroll', updateSticky, { passive: true });
    window.addEventListener('resize', updateSticky);

    // PRO 배지·잠긴 금액 → 결제 카드로 이동
    bindPayJump();

    // 이미 열려 있으면 리포트 표시
    render();
    if (R.isUnlocked()) showReport(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
