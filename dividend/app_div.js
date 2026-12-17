/* ============================================================
   app_div.js — 잠금 티저 · 결제 모달 · 잠금 해제 · 리포트 렌더 연결
   의존: calc_div.js (DivCalc), report_div.js (DivReport)
   페이지(index.html)의 인라인 스크립트가 DivApp.bind(...) → renderAll에서 DivApp.update(c,S)
   ============================================================ */
(function () {
  'use strict';

  var C = window.DivCalc;
  var R = window.DivReport;
  var $ = function (id) { return document.getElementById(id); };

  var api = null;          // { getState, save, renderAll }
  var lastC = null;
  var lastS = null;

  /* ---------------- 티저 ---------------- */
  function paintTeaser(c, dirty) {
    var box = $('teaser');
    if (!box) return;
    if (R.isUnlocked()) {
      box.hidden = true;
      return;
    }
    var t = C.teaser(c, lastS);
    if (!t.show) {
      /* 한도 안전 구간에서도 잠금 안내는 유지 — 지금 넘지 않아도 배치는 지금 정해진다 */
      t = {
        badge: '한도 이내',
        badgeClass: 'ok',
        headline: '지금은 2,000만원 이내 — 넘기기 전에 순서를 정해두세요.',
        sub: '배당을 한 종목만 더 담아도 15.4%로 끝나던 세금이 종합과세로 다시 계산됩니다.',
        bullets: [
          '대안 3안 — 지금 바꾸기 vs 내년 배치',
          'ISA → 연금 → 일반, 계좌 배치 순서표',
          '내 종목 기준 월별 배당 캘린더'
        ]
      };
    }
    box.hidden = false;
    var badge = $('teaserBadge');
    if (badge) {
      badge.textContent = t.badge;
      badge.className = 'teaser-badge ' + t.badgeClass;
    }
    var hl = $('teaserHeadline');
    if (hl) hl.innerHTML = t.headline;
    var sub = $('teaserSub');
    if (sub) sub.innerHTML = t.sub;
    var list = $('teaserList');
    if (list) {
      list.innerHTML = t.bullets.map(function (b) { return '<li>' + b + '</li>'; }).join('');
    }
    if (dirty) updateSticky();
  }

  /* ---------------- 리포트 ---------------- */
  function paintReport(c, S) {
    var box = $('reportDiv');
    if (!box) return;
    box.innerHTML = R.render(S, c);
    box.hidden = false;
    var t = $('teaser');
    if (t) t.hidden = true;
    var sticky = $('stickyCtaDiv');
    if (sticky) sticky.hidden = true;

    var again = $('lockAgainDiv');
    if (again) {
      again.addEventListener('click', function () {
        R.lock();
        box.hidden = true;
        box.innerHTML = '';
        toast('잠금 상태로 돌아갔습니다');
        if (api) api.renderAll(); else if (lastC && lastS) paintTeaser(lastC, true);
        updateSticky();
      });
    }
    bindCycles(box);
  }

  function bindCycles(box) {
    var sels = box.querySelectorAll('.drp-cycle');
    for (var i = 0; i < sels.length; i++) {
      sels[i].addEventListener('change', function (ev) {
        var sel = ev.target;
        var idx = Number(sel.getAttribute('data-i'));
        if (!api) return;
        var S = api.getState();
        if (!S.holdings[idx]) return;
        S.holdings[idx].cycle = sel.value;
        api.save();
        api.renderAll();
        var box2 = $('reportDiv');
        if (box2 && !box2.hidden) box2.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    }
  }

  /* ---------------- PRO 잠금 → 결제 버튼 이동 ---------------- */
  /* DSR 계산기와 같은 동선: PRO로 잠긴 값을 누르면 결제 버튼이 있는 카드로 부드럽게 이동하고 한 번 강조한다 */
  var payFlashTimer = null;

  function payCard() {
    var t = $('teaser');
    if (t && !t.hidden) return t;
    return null;
  }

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

  function flashBlock(el) {
    if (!el) return;
    el.classList.remove('pay-flash');
    void el.offsetWidth;
    el.classList.add('pay-flash');
    clearTimeout(payFlashTimer);
    payFlashTimer = setTimeout(function () { el.classList.remove('pay-flash'); }, 1800);
  }

  function goToPay(focusBtn) {
    if (R.isUnlocked()) {
      var rep = $('reportDiv');
      if (!rep || rep.hidden) return false;
      scrollToBlock(rep);
      flashBlock(rep);
      return true;
    }
    var card = payCard();
    if (!card) return false;

    scrollToBlock(card, $('openPayDiv'));
    flashBlock(card);

    if (focusBtn) {
      var btn = $('openPayDiv');
      if (btn && btn.focus) { try { btn.focus({ preventScroll: true }); } catch (e) { } }
    }
    toast('PRO 잠금 구간 · 결제하면 코드가 바로 발송됩니다 (₩' + Number(R.PRICE || 0).toLocaleString('ko-KR') + ')');
    return true;
  }

  /* 잠긴 값만 버튼처럼 만든다 — 해제하면 다시 일반 텍스트 */
  function syncPayTriggers() {
    var on = !R.isUnlocked();
    var els = document.querySelectorAll('#rNet, #rRate, #rIns, #rInsYear, #detailLock .lk-head');
    for (var i = 0; i < els.length; i++) {
      if (on) {
        els[i].setAttribute('role', 'button');
        els[i].setAttribute('tabindex', '0');
        els[i].setAttribute('title', 'PRO 잠금 · 누르면 결제 버튼으로 이동합니다');
      } else {
        els[i].removeAttribute('role');
        els[i].removeAttribute('tabindex');
        els[i].removeAttribute('title');
      }
    }
  }

  function bindPayJump() {
    var els = document.querySelectorAll('#rNet, #rRate, #rIns, #rInsYear, #detailLock .lk-head');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        el.addEventListener('click', function () { goToPay(false); });
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            goToPay(true);
          }
        });
      })(els[i]);
    }
    syncPayTriggers();
  }

  /* ---------------- 스티키 CTA ---------------- */
  function updateSticky() {
    var el = $('stickyCtaDiv');
    var t = $('teaser');
    if (!el || !t) return;
    var unlocked = R.isUnlocked();
    var shown = !t.hidden && !unlocked && window.scrollY > t.offsetTop - 400;
    el.hidden = !shown;
  }

  /* ---------------- 결제 모달 ---------------- */
  var lastFocus = null;

  function openModal() {
    var m = $('payModalDiv');
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.classList.add('pm-open');
    var err = $('pmErrorDiv');
    if (err) err.hidden = true;
    setTimeout(function () {
      var i = $('pmCodeInputDiv');
      if (i) { try { i.focus({ preventScroll: true }); } catch (e) { } }
    }, 90);
  }

  function closeModal() {
    var m = $('payModalDiv');
    if (!m) return;
    m.hidden = true;
    document.body.classList.remove('pm-open');
    var err = $('pmErrorDiv');
    if (err) err.hidden = true;
    var i = $('pmCodeInputDiv');
    if (i) i.value = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
  }

  function submitCode() {
    var input = $('pmCodeInputDiv');
    var err = $('pmErrorDiv');
    var raw = input ? input.value : '';
    if (!raw || raw.replace(/[^A-Za-z0-9]/g, '').length < 8) {
      if (err) { err.textContent = '코드를 다시 확인해 주세요. (예: DIV-2026-XXXX-XXXX)'; err.hidden = false; }
      return;
    }
    if (!R.checkCode(raw)) {
      if (err) { err.textContent = '코드가 맞지 않습니다. DM으로 받은 코드를 그대로 입력해 주세요.'; err.hidden = false; }
      if (input) input.select();
      return;
    }
    R.unlock();
    if (err) err.hidden = true;
    closeModal();
    afterUnlock();
  }

  /* 티저 안 코드 입력 */
  function submitTeaserCode() {
    var input = $('teaserCodeInput');
    var err = $('teaserCodeError');
    var raw = input ? input.value : '';
    if (!raw || raw.replace(/[^A-Za-z0-9]/g, '').length < 8) {
      if (err) { err.textContent = '코드를 다시 확인해 주세요. (예: DIV-2026-XXXX-XXXX)'; err.hidden = false; }
      return;
    }
    if (!R.checkCode(raw)) {
      if (err) { err.textContent = '코드가 맞지 않습니다. DM으로 받은 코드를 그대로 입력해 주세요.'; err.hidden = false; }
      if (input) input.select();
      return;
    }
    R.unlock();
    if (err) err.hidden = true;
    if (input) input.value = '';
    afterUnlock();
  }

  /* 잠금 해제 직후: 무료 계산·건보 패널·티저·리포트를 모두 한 번에 갱신 */
  function afterUnlock() {
    if (api) { api.renderAll(); }
    else if (lastC && lastS) { paintReport(lastC, lastS); }
    var box = $('reportDiv');
    if (box) {
      var y = box.getBoundingClientRect().top + window.scrollY - 20;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
    toast('잠금이 해제되었습니다');
  }

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toastDiv');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------------- 초기화 ---------------- */
  function wire() {
    var payLinks = document.querySelectorAll('.js-pay');
    for (var p = 0; p < payLinks.length; p++) payLinks[p].setAttribute('href', R.PAY_URL);
    var priceEls = document.querySelectorAll('[data-div-price]');
    for (var i = 0; i < priceEls.length; i++) priceEls[i].textContent = '₩' + R.PRICE.toLocaleString('ko-KR');

    ['openPayDivHelp'].forEach(function (id) {
      var b = $(id);
      if (b) b.addEventListener('click', openModal);
    });
    var close = $('pmCloseDiv');
    if (close) close.addEventListener('click', closeModal);
    var backs = document.querySelectorAll('[data-pm-close-div]');
    for (var j = 0; j < backs.length; j++) backs[j].addEventListener('click', closeModal);
    document.addEventListener('keydown', function (ev) {
      var m = $('payModalDiv');
      if (ev.key === 'Escape' && m && !m.hidden) closeModal();
    });

    var form = $('pmCodeFormDiv');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        submitCode();
      });
    }
    var input = $('pmCodeInputDiv');
    if (input) {
      input.addEventListener('input', function () {
        var err = $('pmErrorDiv');
        if (err) err.hidden = true;
      });
    }

    /* 티저 안 코드 폼 */
    var tForm = $('teaserCodeForm');
    if (tForm) {
      tForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        submitTeaserCode();
      });
    }
    var tInput = $('teaserCodeInput');
    if (tInput) {
      tInput.addEventListener('input', function () {
        var err = $('teaserCodeError');
        if (err) err.hidden = true;
      });
    }
    /* URL ?code=... 원클릭 해제 */
    var urlCode = R.codeFromSearch(window.location.search);
    if (urlCode && R.checkCode(urlCode)) {
      R.unlock();
      R.stripCodeFromUrl();
      if (lastC && lastS) paintReport(lastC, lastS);
    }
    window.addEventListener('scroll', updateSticky, { passive: true });
    window.addEventListener('resize', updateSticky);
    bindPayJump();
    updateSticky();
  }

  window.DivApp = {
    bind: function (opts) { api = opts; },
    update: function (c, S) {
      lastC = c; lastS = S;
      if (R.isUnlocked()) paintReport(c, S);
      else paintTeaser(c, true);
      syncPayTriggers();
      updateSticky();
    },
    openModal: openModal,
    closeModal: closeModal,
    isUnlocked: R.isUnlocked
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }
})();
