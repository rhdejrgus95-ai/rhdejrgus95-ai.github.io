/* ============================================================
   report.js — 심층 리포트 3종 렌더 · 잠금 해제 코드
   ============================================================ */
(function (root) {
  'use strict';
  var L = root.LoanCalc;
  var KEY = 'mp_loan_dsr_pro_v1';

  // ▼ 판매 링크: 준비되면 여기에 URL을 넣으면 모달 버튼에 자동 연결됩니다.
  var LINKS = {
    littly: 'https://litt.ly/moneypick__k/sale/hP6Mu9v',   // 리틀리 ₩14,900 (11p 핵심요약본 + 심층 리포트 코드)
    kreit: ''     // 예: 'https://kmong.com/gig/xxxxx'
  };
  var CODES = ['LOAN2026', 'DSRPRO26'];

  function normCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function checkCode(v) { return CODES.indexOf(normCode(v)) !== -1; }
  function isUnlocked() {
    try { return root.localStorage && root.localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function unlock() { try { root.localStorage && root.localStorage.setItem(KEY, '1'); } catch (e) { } }
  function lock() { try { root.localStorage && root.localStorage.removeItem(KEY); } catch (e) { } }

  /* ---------- 포맷 ---------- */
  function roundMan(n) { return Math.round(Number(n || 0) / 10000) * 10000; }
  function fmtEok(n) {
    n = roundMan(n);
    var neg = n < 0; n = Math.abs(n);
    var eok = Math.floor(n / 100000000);
    var man = Math.round((n % 100000000) / 10000);
    var out;
    if (eok > 0) out = eok.toLocaleString('ko-KR') + '억' + (man > 0 ? ' ' + man.toLocaleString('ko-KR') + '만' : '');
    else out = man.toLocaleString('ko-KR') + '만';
    return (neg ? '-' : '') + out + '원';
  }
  function fmtEokShort(n) {
    n = roundMan(n);
    var eok = Math.floor(n / 100000000);
    var man = Math.round((n % 100000000) / 10000);
    if (eok > 0) return eok.toLocaleString('ko-KR') + '억' + (man > 0 ? ' ' + man.toLocaleString('ko-KR') + '만' : '');
    return man.toLocaleString('ko-KR') + '만';
  }
  function fmtWon(n) { return Math.round(Number(n || 0)).toLocaleString('ko-KR') + '원'; }
  function fmtManWon(n) { return Math.round(Number(n || 0) / 10000).toLocaleString('ko-KR') + '만원'; }
  function fmtPct(x, d) { return (Number(x || 0) * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  function fmtNum(n) { return Math.round(Number(n || 0)).toLocaleString('ko-KR'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---------- ① 대체소득 최적 비교 ---------- */
  function renderIncomeCompare(r) {
    var s = r.input;
    var cmp = L.compareIncomes(s);
    var rows = cmp.rows.map(function (row) {
      var isBest = cmp.best && cmp.best.key === row.key && row.recognized > 0;
      var isCur = s.incomeType === row.key;
      var incomeTxt = row.recognized > 0 ? fmtEokShort(row.recognized) : '—';
      var limitTxt = row.recognized > 0 ? fmtEokShort(row.finalLimit) : '—';
      var tag = isBest ? '<span class="rp-badge good">최적</span>' : (isCur ? '<span class="rp-badge warn">현재</span>' : '');
      return '<tr class="' + (isBest ? 'best' : '') + '">'
        + '<td>' + esc(row.label.replace('(인정소득)', '').replace('(신고소득)', '')) + tag + '<br><small style="color:var(--muted)">' + row.grade + (row.capped ? ' · 상한 5,000만 적용' : '') + '</small></td>'
        + '<td style="text-align:right">' + incomeTxt + '</td>'
        + '<td class="gold">' + limitTxt + '</td></tr>';
    }).join('');

    var best = cmp.best;
    var headline = '';
    if (best) {
      var delta = best.finalLimit - r.finalLimit;
      headline = '<p class="rp-big">' + esc(best.label.replace(/\(.*\)/, '')) + '<small>' + fmtEokShort(best.finalLimit) + ' 한도</small></p>';
      if (cmp.isAltType) {
        headline += '<p>현재 선택한 <b>' + esc(r.income.label) + '</b> 기준 한도는 <b>' + fmtEokShort(r.finalLimit) + '</b>. '
          + (delta > 0 ? '<em>' + esc(best.label.replace(/\(.*\)/, '')) + '으로 바꾸면 최대 +' + fmtEokShort(delta) + '</em> 늘어납니다. 같은 조건에서 소득 자료만 바꿨을 때의 차이입니다.'
            : (delta === 0 ? '현재 자료가 이미 가장 유리합니다.' : '현재 자료가 가장 유리합니다.')) + '</p>';
      } else {
        headline += '<p>현재 <b>' + esc(r.income.label) + '</b> 기준 한도는 <b>' + fmtEokShort(r.finalLimit) + '</b>. 대체소득(건보료·국민연금·카드)으로는 '
          + (delta > 0 ? '최대 <em>+' + fmtEokShort(delta) + '</em> 차이' : '오히려 <em>' + fmtEokShort(-delta) + ' 낮게</em> 잡힙니다') + '. 증빙소득이 가장 확실하지만, 서류가 어렵다면 아래 순서로 확인하세요.</p>';
      }
    } else {
      headline = '<p>건강보험료·국민연금·카드 사용액을 입력하면 세 가지 대체소득을 자동으로 비교합니다.</p>';
    }

    return '<div class="rp-block hi" id="rpIncome">'
      + '<div class="rp-block-head"><span class="rp-num">1</span><h3>대체소득 최적 비교 — 어느 서류가 한도를 가장 크게 해 주나</h3></div>'
      + headline
      + '<table class="rp-table"><thead><tr><th>소득 자료</th><th style="text-align:right">인정 연소득</th><th>예상 주담대 한도</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + '<ul class="rp-list">'
      + '<li><b>인정소득</b>은 추정액의 95%, <b>신고소득</b>은 90%만 반영되고, 추정 연소득은 <b>5,000만원</b>이 상한입니다. 두 자료 이상을 함께 쓰면 <b>7,000만원</b>까지 인정될 수 있으나 은행 내부 심사 확인이 필요합니다.</li>'
      + '<li>인정소득(건보·연금)은 <b>배우자 소득 합산 불가</b>. 카드 신고소득은 배우자 카드 합산이 가능하지만 부부 각각 2,400만원 미만 등 은행별 기준이 있습니다.</li>'
      + '<li>2027년 1월 1일부터 <b>소득이 전년 대비 20% 넘게 늘면 2개년, 30% 넘게 늘면 3개년 평균</b>으로 심사합니다. 프리랜서·사업자는 올해 신고 소득이 급증했다면 내년 심사에서 불리할 수 있습니다.</li>'
      + '<li class="warn">보금자리론 등 정책모기지는 카드 사용액을 소득으로 인정하지 않고, 소득 추정 시 LTV를 10%p 깎을 수 있습니다. <b>시중은행 일반 주담대</b>의 카드 환산율(기본 45.5%)도 은행마다 다릅니다.</li>'
      + '</ul></div>';
  }

  /* ---------- ② 다주택자 · 2027 스트레스 테스트 ---------- */
  function renderStressTest(r) {
    var d = L.riskDiagnosis(r);
    var s = r.input;
    var upDeltaMonthly = r.newMonthlyUpDelta;
    var upDeltaYear = upDeltaMonthly * 12;

    var levelBadge = d.level === 'high' ? 'bad' : (d.level === 'mid' ? 'warn' : 'good');

    var renewalText;
    if (d.renewalBan) {
      renewalText = '<li class="warn"><b>만기연장 제한 해당.</b> 다주택자가 보유한 <b>수도권·규제지역 아파트</b>를 담보로 한 주담대(기업자금 포함)는 2026.4.17부터 만기 연장이 원칙 불허입니다. 임차인이 있으면 2026.4.1 기준 임대차계약 종료일까지, 매도계약 체결·어린이집·상속 등 예외 사유가 있으면 증빙 심사 후에만 연장됩니다.</li>';
    } else if (r.house === 'multi') {
      renewalText = '<li><b>만기연장 제한 비대상(비수도권).</b> 지방 비규제 주택 담보는 다주택자 만기연장 불허의 직접 대상이 아니라는 보도 기준이 있습니다. 다만 은행 자체 심사·금리 재산정은 별개입니다.</li>';
    } else if (r.house === 'one_keep' || r.house === 'one_dispose') {
      renewalText = '<li><b>1주택자.</b> 다주택자 만기연장 제한 대상은 아니지만, 2027.1.1부터 <b>비거주 1주택자</b>(수도권·규제지역 아파트 임대 + 부부 실거주 이력 없음)는 전세대출 신규·만기 연장이 원칙 제한되고 보증비율도 수도권·규제 80→70%로 낮아집니다.</li>';
    } else {
      renewalText = '<li><b>다주택자 아님.</b> 다주택자 만기연장 제한 대상은 아니지만, 2027.1.1부터 비거주 1주택자 전세대출 제한·보증비율 축소가 새로 시행됩니다.</li>';
    }

    var rwText;
    if (d.rw > 0) {
      rwText = '<li class="warn"><b>2027년 1분기 고위험 주담대 자본규제 해당 — 위험가중치 ' + d.rw + '배.</b> ' + esc(d.rwReasons.join(' / ')) + '. 은행이 자본을 더 쌓아야 해서 <b>금리 인상·한도 축소·거절</b> 가능성이 커집니다.</li>';
    } else {
      rwText = '<li><b>고위험 주담대 위험가중치 기준(4억 초과 &amp; DSR 35% 초과, 고가·고LTV 등)에는 해당하지 않습니다.</b> 단 2027년 1분기부터 은행권 자본규제가 시행되면 전반적인 대출 문턱은 높아질 수 있습니다.</li>';
    }

    return '<div class="rp-block" id="rpStress">'
      + '<div class="rp-block-head"><span class="rp-num">2</span><h3>다주택자 · 2027 만기 연장 &amp; 금리 +1.0%p 스트레스 테스트</h3></div>'
      + '<p class="rp-big">월 +' + fmtManWon(upDeltaMonthly) + '<small>금리 +1.0%p 시</small><span class="rp-badge ' + levelBadge + '">' + d.levelLabel + '</span></p>'
      + '<p>지금 계산한 <b>' + fmtEokShort(r.finalLimit) + '</b> 주담대를 약정금리 <b>' + r.rate.toFixed(2) + '%</b>에서 <b>' + (r.rate + 1).toFixed(2) + '%</b>로 1.0%p 올려 재산정하면 월 원리금이 <b>' + fmtManWon(r.newMonthly) + ' → ' + fmtManWon(r.newMonthlyUp) + '</b>, 1년에 <b>+' + fmtManWon(upDeltaYear) + '</b> 늘어납니다. 같은 소득·기존 부채로 DSR 한도를 다시 계산하면 <b>' + fmtEokShort(r.dsrLimitUp) + '</b>로 줄어듭니다.</p>'
      + '<table class="rp-table"><thead><tr><th>구분</th><th style="text-align:right">현재 (' + r.rate.toFixed(2) + '%)</th><th>+1.0%p (' + (r.rate + 1).toFixed(2) + '%)</th></tr></thead><tbody>'
      + '<tr><td>신규 주담대 월 원리금</td><td style="text-align:right">' + fmtWon(r.newMonthly) + '</td><td class="gold">' + fmtWon(r.newMonthlyUp) + '</td></tr>'
      + '<tr><td>DSR(한도 소진 기준)</td><td style="text-align:right">' + fmtPct(r.dsrUsedPct, 1) + '</td><td class="gold">' + fmtPct(d.dsrUp, 1) + '</td></tr>'
      + '<tr><td>같은 소득의 DSR 한도</td><td style="text-align:right">' + fmtEokShort(r.dsrLimit) + '</td><td class="gold">' + fmtEokShort(r.dsrLimitUp) + '</td></tr>'
      + '<tr><td>주담대 합계 / LTV</td><td style="text-align:right">' + fmtEokShort(d.totalMortgage) + '</td><td class="gold">' + fmtPct(d.ltv, 1) + '</td></tr>'
      + '</tbody></table>'
      + '<ul class="rp-list">' + renewalText + rwText
      + '<li><b>금리 환경:</b> 한국은행 기준금리는 2026.11.26 <b>연 3.25%</b>로 올랐고 내년 상반기 3.50% 전망이 나옵니다. 5대 은행 변동형 주담대는 연 4.5%~6.6%대, 2027년 상반기 스트레스 금리도 12월 말 고시를 앞두고 있습니다. 변동금리·주기형 차주는 <b>+1.0%p</b>를 기본 시나리오로 잡으세요.</li>'
      + '<li><b>대응 포인트:</b> 여유자금으로 원금 일부 상환(중도상환수수료 확인) · 고정·혼합형 전환 시 총이자와 수수료 비교 · 만기 도래 6개월 전부터 갈아탈 은행 2곳 이상 한도 조회 · DSR 35% 아래로 맞추면 2027 고위험 주담대 3배 RW를 피할 수 있습니다.</li>'
      + '</ul></div>';
  }

  /* ---------- ③ 체크리스트 · 서류 준비표 ---------- */
  function renderChecklist(r) {
    var s = r.input;
    var items = [];
    items.push('<b>소득 서류</b>를 먼저 확정하세요. ' + (r.income.grade === '증빙소득'
      ? '증빙소득(' + r.income.label + ')이 우선순위 1순위입니다. 원천징수영수증·소득금액증명원 금액과 DSR 입력 금액이 같은지 확인하세요.'
      : '현재 <b>' + r.income.label + '</b> 기준으로 계산했습니다. 인정 연소득은 ' + fmtEokShort(r.incomeWon) + (r.income.capHit ? ' (5,000만원 상한 적용)' : '') + '. 증빙소득 서류가 조금이라도 더 유리하면 먼저 증빙으로 시도하세요.'));

    // 금리유형 전환 효과
    var altCycle = L.compute(Object.assign({}, s, { rateType: 'cycle', fixedYears: 5 }));
    var altMixed = L.compute(Object.assign({}, s, { rateType: 'mixed', fixedYears: 5 }));
    if (r.rateType === 'var') {
      items.push('<b>변동형 → 주기형(5년)으로 바꾸면</b> 스트레스 가산이 +' + r.stress.addOn.toFixed(2) + '%p에서 +' + altCycle.stress.addOn.toFixed(2) + '%p로 줄어 예상 한도가 <b>' + fmtEokShort(altCycle.finalLimit) + '</b>(' + (altCycle.finalLimit > r.finalLimit ? '+' + fmtEokShort(altCycle.finalLimit - r.finalLimit) : '변동 없음') + ')로 바뀝니다. 혼합형(5년 고정)은 ' + fmtEokShort(altMixed.finalLimit) + '입니다. 단 고정금리의 약정금리는 변동형보다 조금 높을 수 있습니다.');
    } else {
      items.push('<b>' + r.rateTypeLabel + ' ' + (s.fixedYears || 5) + '년</b> 기준 스트레스 가산은 +' + r.stress.addOn.toFixed(2) + '%p입니다. 고정기간을 만기의 70% 이상 늘리면 스트레스 가산이 0%p가 되어 한도가 <b>' + fmtEokShort(r.dsrLimitNoStress) + '</b>까지 늘어날 수 있습니다(스트레스 미적용 기준).');
    }

    if (r.debt.creditBal > 0) {
      items.push('<b>기존 신용대출 ' + fmtEokShort(r.debt.creditBal) + '</b>을 먼저 갚으세요. 신용대출 원금은 DSR에서 5년 분할(연 잔액/5)로 잡혀 연 원리금 부담이 크게 계산됩니다. 끼고 주담대를 받으면 한도가 줄고, 잔액이 <b>1억원을 넘으면 스트레스 1.5%p</b>까지 붙습니다.');
    } else {
      items.push('<b>기존 신용대출·카드론·리볼빙 잔액은 0원</b>으로 유지하세요. 주담대 실행 직전 신규 신용대출을 받으면 DSR에서 원금 5년 분할로 잡혀 한도가 즉시 줄어듭니다.');
    }

    if (r.debt.jeonseBal > 0) {
      if (r.house === 'none') items.push('<b>무주택자 전세대출</b>은 현재 DSR에 원금·이자 모두 반영되지 않지만(이자 반영은 1주택자 수도권·규제지역 전세대출부터), 주담대 실행 시 보증조건·전세대출 회수 규정을 은행에 함께 확인하세요.');
      else items.push('<b>전세대출 이자상환분</b>이 DSR에 반영됩니다(1주택자 수도권·규제지역 전세대출, 스트레스 1.5%p 포함). 1주택자 전세대출 한도는 2억원, 2027년부터 보증비율은 70%로 축소, 비거주 1주택자는 신규·연장 제한입니다.');
    }

    if (r.banned) {
      items.push('<b style="color:#F0B7AA">수도권에서 유주택자 추가 구입은 주택구입목적 주담대가 금지됩니다.</b> ① 기존 주택 처분조건부(수도권·규제 40%, 비규제 70%, 6개월 내 처분) ② 지방 비규제(60%) ③ 기존 주택을 팔고 무주택 상태에서 매수 — 세 가지 중 가능한 경로를 확인하세요.');
    }
    if (r.house === 'first') {
      items.push('<b>생애최초 요건</b>은 세대원 전원 무주택 등 은행 심사 기준입니다. 취득세 감면 기준과 다르므로, 미성년자 지분 상속 등 예외 사유가 있으면 영업점 여신심사위원회 심사를 먼저 확인하세요.');
    }
    if (r.house === 'one_dispose') {
      items.push('<b>처분조건부 1주택자</b>는 기존 주택을 6개월 안에 처분해야 높은 LTV를 유지할 수 있습니다. 기간 내 미처분 시 대출 회수·금리 패널티 조건을 약정서에서 확인하세요.');
    }
    if (r.region !== 'local' && r.house === 'none') {
      items.push('<b>금액 상한 ' + (r.priceCapBand || '') + '</b>이 적용됩니다. 시가 15억원 근처라면 매매가·감정가에 따라 상한이 6억→4억으로 바뀌므로, 계약 전에 감정가 기준을 은행에 문의하세요.');
    }
    items.push('<b>담보가치·감정가</b>: LTV는 매매가·KB시세·감정가 중 은행이 인정하는 담보가치 기준입니다. 시가 15억·25억 경계에 걸리는 집은 감정가에 따라 금액 상한 구간(6억→4억→2억)이 바뀌므로 계약 전에 은행에 담보가치 산정 기준을 확인하세요.');
    items.push('<b>신용점수·우대금리</b>: 같은 규정이라도 우대금리(급여이체·카드 사용·자동이체), 방공제(최소 생계비 차감), 상품별 한도가 달라 실제 승인액이 다릅니다. 승인 한도는 <b>DSR·LTV·상한 중 가장 작은 값</b>이니, 어디서 막히는지 먼저 확인하세요.');
    items.push('<b>서류 유효기간</b>: 등본·소득 서류는 최근 3개월 이내 발급분이 원칙이고, 소득금액증명원은 전년도 확정 소득 기준입니다. 접수일에서 역산해 발급 일정을 잡으세요.');
    items.push('<b>2027년 1월 변화 예고:</b> 소득 급증 시 2~3개년 평균 적용, 고위험 주담대 자본규제(위험가중치 2~4배) 시행, 비거주 1주택자 전세대출 제한, 지방 주담대 2단계 스트레스 DSR(0.75%p)는 2027.6.30까지 연장. 12월 말에는 2027년 상반기 스트레스 금리가 고시됩니다.');

    var checks = items.map(function (t, i) {
      return '<label><input type="checkbox"><span>' + t + '</span></label>';
    }).join('');

    var docs = [
      ['소득 · 직장인', '근로소득원천징수영수증, 재직증명서', '회사 · 홈택스'],
      ['소득 · 사업자', '소득금액증명원, 부가가치세 과세표준증명, 사업자등록증', '홈택스'],
      ['소득 · 프리랜서', '사업소득원천징수영수증, 3.3% 원천징수 내역, 소득금액증명원', '홈택스 · 거래처'],
      ['대체소득 · 인정', '건강보험료 납부확인서(장기요양 제외), 자격득실확인서 / 국민연금 납부확인서', '국민건강보험공단 · 국민연금공단'],
      ['대체소득 · 신고', '신용·체크카드 소득공제용 사용금액 확인서(최근 1년), 배우자 카드 내역', '카드사 · 홈택스'],
      ['주택 · 담보', '등기사항전부증명서, 매매계약서(계약금 납부 증빙), 확정일자', '정부24 · 법원'],
      ['보유 주택', '주민등록등본, 가족관계증명서, 주택소유 확인(생애최초·처분조건부)', '정부24 · HOMS'],
      ['기존 부채', '대출 잔액 증명서, 신용정보 조회 동의서', '각 금융회사']
    ].map(function (d) {
      return '<tr><td>' + esc(d[0]) + '</td><td>' + esc(d[1]) + '</td><td>' + esc(d[2]) + '</td></tr>';
    }).join('');

    return '<div class="rp-block" id="rpCheck">'
      + '<div class="rp-block-head"><span class="rp-num">3</span><h3>은행 창구 제출 전 체크리스트 &amp; 서류 준비표</h3></div>'
      + '<p>영업점에서 반려·축소되는 사유는 대부분 <b>서류 불일치</b>와 <b>기존 부채</b>입니다. 제출 전에 아래 항목을 하나씩 확인하세요.</p>'
      + '<div class="rp-check">' + checks + '</div>'
      + '<table class="rp-table" style="margin-top:12px"><thead><tr><th>구분</th><th>준비 서류</th><th>발급처</th></tr></thead><tbody>' + docs + '</tbody></table>'
      + '<p class="rp-note">서류는 최근 3개월 이내 발급분이 원칙이며, 은행·상품별로 추가 요구 서류가 다를 수 있습니다. 이 리포트는 참고용이며 대출 승인을 보장하지 않습니다.</p>'
      + '</div>';
  }

  /* ---------- 전체 ---------- */
  function render(r) {
    return '<div class="rp-head"><p class="rp-kicker">DSR PRO REPORT · UNLOCKED</p><h2 class="rp-title">내 조건 심층 리포트 <em>3종</em></h2></div>'
      + renderIncomeCompare(r)
      + renderStressTest(r)
      + renderChecklist(r)
      + '<div class="rp-foot"><span style="font-size:11px;color:var(--muted)">2026.12.16 기준 · 덕케이픽 대출픽</span><button type="button" id="lockAgain">다시 잠그기</button></div>';
  }

  root.LoanReport = {
    KEY: KEY, CODES: CODES, LINKS: LINKS,
    normCode: normCode, checkCode: checkCode, isUnlocked: isUnlocked, unlock: unlock, lock: lock,
    fmtEok: fmtEok, fmtEokShort: fmtEokShort, fmtWon: fmtWon, fmtManWon: fmtManWon, fmtPct: fmtPct, fmtNum: fmtNum, esc: esc,
    render: render, renderIncomeCompare: renderIncomeCompare, renderStressTest: renderStressTest, renderChecklist: renderChecklist
  };
})(typeof window !== 'undefined' ? window : globalThis);
