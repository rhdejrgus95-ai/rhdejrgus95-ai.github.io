/* ============================================================
   app_div.js — 배당 2,000만 리셋 리포트 렌더 연결 (전면 무료)
   - 2026-12-22: PRO 잠금·결제·코드 입력 UI 제거 — 리포트를 항상 그대로 보여준다.
   의존: calc_div.js (DivCalc), report_div.js (DivReport)
   페이지(index.html)의 인라인 스크립트가 DivApp.bind(...) → renderAll에서 DivApp.update(c,S)
   ============================================================ */
(function () {
  'use strict';

  var R = window.DivReport;
  var $ = function (id) { return document.getElementById(id); };

  var api = null;          // { getState, save, renderAll }

  /* ---------------- 리포트 ---------------- */
  function paintReport(c, S) {
    var box = $('reportDiv');
    if (!box) return;
    box.innerHTML = R.render(S, c);
    box.hidden = false;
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

  window.DivApp = {
    bind: function (opts) { api = opts; },
    update: function (c, S) {
      paintReport(c, S);
    }
  };
})();
