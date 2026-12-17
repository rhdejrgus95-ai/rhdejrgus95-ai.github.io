/* ============================================================
   app.js — 공사주 · 孔四柱 AI 사주 리포트
   ============================================================ */
(function () {
  'use strict';

  /* ------- 해설자 설정 : 이 두 줄만 바꾸면 됩니다 ------- */
  var MASTER = {
    name: '사주 마스터',
    line: '절기와 일진으로 세운 글자를 읽어 드립니다.'
  };

  var E = window.SajuEngine;
  var R = window.SajuReading;
  var P = window.SajuPremium;

  var state = {
    gender: 'F',
    calendar: 'solar',
    leap: false,
    hourBranch: 'unknown',
    topic: 'overall',
    saju: null,
    reading: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- 초기화 ---------------- */
  function init() {
    // 해설자 이름 반영
    if (MASTER.name) {
      $('masterName').textContent = MASTER.name;
      $('narratorName').textContent = MASTER.name;
      $('narratorLine').textContent = MASTER.line;
    }

    buildYearSelect();
    buildHourGrid();
    bindSegs();
    bindTopics();
    bindForm();
    bindActions();
    bindOverview();
    bindPremium();
    applyUrlCode();
    updateDays();
    $('leapWrap').hidden = true;
  }

  function buildYearSelect() {
    var sel = $('yearSel');
    var now = 2026;
    var html = '';
    for (var y = now; y >= 1900; y--) {
      html += '<option value="' + y + '"' + (y === 2000 ? ' selected' : '') + '>' + y + '년</option>';
    }
    sel.innerHTML = html;
    var mHtml = '';
    for (var m = 1; m <= 12; m++) {
      mHtml += '<option value="' + m + '"' + (m === 1 ? ' selected' : '') + '>' + m + '월</option>';
    }
    $('monthSel').innerHTML = mHtml;
  }

  function updateDays() {
    var y = +$('yearSel').value, m = +$('monthSel').value;
    var max = state.calendar === 'lunar' ? 30 : new Date(y, m, 0).getDate();
    var cur = +$('daySel').value || 1;
    var html = '';
    for (var d = 1; d <= max; d++) {
      html += '<option value="' + d + '"' + (d === cur ? ' selected' : '') + '>' + d + '일</option>';
    }
    $('daySel').innerHTML = html;
    if (cur > max) $('daySel').value = max;

    // 음력 선택 시 윤달 지원 여부
    var leapWrap = $('leapWrap');
    if (state.calendar === 'lunar') {
      var hasLeap = false;
      try {
        hasLeap = (typeof KoreanLunar !== 'undefined' && KoreanLunar.hasLeapMonth(y))
          ? KoreanLunar.hasLeapMonth(y)
          : !!LunarYear.fromYear(y).getLeapMonth();
      } catch (e) { hasLeap = false; }
      leapWrap.hidden = !hasLeap;
      if (!hasLeap) { state.leap = false; $('leapInput').checked = false; }
      $('dateHint').textContent = hasLeap
        ? '음력 ' + y + '년에는 윤달이 있습니다. 윤달 출생이면 ‘윤달’을 켜 주세요.'
        : '음력 생일은 ‘음력’을 선택해 주세요. 입력한 음력 날짜는 양력으로 자동 변환됩니다.';
    } else {
      leapWrap.hidden = true;
      state.leap = false;
      $('dateHint').textContent = '음력 생일은 ‘음력’을 선택하고, 윤달이면 윤달도 함께 표시해 주세요.';
    }
  }

  function buildHourGrid() {
    var grid = $('hourGrid');
    var html = '<button type="button" class="hour-chip wide is-unknown is-on" data-hour="unknown" aria-label="시간 모름">' +
      '<span class="h-name">시간 모름</span>' +
      '<span class="h-sub">시주 없이 세 기둥으로 봅니다</span></button>';
    E.HOUR_BRANCH_OPTIONS.forEach(function (h) {
      html += '<button type="button" class="hour-chip" data-hour="' + h.idx + '" ' +
        'aria-label="' + h.easy + ' ' + h.label + '">' +
        '<span class="h-time">' + h.easy + '</span>' +
        '<span class="h-branch"><em>' + h.label + '</em><i>' + h.hanja + '</i></span>' +
        '</button>';
    });
    grid.innerHTML = html;
    grid.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.hour-chip');
      if (!btn) return;
      $$('.hour-chip', grid).forEach(function (b) { b.classList.remove('is-on'); });
      btn.classList.add('is-on');
      state.hourBranch = btn.dataset.hour;
    });
  }

  function bindSegs() {
    $$('[data-gender]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-gender]').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
        state.gender = b.dataset.gender;
      });
    });
    $$('[data-cal]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-cal]').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
        state.calendar = b.dataset.cal;
        updateDays();
      });
    });
    $('yearSel').addEventListener('change', updateDays);
    $('monthSel').addEventListener('change', updateDays);
    $('leapInput').addEventListener('change', function () {
      state.leap = this.checked;
    });
  }

  function bindTopics() {
    $$('[data-topic]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-topic]').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
        state.topic = b.dataset.topic;
        if (state.saju) {
          // 이미 결과가 있으면 주제만 다시 풀이
          setReading(state.saju, state.topic);
          $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  function bindForm() {
    $('sajuForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      run();
    });
  }

  function bindActions() {
    $('againBtn').addEventListener('click', function () {
      document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('copyBtn').addEventListener('click', function () {
      if (!state.saju || !state.reading) return;
      var text = R.summary(state.saju, state.reading);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast('요약을 복사했습니다'); },
          function () { legacyCopy(text); });
      } else { legacyCopy(text); }
    });
    $('saveBtn').addEventListener('click', function () {
      if (!state.saju) return;
      try {
        var url = drawShareCard(state.saju, state.reading);
        if (isIOS() || /[?&]preview=1/.test(location.search)) {
          showSheet(url);
        } else {
          downloadDataUrl(url, 'saju-' + (state.saju.input.name || 'report') + '-2026.png');
          toast('결과 카드를 저장했습니다');
        }
      } catch (e) {
        toast('이미지 저장에 실패했습니다');
      }
    });
  }

  /* ---------------- 배경음악 (BGM) ---------------- */
  var BGM_VOLUME = 0.35;
  var bgm = {
    el: null, ctx: null, gain: null, webaudio: false, tried: false,
    on: false, userOff: false, raf: 0, pauseTimer: 0
  };

  function initBgm() {
    var el = $('bgmAudio');
    if (!el) return;
    bgm.el = el;
    el.loop = true;
    el.volume = 0;

    // 1) 첫 진입 시 무음 자동재생 시도 — 차단되면 조용히 넘어간다
    el.muted = true;
    var p = el.play();
    if (p && typeof p.catch === 'function') p.catch(function () {});

    el.addEventListener('play', updateBgmButton);
    el.addEventListener('pause', updateBgmButton);

    // 2) 첫 터치·키 입력에서 볼륨 페이드인
    var detach = function () {
      document.removeEventListener('pointerdown', onGesture, true);
      document.removeEventListener('touchstart', onGesture, true);
      document.removeEventListener('keydown', onGesture, true);
    };
    var onGesture = function (ev) {
      if (ev && ev.target && ev.target.closest && ev.target.closest('#bgmToggle')) return;
      detach();
      startBgm(false);
    };
    document.addEventListener('pointerdown', onGesture, true);
    document.addEventListener('touchstart', onGesture, true);
    document.addEventListener('keydown', onGesture, true);

    // 3) 헤더 토글 버튼
    var btn = $('bgmToggle');
    if (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (bgm.on && !bgm.el.paused) stopBgm(true);
        else startBgm(true);
      });
    }
    updateBgmButton();
  }

  function startBgm(fromUser) {
    var el = bgm.el;
    if (!el) return;
    if (fromUser) bgm.userOff = false;
    if (bgm.userOff) return;
    if (bgm.on && !el.paused) { updateBgmButton(); return; }

    clearTimeout(bgm.pauseTimer);
    enableWebAudio();
    el.muted = false;
    if (bgm.webaudio && bgm.gain) {
      var now = bgm.ctx.currentTime;
      el.volume = 1;
      bgm.gain.gain.cancelScheduledValues(now);
      bgm.gain.gain.setValueAtTime(0, now);
    } else {
      el.volume = 0;
    }

    var p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        // 자동재생이 막히면 다음 터치에서 한 번 더 시도
        bgm.on = false;
        updateBgmButton();
      });
    }
    if (bgm.ctx && bgm.ctx.state === 'suspended' && bgm.ctx.resume) {
      bgm.ctx.resume();
    }
    bgm.on = true;
    fadeTo(BGM_VOLUME, 2600);
    updateBgmButton();
  }

  function stopBgm(byUser) {
    if (!bgm.el) return;
    if (byUser) bgm.userOff = true;
    bgm.on = false;
    fadeTo(0, 420);
    clearTimeout(bgm.pauseTimer);
    bgm.pauseTimer = setTimeout(function () {
      if (bgm.on) return;
      try { bgm.el.pause(); } catch (e) {}
    }, 460);
    updateBgmButton();
  }

  function enableWebAudio() {
    if (bgm.ctx || bgm.tried) return;
    bgm.tried = true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      var ctx = new AC();
      var src = ctx.createMediaElementSource(bgm.el);
      var gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain);
      gain.connect(ctx.destination);
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      bgm.ctx = ctx;
      bgm.gain = gain;
      bgm.webaudio = true;
    } catch (e) {
      bgm.webaudio = false;
    }
  }

  function fadeTo(target, ms) {
    var el = bgm.el;
    if (!el) return;
    if (bgm.webaudio && bgm.gain && bgm.ctx) {
      var g = bgm.gain.gain, now = bgm.ctx.currentTime;
      var from = g.value;
      g.cancelScheduledValues(now);
      g.setValueAtTime(from, now);
      g.linearRampToValueAtTime(target, now + ms / 1000);
      return;
    }
    var startVal = el.volume;
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    if (bgm.raf) cancelAnimationFrame(bgm.raf);
    var step = function (t) {
      var k = Math.min(1, Math.max(0, (t - t0) / ms));
      try { el.volume = Math.max(0, Math.min(1, startVal + (target - startVal) * k)); } catch (e) {}
      if (k < 1) bgm.raf = requestAnimationFrame(step);
    };
    bgm.raf = requestAnimationFrame(step);
  }

  function updateBgmButton() {
    var btn = $('bgmToggle');
    if (!btn) return;
    var on = !!bgm.on && !!bgm.el && !bgm.el.paused;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? '배경음악 끄기' : '배경음악 켜기');
    btn.setAttribute('title', on ? '배경음악 끄기' : '배경음악 켜기');
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function downloadDataUrl(url, filename) {
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function showSheet(url) {
    var el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML =
      '<img src="' + url + '" alt="사주 결과 카드">' +
      '<p>이미지를 길게 눌러 ‘사진에 저장’을 선택하세요<small>카드를 눌러 저장하거나 화면을 캡처해도 됩니다</small></p>' +
      '<button type="button" class="sheet-close">닫기</button>';
    document.body.appendChild(el);
    el.addEventListener('click', function (ev) {
      if (ev.target.classList.contains('sheet-close') || ev.target === el) {
        el.remove();
      }
    });
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('요약을 복사했습니다'); }
    catch (e) { toast('복사할 수 없습니다'); }
    document.body.removeChild(ta);
  }

  /* ---------------- 실행 ---------------- */
  function run() {
    var payload = {
      name: $('nameInput').value.trim(),
      gender: state.gender,
      calendar: state.calendar,
      leap: state.leap,
      year: +$('yearSel').value,
      month: +$('monthSel').value,
      day: +$('daySel').value,
      hourBranch: state.hourBranch,
      nowYear: 2026
    };

    var inputDate = new Date(payload.year, payload.month - 1, payload.day);
    if (payload.calendar === 'solar' && inputDate > new Date(2026, 11, 31)) {
      toast('생년월일을 확인해 주세요');
      return;
    }

    showOverlay(true);
    setTimeout(function () {
      var saju;
      try {
        saju = E.computeSaju(payload);
      } catch (err) {
        showOverlay(false);
        toast(err && err.message ? err.message : '사주를 계산할 수 없습니다');
        return;
      }
      state.saju = saju;
      renderReport(saju);
      setReading(saju, state.topic);
      renderPremium(saju);
      showOverlay(false);
      $('result').hidden = false;
      setDetailOpen(false);
      startBgm(false);
      requestAnimationFrame(function () {
        $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
        animateBars();
      });
    }, 420);
  }

  function showOverlay(on) {
    $('overlay').hidden = !on;
  }

  /* ---------------- 리포트 렌더 ---------------- */
  function renderReport(s) {
    var name = s.input.name || '이름 없는 사주';
    $('rhKicker').textContent = s.input.name ? '사주 리포트' : '사주 리포트';
    $('rhName').textContent = (s.input.name ? s.input.name + ' 님' : '익명의 사주');
    var dateLine = s.solar.year + '.' + p2(s.solar.month) + '.' + p2(s.solar.day) + ' (' + s.solar.weekday + ')';
    if (s.input.calendar === 'lunar') {
      dateLine += ' · 음력 ' + (s.lunar.isLeap ? '윤' : '') + s.lunar.month + '월 ' + s.lunar.day + '일';
    } else {
      dateLine += ' · 양력';
    }
    dateLine += s.input.hourKnown ? ' · ' + s.input.hourLabel + '(' + s.input.hourEasy + ')' : ' · 시간 모름';
    $('rhSub').textContent = dateLine;

    var badges = [
      '<span>세는나이 <b>' + s.age.korean + '세</b></span>',
      '<span>' + s.zodiac + '띠</span>',
      '<span>일간 <b>' + s.dayMaster.hanja + '(' + s.dayMaster.ko + ')</b></span>',
      '<span>' + s.strength.label + ' <b>' + s.strength.score + '</b></span>',
      '<span>용신 <b>' + s.yongsin.primary + '</b></span>'
    ].join('');
    $('rhBadges').innerHTML = badges;

    renderPillars(s);
    renderOverview(s);
    renderElements(s);
    renderDayMaster(s);
    renderDaewoon(s);
  }

  /* ---------------- 한눈에 보기 / 상세 접기 ---------------- */
  function renderOverview(s) {
    var items = (R.highlights ? R.highlights(s) : []);
    $('ovList').innerHTML = items.map(function (it) {
      return '<li class="ov-item">' +
        '<span class="ov-hanja" aria-hidden="true">' + it.hanja + '</span>' +
        '<div class="ov-body">' +
          '<p class="ov-label">' + it.label + '</p>' +
          '<p class="ov-text">' + it.text + '</p>' +
          (it.note ? '<p class="ov-note">' + it.note + '</p>' : '') +
        '</div>' +
      '</li>';
    }).join('');

    var order = ['year', 'month', 'day', 'hour'];
    var html = '';
    order.forEach(function (k) {
      var p = s.pillars[k];
      if (!p) {
        html += '<span class="ov-p unknown" aria-label="시주 없음"><b>·</b><i>·</i></span>';
        return;
      }
      html += '<span class="ov-p' + (k === 'day' ? ' is-day' : '') + '" title="' +
        p.ganKo + ' ' + p.zhiKo + '"><b>' + p.gan + '</b><i>' + p.zhi + '</i></span>';
    });
    $('ovPillars').innerHTML = html;
  }

  function bindOverview() {
    var btn = $('detailToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      setDetailOpen(btn.getAttribute('aria-expanded') !== 'true');
    });
  }

  function setDetailOpen(open) {
    var btn = $('detailToggle'), body = $('detailBody');
    if (!btn || !body) return;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    $('detailToggleLabel').textContent = open ? '자세한 풀이 접기' : '자세한 풀이 보기';
    body.hidden = !open;
    if (open) {
      animateBars();
      var cur = $('dwRail') && $('dwRail').querySelector('.is-now');
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }

  function renderPillars(s) {
    var order = ['year', 'month', 'day', 'hour'];
    var labels = { year: '년주', month: '월주', day: '일주', hour: '시주' };
    var keys = order.filter(function (k) { return s.pillars[k]; });
    var html = '';
    keys.forEach(function (k) {
      var p = s.pillars[k];
      html += '<div class="pillar' + (k === 'day' ? ' is-day' : '') + '">' +
        '<div class="p-label">' + labels[k] + '</div>' +
        '<div class="p-sip">' + (k === 'day' ? '일간' : p.ganSipsin) + '</div>' +
        '<div class="p-gan">' + p.gan + '</div>' +
        '<div class="p-zhi">' + p.zhi + '</div>' +
        '<div class="p-ko">' + p.ganKo + ' ' + p.zhiKo + '</div>' +
        '<div class="p-el">' +
          '<i style="background:' + E.EL_COLOR[p.ganEl] + '" title="' + p.ganEl + '"></i>' +
          '<i style="background:' + E.EL_COLOR[p.zhiEl] + '" title="' + p.zhiEl + '"></i>' +
        '</div>' +
        '<div class="p-unseong">' + p.unseong + '</div>' +
      '</div>';
    });
    var box = $('pillars');
    box.className = 'pillars' + (keys.length === 3 ? ' three' : '');
    box.innerHTML = html;
    $('pillarSide').textContent = keys.length === 3 ? '三柱' : '四柱';
    var note = '천간·지지 순으로 읽습니다.';
    if (s.gongmang) note += ' 공망 ' + s.gongmang.join('·');
    if (!s.input.hourKnown) note = '출생 시간을 몰라 시주를 비웠습니다. 세 기둥으로 세운 사주입니다.';
    $('pillarNote').textContent = note;
  }

  function renderElements(s) {
    var el = s.elements;
    var html = '';
    E.EL_ORDER.forEach(function (k) {
      var n = el.counts[k], pct = el.pct[k];
      html += '<div class="el-row">' +
        '<div class="el-name"><i style="background:' + E.EL_COLOR[k] + '"></i>' + k + ' <span style="color:#6B6659;font-size:10px">' + E.EL_HANJA[k] + '</span></div>' +
        '<div class="el-track"><div class="el-fill" data-w="' + Math.max(pct, 2) + '" style="background:linear-gradient(90deg,' + E.EL_COLOR[k] + 'aa,' + E.EL_COLOR[k] + ')"></div></div>' +
        '<div class="el-val"><b>' + n + '</b> · ' + pct + '%</div>' +
      '</div>';
    });
    $('elBars').innerHTML = html;

    var chips = [];
    chips.push('<span class="el-chip gold">용신 ' + s.yongsin.primary + '(' + E.EL_HANJA[s.yongsin.primary] + ')</span>');
    chips.push('<span class="el-chip">희신 ' + s.yongsin.secondary + '</span>');
    if (el.missing.length) {
      chips.push('<span class="el-chip warn">없는 기운 ' + el.missing.join('·') + '</span>');
    } else {
      chips.push('<span class="el-chip">오행 완비</span>');
    }
    chips.push('<span class="el-chip">' + s.strength.season + '</span>');
    $('elChips').innerHTML = chips.join('');
  }

  function renderDayMaster(s) {
    var dm = R.DAY_MASTER[s.dayMaster.gan];
    $('dmMark').innerHTML = s.dayMaster.hanja + '<small>' + s.dayMaster.el + ' · ' + s.dayMaster.yy + '간</small>';
    $('dmText').innerHTML =
      '<p><b>' + dm.image + '</b></p>' +
      '<p>' + dm.core + '</p>' +
      '<p>강약은 <b>' + s.strength.label + ' ' + s.strength.score + '</b> — ' + s.strength.season + '에 놓여 ' +
      (s.strength.score >= 62 ? '스스로 밀어붙이는 힘이 강한 편입니다.' : s.strength.score <= 38 ? '주변의 도움과 환경을 잘 고르는 것이 관건입니다.' : '균형이 잡힌 편입니다.') + '</p>' +
      '<p>' + s.yongsin.reason + '</p>';

    var g = s.sipsin.counts;
    var html = '';
    [['비겁', '비겁'], ['식상', '식상'], ['재성', '재성'], ['관성', '관성'], ['인성', '인성']].forEach(function (x) {
      html += '<div class="sip-cell' + (g[x[0]] === 0 ? ' zero' : '') + '">' +
        '<b>' + g[x[0]] + '</b><span>' + x[1] + '</span></div>';
    });
    $('sipGrid').innerHTML = html;
  }

  function renderDaewoon(s) {
    if (!s.daewoon || !s.daewoon.list.length) {
      $('dwMeta').textContent = '대운 정보를 계산하지 못했습니다.';
      $('dwRail').innerHTML = '';
      return;
    }
    var dw = s.daewoon;
    $('dwMeta').innerHTML = '대운수 <b>' + dw.start.years + '년 ' + dw.start.months + '개월</b> · ' +
      (dw.forward ? '순행' : '역행') + ' · 10년 단위로 흐름이 바뀝니다';
    var now = s.age.nowYear;
    var html = '';
    dw.list.forEach(function (d) {
      if (d.isBefore) return;
      var gz = d.ganZhi || '';
      var isNow = now >= d.startYear && now <= d.endYear;
      html += '<div class="dw-item' + (isNow ? ' is-now' : '') + '">' +
        '<div class="dw-age">' + d.startAge + '세</div>' +
        '<div class="dw-gz">' + gz + '</div>' +
        '<div class="dw-yr">' + d.startYear + '</div>' +
      '</div>';
    });
    $('dwRail').innerHTML = html;
    var cur = $('dwRail').querySelector('.is-now');
    if (cur && cur.scrollIntoView) {
      cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }

  function animateBars() {
    $$('.el-fill').forEach(function (f) {
      f.style.width = f.dataset.w + '%';
    });
  }

  /* ---------------- 풀이 ---------------- */
  function setReading(saju, topic) {
    var local = R.build(saju, topic);
    state.reading = local;
    renderReading(local, 'local');
    // 실시간 AI 시도 (정적 호스팅에서는 만세력 엔진 풀이 유지)
    tryAI(saju, topic);
  }

  function renderReading(reading, mode) {
    $('readingTitle').textContent = '사주 풀이';
    $('readingHeadline').textContent = reading.headline;
    $('keywords').innerHTML = (reading.keywords || []).map(function (k) {
      return '<span>' + k + '</span>';
    }).join('');

    var order = reading.order || reading.sections.map(function (s) { return s.key; });
    var byKey = {};
    reading.sections.forEach(function (s) { byKey[s.key] = s; });

    var body = order.map(function (k) {
      var s = byKey[k];
      if (!s) return '';
      return '<article class="art" data-key="' + s.key + '">' +
        '<p class="art-kicker">' + s.kicker + '</p>' +
        '<h3>' + s.title + '</h3>' +
        s.paras.map(function (p) { return '<p>' + p + '</p>'; }).join('') +
      '</article>';
    }).join('');
    $('readingBody').innerHTML = body;
    $('readingBody').classList.remove('loading');

    var extraEl = $('topicExtra');
    if (reading.extra) {
      var ex = reading.extra;
      extraEl.innerHTML = '<article class="art extra">' +
        '<p class="art-kicker">' + ex.kicker + '</p>' +
        '<h3>' + ex.title + '</h3>' +
        ex.paras.map(function (p) { return '<p>' + p + '</p>'; }).join('') +
      '</article>';
    } else {
      extraEl.innerHTML = '';
    }

    setMode(mode);
  }

  function setMode(mode) {
    var pill = $('readingMode');
    var top = $('modePill');
    if (mode === 'live') {
      pill.dataset.mode = 'live';
      pill.innerHTML = '<i></i>AI 정밀 분석';
      top.dataset.mode = 'live';
      top.innerHTML = '<i></i>AI 정밀 분석';
    } else {
      pill.dataset.mode = 'local';
      pill.innerHTML = '<i></i>만세력 정밀 분석';
      top.dataset.mode = 'local';
      top.innerHTML = '<i></i>만세력 정밀 분석';
    }
  }

  function tryAI(saju, topic) {
    var token = ++tryAI.token;
    var isStatic = /github\.io$/.test(location.hostname) || location.protocol === 'file:';
    if (isStatic) return;

    var payload = {
      topic: topic,
      input: saju.input,
      solar: saju.solar,
      lunar: saju.lunar,
      pillars: saju.pillars,
      dayMaster: saju.dayMaster,
      elements: saju.elements,
      strength: saju.strength,
      yongsin: saju.yongsin,
      sipsin: { counts: saju.sipsin.counts },
      daewoon: saju.daewoon ? {
        forward: saju.daewoon.forward,
        start: saju.daewoon.start,
        list: saju.daewoon.list.filter(function (d) { return !d.isBefore; }).slice(0, 6)
      } : null,
      seun: saju.seun,
      age: saju.age
    };

    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 20000);

    fetch('./api/saju', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    }).then(function (res) {
      clearTimeout(timer);
      var ct = res.headers.get('content-type') || '';
      if (!res.ok || ct.indexOf('json') === -1) throw new Error('no-api');
      return res.json();
    }).then(function (data) {
      if (token !== tryAI.token) return;
      if (!data || !data.sections || !data.sections.length) throw new Error('bad');
      var reading = {
        mode: 'live',
        headline: data.headline || '',
        keywords: data.keywords || [],
        sections: data.sections,
        extra: data.extra || null,
        order: ['temper', 'wealth', 'love', 'year']
      };
      state.reading = reading;
      renderReading(reading, 'live');
      toast('실시간 AI 풀이로 업데이트했습니다');
    }).catch(function () {
      clearTimeout(timer);
      // 조용히 만세력 엔진 풀이 유지
      if (token === tryAI.token) setMode('local');
    });
  }
  tryAI.token = 0;

  /* ---------------- 2027 심층 리포트 (₩2,900) ---------------- */
  var pmLastFocus = null;

  function bindPremium() {
    var modal = $('premiumModal');
    if (!modal) return;

    // 리틀리 ₩2,900 판매 블럭(카드·간편결제) 링크를 구매 버튼에 연결
    var buy = $('pmBuyBtn');
    if (buy && P && P.LITTLY_URL) buy.setAttribute('href', P.LITTLY_URL);

    $('pmClose').addEventListener('click', closePremiumModal);
    $$('[data-pm-close]', modal).forEach(function (el) {
      el.addEventListener('click', closePremiumModal);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !modal.hidden) closePremiumModal();
    });
    $('pmCodeForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      submitPremiumCode();
    });
    $('pmCodeInput').addEventListener('input', function () {
      $('pmError').hidden = true;
    });
  }

  /* ---------------- URL ?code=... 자동 해제 ----------------
     리틀리 결제 완료 메시지에 넣는 원클릭 링크용.
     예) https://rhdejrgus95-ai.github.io/ai-saju/?code=GONG2900
     해제 후 주소창에서는 code 쿼리를 지워, 링크를 다시 복사·공유해도 코드가 따라가지 않게 한다. */
  function applyUrlCode() {
    var search = window.location.search || '';
    var m = /[?&]code=([^&#]*)/.exec(search);
    if (!m) return;

    var raw = m[1];
    try { raw = decodeURIComponent(raw); } catch (e) {}

    var ok = false;
    try { ok = !!(P && P.checkCode(raw)); } catch (e) { ok = false; }

    if (ok) {
      var wasUnlocked = P.isUnlocked();
      if (!wasUnlocked) P.unlock();
      if (state.saju) renderPremium(state.saju);
      if (!wasUnlocked) toast('잠금을 해제했습니다 — 2027 심층 리포트가 열렸습니다');
    }
    stripCodeParam();
  }

  /* 주소창에서 code 파라미터만 제거 (다른 파라미터·해시는 그대로) */
  function stripCodeParam() {
    try {
      var loc = window.location;
      var qs = (loc.search || '').replace(/^\?/, '');
      if (!qs) return;
      var kept = qs.split('&').filter(function (part) {
        return part && !/^code=/i.test(part);
      });
      var url = loc.pathname + (kept.length ? '?' + kept.join('&') : '') + (loc.hash || '');
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', url);
      }
    } catch (e) {}
  }

  function openPremiumModal() {
    var modal = $('premiumModal');
    if (!modal) return;
    pmLastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('pm-open');
    setTimeout(function () {
      var input = $('pmCodeInput');
      if (input) { try { input.focus({ preventScroll: true }); } catch (e) {} }
    }, 80);
  }

  function closePremiumModal() {
    var modal = $('premiumModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('pm-open');
    $('pmError').hidden = true;
    if (pmLastFocus && pmLastFocus.focus) {
      try { pmLastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function submitPremiumCode() {
    var input = $('pmCodeInput');
    var err = $('pmError');
    var raw = input ? input.value : '';

    if (!P) {
      err.textContent = '잠금 해제를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.';
      err.hidden = false;
      return;
    }
    if (!P.normalizeCode(raw)) {
      err.textContent = '코드를 입력해 주세요.';
      err.hidden = false;
      return;
    }
    if (!P.checkCode(raw)) {
      err.textContent = '코드가 맞지 않습니다. DM으로 받은 코드를 그대로 붙여 넣어 주세요.';
      err.hidden = false;
      input.value = '';
      try { input.focus({ preventScroll: true }); } catch (e) {}
      return;
    }

    P.unlock();
    if (state.saju) renderPremium(state.saju);
    closePremiumModal();
    toast('잠금을 해제했습니다 — 2027 심층 리포트가 열렸습니다');
    var card = $('premiumCard');
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderPremium(saju) {
    var card = $('premiumCard');
    if (!card || !P || !saju) return;
    var unlocked = P.isUnlocked();

    if (!unlocked) {
      card.hidden = false;
      card.className = 'card premium';
      card.innerHTML = premiumLockedHTML(saju);
      var open = $('pmOpen');
      if (open) open.addEventListener('click', openPremiumModal);
      return;
    }

    var data = null;
    try { data = P.build(saju); } catch (e) { data = null; }
    if (!data) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    card.className = 'card premium is-unlocked';
    card.innerHTML = premiumReportHTML(data);
    bindPremiumReset();
  }

  /* 테스트용 : ‘열림’ 배지를 5번 누르면 이 기기의 잠금 해제 정보를 지운다 */
  function bindPremiumReset() {
    var badge = $('pmReset');
    if (!badge) return;
    var taps = 0, timer = 0;
    badge.addEventListener('click', function () {
      taps++;
      clearTimeout(timer);
      timer = setTimeout(function () { taps = 0; }, 6000);
      if (taps < 5) return;
      taps = 0;
      var ok = window.confirm('이 기기의 잠금 해제 정보를 지울까요?\n다시 열려면 코드를 입력해야 합니다. (테스트용)');
      if (!ok) return;
      P.lock();
      renderPremium(state.saju);
      toast('잠금 해제 정보를 지웠습니다');
    });
  }

  function premiumLockedHTML(saju) {
    var items = [
      ['歲', '2027년 1~12월 월별 흐름', '절기 기준 12개월 · 달마다 흐름 점수와 선택'],
      ['財', '재물운 · 소비·투자 전략', '돈이 들어오는 통로와 새는 곳, 지킬 규칙 5가지'],
      ['緣', '연애·인연운', '배우자궁이 말하는 인연 · 잘 맞는 기운 · 인연이 오는 달'],
      ['運', '맞춤 개운법', '색 · 방위 · 숫자 · 습관까지 이 사주 전용']
    ].map(function (it) {
      return '<li><span class="pm-li-h" aria-hidden="true">' + it[0] + '</span>' +
        '<div><span>' + it[1] + '</span><em>' + it[2] + '</em></div></li>';
    }).join('');

    return '<div class="pm-head">' +
        '<span class="pm-seal" aria-hidden="true">密</span>' +
        '<div class="pm-headtext">' +
          '<p class="pm-kicker">PREMIUM · 2027</p>' +
          '<h2 class="pm-title" id="pmTitle">🔒 2027 월별·재물·연애 심층 리포트</h2>' +
          '<p class="pm-sub">정미년(丁未) 한 해를 12개월로 나눠 읽고, 돈과 인연, 개운법까지 더합니다.</p>' +
        '</div>' +
        '<span class="pm-price">₩2,900</span>' +
      '</div>' +
      '<ul class="pm-list">' + items + '</ul>' +
      pmTeaserHTML(saju) +
      '<button type="button" class="pm-cta" id="pmOpen">' +
        '<span>잠금 해제하기 · ₩2,900</span>' +
        '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '<p class="pm-note">리틀리 카드·간편결제 ₩2,900 → 해제 코드 자동 발송 → 코드 입력, 세 단계면 열립니다</p>';
  }

  /* 잠금 카드의 궁금증 티저 — premium.js 가 실제 만세력 계산으로 만든 값만 쓴다.
     계산이 실패하면 카드에서 이 블록만 조용히 빠진다. */
  function pmTeaserHTML(saju) {
    if (!P || !P.teaser || !saju) return '';
    var t = null;
    try { t = P.teaser(saju); } catch (e) { t = null; }
    if (!t || !t.best || !t.caution) return '';

    var b = t.best, c = t.caution;
    var lines = [];

    lines.push('<b>' + b.m + '월</b>에 2027년 가장 강한 흐름이 잡혀 있어요. ' + b.line + '이고, ' + b.sip + '.');
    lines.push(c.hasRel
      ? '반대로 <b>' + c.m + '월</b>은 ' + c.line + '이에요. 큰 결정은 다음 달로 미루고 정리·점검에 힘을 쓰면 좋아요.'
      : '반대로 <b>' + c.m + '월</b>은 ' + c.line + '이에요. 크게 벌이기보다 흐름을 지켜보면 좋아요.');
    if (t.love && t.love.months && t.love.months.length) {
      lines.push('인연의 반응이 오는 달은 <b>' + t.love.months.slice(0, 4).join('·') + '월</b>이에요.' + (t.love.note || ''));
    } else if (t.luck) {
      lines.push('개운의 열쇠는 용신 <b>' + t.luck.el + '(' + t.luck.hanja + ')</b> — ' + t.luck.color + ' 계열과 ' + t.luck.dir + ' 방위예요.');
    }

    return '<div class="pm-teaser">' +
        '<p class="pm-teaser-kicker">이 사주로 미리 계산한 2027</p>' +
        '<ul class="pm-teaser-list">' +
          lines.map(function (l) {
            return '<li><span class="pm-teaser-mark" aria-hidden="true">✦</span><p>' + l + '</p></li>';
          }).join('') +
        '</ul>' +
        '<div class="pm-bars" aria-hidden="true">' + t.bars + '</div>' +
        '<div class="pm-bars-x" aria-hidden="true">' + t.barLabels + '</div>' +
        '<p class="pm-teaser-foot">막대는 1~12월 흐름을 이 사주로 계산한 상대값입니다. 달마다의 선택·미룰 것과 색·방위 개운법은 잠금을 풀면 열려요.</p>' +
      '</div>';
  }

  function starsText(n) {
    var s = '';
    for (var i = 0; i < 5; i++) s += (i < n ? '★' : '☆');
    return '<span class="pm-bigstars" aria-hidden="true">' + s + '</span>';
  }

  function pmStars(n) {
    var on = '', off = '';
    for (var i = 0; i < 5; i++) {
      if (i < n) on += '★';
      else off += '★';
    }
    return '<span class="pm-stars" aria-label="5점 만점에 ' + n + '점">' + on + (off ? '<i>' + off + '</i>' : '') + '</span>';
  }

  function premiumReportHTML(d) {
    var name = d.name ? esc(d.name) + ' 님' : '이 사주';

    var nav = '<nav class="pm-secnav" aria-label="심층 리포트 목차">' +
      '<a href="#pm-overview">총평</a><a href="#pm-months">월별 흐름</a>' +
      '<a href="#pm-wealth">재물</a><a href="#pm-love">인연</a><a href="#pm-luck">개운법</a></nav>';

    var overview = '<section class="pm-sec" id="pm-overview">' +
      '<p class="pm-sec-kicker">' + d.overview.kicker + '</p>' +
      '<h3 class="pm-sec-title">' + d.overview.title + '</h3>' +
      '<div class="pm-scorebar"><b>' + starsText(d.stars) + '</b><span>' + d.grade + ' · 12개월 평균 <b>' + d.avg + '점</b><br>' +
        (d.name ? name + ' · ' : '') + '2027년 세는나이 ' + d.age2027 + '세</span></div>' +
      d.overview.paras.map(function (p) { return '<p class="pm-p">' + p + '</p>'; }).join('') +
      '<div class="pm-chips"><span class="pm-chip gold">일간 ' + d.dayMaster.hanja + '(' + d.dayMaster.ko + ')</span>' +
        '<span class="pm-chip">' + d.grade + '</span><span class="pm-chip">12개월 평균 ' + d.avg + '</span>' +
        (d.hasHour ? '' : '<span class="pm-chip">시간 모름 · 삼주 기준</span>') + '</div>' +
      '</section>';

    var months = '<section class="pm-sec" id="pm-months">' +
      '<p class="pm-sec-kicker">月別 · 2027</p>' +
      '<h3 class="pm-sec-title">2027년 월별 흐름 — 12개월</h3>' +
      '<p class="pm-p">' + d.monthsNote + '</p>' +
      d.months.map(function (m) {
        var cls = 'pm-month' + (m.stars >= 4 ? ' is-hot' : m.stars <= 1 ? ' is-low' : '');
        return '<article class="' + cls + '">' +
          '<div class="pm-m-head">' +
            '<span class="pm-m-no">' + m.m + '월</span>' +
            '<span class="pm-m-gz">' + m.gz + '</span>' +
            '<span class="pm-m-sip">' + m.ganSipsin + '/' + m.zhiSipsin + ' · ' + m.unseong + '</span>' +
            pmStars(m.stars) +
          '</div>' +
          '<p class="pm-m-title">' + m.title + '</p>' +
          '<p class="pm-m-period">' + m.period + '</p>' +
          '<p class="pm-m-line">' + m.line + '</p>' +
          '<div class="pm-m-body">' + m.paras.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>' +
          '<div class="pm-m-tags"><span>선택 · ' + m.todo + '</span><span>미룸 · ' + m.avoid + '</span></div>' +
        '</article>';
      }).join('') +
      '</section>';

    var wealth = '<section class="pm-sec" id="pm-wealth">' +
      '<p class="pm-sec-kicker">' + d.wealth.kicker + '</p>' +
      '<h3 class="pm-sec-title">' + d.wealth.title + '</h3>' +
      d.wealth.paras.map(function (p) { return '<p class="pm-p">' + p + '</p>'; }).join('') +
      '<div class="pm-callout good"><h4>2027년 재물 규칙 5가지</h4><ul>' +
        d.wealth.rules.map(function (r) { return '<li>' + r + '</li>'; }).join('') +
      '</ul></div></section>';

    var love = '<section class="pm-sec" id="pm-love">' +
      '<p class="pm-sec-kicker">' + d.love.kicker + '</p>' +
      '<h3 class="pm-sec-title">' + d.love.title + '</h3>' +
      d.love.paras.map(function (p) { return '<p class="pm-p">' + p + '</p>'; }).join('') +
      '<div class="pm-callout"><h4>인연을 다루는 법</h4><ul>' +
        d.love.actions.map(function (a) { return '<li>' + a + '</li>'; }).join('') +
      '</ul></div></section>';

    var luck = '<section class="pm-sec" id="pm-luck">' +
      '<p class="pm-sec-kicker">' + d.luck.kicker + '</p>' +
      '<h3 class="pm-sec-title">' + d.luck.title + '</h3>' +
      d.luck.paras.map(function (p) { return '<p class="pm-p">' + p + '</p>'; }).join('') +
      '<ul class="pm-kv">' +
        d.luck.items.map(function (it) { return '<li><b>' + it.k + '</b><span>' + it.v + '</span></li>'; }).join('') +
      '</ul></section>';

    var head = '<div class="pm-head">' +
        '<span class="pm-seal is-open" aria-hidden="true">開</span>' +
        '<div class="pm-headtext">' +
          '<p class="pm-kicker">PREMIUM · 2027 · UNLOCKED</p>' +
          '<h2 class="pm-title" id="pmTitle">2027 월별·재물·연애 심층 리포트</h2>' +
          '<p class="pm-sub">잠금이 해제되었습니다. 이 기기에서는 계속 열려 있습니다.</p>' +
        '</div>' +
        '<span class="pm-price" id="pmReset">열림</span>' +
      '</div>';

    var foot = '<div class="pm-lockfoot"><span>명리학의 상징 체계에 근거한 해석입니다. 투자·의료·법률 결정의 근거로 삼지 마세요.</span></div>';

    return head + '<div class="pm-body">' + nav + overview + months + wealth + love + luck + foot + '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ---------------- 공유 카드 ---------------- */
  var masterImg = new Image();
  masterImg.src = './assets/master-avatar.jpg';

  function drawShareCard(s, reading) {
    var cv = $('shareCanvas');
    var W = cv.width, H = cv.height;
    var ctx = cv.getContext('2d');
    var serif = "'Noto Serif KR','Nanum Myeongjo',serif";
    var sans = "'Noto Sans KR',sans-serif";

    // ---- 배경 ----
    ctx.fillStyle = '#0C0B09';
    ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W / 2, H * 0.04, 40, W / 2, H * 0.04, H * 0.7);
    g.addColorStop(0, 'rgba(217,192,138,0.16)');
    g.addColorStop(1, 'rgba(217,192,138,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(217,192,138,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.strokeStyle = 'rgba(217,192,138,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(62, 62, W - 124, H - 124);

    // ---- 마스터 프로필 ----
    var cxY = 168, r = 66;
    if (masterImg.complete && masterImg.naturalWidth) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, cxY, r, 0, Math.PI * 2);
      ctx.clip();
      var sw = masterImg.naturalWidth, sh = masterImg.naturalHeight;
      var side = Math.min(sw, sh);
      ctx.drawImage(masterImg, (sw - side) / 2, (sh - side) / 2, side, side, W / 2 - r, cxY - r, r * 2, r * 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(217,192,138,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W / 2, cxY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    var brandY = masterImg.complete && masterImg.naturalWidth ? 292 : 200;

    // ---- 브랜드 ----
    ctx.fillStyle = '#B99B62';
    ctx.font = '500 26px ' + serif;
    ctx.fillText('공 사 주', W / 2, brandY);
    ctx.fillStyle = 'rgba(217,192,138,0.62)';
    ctx.font = '400 17px ' + serif;
    ctx.fillText('孔 四 柱', W / 2, brandY + 34);
    ctx.fillStyle = 'rgba(217,192,138,0.5)';
    ctx.font = '400 14px ' + sans;
    ctx.fillText('S A J U   R E P O R T', W / 2, brandY + 62);

    // ---- 이름·날짜 ----
    ctx.fillStyle = '#F2E9D8';
    ctx.font = '500 50px ' + serif;
    ctx.fillText((s.input.name || '익명') + ' 님의 사주', W / 2, brandY + 126);

    ctx.fillStyle = '#8E8778';
    ctx.font = '400 23px ' + sans;
    ctx.fillText(
      s.solar.year + '.' + p2(s.solar.month) + '.' + p2(s.solar.day) +
      (s.input.calendar === 'lunar' ? '  ·  음력 ' + (s.lunar.isLeap ? '윤' : '') + s.lunar.month + '.' + s.lunar.day : '') +
      '  ·  ' + (s.input.hourKnown ? s.input.hourLabel : '시간 모름'),
      W / 2, brandY + 172);

    ctx.strokeStyle = 'rgba(217,192,138,0.22)';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 56, brandY + 212);
    ctx.lineTo(W / 2 + 56, brandY + 212);
    ctx.stroke();

    // ---- 사주 4주 ----
    var order = ['year', 'month', 'day', 'hour'].filter(function (k) { return s.pillars[k]; });
    var colW = 200, startX = W / 2 - (colW * order.length) / 2 + colW / 2;
    var labels = { year: '年', month: '月', day: '日', hour: '時' };
    var topY = brandY + 262;
    order.forEach(function (k, i) {
      var p = s.pillars[k];
      var x = startX + colW * i;
      ctx.fillStyle = 'rgba(217,192,138,0.6)';
      ctx.font = '400 20px ' + serif;
      ctx.fillText(labels[k], x, topY);
      ctx.fillStyle = '#8E8778';
      ctx.font = '400 17px ' + sans;
      ctx.fillText(k === 'day' ? '일간' : p.ganSipsin, x, topY + 30);
      ctx.fillStyle = k === 'day' ? '#F7EEDC' : '#E4DCCB';
      ctx.font = '500 90px ' + serif;
      ctx.fillText(p.gan, x, topY + 122);
      ctx.fillText(p.zhi, x, topY + 216);
      ctx.fillStyle = '#7C7666';
      ctx.font = '400 20px ' + sans;
      ctx.fillText(p.ganKo + ' ' + p.zhiKo, x, topY + 254);
      ctx.fillStyle = E.EL_COLOR[p.ganEl];
      ctx.beginPath(); ctx.arc(x - 9, topY + 278, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = E.EL_COLOR[p.zhiEl];
      ctx.beginPath(); ctx.arc(x + 9, topY + 278, 5, 0, Math.PI * 2); ctx.fill();
    });

    // ---- 오행 분포 ----
    var barY = topY + 330;
    ctx.textAlign = 'left';
    E.EL_ORDER.forEach(function (el, i) {
      var y = barY + i * 46;
      ctx.fillStyle = '#CEC6B7';
      ctx.font = '400 22px ' + serif;
      ctx.fillText(el, 130, y + 8);
      var trackX = 182, trackW = 640;
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      roundRect(ctx, trackX, y - 4, trackW, 12, 6); ctx.fill();
      var w = Math.max(trackW * (s.elements.pct[el] / 100), 8);
      ctx.fillStyle = E.EL_COLOR[el];
      roundRect(ctx, trackX, y - 4, w, 12, 6); ctx.fill();
      ctx.fillStyle = '#8E8778';
      ctx.font = '400 20px ' + sans;
      ctx.textAlign = 'right';
      ctx.fillText(s.elements.counts[el] + ' · ' + s.elements.pct[el] + '%', 942, y + 8);
      ctx.textAlign = 'left';
    });

    // ---- 요약 ----
    ctx.textAlign = 'center';
    var sumY = barY + 5 * 46 + 32;
    ctx.fillStyle = 'rgba(217,192,138,0.92)';
    ctx.font = '400 26px ' + serif;
    ctx.fillText(s.dayMaster.hanja + '(' + s.dayMaster.ko + ') 일간 · ' + s.strength.label + ' · 용신 ' + s.yongsin.primary, W / 2, sumY);

    var headY = sumY + 56;
    ctx.fillStyle = '#E1D9C8';
    ctx.font = '400 26px ' + serif;
    var headLines = wrapLines(ctx, (reading ? reading.headline : DAY_MASTER_TEXT(s)), W - 220).slice(0, 2);
    var kwY = headY + headLines.length * 38 + 34;
    headLines.forEach(function (l, i) { ctx.fillText(l, W / 2, headY + i * 38); });

    if (reading && reading.keywords && reading.keywords.length) {
      ctx.font = '400 20px ' + sans;
      ctx.fillStyle = 'rgba(217,192,138,0.8)';
      ctx.fillText(reading.keywords.join('   ·   '), W / 2, kwY);
    }

    // ---- 현재 흐름 ----
    var cy = s.age.nowYear || 2026;
    var curDw = null;
    if (s.daewoon && s.daewoon.list) {
      s.daewoon.list.forEach(function (d) {
        if (!d.isBefore && cy >= d.startYear && cy <= d.endYear) curDw = d;
      });
    }
    var flow = [];
    if (curDw) flow.push('지금 대운 ' + curDw.ganZhi + ' (' + curDw.startAge + '–' + curDw.endAge + '세)');
    if (s.seun && s.seun[2026]) flow.push('2026 ' + s.seun[2026].ganZhi + '년 ' + s.seun[2026].ganSipsin);
    if (s.seun && s.seun[2027]) flow.push('2027 ' + s.seun[2027].ganZhi + '년 ' + s.seun[2027].ganSipsin);
    if (flow.length) {
      ctx.fillStyle = 'rgba(217,192,138,0.62)';
      ctx.font = '400 21px ' + sans;
      ctx.fillText(flow.join('   ·   '), W / 2, Math.max(kwY + 52, 1300));
    }

    // ---- 푸터 ----
    ctx.strokeStyle = 'rgba(217,192,138,0.18)';
    ctx.beginPath();
    ctx.moveTo(120, 1424);
    ctx.lineTo(W - 120, 1424);
    ctx.stroke();
    ctx.fillStyle = '#6B6659';
    ctx.font = '400 19px ' + sans;
    ctx.fillText('절기 만세력 엔진으로 세운 사주 · AI 사주 리포트', W / 2, 1470);
    ctx.fillStyle = 'rgba(217,192,138,0.5)';
    ctx.font = '400 18px ' + sans;
    ctx.fillText('명리학의 상징 체계에 근거한 해석이며 미래를 확정하지 않습니다', W / 2, 1506);
    return cv.toDataURL('image/png');
  }

  function DAY_MASTER_TEXT(s) {
    var d = R.DAY_MASTER[s.dayMaster.gan];
    return d ? d.image : '';
  }

  function wrapLines(ctx, text, maxW) {
    var chars = String(text).split('');
    var line = '', lines = [];
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = chars[i]; }
      else { line = test; }
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }



  /* ---------------- utils ---------------- */
  function p2(n) { return n < 10 ? '0' + n : '' + n; }

  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  // 배경음악은 폰트 준비를 기다리지 않고 바로 붙인다 (첫 제스처 감지용)
  initBgm();

  // 폰트 준비 후 초기화 (캔버스 한글 렌더 대비)
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(init);
  } else {
    init();
  }
})();
