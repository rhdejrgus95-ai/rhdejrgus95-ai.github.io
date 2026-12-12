/* ============================================================
   saju-engine.js — 만세력 계산 엔진
   - 24절기 기준 절입(節入)로 월주/연주 보정
   - 태양력·태음력 변환, 윤달 처리
   - 오자둔원법 시주, 십신, 12운성, 공망, 오행 분포, 대운
   의존: vendor/lunar.js (lunar-javascript 1.6.13, MIT)
   ============================================================ */
(function (global) {
  'use strict';

  var STEMS       = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_KO     = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEM_EL     = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  var STEM_YY     = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];

  var BRANCHES    = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_KO   = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCH_EL   = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  var BRANCH_ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  // 지지 정기(본기) 우선 지장간
  var HIDDEN = {
    子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
    辰: ['戊', '乙', '癸'], 巳: ['丙', '戊', '庚'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
    申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲']
  };

  // 12운성: 각 천간의 장생지
  var JANGSAENG = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' };
  var UNSEONG = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];

  var EL_ORDER = ['목', '화', '토', '금', '수'];
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_COLOR = { 목: '#6E9E6A', 화: '#C4553B', 토: '#B08A52', 금: '#C9C2B2', 수: '#4A6E8A' };
  var EL_GENERATES = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };   // 상생
  var EL_CONTROLS  = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };   // 상극
  var EL_PARENT    = { 화: '목', 토: '화', 금: '토', 수: '금', 목: '수' };   // 나를 생하는 오행

  // 시주 경계는 lunar-javascript의 시지 판정(홀수 정시 시작)과 똑같이 맞춘다.
  //   자시 23:00–00:59, 축시 01:00–02:59 … 해시 21:00–22:59
  // easy  : 화면에 보여 주는 시계 시간 (range와 100% 같은 구간)
  var HOUR_BRANCH_OPTIONS = [
    { idx: 0,  label: '자시', range: '23:00–00:59', easy: '밤 11:00 ~ 0:59',  hanja: '子', repHour: 0 },
    { idx: 1,  label: '축시', range: '01:00–02:59', easy: '새벽 1:00 ~ 2:59', hanja: '丑', repHour: 2 },
    { idx: 2,  label: '인시', range: '03:00–04:59', easy: '새벽 3:00 ~ 4:59', hanja: '寅', repHour: 4 },
    { idx: 3,  label: '묘시', range: '05:00–06:59', easy: '새벽 5:00 ~ 6:59', hanja: '卯', repHour: 6 },
    { idx: 4,  label: '진시', range: '07:00–08:59', easy: '아침 7:00 ~ 8:59', hanja: '辰', repHour: 8 },
    { idx: 5,  label: '사시', range: '09:00–10:59', easy: '오전 9:00 ~ 10:59', hanja: '巳', repHour: 10 },
    { idx: 6,  label: '오시', range: '11:00–12:59', easy: '낮 11:00 ~ 12:59',  hanja: '午', repHour: 12 },
    { idx: 7,  label: '미시', range: '13:00–14:59', easy: '오후 1:00 ~ 2:59',  hanja: '未', repHour: 14 },
    { idx: 8,  label: '신시', range: '15:00–16:59', easy: '오후 3:00 ~ 4:59',  hanja: '申', repHour: 16 },
    { idx: 9,  label: '유시', range: '17:00–18:59', easy: '저녁 5:00 ~ 6:59',  hanja: '酉', repHour: 18 },
    { idx: 10, label: '술시', range: '19:00–20:59', easy: '저녁 7:00 ~ 8:59',  hanja: '戌', repHour: 20 },
    { idx: 11, label: '해시', range: '21:00–22:59', easy: '밤 9:00 ~ 10:59',  hanja: '亥', repHour: 22 }
  ];

  function elOfStem(ch) { return STEM_EL[STEMS.indexOf(ch)]; }
  function elOfBranch(ch) { return BRANCH_EL[BRANCHES.indexOf(ch)]; }
  function yyOfStem(ch) { return STEM_YY[STEMS.indexOf(ch)]; }
  function koStem(ch) { return STEM_KO[STEMS.indexOf(ch)]; }
  function koBranch(ch) { return BRANCH_KO[BRANCHES.indexOf(ch)]; }

  // 일간 기준 십신
  var SIPSIN_MAP = {
    '비:같': '비견', '비:다': '겁재',
    '생:같': '식신', '생:다': '상관',
    '극:같': '편재', '극:다': '정재',
    '피극:같': '편관', '피극:다': '정관',
    '피생:같': '편인', '피생:다': '정인'
  };

  function sipsin(dayGan, targetGan) {
    var a = elOfStem(dayGan), b = elOfStem(targetGan);
    var sameYY = yyOfStem(dayGan) === yyOfStem(targetGan);
    var key;
    if (a === b) key = '비';
    else if (EL_GENERATES[a] === b) key = '생';        // 내가 생하는 = 식상
    else if (EL_CONTROLS[a] === b) key = '극';         // 내가 극하는 = 재성
    else if (EL_CONTROLS[b] === a) key = '피극';       // 나를 극하는 = 관성
    else key = '피생';                                  // 나를 생하는 = 인성
    return SIPSIN_MAP[key + (sameYY ? ':같' : ':다')];
  }

  var SIPSIN_GROUP = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상',
    편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성',
    편인: '인성', 정인: '인성'
  };

  function unseong(dayGan, branch) {
    var start = BRANCHES.indexOf(JANGSAENG[dayGan]);
    var b = BRANCHES.indexOf(branch);
    var yang = yyOfStem(dayGan) === '양';
    var step = yang ? (b - start + 12) % 12 : (start - b + 12) % 12;
    return UNSEONG[step];
  }

  // 공망(旬空) — 일주 순번 기준
  function gongmang(dayGanZhi) {
    var i = ganZhiIndex(dayGanZhi);
    var seq = Math.floor(i / 10);
    var starts = [0, 10, 8, 6, 4, 2];
    var s = starts[seq];
    return [BRANCHES[(s + 10) % 12], BRANCHES[(s + 11) % 12]];
  }

  function ganZhiIndex(gz) {
    var g = STEMS.indexOf(gz[0]), b = BRANCHES.indexOf(gz[1]);
    for (var i = 0; i < 60; i++) {
      if (i % 10 === g && i % 12 === b) return i;
    }
    return 0;
  }

  function ganZhiOfIndex(i) {
    i = ((i % 60) + 60) % 60;
    return STEMS[i % 10] + BRANCHES[i % 12];
  }

  function pillarOf(gan, zhi, dayGan) {
    var hidden = HIDDEN[zhi].map(function (h) {
      return { gan: h, ko: koStem(h), el: elOfStem(h), sipsin: sipsin(dayGan, h) };
    });
    return {
      gan: gan, zhi: zhi,
      ganKo: koStem(gan), zhiKo: koBranch(zhi),
      ganEl: elOfStem(gan), zhiEl: elOfBranch(zhi),
      ganYY: yyOfStem(gan),
      ganSipsin: sipsin(dayGan, gan),
      zhiSipsin: hidden[0].sipsin,
      hidden: hidden,
      unseong: unseong(dayGan, zhi),
      animal: BRANCH_ANIMAL[BRANCHES.indexOf(zhi)],
      text: gan + zhi
    };
  }

  /* ---------- 오행 분포 ---------- */
  function elementStats(pillars) {
    var counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    var stems = [], branches = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      counts[p.ganEl] += 1;
      counts[p.zhiEl] += 1;
      stems.push(p.ganEl); branches.push(p.zhiEl);
    });
    var total = Object.keys(counts).reduce(function (s, k) { return s + counts[k]; }, 0);
    // 최대잔여법으로 반올림해도 합계가 100이 되게 한다
    var pct = {};
    var rawSum = 0;
    var fracs = [];
    EL_ORDER.forEach(function (el) {
      var raw = total ? (counts[el] / total) * 100 : 0;
      var base = Math.floor(raw);
      pct[el] = base;
      rawSum += base;
      fracs.push({ el: el, frac: raw - base });
    });
    var remain = total ? 100 - rawSum : 0;
    fracs.sort(function (a, b) { return b.frac - a.frac; });
    for (var i = 0; i < remain && i < fracs.length; i++) pct[fracs[i].el] += 1;

    var max = -1, min = 99, strongest = [], weakest = [];
    EL_ORDER.forEach(function (el) {
      max = Math.max(max, counts[el]);
      min = Math.min(min, counts[el]);
    });
    EL_ORDER.forEach(function (el) {
      if (counts[el] === max) strongest.push(el);
      if (counts[el] === min) weakest.push(el);
    });
    var missing = EL_ORDER.filter(function (el) { return counts[el] === 0; });
    return {
      counts: counts, pct: pct, total: total, strongest: strongest, weakest: weakest,
      missing: missing, hasAll: missing.length === 0
    };
  }

  /* ---------- 일간 강약 ---------- */
  function strength(pillars, els) {
    var dm = pillars.day.gan;
    var dmEl = elOfStem(dm);
    var weights = { year: { gan: 1.0, zhi: 1.2 }, month: { gan: 1.2, zhi: 3.0 }, day: { gan: 0, zhi: 2.0 }, hour: { gan: 1.0, zhi: 1.2 } };
    var support = 0, drain = 0, details = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      var w = weights[k];
      // 천간
      if (k !== 'day') {
        var ge = p.ganEl;
        if (ge === dmEl || EL_PARENT[dmEl] === ge) support += w.gan;
        else drain += w.gan * 0.85;
      }
      // 지지 (본기 기준)
      var be = p.zhiEl;
      if (be === dmEl || EL_PARENT[dmEl] === be) support += w.zhi;
      else drain += w.zhi * 0.85;
      details.push({ key: k, el: be });
    });
    var total = support + drain;
    var score = total ? Math.round((support / total) * 100) : 50;
    var label = score >= 62 ? '신강' : score <= 38 ? '신약' : '중화';
    if (score >= 78) label = '태강';
    if (score <= 22) label = '태약';
    var seasonEl = pillars.month.zhiEl;
    var season = seasonEl === dmEl ? '비겁의 계절' :
      EL_PARENT[dmEl] === seasonEl ? '인성의 계절' :
      EL_GENERATES[dmEl] === seasonEl ? '식상의 계절' :
      EL_CONTROLS[dmEl] === seasonEl ? '재성의 계절' : '관성의 계절';
    return { score: score, support: Math.round(support * 10) / 10, drain: Math.round(drain * 10) / 10, label: label, season: season };
  }

  /* ---------- 용신 ---------- */
  function yongsin(pillars, els, str) {
    var dmEl = elOfStem(pillars.day.gan);
    var cand;
    var reason;
    if (str.label === '신강' || str.label === '태강') {
      // 설기·제어: 식상 → 재성 → 관성 순으로, 이미 많은 것은 피함
      var order = [EL_GENERATES[dmEl], EL_CONTROLS[dmEl], EL_PARENT[EL_PARENT[dmEl]] ];
      cand = order[0];
      for (var i = 0; i < order.length; i++) {
        if (els.counts[order[i]] <= 2) { cand = order[i]; break; }
      }
      reason = '기운이 강한 편이라 ' + cand + ' 기운으로 흘려보내고 덜어내는 것이 균형에 도움이 됩니다.';
    } else if (str.label === '신약' || str.label === '태약') {
      cand = EL_PARENT[dmEl];
      if (els.counts[cand] === 0) cand = dmEl;
      reason = '기운이 여린 편이라 ' + cand + ' 기운으로 나를 받쳐 주는 것이 균형에 도움이 됩니다.';
    } else {
      var least = null, leastN = 99;
      EL_ORDER.forEach(function (el) {
        if (el === dmEl) return;
        if (els.counts[el] < leastN) { leastN = els.counts[el]; least = el; }
      });
      cand = least || EL_PARENT[dmEl];
      reason = '오행이 비교적 고르게 갖춰져 있어, 가장 적게 들어온 ' + cand + ' 기운을 보태는 쪽이 흐름을 부드럽게 합니다.';
    }
    var hee = EL_PARENT[cand];
    return { primary: cand, secondary: hee, reason: reason };
  }

  /* ---------- 대운 ---------- */
  function daewoon(ec, gender, solarYear) {
    var g = gender === 'M' ? 1 : 0;
    var yun = ec.getYun(g, 2);
    var start = {
      years: yun.getStartYear(), months: yun.getStartMonth(),
      days: yun.getStartDay(), hours: yun.getStartHour()
    };
    var list = yun.getDaYun().map(function (d) {
      return {
        index: d.getIndex(),
        startAge: d.getStartAge(),
        endAge: d.getEndAge(),
        startYear: d.getStartYear(),
        endYear: d.getEndYear(),
        ganZhi: d.getGanZhi() || '',
        isBefore: d.getIndex() === 0
      };
    });
    var forward = yun.isForward();
    return { start: start, list: list, forward: forward };
  }

  /* ---------- 메인 ---------- */
  function computeSaju(input) {
    if (typeof Lunar === 'undefined') throw new Error('만세력 라이브러리를 불러오지 못했습니다.');

    var y = parseInt(input.year, 10);
    var m = parseInt(input.month, 10);
    var d = parseInt(input.day, 10);
    if (!y || !m || !d) throw new Error('생년월일을 확인해 주세요.');

    var hourKnown = input.hourBranch !== null && input.hourBranch !== undefined && input.hourBranch !== 'unknown';
    var hourOpt = hourKnown ? HOUR_BRANCH_OPTIONS[parseInt(input.hourBranch, 10)] : null;
    var hour = hourOpt ? hourOpt.repHour : 12;
    var minute = hourOpt && hourOpt.idx === 0 ? 30 : 0;

    var solar, lunar;

    var KL = (typeof KoreanLunar !== 'undefined') ? KoreanLunar : null;
    var inKR = KL && y >= KL.range[0] && y <= KL.range[1];

    if (input.calendar === 'lunar') {
      if (inKR) {
        // 한국천문연구원(KASI) 음양력 기준 변환
        var k = KL.toSolar(y, m, d, !!input.leap);
        if (!k) throw new Error('해당 음력 날짜가 없습니다. 윤달 여부와 일자를 확인해 주세요.');
        solar = Solar.fromYmdHms(k.year, k.month, k.day, hour, minute, 0);
        lunar = solar.getLunar();
      } else {
        var lm = input.leap ? -m : m;
        try {
          lunar = Lunar.fromYmd(y, lm, d);
        } catch (e) {
          throw new Error('해당 음력 날짜를 찾을 수 없습니다. 윤달 여부와 일자를 확인해 주세요.');
        }
        solar = lunar.getSolar();
      }
    } else {
      solar = Solar.fromYmdHms(y, m, d, hour, minute, 0);
      lunar = solar.getLunar();
    }

    // 시간 정보를 반영한 태양력 시각으로 다시 계산
    var sy = solar.getYear(), sm = solar.getMonth(), sd = solar.getDay();
    var solarFixed = Solar.fromYmdHms(sy, sm, sd, hour, minute, 0);
    var lunarFixed = solarFixed.getLunar();
    var ec = lunarFixed.getEightChar();
    if (ec.setSect) ec.setSect(2);

    var dayGan = ec.getDayGan();
    var pillars = {
      year: pillarOf(ec.getYearGan(), ec.getYearZhi(), dayGan),
      month: pillarOf(ec.getMonthGan(), ec.getMonthZhi(), dayGan),
      day: pillarOf(ec.getDayGan(), ec.getDayZhi(), dayGan)
    };
    if (hourKnown) pillars.hour = pillarOf(ec.getTimeGan(), ec.getTimeZhi(), dayGan);

    var els = elementStats(pillars);
    var str = strength(pillars, els);
    var ys = yongsin(pillars, els, str);

    // 십신 집계
    var sipCounts = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
    var sipList = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      var g = p.ganSipsin;
      if (k !== 'day') { sipCounts[SIPSIN_GROUP[g]] += 1; }
      sipList.push({ pos: k, type: 'gan', label: g, group: SIPSIN_GROUP[g] });
      sipCounts[SIPSIN_GROUP[p.zhiSipsin]] += 1;
      sipList.push({ pos: k, type: 'zhi', label: p.zhiSipsin, group: SIPSIN_GROUP[p.zhiSipsin] });
    });

    // 대운
    var dw;
    try { dw = daewoon(ec, input.gender || 'F', sy); } catch (e) { dw = null; }

    // 세운 2026(丙午) / 2027(丁未)
    var seun = {};
    [2026, 2027].forEach(function (yy) {
      var s = Solar.fromYmdHms(yy, 6, 1, 12, 0, 0).getLunar().getEightChar();
      var gz = s.getYearGan() + s.getYearZhi();
      seun[yy] = {
        year: yy,
        ganZhi: gz,
        gan: s.getYearGan(), zhi: s.getYearZhi(),
        ganEl: elOfStem(s.getYearGan()), zhiEl: elOfBranch(s.getYearZhi()),
        ganSipsin: sipsin(dayGan, s.getYearGan()),
        zhiSipsin: sipsin(dayGan, s.getYearZhi())
      };
    });

    var nowYear = input.nowYear || 2026;
    var ageK = nowYear - sy + 1;
    var zodiac = BRANCH_ANIMAL[BRANCHES.indexOf(ec.getYearZhi())];

    var gm = gongmang(ec.getDayGan() + ec.getDayZhi());

    return {
      input: {
        name: input.name || '',
        gender: input.gender || 'F',
        calendar: input.calendar || 'solar',
        leap: !!input.leap,
        hourKnown: hourKnown,
        hourLabel: hourOpt ? hourOpt.label : '시간 모름',
        hourRange: hourOpt ? hourOpt.range : '',
        hourEasy: hourOpt ? hourOpt.easy : ''
      },
      solar: { year: sy, month: sm, day: sd, weekday: ['일', '월', '화', '수', '목', '금', '토'][new Date(sy, sm - 1, sd).getDay()] },
      lunar: (function () {
        var kl = KL ? KL.toLunar(sy, sm, sd) : null;
        if (kl) {
          return {
            year: kl.year, month: kl.month, day: kl.day, isLeap: kl.leap,
            text: kl.year + '년 ' + (kl.leap ? '윤' : '') + kl.month + '월 ' + kl.day + '일'
          };
        }
        return {
          year: lunarFixed.getYear(), month: Math.abs(lunarFixed.getMonth()),
          day: lunarFixed.getDay(), isLeap: lunarFixed.getMonth() < 0,
          text: lunarFixed.getYearInChinese() + '년 ' + (lunarFixed.getMonth() < 0 ? '윤' : '') +
                lunarFixed.getMonthInChinese() + '월 ' + lunarFixed.getDayInChinese()
        };
      })(),
      pillars: pillars,
      dayMaster: {
        gan: dayGan, ko: koStem(dayGan), el: elOfStem(dayGan), yy: yyOfStem(dayGan),
        hanja: dayGan, color: EL_COLOR[elOfStem(dayGan)]
      },
      elements: els,
      strength: str,
      yongsin: ys,
      sipsin: { counts: sipCounts, list: sipList },
      daewoon: dw,
      seun: seun,
      gongmang: gm,
      age: { korean: ageK, nowYear: nowYear },
      zodiac: zodiac,
      meta: {
        engine: 'lunar-javascript 1.6.13 (절기 기반)',
        sect: '자시(23:00–00:59)는 당일 일진 기준',
        note: hourKnown ? '' : '출생 시간을 모르므로 시주를 제외한 삼주(三柱)로 계산했습니다.'
      }
    };
  }

  /* ---------- 검증용 유틸 ---------- */
  function dayGanZhi(dateStr) {
    var p = dateStr.split('-');
    var ec = Solar.fromYmdHms(+p[0], +p[1], +p[2], 12, 0, 0).getLunar().getEightChar();
    return ec.getYearGan() + ec.getYearZhi() + ' ' + ec.getMonthGan() + ec.getMonthZhi() + ' ' +
      ec.getDayGan() + ec.getDayZhi() + ' ' + ec.getTimeGan() + ec.getTimeZhi();
  }

  var api = {
    computeSaju: computeSaju,
    dayGanZhi: dayGanZhi,
    elementStats: elementStats,
    sipsin: sipsin,
    HOUR_BRANCH_OPTIONS: HOUR_BRANCH_OPTIONS,
    EL_ORDER: EL_ORDER, EL_HANJA: EL_HANJA, EL_COLOR: EL_COLOR,
    EL_GENERATES: EL_GENERATES, EL_CONTROLS: EL_CONTROLS, EL_PARENT: EL_PARENT,
    STEMS: STEMS, BRANCHES: BRANCHES, STEM_KO: STEM_KO, BRANCH_KO: BRANCH_KO,
    BRANCH_ANIMAL: BRANCH_ANIMAL
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SajuEngine = api;
})(typeof window !== 'undefined' ? window : this);
