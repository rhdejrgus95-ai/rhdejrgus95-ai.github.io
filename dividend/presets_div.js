/* ============================================================
   presets_div.js — 인기 배당주·배당 ETF 프리셋 (국내 20 · 미국 22 = 42종목)
   ─ 연간 주당배당금은 2026-12-15 기준 최근 12개월 지급액(TTM) 또는 정기배당 기준.
   ─ 예상 참고치이며 화면에서 수동 수정할 수 있다.
   ─ dps 단위: 미국 종목은 달러(USD), 국내 종목은 원(KRW).
   ─ cur  : 'kr' | 'us'  → 통화·환율 적용 기준
     tax  : 'kr'(국내배당가산 10% 대상) | 'etc'(해외·ETF 분배금)
   의존성 없음. 브라우저에서는 window.DivPresets, 테스트에서는 module.exports.
   ============================================================ */
(function (global) {
  'use strict';

  var UPDATED = '2026-12-15';   // 배당금 조회 기준일
  var FX = 1344;                // 원/달러 기준 환율 (2026-12-15 서울외환시장 종가 1,344.4원)

  /* 주기 코드는 calc_div.js의 CYCLE_MONTHS와 같다: annual · semi · quarter · monthly */
  var LIST = [
    /* ---------------- 미국 배당주 · ETF ---------------- */
    { id: 'schd', market: 'us', name: 'SCHD', label: 'SCHD · 미국배당다우존스', tax: 'etc', dps: 1.06, cycle: 'quarter', note: '최근 12개월 $1.06 · 분기' },
    { id: 'jepi', market: 'us', name: 'JEPI', label: 'JEPI · 커버드콜(배당성장)', tax: 'etc', dps: 4.60, cycle: 'monthly', note: '최근 12개월 $4.60 · 매월' },
    { id: 'jepq', market: 'us', name: 'JEPQ', label: 'JEPQ · 커버드콜(나스닥100)', tax: 'etc', dps: 7.04, cycle: 'monthly', note: '최근 12개월 $7.04 · 매월' },
    { id: 'o', market: 'us', name: 'O', label: 'O · 리얼티인컴', tax: 'etc', dps: 3.26, cycle: 'monthly', note: '최근 12개월 $3.26 · 매월' },
    { id: 'spy', market: 'us', name: 'SPY', label: 'SPY · S&P500', tax: 'etc', dps: 7.58, cycle: 'quarter', note: '최근 12개월 $7.58 · 분기' },
    { id: 'qqq', market: 'us', name: 'QQQ', label: 'QQQ · 나스닥100', tax: 'etc', dps: 3.09, cycle: 'quarter', note: '최근 12개월 $3.09 · 분기' },
    { id: 'voo', market: 'us', name: 'VOO', label: 'VOO · 뱅가드 S&P500', tax: 'etc', dps: 7.43, cycle: 'quarter', note: '최근 12개월 $7.43 · 분기' },
    { id: 'vym', market: 'us', name: 'VYM', label: 'VYM · 미국 고배당', tax: 'etc', dps: 3.68, cycle: 'quarter', note: '최근 12개월 $3.68 · 분기' },
    { id: 'tlt', market: 'us', name: 'TLT', label: 'TLT · 미국 장기채', tax: 'etc', dps: 3.91, cycle: 'monthly', note: '최근 12개월 $3.91 · 매월' },
    { id: 'sgov', market: 'us', name: 'SGOV', label: 'SGOV · 초단기국채', tax: 'etc', dps: 3.66, cycle: 'monthly', note: '최근 12개월 $3.66 · 매월' },
    { id: 'qyld', market: 'us', name: 'QYLD', label: 'QYLD · 나스닥 커버드콜', tax: 'etc', dps: 2.13, cycle: 'monthly', note: '최근 12개월 $2.13 · 매월' },
    { id: 'aapl', market: 'us', name: 'AAPL', label: 'AAPL · 애플', tax: 'etc', dps: 1.08, cycle: 'quarter', note: '최근 12개월 $1.08 · 분기' },
    { id: 'msft', market: 'us', name: 'MSFT', label: 'MSFT · 마이크로소프트', tax: 'etc', dps: 3.92, cycle: 'quarter', note: '최근 12개월 $3.92 · 분기' },
    { id: 'ko', market: 'us', name: 'KO', label: 'KO · 코카콜라', tax: 'etc', dps: 2.12, cycle: 'quarter', note: '최근 12개월 $2.12 · 분기' },
    { id: 'pep', market: 'us', name: 'PEP', label: 'PEP · 펩시코', tax: 'etc', dps: 5.92, cycle: 'quarter', note: '최근 12개월 $5.92 · 분기' },
    { id: 'jnj', market: 'us', name: 'JNJ', label: 'JNJ · 존슨앤드존슨', tax: 'etc', dps: 5.36, cycle: 'quarter', note: '최근 12개월 $5.36 · 분기' },
    { id: 'pg', market: 'us', name: 'PG', label: 'PG · 프록터앤갬블', tax: 'etc', dps: 4.35, cycle: 'quarter', note: '최근 12개월 $4.35 · 분기' },
    { id: 'abbv', market: 'us', name: 'ABBV', label: 'ABBV · 애브비', tax: 'etc', dps: 7.28, cycle: 'quarter', note: '최근 12개월 $7.28 · 분기' },
    { id: 'xom', market: 'us', name: 'XOM', label: 'XOM · 엑슨모빌', tax: 'etc', dps: 4.28, cycle: 'quarter', note: '최근 12개월 $4.28 · 분기' },
    { id: 'mo', market: 'us', name: 'MO', label: 'MO · 알트리아', tax: 'etc', dps: 4.44, cycle: 'quarter', note: '최근 12개월 $4.44 · 분기' },
    { id: 't', market: 'us', name: 'T', label: 'T · AT&T', tax: 'etc', dps: 1.11, cycle: 'quarter', note: '최근 12개월 $1.11 · 분기' },
    { id: 'vz', market: 'us', name: 'VZ', label: 'VZ · 버라이즌', tax: 'etc', dps: 2.83, cycle: 'quarter', note: '최근 12개월 $2.83 · 분기' },

    /* ---------------- 국내 배당주 (국내배당가산 10% 대상) ---------------- */
    { id: 'samsung', market: 'kr', name: '삼성전자', label: '삼성전자 · 005930', tax: 'kr', dps: 1668, cycle: 'quarter', note: '정기 분기배당 4회 합계 · 2026년 특별배당 포함 최근 12개월 5,913원' },
    { id: 'samsung1', market: 'kr', name: '삼성전자우', label: '삼성전자우 · 005935', tax: 'kr', dps: 1669, cycle: 'quarter', note: '정기 분기배당 4회 합계 · 2026년 특별배당 포함 최근 12개월 5,914원' },
    { id: 'skt', market: 'kr', name: 'SK텔레콤', label: 'SK텔레콤 · 017670', tax: 'kr', dps: 3320, cycle: 'quarter', note: '최근 12개월 3,320원 · 분기' },
    { id: 'kt', market: 'kr', name: 'KT', label: 'KT · 030200', tax: 'kr', dps: 2400, cycle: 'quarter', note: '최근 12개월 2,400원 · 분기' },
    { id: 'lguplus', market: 'kr', name: 'LG유플러스', label: 'LG유플러스 · 032640', tax: 'kr', dps: 660, cycle: 'semi', note: '최근 12개월 660원 · 반기' },
    { id: 'kb', market: 'kr', name: 'KB금융', label: 'KB금융 · 105560', tax: 'kr', dps: 4367, cycle: 'quarter', note: '최근 12개월 4,367원 · 분기' },
    { id: 'shinhan', market: 'kr', name: '신한지주', label: '신한지주 · 055550', tax: 'kr', dps: 3520, cycle: 'quarter', note: '최근 12개월 3,520원 · 분기' },
    { id: 'hana', market: 'kr', name: '하나금융지주', label: '하나금융지주 · 086790', tax: 'kr', dps: 4105, cycle: 'quarter', note: '최근 12개월 4,105원 · 분기' },
    { id: 'woori', market: 'kr', name: '우리금융지주', label: '우리금융지주 · 316140', tax: 'kr', dps: 1360, cycle: 'quarter', note: '최근 12개월 1,360원 · 분기' },
    { id: 'kia', market: 'kr', name: '기아', label: '기아 · 000270', tax: 'kr', dps: 6800, cycle: 'annual', note: '2026년 결산 6,800원 · 연 1회' },
    { id: 'hyundai', market: 'kr', name: '현대차', label: '현대차 · 005380', tax: 'kr', dps: 10000, cycle: 'quarter', note: '최근 12개월 10,000원 · 분기' },
    { id: 'posco', market: 'kr', name: 'POSCO홀딩스', label: 'POSCO홀딩스 · 005490', tax: 'kr', dps: 8000, cycle: 'quarter', note: '최근 12개월 8,000원 · 분기' },
    { id: 'ktng', market: 'kr', name: 'KT&G', label: 'KT&G · 033780', tax: 'kr', dps: 6000, cycle: 'semi', note: '최근 12개월 6,000원 · 반기' },
    { id: 'samsungfire', market: 'kr', name: '삼성화재', label: '삼성화재 · 000810', tax: 'kr', dps: 19500, cycle: 'annual', note: '2026년 결산 19,500원 · 연 1회' },
    { id: 'macquarie', market: 'kr', name: '맥쿼리인프라', label: '맥쿼리인프라 · 088980', tax: 'kr', dps: 600, cycle: 'semi', note: '최근 12개월 분배금 600원 · 반기' },

    /* ---------------- 국내 상장 배당 ETF (해외·ETF 분배금) ---------------- */
    { id: 'tiger-dj', market: 'kr', name: 'TIGER 미국배당다우존스', label: 'TIGER 미국배당다우존스 · 458730', tax: 'etc', dps: 431, cycle: 'monthly', note: '최근 12개월 분배금 431원 · 매월' },
    { id: 'sol-dj', market: 'kr', name: 'SOL 미국배당다우존스', label: 'SOL 미국배당다우존스 · 446720', tax: 'etc', dps: 397, cycle: 'monthly', note: '최근 12개월 분배금 397원 · 매월' },
    { id: 'ace-dj', market: 'kr', name: 'ACE 미국배당다우존스', label: 'ACE 미국배당다우존스 · 402970', tax: 'etc', dps: 440, cycle: 'monthly', note: '최근 12개월 분배금 440원 · 매월' },
    { id: 'kodex-premium', market: 'kr', name: 'KODEX 미국배당프리미엄액티브', label: 'KODEX 미국배당프리미엄액티브 · 441640', tax: 'etc', dps: 1173, cycle: 'monthly', note: '커버드콜 · 최근 12개월 분배금 1,173원 · 매월' },
    { id: 'tiger-reits', market: 'kr', name: 'TIGER 리츠부동산인프라', label: 'TIGER 리츠부동산인프라 · 329200', tax: 'etc', dps: 396, cycle: 'monthly', note: '최근 12개월 분배금 396원 · 매월' }
  ];

  /* 빈도 높은 순서 — 화면의 빠른 선택 칩 */
  var QUICK = ['schd', 'jepq', 'samsung', 'macquarie', 'tiger-dj'];

  function find(id) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
    return null;
  }
  function byMarket(market) {
    return LIST.filter(function (p) { return p.market === market; });
  }
  /* 프리셋 → 보유 종목 객체 (수량은 사용자가 넣는다) */
  function toHolding(p, qty) {
    return {
      cur: p.market, tax: p.tax, name: p.name,
      qty: qty || 0, dps: p.dps, fx: p.market === 'us' ? FX : 0,
      cycle: p.cycle, preset: p.id
    };
  }
  function taxLabel(tax) {
    return tax === 'kr' ? '국내배당가산 10%' : '해외·ETF 분배금';
  }

  var API = {
    UPDATED: UPDATED, FX: FX,
    LIST: LIST, QUICK: QUICK,
    find: find, byMarket: byMarket, toHolding: toHolding, taxLabel: taxLabel
  };

  global.DivPresets = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : globalThis);
