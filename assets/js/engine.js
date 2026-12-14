/* ==========================================================================
   心妍的工作台 · 智能引擎（纯本地算法）
   包含：官方历法参考 / 定时定量排程 / 每日资料推送 / 跨模块提醒 / 周期 / 周报月报
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW = global.ZW || {};
  var U = ZW.utils;
  var engine = ZW.engine = {};
  var RESEARCH = function () { return global.ZWB_RESEARCH || null; };
  var LIFE = function () { return global.ZWB_LIFE || null; };

  engine.CAT = {
    routine: { label: '日常', color: '#B9A9CB' },
    study: { label: '复习', color: '#9B7FD0' },
    work: { label: '实习', color: '#6C8BD8' },
    research: { label: '科研', color: '#A98FD9' },
    body: { label: '身体', color: '#6FBF9C' },
    life: { label: '生活', color: '#E893B4' },
    relation: { label: '关系', color: '#D98AAA' },
    reward: { label: '放松', color: '#CFA45E' },
    exam: { label: '考试', color: '#E2687A' }
  };

  /* ============================ 随机与数组 ============================ */
  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }
  function sample(r, arr, n) {
    var copy = arr.slice(), out = [];
    while (copy.length && out.length < n) {
      var i = Math.floor(r() * copy.length);
      out.push(copy.splice(i, 1)[0]);
    }
    return out;
  }
  function flatten(arr) { return arr.reduce(function (a, b) { return a.concat(b || []); }, []); }
  engine.rng = rng;

  /* ============================ 星座 ============================ */
  var SIGNS = [
    { id: 'capricorn', name: '摩羯座', emoji: '♑', start: [12, 22], end: [1, 19], el: '土' },
    { id: 'aquarius', name: '水瓶座', emoji: '♒', start: [1, 20], end: [2, 18], el: '风' },
    { id: 'pisces', name: '双鱼座', emoji: '♓', start: [2, 19], end: [3, 20], el: '水' },
    { id: 'aries', name: '白羊座', emoji: '♈', start: [3, 21], end: [4, 19], el: '火' },
    { id: 'taurus', name: '金牛座', emoji: '♉', start: [4, 20], end: [5, 20], el: '土' },
    { id: 'gemini', name: '双子座', emoji: '♊', start: [5, 21], end: [6, 21], el: '风' },
    { id: 'cancer', name: '巨蟹座', emoji: '♋', start: [6, 22], end: [7, 22], el: '水' },
    { id: 'leo', name: '狮子座', emoji: '♌', start: [7, 23], end: [8, 22], el: '火' },
    { id: 'virgo', name: '处女座', emoji: '♍', start: [8, 23], end: [9, 22], el: '土' },
    { id: 'libra', name: '天秤座', emoji: '♎', start: [9, 23], end: [10, 23], el: '风' },
    { id: 'scorpio', name: '天蝎座', emoji: '♏', start: [10, 24], end: [11, 21], el: '水' },
    { id: 'sagittarius', name: '射手座', emoji: '♐', start: [11, 22], end: [12, 21], el: '火' }
  ];
  engine.signOf = function (birthday) {
    if (!birthday) return null;
    var d = U.toDate(birthday), m = d.getMonth() + 1, day = d.getDate();
    for (var i = 0; i < SIGNS.length; i++) {
      var s = SIGNS[i];
      var inStart = m === s.start[0] && day >= s.start[1];
      var inEnd = m === s.end[0] && day <= s.end[1];
      var wraps = s.start[0] > s.end[0];
      if (wraps) {
        if ((m === s.start[0] && day >= s.start[1]) || (m === s.end[0] && day <= s.end[1]) || (m > s.start[0] || m < s.end[0]) && m !== s.start[0] && m !== s.end[0]) {
          if ((m === 12 && day >= 22) || (m === 1 && day <= 19)) return s;
        }
      } else if (inStart || inEnd) {
        return s;
      }
    }
    return SIGNS[10];
  };
  engine.SIGNS = SIGNS;

  /* ============================ 周期 ============================ */
  engine.cycle = function (dateKey) {
    var date = U.toDate(dateKey || U.todayKey());
    var cycles = (ZW.state.cycles || []).filter(function (c) { return c.start; }).slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    if (!cycles.length) {
      return { known: false, phase: '未记录', phaseKey: 'unknown', dayInCycle: 0, avgLen: 28, nextStart: null, daysToNext: null, periodLen: 5 };
    }
    var lens = [];
    for (var i = 1; i < cycles.length; i++) {
      var len = U.diffDays(cycles[i - 1].start, cycles[i].start);
      if (len >= 18 && len <= 60) lens.push(len);
    }
    var recent = lens.slice(-6);
    var avgLen = recent.length ? Math.round(recent.reduce(function (a, b) { return a + b; }, 0) / recent.length) : 28;
    var last = cycles[cycles.length - 1];
    var lastStart = U.toDate(last.start);
    var periodLen = 5;
    if (last.end) {
      var pl = U.diffDays(last.start, last.end) + 1;
      if (pl >= 2 && pl <= 10) periodLen = pl;
    }
    var today = U.toDate(date);
    var dayFromLast = U.diffDays(lastStart, today);
    var nextStart = U.dayKey(U.addDays(lastStart, avgLen));
    var daysToNext = U.diffDays(today, nextStart);
    var phaseKey = 'follicular', phase = '卵泡期';
    var dayInCycle = dayFromLast + 1;
    if (dayFromLast < 0) { phaseKey = 'unknown'; phase = '未记录'; }
    else if (dayFromLast < periodLen) { phaseKey = 'period'; phase = '经期'; }
    else if (daysToNext <= 3) { phaseKey = 'premenstrual'; phase = '经前期'; }
    else if (dayInCycle >= avgLen - 14 && dayInCycle <= avgLen - 12) { phaseKey = 'ovulation'; phase = '排卵期'; }
    else if (daysToNext < 0) { phaseKey = 'late'; phase = '经期延迟'; }
    else if (dayInCycle > periodLen && dayInCycle < avgLen - 14) { phaseKey = 'follicular'; phase = '卵泡期'; }
    else { phaseKey = 'luteal'; phase = '黄体期'; }
    var factor = phaseKey === 'period' ? 0.62 : phaseKey === 'premenstrual' ? 0.84 : phaseKey === 'luteal' ? 0.92 : 1;
    var advice = '';
    var life = LIFE();
    if (life && life.body && life.body.cycle) {
      var match = life.body.cycle.filter(function (c) { return c.phase && c.phase.indexOf(phase.replace('期', '')) >= 0; })[0];
      if (match) advice = match.detail || match.what || '';
    }
    return {
      known: true, phase: phase, phaseKey: phaseKey, dayInCycle: dayInCycle,
      avgLen: avgLen, nextStart: nextStart, daysToNext: daysToNext,
      periodLen: periodLen, factor: factor, advice: advice,
      lastStart: last.start
    };
  };

  /* ============================ 考试 ============================ */
  engine.exams = function () {
    return (ZW.state.exams || []).slice().sort(function (a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; });
  };
  engine.examsUpcoming = function (dateKey) {
    var d = dateKey || U.todayKey();
    return engine.exams().filter(function (e) { return U.diffDays(d, e.date) >= 0; });
  };
  engine.nextExam = function (dateKey) {
    var arr = engine.examsUpcoming(dateKey);
    return arr.length ? arr[0] : null;
  };
  engine.examDays = function (exam) { return U.daysUntil(exam.date); };
  engine.examStats = function () {
    var upcoming = engine.examsUpcoming();
    var totalChapters = 0, doneChapters = 0;
    engine.exams().forEach(function (e) {
      (e.chapters || []).forEach(function (c) { totalChapters++; if (c.done) doneChapters++; });
    });
    var totalMin = U.sum(ZW.state.studyLog || [], function (s) { return U.num(s.minutes); });
    return {
      upcoming: upcoming,
      next: upcoming[0] || null,
      daysToNext: upcoming[0] ? U.daysUntil(upcoming[0].date) : null,
      daysToLast: upcoming.length ? U.daysUntil(upcoming[upcoming.length - 1].date) : null,
      chapters: totalChapters, doneChapters: doneChapters,
      studyHours: Math.round(totalMin / 6) / 10,
      count: (ZW.state.exams || []).length
    };
  };
  engine.makeupPlanInfo = function () {
    var p = ZW.state.makeupPlan || {};
    var exams = engine.exams();
    var unlock = p.startDate || (exams.length ? U.addDaysKey(exams[exams.length - 1].date, 1) : U.todayKey());
    var daysTo = U.daysUntil(unlock);
    return {
      startDate: unlock,
      unlocked: U.daysUntil(unlock) <= 0,
      active: !!p.active,
      daysTo: daysTo,
      label: U.daysUntil(unlock) > 0 ? '考后解放还有 ' + U.daysUntil(unlock) + ' 天' : '已经可以启动啦'
    };
  };

  /* ============================ 官方历法参考 ============================ */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }
  var STEMS = '甲乙丙丁戊己庚辛壬癸';
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  var DAY_MAP = {
    '初一': 1, '初二': 2, '初三': 3, '初四': 4, '初五': 5, '初六': 6, '初七': 7, '初八': 8, '初九': 9, '初十': 10,
    '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15, '十六': 16, '十七': 17, '十八': 18, '十九': 19,
    '二十': 20, '廿一': 21, '廿二': 22, '廿三': 23, '廿四': 24, '廿五': 25, '廿六': 26, '廿七': 27, '廿八': 28, '廿九': 29, '三十': 30
  };
  function lunarDayNumber(lunar) {
    var m = lunar.match(/^(?:閏)?(?:正|二|三|四|五|六|七|八|九|十|十一|十二)月(.*)$/);
    var token = m ? m[1] : lunar;
    return DAY_MAP[token] || 1;
  }
  function moonName(day) {
    if (day <= 2) return '朔 · 新月（近似）';
    if (day <= 6) return '蛾眉月 · 渐盈';
    if (day <= 8) return '上弦月';
    if (day <= 14) return '盈凸月';
    if (day <= 17) return '望 · 满月（近似）';
    if (day <= 22) return '亏凸月';
    if (day <= 24) return '下弦月';
    if (day <= 29) return '残月';
    return '晦 · 月末（近似）';
  }

  /* 今日参考：只使用可核验的历法数据 + 用户自己的记录，不生成运势/宜忌 */
  engine.almanac = function (dateKey) {
    dateKey = dateKey || U.todayKey();
    var A = global.ZWB_ALMANAC;
    var d = U.toDate(dateKey);
    var y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    var fallback = {
      found: false, dateKey: dateKey, weekday: U.weekdayCN(dateKey),
      source: '香港天文台《公历与农历日期对照表》',
      sourceUrl: 'https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T2026c.txt',
      note: '这一天不在已内置的官方历法数据（2026–2027）范围内；只显示公历信息，不编造农历或运势。'
    };
    if (!A || !A.days || !A.days[dateKey]) return fallback;
    var rec = A.days[dateKey];
    var yi = A.yearInfo[y];
    if (yi && yi.lichun && dateKey < yi.lichun) yi = A.yearInfo[y - 1] || yi;
    var idx = (jdn(y, m, dd) + 49) % 60; /* 49 为经多个公开黄历交叉核对的日柱偏移 */
    var dayGanzhi = STEMS[idx % 10] + BRANCHES[idx % 12];
    var lunarDay = lunarDayNumber(rec.l);
    var nextTerm = null;
    for (var i = 1; i <= 60; i++) {
      var k = U.addDaysKey(dateKey, i);
      if (A.days[k] && A.days[k].t) { nextTerm = { name: A.days[k].t, date: k, days: i }; break; }
    }
    var sign = engine.signOf(dateKey);
    var tips = [];
    var sleep = engine.sleepOf(dateKey);
    if (sleep > 0) tips.push({
      kind: 'body', icon: '🌙', basis: '你的睡眠记录',
      text: sleep < 6.5 ? '昨晚只睡了 ' + sleep + ' 小时，今天按“保完成、不追时长”走。' : '昨晚睡了 ' + sleep + ' 小时，够用；把最难的块放在上午。'
    });
    var cy = engine.cycle(dateKey);
    if (cy.known) tips.push({
      kind: 'body', icon: '🌸', basis: '你的周期记录',
      text: '按你的记录，今天在' + cy.phase + '第 ' + cy.dayInCycle + ' 天' + (cy.phaseKey === 'period' ? '，计划强度会自动降到约六成。' : cy.phaseKey === 'premenstrual' ? '，容易累，少做需要情绪稳定的决定。' : '。')
    });
    var nextExam = engine.nextExam(dateKey);
    if (nextExam) tips.push({
      kind: 'study', icon: '📚', basis: '考试倒计时',
      text: '距《' + nextExam.course + '》' + U.daysUntil(nextExam.date) + ' 天，今天优先把最不稳的那章过一遍。'
    });
    var plan = ZW.state.plans[dateKey];
    if (plan) {
      var prog = engine.planProgress(dateKey);
      tips.push({
        kind: 'study', icon: '📋', basis: '你的今日计划',
        text: prog.total ? '今天计划 ' + prog.done + '/' + prog.total + ' 件，还剩 ' + Math.max(0, prog.total - prog.done) + ' 件；先做最小的一件。' : '今天的计划已生成，按顺序来。'
      });
    }
    var water = engine.waterOf(dateKey);
    var target = U.num(ZW.state.water.target, 2000);
    if (water > 0 && water < target) tips.push({
      kind: 'body', icon: '💧', basis: '你的饮水记录',
      text: '还差 ' + (target - water) + 'ml 水，别等到晚上。'
    });
    if (!tips.length) tips.push({
      kind: 'study', icon: '✦', basis: '还没有足够记录',
      text: '今天先按计划走；记录睡眠、周期和完成率后，这里才会有真正贴合你的建议。'
    });
    return {
      found: true, dateKey: dateKey, weekday: U.weekdayCN(dateKey),
      lunar: rec.l, lunarMonth: (rec.l.match(/^((?:閏)?(?:正|二|三|四|五|六|七|八|九|十|十一|十二)月)/) || [,''])[1], lunarDay: ((rec.l.match(/^((?:閏)?(?:正|二|三|四|五|六|七|八|九|十|十一|十二)月)(.*)$/) || [,,'初一'])[2]) || '初一',
      term: rec.t || '',
      yearGanzhi: yi ? yi.ganzhi : '', zodiac: yi ? yi.zodiac : '',
      dayGanzhi: dayGanzhi,
      sign: sign,
      moon: moonName(lunarDay),
      nextTerm: nextTerm,
      tips: tips.slice(0, 5),
      source: A.source,
      sourceUrl: A.sourceUrl,
      datasetUrl: A.datasetUrl,
      crossCheck: A.crossCheck,
      note: A.note
    };
  };

  /* 旧版“运势”已停用：运势/宜忌没有科学依据，界面不再展示。保留函数仅为兼容旧数据缓存。 */

  /* ============================ 排程 ============================ */
  function hmToMin(hm) {
    if (hm == null) return 0;
    var p = String(hm).split(':');
    return U.num(p[0]) * 60 + U.num(p[1]);
  }
  function minToHM(m) {
    m = Math.round(m);
    var mm = ((m % 1440) + 1440) % 1440;
    return ('0' + Math.floor(mm / 60)).slice(-2) + ':' + ('0' + (mm % 60)).slice(-2);
  }
  engine.minToHM = minToHM;
  engine.hmToMin = hmToMin;

  function dayType(dateKey) {
    var date = U.toDate(dateKey);
    var dow = date.getDay();
    var examsToday = engine.exams().filter(function (e) { return e.date === dateKey; });
    if (examsToday.length) return 'exam';
    if ((ZW.state.profile.internshipDays || []).indexOf(dow) >= 0) return 'internship';
    if (dow === 0 || dow === 6) return 'weekend';
    return 'school';
  }
  engine.dayType = dayType;

  function semesterStartKey() {
    return (ZW.state.settings && ZW.state.settings.semesterStart) || '2026-09-07';
  }
  function weekOf(dateKey) {
    var start = U.toDate(semesterStartKey());
    var d = U.toDate(dateKey);
    var diff = Math.floor((d.getTime() - start.getTime()) / 86400000);
    if (diff < 0) return 0;
    return Math.floor(diff / 7) + 1;
  }
  function weekMatches(spec, week) {
    if (!spec) return true;
    if (!week) return false;
    var s = String(spec).replace(/第/g, '').replace(/周/g, '').replace(/，/g, ',').replace(/\s+/g, '');
    return s.split(',').some(function (part) {
      part = part.trim();
      var range = part.match(/^(\d+)-(\d+)(单|双)?$/);
      if (range) {
        var a = U.num(range[1]), b = U.num(range[2]);
        if (week < a || week > b) return false;
        if (range[3] === '单' && week % 2 === 0) return false;
        if (range[3] === '双' && week % 2 === 1) return false;
        return true;
      }
      var one = part.match(/^(\d+)$/);
      return one ? week === U.num(one[1]) : false;
    });
  }
  engine.weekOf = weekOf;
  engine.weekMatches = weekMatches;
  engine.weekRange = function (week) {
    var start = U.addDaysKey(semesterStartKey(), (Math.max(1, week) - 1) * 7);
    return { start: start, end: U.addDaysKey(start, 6), label: '第' + week + '周 · ' + U.fmtMD(start) + '–' + U.fmtMD(U.addDaysKey(start, 6)) };
  };
  engine.timetableForWeek = function (week) {
    return (ZW.state.timetable || []).filter(function (t) { return !t.weeks || weekMatches(t.weeks, week); });
  };

  function lessonsFor(dateKey) {
    var date = U.toDate(dateKey), dow = date.getDay();
    var week = weekOf(dateKey);
    return (ZW.state.timetable || []).filter(function (t) {
      if (U.num(t.day) !== dow) return false;
      return !t.weeks || weekMatches(t.weeks, week);
    }).sort(function (a, b) { return hmToMin(a.start) - hmToMin(b.start); });
  }

  function freeWindows(dateKey, type) {
    var wins = [];
    if (type === 'exam') {
      wins = [{ a: 570, b: 660 }];
    } else if (type === 'internship') {
      wins = [{ a: 1170, b: 1350 }];
    } else if (type === 'weekend') {
      wins = [{ a: 570, b: 690 }, { a: 840, b: 1020 }, { a: 1140, b: 1330 }];
    } else {
      wins = [{ a: 550, b: 690 }, { a: 840, b: 1020 }, { a: 1170, b: 1350 }];
    }
    var busy = [];
    var exams = engine.exams().filter(function (e) { return e.date === dateKey; });
    exams.forEach(function (e) {
      var t = e.time || '09:00-11:00';
      var parts = t.split('-');
      busy.push({ a: hmToMin(parts[0]) - 40, b: hmToMin(parts[1] || parts[0]) + 30 });
    });
    lessonsFor(dateKey).forEach(function (t) {
      var parts = String(t.start || '08:00').split('-');
      busy.push({ a: hmToMin(t.start), b: hmToMin(t.end) });
    });
    (ZW.state.planBusy[dateKey] || []).forEach(function (b) {
      busy.push({ a: hmToMin(b.start), b: hmToMin(b.end) });
    });
    if (type === 'internship') busy.push({ a: 540, b: 1170 });
    return wins.map(function (w) {
      var segs = [{ a: w.a, b: w.b }];
      busy.forEach(function (bz) {
        var next = [];
        segs.forEach(function (s) {
          if (bz.b <= s.a || bz.a >= s.b) { next.push(s); return; }
          if (bz.a > s.a) next.push({ a: s.a, b: Math.min(bz.a, s.b) });
          if (bz.b < s.b) next.push({ a: Math.max(bz.b, s.a), b: s.b });
        });
        segs = next;
      });
      return segs;
    }).reduce(function (a, b) { return a.concat(b); }, []).filter(function (s) { return s.b - s.a >= 25; });
  }

  function buildTaskPool(dateKey, type) {
    var pool = [];
    var today = dateKey;
    var exams = engine.examsUpcoming(today);
    var templates = [
      { title: '课件 + 让 GPT 讲考点', sub: '把本章课件丢给 GPT：讲考点、标出最可能考的 5 个点', min: 45 },
      { title: '让 GPT 出题，限时做完', sub: '10 道选择 + 2 道大题，先做再让它批改', min: 40 },
      { title: '往年卷 / 课后题，限时模拟', sub: '按考试时间做，做完圈出不会的', min: 60 },
      { title: '错题回炉 + 主动回忆', sub: '合上书默写公式，再重做错题', min: 35 }
    ];
    exams.forEach(function (e, idx) {
      var dleft = U.daysUntil(e.date);
      var conf = U.num(e.confidence, 3);
      var urgency = 1 / Math.max(1, dleft + 1);
      var weakness = 1 + (5 - conf) / 5;
      var weight = urgency * weakness;
      var chapters = (e.chapters || []).filter(function (c) { return !c.done; });
      if (chapters.length) {
        chapters.slice(0, 2).forEach(function (c) {
          pool.push({
            key: 'exam-' + e.id + '-' + c.id,
            title: '《' + e.course + '》· ' + (c.title || '第 ' + (c.index + 1) + ' 章'),
            sub: '距离考试 ' + dleft + ' 天 · 该章把握 ' + conf + '/5',
            why: dleft <= 3 ? '马上要考，先补最不稳的部分' : '按考试日期倒排，今天轮到它',
            minutes: dleft <= 3 ? 50 : 60,
            cat: 'study', pri: 10 + weight * 10,
            ref: { type: 'exam', examId: e.id, chapterId: c.id, course: e.course }
          });
        });
      } else {
        var order = dleft <= 4 ? [3, 2, 1, 0] : dleft <= 10 ? [2, 1, 0, 3] : [0, 1, 2, 3];
        var tpl = templates[order[(dleft + idx) % order.length]];
        pool.push({
          key: 'exam-' + e.id + '-gen',
          title: '《' + e.course + '》· ' + tpl.title,
          sub: tpl.sub + ' · 距考试 ' + dleft + ' 天',
          why: '按考试日期倒排，今天轮到它',
          minutes: dleft <= 3 ? Math.min(50, tpl.min) : tpl.min,
          cat: 'study', pri: 10 + weight * 10,
          ref: { type: 'exam', examId: e.id, course: e.course }
        });
      }
    });
    // 待办
    (ZW.state.todos || []).filter(function (t) { return !t.done; }).forEach(function (t) {
      var due = t.due ? U.daysUntil(t.due) : 99;
      if (due > 7) return;
      var cat = t.cat === '科研' ? 'research' : t.cat === '学业' ? 'study' : 'life';
      pool.push({
        key: 'todo-' + t.id, title: t.title,
        sub: t.due ? (due < 0 ? '已逾期 ' + Math.abs(due) + ' 天' : '截止 ' + U.relDay(t.due)) : '待办',
        why: '你在待办里记下的，今天顺手清掉',
        minutes: U.num(t.estMin, 30), cat: cat,
        pri: 20 + (t.priority || 2) * 4 + (due < 0 ? 12 : due <= 1 ? 6 : 0),
        ref: { type: 'todo', todoId: t.id }
      });
    });
    // 生活平衡任务（按星期轮换）
    var dow = U.toDate(dateKey).getDay();
    var life = LIFE();
    var lifeTasks = {
      1: { title: '科研·读一篇入门论文的摘要和图', sub: '不用全懂，先混个脸熟', why: '周一适合给科研开个头', minutes: 25, cat: 'research' },
      2: { title: '身体·运动 30 分钟', sub: '跑步 / 跳绳 / 跟练都算', why: '身体是期末月的本钱', minutes: 30, cat: 'body' },
      3: { title: '生活·拍一张今天的光', sub: '手机随手拍，不发社交也算记录', why: '给生活留一张底片', minutes: 10, cat: 'life' },
      4: { title: '形象·给考后的化妆计划收藏 1 个教程', sub: '现在只看不练，不占用复习时间', why: '考完就能直接开始', minutes: 10, cat: 'life' },
      5: { title: '生活·记一笔账，看看这周花销', sub: '30 秒就好', why: '周五适合收一下钱袋', minutes: 10, cat: 'life' },
      6: { title: '关系·给妈妈打个电话，看看狗狗', sub: '视频 5 分钟也算，顺便让妈妈拍张照', why: '她们在江西老家，也在想你', minutes: 10, cat: 'relation' },
      0: { title: '复盘·生成本周周报，写三行总结', sub: '周报会自动帮你算好数据', why: '周日晚上的复盘最值钱', minutes: 15, cat: 'life' }
    };
    if (lifeTasks[dow]) {
      var lt = lifeTasks[dow];
      pool.push({ key: 'life-' + dateKey, title: lt.title, sub: lt.sub, why: lt.why, minutes: lt.minutes, cat: lt.cat, pri: 6 });
    }
    if (life && life.body && dow === 2) {
      var plan = (life.body.exercisePlans || [])[0];
      if (plan && plan.items && plan.items.length) {
        var ex = plan.items[0];
        pool.push({ key: 'ex-' + dateKey, title: '身体·' + ex.name, sub: '约 ' + (ex.minutes || 20) + ' 分钟', why: plan.name || '动一动', minutes: ex.minutes || 20, cat: 'body', pri: 7 });
      }
    }
    // 拉伸固定
    pool.push({ key: 'stretch-' + dateKey, title: '拉伸 10 分钟', sub: '肩颈 + 腰背，久坐救星', why: '低成本高回报', minutes: 10, cat: 'body', pri: 5 });
    // 化妆计划解锁后加入
    var mp = engine.makeupPlanInfo();
    if (mp.unlocked && mp.active) {
      pool.push({ key: 'makeup-' + dateKey, title: '化妆练习·跟着第 1 步走一遍', sub: '底妆 + 眉毛，20 分钟', why: '考后计划已启动，慢慢来', minutes: 20, cat: 'life', pri: 8 });
    }
    // 期末结束后：每天 2 小时项目自学（科研 + 实习）
    var allExamsP = engine.exams();
    var lastExP = allExamsP[allExamsP.length - 1];
    var postFinalsP = !!(lastExP && dateKey > lastExP.date);
    if (postFinalsP) {
      var projectList = ZW.state.projects || [];
      var pStart = projectList.length ? (U.dayOfYear(U.toDate(dateKey)) % projectList.length) : 0;
      for (var pi = 0; pi < Math.min(2, projectList.length); pi++) {
        var pr = projectList[(pStart + pi) % projectList.length];
        var step = (pr.nextSteps || []).filter(function (x) { return !x.done; })[0];
        if (!step) continue;
        pool.push({
          key: 'proj-' + pr.id + '-' + step.id,
          title: pr.name + ' · ' + step.text,
          sub: (pr.type === '实习' ? '实习' : '科研') + ' · 每天约 2 小时自学（两件事轮换）',
          why: '这段时间是你自己选的投入，不是被推着走',
          minutes: 55,
          cat: 'research',
          pri: 26,
          ref: { type: 'project', projectId: pr.id, stepId: step.id }
        });
      }
    }
    // 周四组会准备（不要求读完所有文献）
    var dowR = U.toDate(dateKey).getDay();
    if (dowR === 4 && (ZW.state.researchProfile || {}).meeting) {
      pool.push({
        key: 'groupmeet-' + dateKey,
        title: '组会准备 · 15 分钟过一遍 3 页',
        sub: '只讲 3 个点：问题、方法、我的评价',
        why: '周四 ' + ZW.state.researchProfile.meeting.replace('每周', '') + '，不要求读完所有文献',
        minutes: 20,
        cat: 'research',
        pri: 35
      });
    }
    // 排序
    pool.sort(function (a, b) { return b.pri - a.pri; });
    return pool;
  }

  function planCapacity(dateKey, type, intensityOverride) {
    var s = ZW.state;
    var intensity = intensityOverride || s.settings.intensity || 'standard';
    var allEx = engine.exams();
    var lastEx = allEx[allEx.length - 1];
    var postFinals = !!(lastEx && dateKey > lastEx.date);
    var base = postFinals ? 300 : type === 'weekend' ? 300 : type === 'internship' ? 150 : 260;
    var multiplier = intensity === 'light' ? 0.72 : intensity === 'sprint' ? 1.25 : 1;
    var cycle = engine.cycle(dateKey);
    var early = engine.examsUpcoming(dateKey).length && U.daysUntil(engine.examsUpcoming(dateKey)[0].date) <= 21;
    if (early) base += 25;
    if (type === 'exam') base = 90;
    var cap = Math.round(base * multiplier * (cycle.factor || 1));
    return U.clamp(cap, 45, 420);
  }

  function recentCompletion(dateKey) {
    var total = 0, cnt = 0;
    for (var i = 1; i <= 3; i++) {
      var key = U.addDaysKey(dateKey, -i);
      var plan = ZW.state.plans[key];
      if (!plan || !plan.blocks) continue;
      var study = plan.blocks.filter(function (b) { return b.cat === 'study' || b.cat === 'research'; });
      if (!study.length) continue;
      cnt++;
      total += study.filter(function (b) { return b.done; }).length / study.length;
    }
    return cnt ? total / cnt : 0.7;
  }

  function planSummary(mode, type, focus, count, cycle) {
    var modeLabel = { exam: '考试日', internship: '实习日', weekend: '周末', school: '在校日' }[type];
    var parts = [];
    parts.push(mode + ' · ' + modeLabel);
    parts.push('今天安排了 ' + count + ' 件任务，预计专注 ' + U.fmtMinutes(focus));
    if (cycle.phaseKey === 'period') parts.push('经期把强度调低了，别硬撑');
    else if (cycle.phaseKey === 'premenstrual') parts.push('经前期容易累，留了缓冲');
    return parts.join('，');
  }

  engine.generatePlan = function (dateKey, opts) {
    opts = opts || {};
    dateKey = dateKey || U.todayKey();
    var saved = ZW.state.plans[dateKey];
    if (saved && !opts.force && !opts.reroll) return saved;
    var s = ZW.state, p = s.profile;
    var type = dayType(dateKey);
    var intensity = opts.intensity || s.settings.intensity || 'standard';
    var allExamsForMode = engine.exams();
    var lastExamForMode = allExamsForMode[allExamsForMode.length - 1];
    var postFinals = !!(lastExamForMode && dateKey > lastExamForMode.date);
    var modeName = postFinals ? '科研实习' : (type === 'internship' ? '实习日' : type === 'weekend' ? '周末' : '期末冲刺');
    var cycle = engine.cycle(dateKey);
    var blocks = [];
    function add(start, minutes, fields) {
      if (minutes <= 0) return;
      blocks.push(Object.assign({
        id: U.uid('blk'), start: minToHM(start), end: minToHM(start + minutes),
        startMin: start, endMin: start + minutes, minutes: minutes, done: false
      }, fields));
    }
    var wake = hmToMin(p.wake || '08:30');
    var sleep = hmToMin(p.sleep || '00:30');
    if (sleep <= wake) sleep += 1440;

    // 临时占用（小助手加的安排）：固定块要避开它
    var busyToday = (ZW.state.planBusy[dateKey] || []).map(function (b) {
      return { a: hmToMin(b.start), b: hmToMin(b.end), title: b.title };
    });
    function addFixed(start, minutes, fields) {
      var segs = [{ a: start, b: start + minutes }];
      busyToday.forEach(function (bz) {
        var next = [];
        segs.forEach(function (s) {
          if (bz.b <= s.a || bz.a >= s.b) { next.push(s); return; }
          if (bz.a > s.a) next.push({ a: s.a, b: Math.min(bz.a, s.b) });
          if (bz.b < s.b) next.push({ a: Math.max(bz.b, s.a), b: s.b });
        });
        segs = next;
      });
      segs.forEach(function (s) { if (s.b - s.a >= 10) add(s.a, s.b - s.a, fields); });
    }

    // —— 考试日 ——
    var examsToday = engine.exams().filter(function (e) { return e.date === dateKey; });
    if (type === 'exam' && examsToday.length) {
      var exam = examsToday[0];
      var parts = (exam.time || '09:00-11:00').split('-');
      var eStart = hmToMin(parts[0]), eEnd = hmToMin(parts[1] || parts[0]);
      add(wake, 25, { title: '起床 · 洗漱 · 早餐', cat: 'routine', why: '先把身体叫醒' });
      add(eStart - 100, 15, { title: '考前最后过一遍重点', cat: 'study', why: '只看自己的笔记和错题', minutes: 15 });
      add(eStart - 60, 45, { title: '从容出门', sub: '证件 / 水 / 笔 / 纸巾', cat: 'routine', why: '提前 20 分钟到考场' });
      add(eStart, Math.max(60, eEnd - eStart), { title: '考试 · 《' + exam.course + '》', sub: exam.place + ' · ' + exam.time, cat: 'exam', why: '沉住气，先易后难', ref: { type: 'exam', examId: exam.id } });
      add(eEnd + 15, 50, { title: '午餐 · 好好吃一顿', cat: 'routine', why: '考完先不讨论答案' });
      add(eEnd + 80, 40, { title: '放空 · 散步 / 听歌', cat: 'reward', why: '考后恢复比硬撑更重要' });
      add(Math.min(1330, eEnd + 140), 100, { title: '轻量复习明天的科目', cat: 'study', why: '只做温热，不刷难题' });
      add(1380, 30, { title: '晚餐', cat: 'routine', why: '' });
      add(Math.max(1410, sleep - 55), 15, { title: '睡前复盘 · 写三行', cat: 'routine', why: '给今天画个句号' });
      add(sleep - 20, 20, { title: '洗漱 · 睡觉', cat: 'routine', why: '明天还有硬仗' });
      var focus = 145;
      var plan = {
        dateKey: dateKey, type: type, mode: '考试日', intensity: intensity,
        blocks: blocks.sort(function (a, b) { return a.startMin - b.startMin; }),
        focusMinutes: focus, generatedAt: new Date().toISOString(),
        summary: '今天的主角只有一件事：把《' + exam.course + '》稳稳答完。其余都往后排。',
        examNote: '《' + exam.course + '》' + exam.time + ' · ' + exam.place,
      };
      if (!opts.dry) { ZW.state.plans[dateKey] = plan; ZW.save(); }
      return plan;
    }

    // —— 固定日常 ——
    add(wake, 20, { title: '起床 · 洗漱', cat: 'routine', why: '早安，' + (ZW.state.profile.name || '你') });
    add(wake + 20, 10, { title: '早间护肤', cat: 'routine', why: '轻轻爽爽地开始' });
    add(wake + 30, 25, { title: '早餐', cat: 'routine', why: '不吃早餐脑子会慢' });

    // —— 实习日工作块 ——
    if (type === 'internship') {
      add(540, 30, { title: '通勤 · 路上听点东西', sub: '播客 / 英语听力 / 论文音频', cat: 'routine', why: '碎片时间也能攒一点' });
      addFixed(570, 150, { title: '实习 · 上午', cat: 'work', why: '带着一个问题去上班', ref: { type: 'internship' } });
      add(720, 40, { title: '午餐 · 离开工位', cat: 'routine', why: '让眼睛休息一下' });
      add(760, 25, { title: '午休 · 闭眼 20 分钟', cat: 'routine', why: '下午才有电' });
      addFixed(795, 280, { title: '实习 · 下午', cat: 'work', why: '记录今天学到的一件事', ref: { type: 'internship' } });
      add(1080, 30, { title: '通勤回家', cat: 'routine', why: '' });
      add(1110, 35, { title: '晚餐', cat: 'routine', why: '' });
    } else {
      add(690, 35, { title: '午餐', cat: 'routine', why: '慢慢吃，别边吃边刷' });
      add(725, 30, { title: '午休 · 闭眼 20 分钟', cat: 'routine', why: '下午效率靠它' });
      add(1140, 35, { title: '晚餐', cat: 'routine', why: '' });
    }

    // —— 课表 / 组会 ——
    lessonsFor(dateKey).forEach(function (t) {
      addFixed(hmToMin(t.start), Math.max(20, hmToMin(t.end) - hmToMin(t.start)), {
        title: t.title, sub: [t.place, t.teacher, t.code].filter(Boolean).join(' · ') || t.type || '', cat: t.type === '组会' ? 'research' : 'study',
        why: '固定安排', ref: { type: 'timetable', id: t.id }
      });
    });

    // —— 临时占用（小助手加的安排） ——
    (ZW.state.planBusy[dateKey] || []).forEach(function (b) {
      var st = hmToMin(b.start), en = hmToMin(b.end);
      if (en <= st) return;
      add(st, Math.max(10, en - st), {
        title: b.title || '临时安排', sub: '临时占用', cat: 'work',
        why: '你告诉小助手的安排', ref: { type: 'busy', id: b.id }
      });
    });

    // —— 学习块 ——
    var cap = planCapacity(dateKey, type, intensity);
    var pool = buildTaskPool(dateKey, type);
    var used = 0, taskIdx = 0;
    var windows = freeWindows(dateKey, type);
    var assigned = [];
    // 固定顺序：上午/午后/傍晚/夜晚；不依赖任何运势/占卜数据
    var energyRank = [{ i: 0 }, { i: 1 }, { i: 2 }, { i: 3 }];
    windows.forEach(function (w, wi) {
      var cursor = w.a;
      while (cursor + 10 <= w.b && used < cap && taskIdx < pool.length) {
        var task = pool[taskIdx];
        var remain = cap - used;
        var dur = Math.min(task.minutes, w.b - cursor, remain);
        if (dur < 10) { taskIdx++; continue; }
        // 留出 10 分钟休息
        assigned.push({
          start: cursor, duration: dur, task: task,
          why: task.why
        });
        cursor += dur + 10;
        used += dur;
        taskIdx++;
        if (used >= cap) break;
      }
    });
    // 任务不够则补一个放松/复盘块
    assigned.forEach(function (a) {
      add(a.start, a.duration, {
        title: a.task.title, sub: a.task.sub, cat: a.task.cat, why: a.task.why, ref: a.task.ref
      });
    });

    // —— 身体 / 放松 / 复盘固定块 ——
    var hasExercise = assigned.some(function (a) { return a.task.cat === 'body' && a.task.minutes > 10; });
    if (!hasExercise && type !== 'exam') {
      var exStart = type === 'internship' ? 1115 : 1050;
      addFixed(exStart, 30, { title: '运动 30 分钟', sub: '跑步 / 跳绳 / 跟练 / 快走', cat: 'body', why: '久坐一天，动一动' });
    }
    add(Math.max(1300, sleep - 130), 35, { title: '自由时间 · 洗澡 / 刷会儿手机', cat: 'reward', why: '留白也是计划的一部分' });
    add(sleep - 55, 15, { title: '睡前复盘 · 写三行', cat: 'routine', why: '今天哪件事值得记住？' });
    add(sleep - 35, 15, { title: '晚间护肤', cat: 'routine', why: '' });
    add(sleep - 20, 20, { title: '洗漱 · 睡觉', cat: 'routine', why: '0:30 前躺下' });

    // —— 固定安排撞课：把吃饭/运动等挪到最近的空位 ——
    var classBlocks = blocks.filter(function (b) { return b.ref && b.ref.type === 'timetable'; });
    if (classBlocks.length) {
      blocks.forEach(function (b) {
        if (b.ref && b.ref.type === 'timetable') return;
        var hit = classBlocks.filter(function (c) { return b.startMin < c.endMin && c.startMin < b.endMin; })[0];
        if (!hit) return;
        var latest = b.startMin;
        classBlocks.forEach(function (c) { if (b.startMin < c.endMin && c.startMin < b.endMin) latest = Math.max(latest, c.endMin); });
        var dur = Math.max(10, b.endMin - b.startMin);
        var cand = latest;
        while (cand + dur <= 1439) {
          var clash = blocks.some(function (x) { return x !== b && cand < x.endMin && x.startMin < cand + dur; });
          if (!clash) break;
          cand += 5;
        }
        if (cand + dur <= 1439) {
          b.startMin = cand; b.endMin = cand + dur;
          b.start = minToHM(cand); b.end = minToHM(cand + dur);
        } else {
          b.__drop = true;
        }
      });
      blocks = blocks.filter(function (b) { return !b.__drop; });
    }

    // —— 排序 & 去重 ——
    blocks.sort(function (a, b) { return a.startMin - b.startMin; });
    var seen = {};
    blocks = blocks.filter(function (b) { var k = b.start + '|' + b.title; if (seen[k]) return false; seen[k] = true; return true; });
    // 如果重新生成，保留同名 block 的完成状态
    if (saved && (opts.force || opts.reroll)) {
      var doneMap = {};
      (saved.blocks || []).forEach(function (b) { if (b.done) doneMap[b.title] = true; });
      blocks.forEach(function (b) { if (doneMap[b.title]) b.done = true; });
    }
    var taskBlocks = blocks.filter(function (b) { return b.cat !== 'routine' && b.cat !== 'reward'; });
    var studyUsed = U.sum(taskBlocks.filter(function (b) { return b.cat === 'study' || b.cat === 'research'; }), function (b) { return b.minutes; });
    var hardTasks = taskBlocks.length;
    var plan = {
      dateKey: dateKey, type: type, mode: modeName,
      intensity: intensity,
      blocks: blocks,
      focusMinutes: studyUsed,
      hardTasks: hardTasks,
      generatedAt: new Date().toISOString(),
      summary: planSummary(modeName, type, studyUsed, hardTasks, cycle),
      cyclePhase: cycle.phase,
    };
    if (!opts.dry) { ZW.state.plans[dateKey] = plan; ZW.save(); }
    return plan;
  };

  engine.addBusy = function (dateKey, busy) {
    ZW.state.planBusy = ZW.state.planBusy || {};
    ZW.state.planBusy[dateKey] = ZW.state.planBusy[dateKey] || [];
    busy.id = busy.id || U.uid('busy');
    ZW.state.planBusy[dateKey].push(busy);
    ZW.save();
    return busy;
  };
  engine.removeBusy = function (dateKey, id) {
    ZW.state.planBusy[dateKey] = (ZW.state.planBusy[dateKey] || []).filter(function (b) { return b.id !== id; });
    ZW.save();
  };

  engine.getPlan = function (dateKey, force) {
    var key = dateKey || U.todayKey();
    if (force) return engine.generatePlan(key, { force: true });
    return engine.generatePlan(key);
  };

  engine.syncPlanStudyLog = function (dateKey) {
    var plan = ZW.state.plans[dateKey];
    if (!plan) return;
    var manual = (ZW.state.studyLog || []).filter(function (e) { return !(e.date === dateKey && e.source === 'plan'); });
    var fromPlan = (plan.blocks || []).filter(function (b) {
      return b.done && (b.cat === 'study' || b.cat === 'research');
    }).map(function (b) {
      return {
        id: 'sl-' + b.id,
        date: dateKey,
        examId: (b.ref && b.ref.examId) || '',
        minutes: b.minutes || 0,
        topic: b.title,
        source: 'plan',
        createdAt: new Date().toISOString()
      };
    });
    ZW.state.studyLog = manual.concat(fromPlan);
    ZW.save();
  };

  engine.toggleBlock = function (dateKey, blockId) {
    var plan = ZW.state.plans[dateKey];
    if (!plan) return null;
    var block = (plan.blocks || []).filter(function (b) { return b.id === blockId; })[0];
    if (!block) return null;
    block.done = !block.done;
    block.doneAt = block.done ? new Date().toISOString() : '';
    if (block.done && block.ref && block.ref.type === 'todo') {
      var todo = (ZW.state.todos || []).filter(function (t) { return t.id === block.ref.todoId; })[0];
      if (todo && !todo.done) { todo.done = true; todo.doneAt = new Date().toISOString(); }
    }
    if (block.ref && block.ref.type === 'project') {
      var proj = (ZW.state.projects || []).filter(function (p) { return p.id === block.ref.projectId; })[0];
      if (proj) {
        var st = (proj.nextSteps || []).filter(function (x) { return x.id === block.ref.stepId; })[0];
        if (st) st.done = !!block.done;
      }
    }
    engine.syncPlanStudyLog(dateKey);
    ZW.save();
    return block;
  };

  engine.addPlanTask = function (dateKey, task) {
    var plan = engine.getPlan(dateKey);
    var last = plan.blocks.filter(function (b) { return b.cat === 'routine' && b.startMin > 1200; }).sort(function (a, b) { return a.startMin - b.startMin; })[0];
    var start = last ? last.startMin : 1290;
    var minutes = U.num(task.minutes, 30);
    var block = {
      id: U.uid('blk'), title: task.title, sub: task.sub || '手动添加',
      start: minToHM(start), end: minToHM(start + minutes),
      startMin: start, endMin: start + minutes, minutes: minutes,
      cat: task.cat || 'life', why: task.why || '你自己加的', done: false
    };
    plan.blocks.push(block);
    plan.blocks.sort(function (a, b) { return a.startMin - b.startMin; });
    plan.focusMinutes += block.cat === 'study' ? minutes : 0;
    ZW.save();
    return block;
  };

  engine.planProgress = function (dateKey) {
    var key = dateKey || U.todayKey();
    var plan = ZW.state.plans[key];
    if (!plan) return { done: 0, total: 0, pct: 0, focusDone: 0, focusTotal: 0 };
    var tasks = (plan.blocks || []).filter(function (b) { return b.cat !== 'routine' && b.cat !== 'reward'; });
    var done = tasks.filter(function (b) { return b.done; });
    return {
      done: done.length, total: tasks.length,
      pct: tasks.length ? Math.round(done.length / tasks.length * 100) : 0,
      focusDone: U.sum(done.filter(function (b) { return b.cat === 'study' || b.cat === 'research'; }), function (b) { return b.minutes; }),
      focusTotal: U.sum(tasks.filter(function (b) { return b.cat === 'study' || b.cat === 'research'; }), function (b) { return b.minutes; })
    };
  };

  /* ============================ 每日推送 ============================ */
  function recentPushIds() {
    var set = {};
    var today = U.todayKey();
    Object.keys(ZW.state.pushLog || {}).forEach(function (d) {
      if (Math.abs(U.diffDays(d, today)) > 21) return;
      (ZW.state.pushLog[d] || []).forEach(function (p) { if (p.sourceId) set[p.sourceId] = true; });
    });
    return set;
  }
  function chooseFresh(pool, salt, recent, keyFn) {
    if (!pool.length) return null;
    var n = pool.length;
    var startIdx = Math.abs(Math.floor(salt)) % n;
    for (var i = 0; i < n; i++) {
      var item = pool[(startIdx + i) % n];
      var k = keyFn ? keyFn(item) : (item.url || item.title || '');
      if (!recent[k]) return item;
    }
    return pool[startIdx % n];
  }
  function pushItem(type, emoji, title, why, url, sourceId, extra) {
    return Object.assign({
      id: U.uid('push'), type: type, emoji: emoji, title: title, why: why,
      url: url || '', sourceId: sourceId || title, read: false, saved: false,
      at: new Date().toISOString()
    }, extra || {});
  }

  engine.pushes = function (dateKey) {
    dateKey = dateKey || U.todayKey();
    if (ZW.state.pushLog[dateKey] && ZW.state.pushLog[dateKey].length) return ZW.state.pushLog[dateKey];
    var list = [];
    var recent = recentPushIds();
    var d = U.toDate(dateKey);
    var salt = U.dayOfYear(d) * 7 + d.getDay();
    var research = RESEARCH();
    var life = LIFE();
    var examsSoon = engine.examsUpcoming(dateKey).length && engine.examsUpcoming(dateKey)[0] && U.daysUntil(engine.examsUpcoming(dateKey)[0].date) <= 21;

    // 1) 科研资料
    if (research && research.tracks && research.tracks.length) {
      var track = research.tracks[salt % research.tracks.length];
      var pool = [];
      (track.courses || []).forEach(function (c) { pool.push({ kind: '课程', emoji: '🎬', title: c.title, why: c.why, url: c.url, extra: c.platform, id: 'course-' + c.title }); });
      (track.papers || []).forEach(function (p) { pool.push({ kind: p.kind || '论文', emoji: '📄', title: p.title, why: p.why, url: p.url, extra: [p.authors, p.year, p.venue].filter(Boolean).join(' · '), id: 'paper-' + p.title }); });
      (track.tools || []).forEach(function (t) { pool.push({ kind: '工具', emoji: '🛠', title: t.name, why: t.why, url: t.url, extra: t.install, id: 'tool-' + t.name }); });
      (track.datasets || []).forEach(function (ds) { pool.push({ kind: '数据集', emoji: '🗂', title: ds.name, why: ds.why, url: ds.url, extra: ds.scale, id: 'data-' + ds.name }); });
      var pickR = chooseFresh(pool, salt + 3, recent, function (x) { return x.id; });
      if (pickR) list.push(pushItem(pickR.kind, pickR.emoji, pickR.title, pickR.why, pickR.url, pickR.id, { extra: pickR.extra, track: track.title }));
      // 路线图周任务
      if (track.roadmap && track.roadmap.length) {
        var weekIdx = (U.dayOfYear(d) + salt) % track.roadmap.length;
        var rm = track.roadmap[weekIdx];
        if (rm && !recent['rm-' + track.id + '-' + rm.week]) {
          list.push(pushItem('路线', '🧭', '第 ' + rm.week + " 周 · " + rm.title, rm.goal || (rm.tasks && rm.tasks[0]) || '按路线慢慢来', '', 'rm-' + track.id + '-' + rm.week, { extra: track.title, tasks: rm.tasks, resources: rm.resources, deliverable: rm.deliverable, trackId: track.id, week: rm.week }));
        }
      }
      // 组会/科研方法
      if (research.labNotes && research.labNotes.length) {
        var ln = research.labNotes[(salt + 5) % research.labNotes.length];
        if (!recent['lab-' + ln.title]) {
          list.push(pushItem('科研方法', '🧪', ln.title, ln.detail, '', 'lab-' + ln.title, { extra: ln.tag }));
        }
      }
    }

    // 2) 期末 / 学习法（临近考试时优先）
    if (life && life.study) {
      var sp = [];
      if (life.study.aiWorkflow) (life.study.aiWorkflow || []).forEach(function (m) { sp.push({ t: 'AI 复习法', e: '🤖', title: m.title, why: m.why || (m.steps && m.steps[0]) || '', url: '', id: 'ai-' + m.title }); });
      if (life.study.methods) (life.study.methods || []).forEach(function (m) { sp.push({ t: '学习法', e: '📚', title: m.title, why: m.why || (m.steps && m.steps[0]) || '', url: m.url, id: 'method-' + m.title }); });
      if (examsSoon && life.study.finalsTips) (life.study.finalsTips || []).forEach(function (m) { sp.push({ t: '期末战术', e: '🎯', title: m.title, why: m.detail, url: '', id: 'final-' + m.title }); });
      var ps = chooseFresh(sp, salt + 7, recent, function (x) { return x.id; });
      if (ps) list.push(pushItem(ps.t, ps.e, ps.title, ps.why, ps.url, ps.id));
    }

    // 2.5) 周四组会日：文献汇报小抄
    if (d.getDay() === 4 && life && life.researchSkills && life.researchSkills.paperTalk) {
      var pt = chooseFresh(life.researchSkills.paperTalk, salt + 17, recent, function (x) { return 'pt-' + x.title; });
      if (pt) list.push(pushItem('文献汇报', '📑', pt.title, pt.why || (pt.steps && pt.steps[0]) || '', '', 'pt-' + pt.title));
    }

    // 3) 生活向内容（按星期轮换）
    if (life) {
      var dow = d.getDay();
      var lifePool = [];
      var map = {
        1: [life.body && life.body.exercisePlans, '身体'],
        2: [life.photo && life.photo.tips, '摄影'],
        3: [life.makeup && life.makeup.tutorials, '妆容'],
        4: [life.money && life.money.savingTips, '存钱'],
        5: [life.love && life.love.dateIdeas, '恋爱'],
        6: [life.dog && life.dog.fun, '狗狗'],
        0: [life.emotion && life.emotion.exercises, '情绪']
      };
      var m = map[dow] || map[1];
      var arr = m[0] || [];
      arr.forEach(function (x, i) {
        if (typeof x === 'string') return;
        lifePool.push({
          t: m[1], e: m[1] === '身体' ? '🌿' : m[1] === '摄影' ? '📷' : m[1] === '妆容' ? '💄' : m[1] === '存钱' ? '💰' : m[1] === '恋爱' ? '💌' : m[1] === '狗狗' ? '🐕' : '🌙',
          title: x.title || x.name || x.detail || '小练习', why: x.detail || x.why || x.tip || '',
          url: x.url || '', id: 'life-' + m[1] + '-' + (x.title || x.name || i)
        });
      });
      var pl = chooseFresh(lifePool, salt + 11, recent, function (x) { return x.id; });
      if (pl) list.push(pushItem(pl.t, pl.e, pl.title, pl.why, pl.url, pl.id));
    }

    // 4) 微挑战
    if (life && life.challenges && life.challenges.length) {
      var ch = chooseFresh(life.challenges, salt + 13, recent, function (x) { return 'chal-' + x.title; });
      if (ch) list.push(pushItem('微挑战', '✨', ch.title, ch.detail, '', 'chal-' + ch.title, { minutes: ch.minutes, tags: ch.tags }));
    }

    // 5) 一句温柔的话
    if (life && life.quotes && life.quotes.length) {
      var q = life.quotes[salt % life.quotes.length];
      list.push(pushItem('每日一句', '🪐', q.text, q.from ? '—— ' + q.from : '', '', 'quote-' + U.dayOfYear(d)));
    }
    ZW.state.pushLog[dateKey] = list;
    // 清理 60 天前的推送记录
    Object.keys(ZW.state.pushLog).forEach(function (k) {
      if (Math.abs(U.diffDays(k, dateKey)) > 60) delete ZW.state.pushLog[k];
    });
    ZW.save();
    return list;
  };

  /* ============================ 提醒 ============================ */
  function daysBetweenDateKeys(a, b) { return U.diffDays(a, b); }
  function nextDue(openedAt, cycleDays, lastChange) {
    var base = lastChange || openedAt;
    if (!base || !cycleDays) return null;
    return U.addDaysKey(base, U.num(cycleDays));
  }
  engine.reminders = function (dateKey) {
    dateKey = dateKey || U.todayKey();
    var out = [];
    var exams = engine.examsUpcoming(dateKey);
    if (exams.length) {
      var nx = exams[0];
      var dl = U.daysUntil(nx.date);
      if (dl <= 14) out.push({ icon: '📚', text: '《' + nx.course + '》' + (dl === 0 ? '今天考试' : dl + ' 天后考试'), tone: dl <= 3 ? 'urgent' : 'warn', route: 'finals' });
    }
    // 纪念日 / 生日
    (ZW.state.anniversaries || []).forEach(function (a) {
      if (!a.date) return;
      var d = U.toDate(a.date);
      var next = new Date(U.toDate(dateKey).getFullYear(), d.getMonth(), d.getDate());
      if (next < U.toDate(dateKey)) next.setFullYear(next.getFullYear() + 1);
      var dd = U.diffDays(dateKey, U.dayKey(next));
      var remind = U.num(a.remindDays, 7);
      if (dd <= remind) out.push({ icon: '🎀', text: a.title + (dd === 0 ? ' 就是今天' : ' 还有 ' + dd + ' 天'), tone: dd <= 2 ? 'urgent' : '', route: 'anniv' });
    });
    (ZW.state.family || []).forEach(function (f) {
      if (!f.birthday) return;
      var d = U.toDate(f.birthday), now = U.toDate(dateKey);
      var next = new Date(now.getFullYear(), d.getMonth(), d.getDate());
      if (next < now) next.setFullYear(next.getFullYear() + 1);
      var dd = U.diffDays(dateKey, U.dayKey(next));
      if (dd <= 14) out.push({ icon: '🎂', text: f.name + ' 生日还有 ' + dd + ' 天', tone: dd <= 3 ? 'urgent' : '', route: 'family' });
    });
    // 耗材
    (ZW.state.consumables || []).forEach(function (c) {
      var due = nextDue(c.openedAt, c.cycleDays, c.lastChange);
      if (!due) return;
      var dd = U.daysUntil(due);
      if (dd <= 7) out.push({ icon: '🧴', text: c.name + (dd < 0 ? ' 已到更换时间' : ' 还有 ' + dd + ' 天更换'), tone: dd < 0 ? 'urgent' : 'warn', route: 'stuff' });
    });
    // 护肤周期
    (ZW.state.skincare || []).forEach(function (s) {
      if (!s.cycleDays) return;
      var due = nextDue(s.date, s.cycleDays);
      var dd = U.daysUntil(due);
      if (dd <= 3) out.push({ icon: '✨', text: s.type + (dd < 0 ? ' 该做了' : ' 还有 ' + dd + ' 天'), tone: dd < 0 ? 'warn' : '', route: 'style' });
    });
    // 生理期预测
    var cy = engine.cycle(dateKey);
    if (cy.known && cy.daysToNext != null && cy.daysToNext >= 0 && cy.daysToNext <= 3) {
      out.push({ icon: '🌸', text: '预计 ' + (cy.daysToNext === 0 ? '今天' : cy.daysToNext + ' 天后') + '来经期，提前备好用品', tone: 'warn', route: 'body' });
    }
    // 物品临期
    (ZW.state.stuff || []).forEach(function (s) {
      if (s.expireDate) {
        var dd = U.daysUntil(s.expireDate);
        if (dd <= 14 && dd >= -30) out.push({ icon: '🗃️', text: s.name + (dd < 0 ? ' 已过期' : ' ' + dd + ' 天后过期'), tone: dd < 0 ? 'urgent' : 'warn', route: 'stuff' });
      }
    });
    // 狗狗
    (ZW.state.pets || []).forEach(function (pet) {
      var dewormIn = (pet.dewormIn || []).slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; })[0];
      if (dewormIn && dewormIn.date) {
        var dd = U.daysUntil(U.addDaysKey(dewormIn.date, 90));
        if (dd <= 10 && dd >= -20) out.push({ icon: '🐕', text: pet.name + ' 体内驱虫' + (dd < 0 ? '该做了' : ' ' + dd + ' 天后') + '，记得提前提醒妈妈', tone: dd < 0 ? 'urgent' : 'warn', route: 'pet' });
      }
      var vac = (pet.vaccines || []).slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; })[0];
      if (vac && vac.date) {
        var dd2 = U.daysUntil(U.addDaysKey(vac.date, 365));
        if (dd2 <= 20 && dd2 >= -30) out.push({ icon: '💉', text: pet.name + ' 疫苗' + (dd2 < 0 ? '该补了' : ' ' + dd2 + ' 天后') + '，记得提前提醒妈妈', tone: dd2 < 0 ? 'urgent' : 'warn', route: 'pet' });
      }
      if (!pet.birthday) out.push({ icon: '🐾', text: pet.name + ' 的生日还不知道？下次视频问问妈妈', tone: '', route: 'pet' });
    });
    var orgQuiet = (ZW.state.settings.orgQuietUntil || '') >= dateKey;
    // 待办逾期
    var overdue = (ZW.state.todos || []).filter(function (t) { return !t.done && t.due && U.daysUntil(t.due) < 0; });
    if (overdue.length) out.push({ icon: '⏳', text: '有 ' + overdue.length + ' 件待办已逾期', tone: 'urgent', route: 'today' });
    // 学生组织任务（期末静音期间不提醒）
    var orgDue = orgQuiet ? [] : (ZW.state.orgTasks || []).filter(function (t) {
      return !t.done && t.due && U.daysUntil(t.due) <= 2;
    }).sort(function (a, b) { return (a.due || '') < (b.due || '') ? -1 : 1; });
    if (orgDue.length) {
      var orgNext = orgDue[0];
      var od = U.daysUntil(orgNext.due);
      out.push({ icon: '🏛', text: '组织任务：' + orgNext.title + (od < 0 ? ' 已逾期' : od === 0 ? ' 今天截止' : ' ' + od + ' 天后截止'), tone: od < 0 ? 'urgent' : 'warn', route: 'org' });
    }
    // 组织例会（期末静音期间不提醒）
    var dowOrg = U.toDate(dateKey).getDay();
    if (!orgQuiet) (ZW.state.organizations || []).forEach(function (o) {
      if (o.meetingDay !== '' && o.meetingDay != null && U.num(o.meetingDay) === dowOrg) {
        out.push({ icon: '🗣', text: o.name + ' 今天有例会' + (o.meetingTime ? ' ' + o.meetingTime : ''), tone: '', route: 'org' });
      }
    });
    // 一次性重要活动：即使在静音期也提醒
    (ZW.state.orgEvents || []).forEach(function (ev) {
      if (!ev.date) return;
      var dd = U.diffDays(dateKey, ev.date);
      if (dd >= 0 && dd <= 2) {
        var short = ev.shortTitle || ev.title || '组织活动';
        out.push({ icon: '🎪', text: (dd === 0 ? '今天' : dd === 1 ? '明天' : '后天') + ' ' + short, tone: 'warn', route: 'org' });
      }
    });
    // 周报
    var dow = U.toDate(dateKey).getDay();
    if (dow === 3 && (ZW.state.researchProfile || {}).meeting) {
      out.push({ icon: '🧪', text: '明天组会，今晚花 15 分钟过一遍 3 页（问题、方法、我的评价）', tone: '', route: 'research' });
    }
    if (dow === 0 && !(ZW.state.reports || []).filter(function (r) { return r.type === 'weekly' && r.key === U.weekKey(dateKey); }).length) {
      out.push({ icon: '📊', text: '这周的周报还没生成', tone: '', route: 'reports' });
    }
    // 化妆计划解锁
    var mp = engine.makeupPlanInfo();
    if (mp.unlocked && !mp.active) out.push({ icon: '💄', text: '期末考完啦，化妆 30 天计划可以启动', tone: '', route: 'style' });
    // 饮水
    var water = U.num((ZW.state.water.log || {})[dateKey]);
    var target = U.num(ZW.state.water.target, 2000);
    var hour = new Date().getHours();
    if (water > 0 && water < target && hour >= 18) out.push({ icon: '💧', text: '今天还差 ' + Math.max(0, target - water) + 'ml 水', tone: '', route: 'body' });
    // 采购清单
    var shopping = (ZW.state.shopping || []).filter(function (s) { return !s.done; });
    if (shopping.length) out.push({ icon: '🛒', text: '采购清单还有 ' + shopping.length + ' 项', tone: '', route: 'stuff' });
    var toneRank = { urgent: 0, warn: 1, '': 2 };
    out.sort(function (a, b) { return (toneRank[a.tone] == null ? 2 : toneRank[a.tone]) - (toneRank[b.tone] == null ? 2 : toneRank[b.tone]); });
    return out.slice(0, 10);
  };

  /* ============================ 统计 ============================ */
  engine.studyMinutes = function (dateKey) {
    return U.sum((ZW.state.studyLog || []).filter(function (e) { return e.date === dateKey; }), function (e) { return U.num(e.minutes); });
  };
  engine.studyByExam = function (fromKey, toKey) {
    var map = {};
    (ZW.state.studyLog || []).forEach(function (e) {
      if (e.date < fromKey || e.date > toKey) return;
      var exam = (ZW.state.exams || []).filter(function (x) { return x.id === e.examId; })[0];
      var name = exam ? exam.course : (e.topic || '其他');
      map[name] = (map[name] || 0) + U.num(e.minutes);
    });
    return map;
  };
  engine.moodOf = function (dateKey) {
    var j = (ZW.state.journal || []).filter(function (x) { return x.date === dateKey; })[0];
    return j ? U.num(j.mood) : 0;
  };
  engine.waterOf = function (dateKey) { return U.num((ZW.state.water.log || {})[dateKey]); };
  engine.sleepOf = function (dateKey) {
    var s = (ZW.state.sleepLog || {})[dateKey];
    return s ? U.num(s.hours) : 0;
  };
  engine.weightLatest = function () {
    var arr = (ZW.state.metrics || []).slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; });
    return arr.length ? arr[arr.length - 1] : null;
  };
  engine.moneySummary = function (fromKey, toKey) {
    var income = 0, expense = 0, saved = 0;
    (ZW.state.moneyLog || []).forEach(function (t) {
      if (t.date < fromKey || t.date > toKey) return;
      var amt = U.num(t.amount);
      if (t.type === '收入') income += amt;
      else if (t.type === '支出') expense += amt;
      else if (t.type === '存钱') saved += amt;
    });
    return { income: income, expense: expense, saved: saved };
  };
  engine.exerciseKcal = function (dateKey) {
    var weight = engine.weightLatest();
    var kg = weight ? U.num(weight.weight, 55) : 55;
    var MET = { 跑步: 8, 快走: 4, 走路: 3.5, 跳绳: 10, 骑行: 6, 游泳: 6, 羽毛球: 5.5, 瑜伽: 2.5, 拉伸: 2.3, 力量训练: 4.5, 舞蹈: 5, 其他: 4 };
    return Math.round(U.sum((ZW.state.exercise || []).filter(function (x) { return x.date === dateKey; }), function (x) {
      var met = MET[x.type] || 4;
      return met * kg * (U.num(x.minutes) / 60);
    }));
  };
  engine.intakeKcal = function (dateKey) {
    return Math.round(U.sum((ZW.state.diet.log || {})[dateKey] || [], function (m) { return U.num(m.kcal); }));
  };
  engine.calorie = function (dateKey) {
    var w = engine.weightLatest();
    var p = ZW.state.profile;
    var kg = w ? U.num(w.weight, 55) : 55;
    var age = U.ageFromBirthday(p.birthday) || 20;
    var h = U.num(p.height, 0);
    var bmr = h > 100 ? Math.round(10 * kg + 6.25 * h - 5 * age - 161) : Math.round(22 * kg + 240);
    var baseBurn = Math.round(bmr * 1.35);
    var exercise = engine.exerciseKcal(dateKey);
    var intake = engine.intakeKcal(dateKey);
    var target = U.num(ZW.state.diet.target, 1700);
    return { bmr: bmr, baseBurn: baseBurn, exercise: exercise, intake: intake, target: target, balance: intake - baseBurn - exercise, gap: target - intake };
  };
  engine.streak = function (dateKey, checkFn) {
    var d = dateKey || U.todayKey(), n = 0;
    for (var i = 0; i < 400; i++) {
      var key = U.addDaysKey(d, -i);
      if (checkFn(key)) n++;
      else if (i > 0) break;
      else {
        // 今天还没完成不算断
        continue;
      }
    }
    return n;
  };

  /* ============================ 报告 ============================ */
  function rangeReports(type, key) {
    var start, end, label;
    if (type === 'weekly') {
      start = U.weekKey(key);
      end = U.addDaysKey(start, 6);
      label = U.fmtMD(U.toDate(start)) + ' – ' + U.fmtMD(U.toDate(end));
    } else {
      var d = U.toDate(key);
      start = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-01';
      var last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      end = U.dayKey(last);
      label = d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月';
    }
    return { start: start, end: end, label: label };
  }
  engine.report = function (type, key) {
    var today = U.todayKey();
    var range = rangeReports(type, key || today);
    var start = range.start, end = U.diffDays(range.end, today) < 0 ? range.end : range.end;
    var days = [];
    var n = U.diffDays(start, end) + 1;
    for (var i = 0; i < n; i++) {
      var k = U.addDaysKey(start, i);
      if (k > today) break;
      days.push(k);
    }
    var prevStart = type === 'weekly' ? U.addDaysKey(start, -7) : null;
    var prevEnd = type === 'weekly' ? U.addDaysKey(start, -1) : null;

    var focusByDay = days.map(function (k) { return engine.studyMinutes(k); });
    var focusTotal = U.sum(focusByDay);
    var moodByDay = days.map(function (k) { return engine.moodOf(k); });
    var moods = moodByDay.filter(function (m) { return m > 0; });
    var waterByDay = days.map(function (k) { return engine.waterOf(k); });
    var waterTarget = U.num(ZW.state.water.target, 2000);
    var waterHit = days.filter(function (k) { return engine.waterOf(k) >= waterTarget; }).length;
    var sleepByDay = days.map(function (k) { return engine.sleepOf(k); });
    var sleeps = sleepByDay.filter(function (s) { return s > 0; });
    var exerciseDays = days.filter(function (k) {
      return (ZW.state.exercise || []).some(function (x) { return x.date === k; });
    });
    var exerciseMin = U.sum((ZW.state.exercise || []).filter(function (x) { return x.date >= start && x.date <= end; }), function (x) { return U.num(x.minutes); });
    var plans = days.map(function (k) { return ZW.state.plans[k]; }).filter(Boolean);
    var tasks = flatten(plans.map(function (p) { return (p.blocks || []).filter(function (b) { return b.cat !== 'routine' && b.cat !== 'reward'; }); }));
    var doneTasks = tasks.filter(function (b) { return b.done; });
    var checkinRates = days.map(function (k) {
      var log = (ZW.state.checkins.log || {})[k] || {};
      return (ZW.state.checkins.items || []).filter(function (it) { return log[it.id]; }).length;
    });
    var checkinTotal = U.sum(checkinRates);
    var journalDays = days.filter(function (k) { return (ZW.state.journal || []).some(function (j) { return j.date === k; }); }).length;
    var photoCount = (ZW.state.photos || []).filter(function (p) { return p.date >= start && p.date <= end; }).length;
    var pushRead = 0, pushTotal = 0;
    days.forEach(function (k) {
      (ZW.state.pushLog[k] || []).forEach(function (p) { pushTotal++; if (p.read) pushRead++; });
    });
    var todosDone = (ZW.state.todos || []).filter(function (t) { return t.done && t.doneAt && t.doneAt.slice(0, 10) >= start && t.doneAt.slice(0, 10) <= end; }).length;
    var money = engine.moneySummary(start, end);
    var byExam = engine.studyByExam(start, end);
    var byExamItems = Object.keys(byExam).map(function (k) { return { label: k, value: byExam[k], display: Math.round(byExam[k]) + '′' }; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
    var weights = (ZW.state.metrics || []).filter(function (m) { return m.date >= start && m.date <= end && U.num(m.weight) > 0; });
    var firstWeight = weights.length ? U.num(weights[0].weight) : 0;
    var lastWeight = weights.length ? U.num(weights[weights.length - 1].weight) : 0;

    var completion = tasks.length ? Math.round(doneTasks.length / tasks.length * 100) : 0;
    var avgMood = moods.length ? U.round(U.sum(moods) / moods.length, 1) : 0;
    var avgSleep = sleeps.length ? U.round(U.sum(sleeps) / sleeps.length, 1) : 0;
    var bestDayIdx = 0;
    focusByDay.forEach(function (v, i) { if (v > focusByDay[bestDayIdx]) bestDayIdx = i; });
    var text = [];
    if (focusTotal > 0) {
      var topSubject = byExamItems[0] ? byExamItems[0].label : '';
      text.push('这' + (type === 'weekly' ? '周' : '个月') + '你把约 ' + U.fmtMinutes(focusTotal) + ' 放在学习上' + (topSubject ? '，其中《' + topSubject + '》占得最多' : '') + '。');
    } else {
      text.push('这' + (type === 'weekly' ? '周' : '个月') + '还没有记录学习时长，可以先从「完成一个 25 分钟的小块」开始。');
    }
    if (tasks.length) text.push('计划完成率 ' + completion + '%（' + doneTasks.length + '/' + tasks.length + ' 件非日常任务），' + (completion >= 80 ? '执行得很稳，继续保持这个节奏。' : completion >= 50 ? '完成了一半以上，说明计划量基本合适，下周可以再稳一点。' : '完成率偏低，可能是计划排太满，建议把每天硬任务减到 3 件以内。'));
    if (type === 'weekly' && prevStart) {
      var prevFocus = U.sum(days.map(function (k, i) { return engine.studyMinutes(U.addDaysKey(k, -7)); }), function (x) { return x; });
      if (prevFocus > 0) text.push('和上周相比，专注时长' + (focusTotal >= prevFocus ? '多了 ' + U.fmtMinutes(focusTotal - prevFocus) : '少了 ' + U.fmtMinutes(prevFocus - focusTotal)) + '。');
    }
    if (waterHit || exerciseMin) text.push('身体方面：饮水达标 ' + waterHit + ' 天，运动 ' + exerciseDays.length + ' 次共 ' + exerciseMin + ' 分钟' + (avgSleep ? '，平均睡眠 ' + avgSleep + ' 小时' : '') + '。');
    if (avgMood) text.push('心情平均 ' + avgMood + '/5' + (avgMood >= 3.8 ? '，整体状态不错。' : '，有点辛苦，记得给自己留一点缓冲。'));
    if (money.expense || money.saved) text.push('钱：支出 ' + U.fmtMoney(money.expense) + '，收入 ' + U.fmtMoney(money.income) + '，存下 ' + U.fmtMoney(money.saved) + '。');
    if (photoCount || journalDays) text.push('生活：拍了 ' + photoCount + ' 张照片，写了 ' + journalDays + ' 篇复盘' + (pushTotal ? '，读了 ' + pushRead + ' 条每日推送' : '') + '。');
    if (weights.length >= 2) {
      var delta = U.round(lastWeight - firstWeight, 1);
      text.push('体重从 ' + firstWeight + ' 变到 ' + lastWeight + ' kg（' + (delta > 0 ? '+' : '') + delta + '）。');
    }

    var highlights = [];
    if (focusTotal > 0) highlights.push({ label: '最专注的一天', text: U.fmtMD(days[bestDayIdx]) + '，' + U.fmtMinutes(focusByDay[bestDayIdx]) });
    if (tasks.length) highlights.push({ label: '完成率', text: completion + '%（' + doneTasks.length + '/' + tasks.length + '）' });
    if (avgMood) highlights.push({ label: '平均心情', text: avgMood + ' / 5' });
    if (photoCount) highlights.push({ label: '记录生活', text: photoCount + ' 张照片' });
    if (waterHit) highlights.push({ label: '喝水达标', text: waterHit + ' 天' });
    if (exerciseDays.length) highlights.push({ label: '运动', text: exerciseDays.length + ' 次 / ' + exerciseMin + ' 分钟' });

    var suggestions = [];
    if (completion && completion < 60) suggestions.push('把明天计划里的硬任务砍掉 1 件，先保证完成率回到 70% 以上。');
    if (waterHit < Math.ceil(days.length * 0.6)) suggestions.push('饮水没达标的日子偏多，试着在书桌上放一只有刻度的杯子。');
    if (!exerciseDays.length) suggestions.push('这' + (type === 'weekly' ? '周' : '个月') + '还没运动，选一天散 20 分钟也算。');
    if (journalDays < days.length * 0.4) suggestions.push('复盘写得少，睡前 3 行也算，记录会让你看清自己在往前走。');
    if (byExamItems.length) suggestions.push('接下来优先补《' + byExamItems[byExamItems.length - 1].label + '》这类投入偏少的科目，别只复习喜欢的。');
    if (engine.examsUpcoming().length) {
      var nx = engine.examsUpcoming()[0];
      suggestions.push('下一场是《' + nx.course + '》（' + U.relDay(nx.date) + '），这周把它排进每天的第一块。');
    }
    if (!suggestions.length) suggestions.push('保持现在的节奏，给下周留一件期待的事。');

    var life = LIFE();
    var quote = life && life.quotes && life.quotes.length ? life.quotes[U.dayOfYear(U.toDate(end)) % life.quotes.length] : null;
    var saved = (ZW.state.reports || []).filter(function (r) { return r.type === type && r.key === (type === 'weekly' ? start : U.monthKey(U.toDate(start))); })[0];

    return {
      type: type, key: type === 'weekly' ? start : U.monthKey(U.toDate(start)),
      label: range.label, start: start, end: end, days: days.length,
      stats: {
        focusTotal: focusTotal, completion: completion, doneTasks: doneTasks.length, tasks: tasks.length,
        waterHit: waterHit, waterDays: days.length, exerciseDays: exerciseDays.length, exerciseMin: exerciseMin,
        avgMood: avgMood, avgSleep: avgSleep, photoCount: photoCount, journalDays: journalDays,
        pushRead: pushRead, pushTotal: pushTotal, todosDone: todosDone,
        checkinTotal: checkinTotal, money: money,
        weightFrom: firstWeight, weightTo: lastWeight,
        byExam: byExamItems
      },
      charts: {
        focusByDay: focusByDay, focusLabels: days.map(function (k) { return U.fmtShort(k); }),
        moodByDay: moodByDay, waterByDay: waterByDay, sleepByDay: sleepByDay,
        byExam: byExamItems, prevFocus: type === 'weekly' && prevStart ? U.sum(days.map(function (k) { return engine.studyMinutes(U.addDaysKey(k, -7)); }), function (x) { return x; }) : 0
      },
      text: text, highlights: highlights, suggestions: suggestions,
      quote: quote,
      note: saved ? saved.note : '',
      saved: !!saved,
      generatedAt: new Date().toISOString()
    };
  };

  engine.saveReport = function (report, note) {
    var key = report.key;
    var existing = (ZW.state.reports || []).filter(function (r) { return r.type === report.type && r.key === key; })[0];
    if (existing) {
      existing.data = report; existing.note = note == null ? existing.note : note; existing.updatedAt = new Date().toISOString();
    } else {
      ZW.state.reports.push({
        id: U.uid('report'), type: report.type, key: key, label: report.label,
        data: report, note: note || '', createdAt: new Date().toISOString()
      });
    }
    ZW.save(true);
    return true;
  };

  /* ============================ 综合提示 ============================ */
  engine.insights = function (dateKey) {
    dateKey = dateKey || U.todayKey();
    var out = [];
    var mp = engine.makeupPlanInfo();
    var stats = engine.examStats();
    if (stats.next) out.push('距离《' + stats.next.course + '》还有 ' + U.daysUntil(stats.next.date) + ' 天，今天先啃最不稳的那块。');
    var plan = ZW.state.plans[dateKey];
    var prog = engine.planProgress(dateKey);
    if (plan && prog.total) out.push('今日计划完成 ' + prog.done + '/' + prog.total + ' 件，节奏' + (prog.pct >= 80 ? '很棒' : prog.pct >= 40 ? '还行' : '刚开始，先做最小的那件'));
    if (mp.unlocked) out.push('期末结束啦，化妆计划可以开始了');
    else out.push(mp.label + '，到时候我提醒你');
    var cy = engine.cycle(dateKey);
    if (cy.known) out.push('今天在' + cy.phase + '第 ' + cy.dayInCycle + ' 天');
    return out.slice(0, 3);
  };

  /* ============================ 近 7 天速览 ============================ */
  engine.weekGlance = function (dateKey) {
    var end = dateKey || U.todayKey();
    var days = [];
    for (var i = 6; i >= 0; i--) days.push(U.addDaysKey(end, -i));
    return days.map(function (k) {
      return {
        key: k, label: U.weekdayCN(k), md: U.fmtMD(k),
        focus: engine.studyMinutes(k),
        water: engine.waterOf(k),
        mood: engine.moodOf(k),
        done: engine.planProgress(k).done,
        total: engine.planProgress(k).total
      };
    });
  };

})(typeof window !== 'undefined' ? window : globalThis);

