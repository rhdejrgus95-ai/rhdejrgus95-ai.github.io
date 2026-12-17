/* ============================================================
   app.js — 입력 · 즉시 계산 · 결제 모달 · 잠금 해제
   의존: calc.js (LoanCalc) · report.js (LoanReport)
   ============================================================ */
(function () {
  'use strict';
  var L = window.LoanCalc, R = window.LoanReport;
  var $ = function (id) { return document.getElementById(id); };
  var MAN = 10000;

  function digits(v) { return Number(String(v == null ? '' : v).replace(/[^0-9]/g, '')) || 0; }
  function dec(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.]/g, '')); return isFinite(n) ? n : 0; }
  function fmtInt(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  /* ---------------- 상태 ---------------- */
  var state = {
    incomeType: 'employee',
    annualIncome: 60000000,
    healthMonthly: 120000,
    pensionMonthly: 250000,
    pensionKind: 'full',
    cardAnnual: 15000000,
    cardRate: 45.5,
    region: 'metro_reg',
    house: 'none',
    price: 800000000,
    rate: 4.5,
    termYears: 30,
    rateType: 'var',
    fixedYears: 5,
    lender: 'bank',
    creditBal: 0, creditRate: 5.5,
    jeonseBal: 0, jeonseRate: 3.5,
    mortgageBal: 0, mortgageRate: 4.0, mortgageRemainYears: 30
  };
  var lastResult = null;

  /* ---------------- 무료 / PRO 잠금 경계 ----------------
     무료 : 증빙소득(직장인·프리랜서·사업자) + 무주택·생애최초·처분조건부 기본 한도
     PRO  : 대체소득 3종(건보·연금·카드) 계산 · 유주택(1주택 유지·다주택) 2027 시뮬레이션 · 심층 리포트 3종
     해제 : ?code=LOAN2026 / ?code=DSRPRO26 또는 잠금 카드·모달의 코드 입력 */
  var PRO_INCOME = { health: 1, pension: 1, card: 1 };
  var PRO_HOUSE = { one_keep: 1, multi: 1 };
  var GATE_COPY = {
    income: {
      title: '대체소득 3종은 PRO에서 계산됩니다',
      sub: '건강보험료·국민연금·카드 사용액으로 인정소득과 주담대 한도를 계산하는 구간입니다. 입력한 값은 그대로 두고 코드만 넣으면 바로 계산됩니다.',
      lead: '<b>대체소득 3종</b> 건보료·국민연금·카드로 인정소득·한도 계산'
    },
    house: {
      title: '유주택자 2027 시뮬레이션은 PRO입니다',
      sub: '1주택 유지·다주택(2+)의 2027 만기연장 제한·고위험 주담대 위험가중치와 적용 LTV·한도를 계산하는 구간입니다.',
      lead: '<b>유주택 시뮬레이션</b> 1주택 유지·다주택 2027 규제·만기연장'
    }
  };

  // 현재 선택이 잠금 구간이면 그 이유('income' | 'house'), 아니면 null
  // 대체소득과 유주택을 둘 다 고른 경우엔 마지막에 고른 쪽 안내를 보여 준다
  var lastGateKey = null;
  var lastPick = null;
  function gateFor() {
    if (R.isUnlocked()) return null;
    var inc = !!PRO_INCOME[state.incomeType];
    var hou = !!PRO_HOUSE[state.house];
    if (inc && hou) return lastPick === 'house' ? 'house' : 'income';
    if (inc) return 'income';
    if (hou) return 'house';
    return null;
  }
  function paintGate(key) {
    var card = $('gateCard');
    if (!card) return;
    var c = GATE_COPY[key] || GATE_COPY.income;
    $('gateTitle').textContent = c.title;
    $('gateSub').textContent = c.sub;
    $('gateList').innerHTML = '<li>' + c.lead + '</li>'
      + '<li><b>심층 리포트 3종</b> 대체소득 최적 비교 · 금리 +1.0%p 충격 · 창구 서류표</li>'
      + '<li><b>해제 후</b> 입력한 조건 그대로 모든 기능이 100% 계산됩니다</li>';
    $('gateError').hidden = true;
    card.hidden = false;
    $('resultBody').hidden = true;
    $('reportTeaser').hidden = true;
    $('report').hidden = true;
  }
  function clearGate() {
    var card = $('gateCard');
    if (card) card.hidden = true;
    $('resultBody').hidden = false;
    $('incomeEst').hidden = false;
    $('houseHint').hidden = false;
  }

  /* ---------------- 라디오/칩 그룹 ---------------- */
  function bindChips(wrapId, attr, onPick) {
    var wrap = $(wrapId);
    if (!wrap) return;
    wrap.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b || !wrap.contains(b)) return;
      var arr = wrap.querySelectorAll('button');
      for (var i = 0; i < arr.length; i++) arr[i].classList.toggle('on', arr[i] === b);
      onPick(b.getAttribute(attr));
      render();
    });
  }
  function setChips(wrapId, attr, value) {
    var wrap = $(wrapId);
    if (!wrap) return;
    var arr = wrap.querySelectorAll('button');
    for (var i = 0; i < arr.length; i++) arr[i].classList.toggle('on', arr[i].getAttribute(attr) === String(value));
  }

  /* ---------------- 슬라이더+입력 동기화 ---------------- */
  function bindRange(rangeId, valueId, opts) {
    var rng = $(rangeId), val = valueId ? $(valueId) : null;
    if (!rng) return;
    rng.addEventListener('input', function () {
      opts.set(Number(rng.value));
      if (val && document.activeElement !== val) val.value = opts.show(state[opts.key]);
      render();
    });
    if (val) {
      val.addEventListener('input', function () {
        var v = opts.parse ? opts.parse(val.value) : digits(val.value);
        if (val.value === '') return;
        v = clamp(v, opts.min, opts.max);
        opts.set(v);
        rng.value = opts.toRange ? opts.toRange(state[opts.key]) : state[opts.key];
        render();
      });
      val.addEventListener('blur', function () {
        var v = opts.parse ? opts.parse(val.value) : digits(val.value);
        v = clamp(v, opts.min, opts.max);
        opts.set(v);
        val.value = opts.show(state[opts.key]);
        rng.value = opts.toRange ? opts.toRange(state[opts.key]) : state[opts.key];
        render();
      });
      val.addEventListener('focus', function () { setTimeout(function () { try { val.select(); } catch (e) { } }, 20); });
    }
  }

  /* ---------------- 일반 숫자 입력(기존 대출) ---------------- */
  function bindMoneyInput(id, key, scale) {
    var el = $(id); if (!el) return;
    el.addEventListener('input', function () {
      if (el.value === '') return;
      state[key] = digits(el.value) * (scale || 1);
      render();
    });
    el.addEventListener('blur', function () {
      var v = digits(el.value) * (scale || 1);
      state[key] = v;
      el.value = (v / (scale || 1)).toLocaleString('ko-KR');
      render();
    });
  }
  function bindDecInput(id, key) {
    var el = $(id); if (!el) return;
    el.addEventListener('input', function () {
      if (el.value === '') return;
      state[key] = clamp(dec(el.value), 0, 30);
      render();
    });
    el.addEventListener('blur', function () {
      state[key] = clamp(dec(el.value), 0, 30);
      el.value = String(state[key]);
      render();
    });
  }

  /* ---------------- 소득 유형별 블록 ---------------- */
  function updateTypeBlocks() {
    var t = state.incomeType;
    $('blockDirect').hidden = !(t === 'employee' || t === 'freelancer');
    $('blockHealth').hidden = t !== 'health';
    $('blockPension').hidden = t !== 'pension';
    $('blockCard').hidden = t !== 'card';
    $('annualChips').hidden = t !== 'employee';
    $('directHint').innerHTML = t === 'freelancer'
      ? '소득금액증명원(사업소득) · 사업소득원천징수영수증 · 3.3% 원천징수 내역. <b>증빙소득은 상한 없이 전액</b> 인정됩니다.'
      : '근로소득원천징수영수증 · 소득금액증명원 금액(세전). <b>증빙소득은 상한 없이 전액</b> 인정됩니다.';
  }

  function bindAll() {
    // 소득 유형
    bindChips('typeChips', 'data-type', function (v) { state.incomeType = v; lastPick = 'income'; updateTypeBlocks(); });

    // 연소득 (만원)
    bindRange('annualRange', 'annualValue', {
      key: 'annualIncome', min: 1000, max: 30000,
      set: function (v) { state.annualIncome = v * MAN; },
      show: function (w) { return fmtInt(w / MAN); }
    });
    bindChips('annualChips', 'data-v', function (v) {
      state.annualIncome = Number(v) * MAN;
      $('annualRange').value = Number(v); $('annualValue').value = fmtInt(v);
    });

    // 건보료 (원)
    bindRange('healthRange', 'healthValue', {
      key: 'healthMonthly', min: 0, max: 300000,
      set: function (v) { state.healthMonthly = v; },
      show: function (w) { return fmtInt(w); }
    });
    bindChips('healthChips', 'data-v', function (v) {
      state.healthMonthly = Number(v);
      $('healthRange').value = Number(v); $('healthValue').value = fmtInt(v);
    });

    // 국민연금 (원)
    bindRange('pensionRange', 'pensionValue', {
      key: 'pensionMonthly', min: 0, max: 500000,
      set: function (v) { state.pensionMonthly = v; },
      show: function (w) { return fmtInt(w); }
    });
    bindChips('pensionChips', 'data-v', function (v) {
      state.pensionMonthly = Number(v);
      $('pensionRange').value = Number(v); $('pensionValue').value = fmtInt(v);
    });
    bindChips('pensionKindSeg', 'data-v', function (v) { state.pensionKind = v; });

    // 카드 (만원)
    bindRange('cardRange', 'cardValue', {
      key: 'cardAnnual', min: 0, max: 10000,
      set: function (v) { state.cardAnnual = v * MAN; },
      show: function (w) { return fmtInt(w / MAN); }
    });
    bindChips('cardChips', 'data-v', function (v) {
      state.cardAnnual = Number(v) * MAN;
      $('cardRange').value = Number(v); $('cardValue').value = fmtInt(v);
    });
    var cr = $('cardRateValue');
    cr.addEventListener('input', function () {
      if (cr.value === '') return;
      state.cardRate = clamp(dec(cr.value), 20, 90);
      render();
    });
    cr.addEventListener('blur', function () { state.cardRate = clamp(dec(cr.value), 20, 90); cr.value = String(state.cardRate); render(); });

    // 지역
    bindChips('regionSeg', 'data-v', function (v) { state.region = v; });
    // 주택
    bindChips('houseChips', 'data-v', function (v) { state.house = v; lastPick = 'house'; });
    bindRange('priceRange', 'priceValue', {
      key: 'price', min: 10000, max: 400000,
      set: function (v) { state.price = v * MAN; },
      show: function (w) { return fmtInt(w / MAN); }
    });

    // 금리
    bindRange('rateRange', 'rateValue', {
      key: 'rate', min: 2.5, max: 8,
      parse: function (s) { return Math.round(dec(s) * 100) / 100; },
      toRange: function (w) { return w; },
      set: function (v) { state.rate = Math.round(v * 100) / 100; },
      show: function (w) { return (Math.round(w * 100) / 100).toString(); }
    });
    bindChips('rateChips', 'data-v', function (v) {
      state.rate = Number(v);
      $('rateRange').value = Number(v); $('rateValue').value = Number(v).toFixed(1);
    });
    bindChips('termChips', 'data-v', function (v) { state.termYears = Number(v); });
    bindChips('rateTypeSeg', 'data-v', function (v) { state.rateType = v; });
    var fr = $('fixedRange');
    fr.addEventListener('input', function () {
      state.fixedYears = Number(fr.value);
      $('fixedValue').textContent = state.fixedYears + '년';
      render();
    });
    bindChips('lenderSeg', 'data-v', function (v) { state.lender = v; });

    // 기존 대출
    bindMoneyInput('creditBal', 'creditBal', MAN); bindDecInput('creditRate', 'creditRate');
    bindMoneyInput('jeonseBal', 'jeonseBal', MAN); bindDecInput('jeonseRate', 'jeonseRate');
    bindMoneyInput('mortgageBal', 'mortgageBal', MAN); bindDecInput('mortgageRate', 'mortgageRate');
    bindMoneyInput('mortgageRemain', 'mortgageRemainYears', 1);
  }

  /* ---------------- 결과 렌더 ---------------- */
  function pickAdvice(r) {
    if (r.binding === 'banned') {
      return '<b>주택구입목적 주담대가 막혀 있습니다.</b> ' + L.ltvNoteFor(r.region, r.house) + '. 기존 주택 처분조건부(수도권·규제 40%, 비규제 70%)나 지방 비규제(60%)로 바꾸거나, 기존 주택을 처분한 뒤 무주택으로 신청하는 경로를 확인하세요.';
    }
    if (r.incomeWon <= 0) return '소득 정보를 입력하면 예상 한도가 바로 나옵니다.';
    if (r.binding === 'dsr') {
      var s2 = Object.assign({}, state, { rateType: 'cycle', fixedYears: 5 });
      var alt = L.compute(s2);
      var diff = alt.finalLimit - r.finalLimit;
      var tail = (r.rateType === 'var' && diff > 100000)
        ? ' <b>주기형(5년 변동주기)</b>으로 바꾸면 스트레스 가산이 +' + alt.stress.addOn.toFixed(2) + '%p로 줄어 한도가 <b>+' + R.fmtEokShort(diff) + '</b> 늘어납니다.'
        : '';
      return '<b>한도는 DSR이 결정합니다.</b> 연소득의 ' + Math.round(r.dsrCap * 100) + '%(' + R.fmtEokShort(r.dsrCapacityAnnual) + ')에서 기존 대출 연 원리금 ' + R.fmtManWon(r.debt.totalAnnual) + '을 뺀 금액을, 약정금리 ' + r.rate.toFixed(2) + '% + 스트레스 ' + r.stress.addOn.toFixed(2) + '%p = <b>' + r.stress.dsrRate.toFixed(2) + '%</b>로 ' + r.term + '년 원리금균등 역산한 금액입니다.' + tail;
    }
    if (r.binding === 'ltv') {
      return '<b>한도는 LTV가 결정합니다.</b> ' + R.esc(r.ltvNote) + '. 집값 ' + R.fmtEokShort(state.price) + ' × ' + Math.round(r.ltvRatio * 100) + '%' + (r.debt.mortgageBal > 0 ? ' − 기존 주담대 ' + R.fmtEokShort(r.debt.mortgageBal) : '') + ' = ' + R.fmtEokShort(r.ltvLimit) + '입니다.';
    }
    if (r.binding === 'cap') {
      return '<b>금액 상한이 최종 한도입니다.</b> ' + R.esc(r.priceCapBand || '') + '. DSR·LTV가 여유로워도 수도권·규제지역 주택구입목적 주담대는 이 금액을 넘을 수 없습니다.';
    }
    if (r.binding === 'dti') {
      return '<b>한도는 DTI가 결정합니다.</b> 연소득의 ' + Math.round((r.dtiRatio || 0) * 100) + '%에서 기존 주담대 원리금·기타대출 이자를 뺀 금액을 약정금리 ' + r.rate.toFixed(2) + '%로 역산했습니다.';
    }
    return '';
  }

  function extraNote(r) {
    var notes = [];
    if (r.house === 'multi' && r.region !== 'local') notes.push('다주택자는 <b>수도권·규제지역 아파트 담보 주담대 만기연장이 원칙 불허</b>입니다(2026.4.17~).');
    if (r.house === 'one_dispose' && r.region !== 'local') notes.push('처분조건부 1주택자는 기존 주택을 <b>6개월 안에 처분</b>해야 합니다.');
    if (state.creditBal > 100000000) notes.push('신용대출 1억원 초과: 스트레스 1.5%p 적용 + 1년간 규제지역 신규 주택구입 금지 약정 대상입니다.');
    if (r.debt.jeonseInDsr) notes.push('전세대출 이자상환분이 DSR에 반영 중입니다(1주택자 수도권·규제지역).');
    if (r.jeonseBalHint) notes.push(r.jeonseBalHint);
    if (state.jeonseBal > 0 && state.house === 'none' && state.region !== 'local') notes.push('무주택자 전세대출 이자는 현재 DSR에 반영되지 않습니다.');
    if (state.jeonseBal > 200000000 && (state.house === 'one_keep' || state.house === 'one_dispose') && state.region !== 'local') notes.push('1주택자 수도권·규제지역 전세대출 한도는 <b>2억원</b>입니다.');
    if (r.house === 'first' && r.region === 'local') notes.push('지방 비규제 생애최초는 LTV 80%, 단 <b>대출 6억원 이내</b>입니다.');
    if (state.mortgageBal === 0 && state.creditBal === 0 && state.jeonseBal === 0) notes.push('기존 대출이 0원이면 DSR 전액을 새 주담대로 쓸 수 있습니다.');
    return notes.length ? ' ' + notes.slice(0, 2).join(' ') : '';
  }

  function render() {
    var r = L.compute(state);
    lastResult = r;
    var gate = gateFor();

    // 금리 유형 고정기간 행 표시
    $('fixedRow').hidden = r.rateType === 'var';
    $('fixedLabel').textContent = r.rateType === 'cycle' ? '변동 주기' : '고정 기간';

    // 잠금 구간: 개인화된 계산 결과(금액·DSR·LTV)를 그리지 않고 잠금 카드만 보여 준다
    if (gate) {
      if (gate === 'income') { $('incomeEst').hidden = true; $('incomeEst').textContent = ''; }
      if (gate === 'house') $('houseHint').hidden = true;
      paintGate(gate);
      if (gate !== lastGateKey) {   // 잠금 구간에 들어온 순간에만 안내
        lastGateKey = gate;
        var card = $('gateCard');
        try { if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { }
        toast('PRO 잠금 구간입니다 · 코드를 입력하면 바로 계산됩니다');
      }
      updateSticky();
      return;
    }
    lastGateKey = null;
    clearGate();

    // 인정 연소득 미리보기
    $('incomeEst').innerHTML = '예상 인정 연소득 <b>' + R.fmtEok(r.incomeWon) + '</b> · ' + R.esc(r.income.label)
      + (r.income.grade !== '증빙소득' ? ' (추정액의 ' + Math.round(r.income.applied * 100) + '%' + (r.income.capHit ? ', 5,000만원 상한 적용' : '') + ')' : ' (전액 인정)');

    // 지역 힌트
    var rh = r.region === 'local'
      ? '스트레스 DSR <b>2단계</b>(1.5%×50%, 2027.6.30까지 유지 계획) · LTV 70%(생애최초 80%) · 금액 상한 없음 · DTI 미적용'
      : (r.region === 'metro_reg'
        ? '스트레스 DSR <b>3단계 3.0%</b> · LTV 40%(생애최초 70%) · 금액 상한 <b>6·4·2억</b> · DTI 40%(투기과열 기준)'
        : '스트레스 DSR <b>3단계 3.0%</b>(수도권) · LTV 70% · 금액 상한 <b>6·4·2억</b> · DTI 60% · 유주택 추가구입 0%');
    $('regionHint').innerHTML = rh;

    // 주택 힌트
    var capTxt = r.priceCapBand ? ' · ' + r.priceCapBand : '';
    $('houseHint').innerHTML = R.esc(r.ltvNote) + ' → LTV <b>' + Math.round(r.ltvRatio * 100) + '%</b>' + R.esc(capTxt);

    // 스트레스 힌트
    $('stressHint').innerHTML = r.stress.scope + ' · 기본 스트레스 금리 ' + r.stress.base.toFixed(1) + '% × 기본 적용비율 ' + Math.round(r.stress.basic * 100) + '% × 금리유형별 비율 <b>' + Math.round(r.stress.typeRatio * 100) + '%</b> = <b>+' + r.stress.addOn.toFixed(2) + '%p</b> → DSR 산정금리 <b>' + r.stress.dsrRate.toFixed(2) + '%</b>' + (r.stress.typeRatio === 0 ? ' <b>(스트레스 미적용 구간)</b>' : '');

    // 점수 카드
    $('finalLimit').textContent = r.finalLimit > 0 ? R.fmtEok(r.finalLimit) : '0원';
    $('bindingLine').innerHTML = r.binding === 'none' || r.binding === 'noincome'
      ? '조건을 입력하면 한도가 계산됩니다.'
      : '<b>' + R.esc(r.bindingLabel) + '</b> · ' + r.term + '년 원리금균등' + (r.rateType !== 'var' ? ' · ' + r.rateTypeLabel + ' ' + state.fixedYears + '년' : ' · ' + r.rateTypeLabel);
    $('totalLimit').textContent = R.fmtEok(r.totalLoanLimit);
    $('newMonthly').textContent = R.fmtManWon(r.newMonthly) + ' /월';
    $('scoreNote').textContent = r.finalLimit > 0
      ? '실제 낼 돈은 약정금리 ' + r.rate.toFixed(2) + '% 기준 월 ' + R.fmtManWon(r.newMonthly) + '이고, 심사는 스트레스 금리 ' + r.stress.dsrRate.toFixed(2) + '% 기준 월 ' + R.fmtManWon(r.newMonthlyStress) + '로 봅니다. 기존 대출 포함 월 상환액은 ' + R.fmtManWon(r.totalMonthly) + '입니다.'
      : '소득·집값 등 조건을 바꾸면 바로 다시 계산합니다.';

    var maxAmt = 1;
    r.candidates.forEach(function (c) { if (c.amount > maxAmt) maxAmt = c.amount; });
    $('scoreBar').style.width = clamp(r.finalLimit / maxAmt * 100, r.finalLimit > 0 ? 6 : 0, 100) + '%';

    // 한도를 가른 기준
    var bindKey = r.binding === 'banned' ? 'ltv' : r.binding;
    var rows = [
      { key: 'dsr', name: 'DSR 한도', amount: r.dsrLimit, note: '연소득의 ' + Math.round(r.dsrCap * 100) + '% − 기존 대출 연 원리금 ' + R.fmtManWon(r.debt.totalAnnual) + ' → 스트레스 금리 ' + r.stress.dsrRate.toFixed(2) + '%로 역산' },
      { key: 'ltv', name: 'LTV 한도', amount: r.ltvLimit, note: R.esc(r.ltvNote) + (state.price > 0 ? ' · 집값 ' + R.fmtEokShort(state.price) : '') + (r.debt.mortgageBal > 0 ? ' − 기존 주담대 ' + R.fmtEokShort(r.debt.mortgageBal) : '') },
      { key: 'cap', name: '금액 상한', amount: r.priceCapAmount, note: r.priceCapBand || '지방 비규제는 금액 상한 없음' },
      { key: 'dti', name: 'DTI 한도 (참고)', amount: r.dtiLimit, note: r.dtiLimit === null ? '지방 비규제는 DTI 미적용' : '연소득의 ' + Math.round((r.dtiRatio || 0) * 100) + '% − 기존 주담대 원리금·기타대출 이자 → 약정금리 ' + r.rate.toFixed(2) + '%로 역산' }
    ];
    var html = '';
    rows.forEach(function (row) {
      if (row.amount === null || row.amount === undefined) return;
      var isBind = row.key === bindKey;
      var w = clamp(row.amount / maxAmt * 100, 0, 100);
      html += '<div class="limit' + (isBind ? ' bind' : '') + '">'
        + '<div class="limit-top"><span class="limit-name">' + row.name + (isBind ? ' <span class="limit-tag">결정</span>' : '') + '</span>'
        + '<span class="limit-amt">' + R.fmtEokShort(row.amount) + '</span></div>'
        + '<div class="limit-bar"><i style="width:' + w + '%"></i></div>'
        + '<p class="limit-note">' + row.note + '</p></div>';
    });
    $('limits').innerHTML = html;

    // 지표
    $('statIncome').textContent = R.fmtEok(r.incomeWon);
    $('statIncomeSub').textContent = r.income.label + ' · ' + (r.income.grade === '증빙소득' ? '전액 인정' : '추정액의 ' + Math.round(r.income.applied * 100) + '%' + (r.income.capHit ? ' · 상한 적용' : ''));
    $('statStress').textContent = '+' + r.stress.addOn.toFixed(2) + '%p';
    $('statStressSub').textContent = 'DSR 산정금리 ' + r.stress.dsrRate.toFixed(2) + '% · ' + r.stress.scope + (r.lender === 'nonbank' ? ' · 2금융 50%' : ' · 1금융 40%');

    // DSR 게이지
    var dsrPct = clamp(r.dsrUsedPct, 0, 1.5);
    $('statDsr').textContent = R.fmtPct(r.dsrUsedPct, 1);
    $('dsrGauge').style.width = clamp(dsrPct * 100, 0, 100) + '%';
    $('dsrCapMark').style.left = (r.dsrCap * 100) + '%';
    $('dsrCapLabel').textContent = (r.lender === 'nonbank' ? '2금융권 상한 50%' : '은행권 상한 40%');
    $('statDsr').style.color = r.dsrUsedPct > r.dsrCap + 0.005 ? '#F0B7AA' : '';

    // 안내
    var notice = pickAdvice(r) + extraNote(r);
    $('notice').innerHTML = notice;
    $('notice').className = 'notice' + (r.binding === 'banned' ? ' warn' : '');

    // ott
    updateSticky();

    // 리포트 열려 있으면 다시 그림
    if (R.isUnlocked()) paintReport(false);
  }

  /* ---------------- 잠금/리포트 ---------------- */
  function paintReport(scroll) {
    var box = $('report');
    if (!box || !lastResult) return;
    box.innerHTML = R.render(lastResult);
    box.hidden = false;
    $('reportTeaser').hidden = true;
    $('stickyCta').hidden = true;
    var again = $('lockAgain');
    if (again) again.addEventListener('click', function () {
      R.lock();
      box.hidden = true; box.innerHTML = '';
      $('reportTeaser').hidden = false;
      toast('잠금 상태로 돌아갔습니다');
      render();
      updateSticky();
    });
    if (scroll) {
      var y = box.getBoundingClientRect().top + window.scrollY - 56;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  }

  function updateSticky() {
    var el = $('stickyCta'), res = $('result');
    if (!el || !res) return;
    var gate = gateFor();
    var amt = $('stickyAmount');
    if (amt) {
      amt.textContent = gate ? 'PRO 잠금 구간'
        : (lastResult && lastResult.finalLimit > 0 ? '최대 ' + R.fmtEokShort(lastResult.finalLimit) : '심층 리포트 3종');
    }
    var show = !R.isUnlocked() && window.scrollY > 40 && window.scrollY > res.offsetTop - 260;
    el.hidden = !show;
  }

  /* ---------------- 모달 ---------------- */
  var lastFocus = null;
  function openModal() {
    var m = $('payModal');
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.classList.add('pm-open');
    setTimeout(function () { var i = $('pmCodeInput'); if (i) { try { i.focus({ preventScroll: true }); } catch (e) { } } }, 90);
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
    var input = $('pmCodeInput'), err = $('pmError');
    var raw = input.value;
    if (!raw || R.normCode(raw).length < 6) {
      err.textContent = '코드를 다시 확인해 주세요. (예: LOAN2026)';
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
    render();
    paintReport(true);
    toast('잠금이 해제되었습니다 · 전체 기능이 열렸습니다');
  }

  /* ---------------- 잠금 카드 (PRO 구간) ---------------- */
  function submitGateCode() {
    var input = $('gateCodeInput'), err = $('gateError');
    var raw = input.value;
    if (!raw || R.normCode(raw).length < 6) {
      err.textContent = '코드를 다시 확인해 주세요. (예: LOAN2026)';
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
    render();
    toast('잠금이 해제되었습니다 · 전체 기능이 열렸습니다');
  }
  function gateBack() {
    if (PRO_INCOME[state.incomeType]) { state.incomeType = 'employee'; setChips('typeChips', 'data-type', 'employee'); }
    if (PRO_HOUSE[state.house]) { state.house = 'none'; setChips('houseChips', 'data-v', 'none'); }
    updateTypeBlocks();
    render();
    toast('무료 기본 계산으로 돌아왔습니다');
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
    bindAll();
    updateTypeBlocks();

    // 판매 링크 (report.js의 LINKS)
    var pmBuyNote = $('pmBuyNote');
    if (R.LINKS.littly) {
      var a = $('pmLittly');
      a.href = R.LINKS.littly; a.classList.remove('soon');
      a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener');
      if (pmBuyNote) pmBuyNote.innerHTML = '리틀리 ₩14,900은 결제 후 <b>PDF 다운로드 + 해제 코드</b>가 바로 안내됩니다. 크몽 ₩24,000은 심사 승인 후 열립니다.';
    }
    if (R.LINKS.kreit) { var b = $('pmKreit'); b.href = R.LINKS.kreit; b.classList.remove('soon'); }
    ['pmLittly', 'pmKreit'].forEach(function (id) {
      var el = $(id);
      if (el && el.classList.contains('soon')) el.addEventListener('click', function (ev) {
        ev.preventDefault();
        toast('판매 링크 준비 중 — @moneypick__k DM으로 문의해 주세요');
      });
    });

    // 모달 열기/닫기
    ['openPay', 'openPayTop'].forEach(function (id) {
      var b = $(id); if (b) b.addEventListener('click', openModal);
    });
    $('pmClose').addEventListener('click', closeModal);
    var backs = document.querySelectorAll('[data-pm-close]');
    for (var i = 0; i < backs.length; i++) backs[i].addEventListener('click', closeModal);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('payModal').hidden) closeModal(); });
    $('pmCodeForm').addEventListener('submit', function (ev) { ev.preventDefault(); submitCode(); });
    $('pmCodeInput').addEventListener('input', function () { $('pmError').hidden = true; });

    // 잠금 카드 (PRO 구간)
    $('gateCodeForm').addEventListener('submit', function (ev) { ev.preventDefault(); submitGateCode(); });
    $('gateCodeInput').addEventListener('input', function () { $('gateError').hidden = true; });
    $('gatePayBtn').addEventListener('click', function (ev) {
      // 판매 링크가 연결되면 리틀리 결제 페이지로 바로 이동 (없으면 안내 모달)
      if (R.LINKS.littly) {
        ev.preventDefault();
        window.open(R.LINKS.littly, '_blank', 'noopener');
        return;
      }
      openModal();
    });
    $('gateBackBtn').addEventListener('click', gateBack);

    window.addEventListener('scroll', updateSticky, { passive: true });
    window.addEventListener('resize', updateSticky);

    // URL ?code=LOAN2026 자동 해제
    try {
      var m = /[?&]code=([^&#]+)/.exec(window.location.search || '');
      if (m && R.checkCode(decodeURIComponent(m[1]))) R.unlock();
    } catch (e) { }

    render();
    if (R.isUnlocked()) paintReport(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
