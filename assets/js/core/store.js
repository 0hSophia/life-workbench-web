/* ==========================================================================
   心妍的工作台 · 状态与本地持久化
   所有数据只保存在本机浏览器（localStorage + IndexedDB）
   ========================================================================== */
(function (global) {
  'use strict';

  var ZW = global.ZW = global.ZW || {};
  var STORAGE_KEY = 'xinyan.workbench.v1';
  var SCHEMA = 3;

  /* ---------------------------- 工具 ---------------------------- */
  var utils = ZW.utils = {};

  utils.uid = function (prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  };
  utils.clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };
  utils.clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  utils.num = function (v, d) { var n = parseFloat(v); return isFinite(n) ? n : (d == null ? 0 : d); };
  utils.round = function (n, p) { var m = Math.pow(10, p == null ? 1 : p); return Math.round(n * m) / m; };
  utils.sum = function (arr, fn) { return (arr || []).reduce(function (s, x) { return s + (fn ? fn(x) : x) || 0; }, 0); };
  utils.sortBy = function (arr, fn, desc) {
    return (arr || []).slice().sort(function (a, b) {
      var va = fn(a), vb = fn(b);
      if (va === vb) return 0;
      return (va > vb ? 1 : -1) * (desc ? -1 : 1);
    });
  };
  utils.uniq = function (arr) {
    var seen = Object.create(null);
    return (arr || []).filter(function (x) { if (seen[x]) return false; seen[x] = true; return true; });
  };
  utils.groupBy = function (arr, fn) {
    return (arr || []).reduce(function (acc, item) {
      var k = fn(item);
      (acc[k] = acc[k] || []).push(item);
      return acc;
    }, {});
  };

  /* ---------------------------- 日期 ---------------------------- */
  var DAY_MS = 86400000;
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toDate(d) {
    if (d instanceof Date) return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) {
      var p = d.slice(0, 10).split('-').map(Number);
      return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
    }
    if (typeof d === 'number') return new Date(d);
    return new Date();
  }
  utils.toDate = toDate;
  utils.dayKey = function (d) {
    var x = d == null ? new Date() : toDate(d);
    return x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate());
  };
  utils.todayKey = function () { return utils.dayKey(new Date()); };
  utils.nowHM = function (d) {
    var x = d || new Date();
    return pad2(x.getHours()) + ':' + pad2(x.getMinutes());
  };
  utils.parseKey = function (key) { return toDate(key); };
  utils.addDays = function (d, n) {
    var x = toDate(d);
    x.setDate(x.getDate() + n);
    return x;
  };
  utils.addDaysKey = function (key, n) { return utils.dayKey(utils.addDays(key, n)); };
  utils.diffDays = function (from, to) {
    var a = toDate(from), b = toDate(to);
    return Math.round((b - a) / DAY_MS);
  };
  utils.daysUntil = function (key) { return utils.diffDays(utils.todayKey(), key); };
  var WEEK_CN = ['日', '一', '二', '三', '四', '五', '六'];
  utils.weekday = function (d) { return WEEK_CN[toDate(d).getDay()]; };
  utils.weekdayCN = function (d) { return '周' + WEEK_CN[toDate(d).getDay()]; };
  utils.fmtMD = function (d) {
    var x = toDate(d);
    return (x.getMonth() + 1) + '月' + x.getDate() + '日';
  };
  utils.fmtMDNum = function (d) {
    var x = toDate(d);
    return pad2(x.getMonth() + 1) + '.' + pad2(x.getDate());
  };
  utils.fmtDate = function (d) {
    var x = toDate(d);
    return x.getFullYear() + '年' + utils.fmtMD(x);
  };
  utils.fmtShort = function (d) {
    var x = toDate(d);
    return (x.getMonth() + 1) + '/' + x.getDate();
  };
  utils.relDay = function (d) {
    var n = utils.daysUntil(d);
    if (n === 0) return '今天';
    if (n === 1) return '明天';
    if (n === 2) return '后天';
    if (n === -1) return '昨天';
    if (n === -2) return '前天';
    if (n > 0) return n + ' 天后';
    return Math.abs(n) + ' 天前';
  };
  utils.weekKey = function (d) {
    var x = toDate(d);
    var monday = utils.startOfWeek(x, 1);
    return utils.dayKey(monday);
  };
  utils.monthKey = function (d) {
    var x = toDate(d);
    return x.getFullYear() + '-' + pad2(x.getMonth() + 1);
  };
  utils.startOfWeek = function (d, weekStart) {
    var x = toDate(d);
    var ws = weekStart == null ? 1 : weekStart;
    var diff = (x.getDay() - ws + 7) % 7;
    return utils.addDays(x, -diff);
  };
  utils.daysInMonth = function (d) {
    var x = toDate(d);
    return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  };
  utils.dateRange = function (startKey, count) {
    var out = [];
    for (var i = 0; i < count; i++) out.push(utils.addDaysKey(startKey, i));
    return out;
  };
  utils.isWeekend = function (d) {
    var w = toDate(d).getDay();
    return w === 0 || w === 6;
  };
  utils.greeting = function () {
    var h = new Date().getHours();
    if (h < 5) return '夜深了';
    if (h < 9) return '早安';
    if (h < 12) return '上午好';
    if (h < 14) return '午安';
    if (h < 18) return '下午好';
    if (h < 23) return '晚上好';
    return '夜深了';
  };
  utils.fmtMinutes = function (min) {
    min = Math.round(min || 0);
    if (min < 60) return min + ' 分钟';
    var h = Math.floor(min / 60), m = min % 60;
    return h + ' 小时' + (m ? ' ' + m + ' 分' : '');
  };
  utils.fmtMoney = function (n) {
    n = utils.num(n);
    var abs = Math.abs(n);
    var s = abs >= 10000 ? (abs / 10000).toFixed(abs >= 100000 ? 0 : 1) + '万' : abs.toFixed(abs % 1 ? 1 : 0).replace(/\.0$/, '');
    return (n < 0 ? '-' : '') + '¥' + s;
  };
  utils.pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  utils.ageFromBirthday = function (birthday) {
    if (!birthday) return null;
    var b = toDate(birthday), now = new Date();
    var age = now.getFullYear() - b.getFullYear();
    var m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
    return age;
  };
  utils.dayOfYear = function (d) {
    var x = toDate(d);
    var start = new Date(x.getFullYear(), 0, 1, 12);
    return Math.floor((x - start) / DAY_MS) + 1;
  };

  /* ---------------------------- 默认状态 ---------------------------- */
  var DEFAULT_EXAMS = [];

  var DEFAULT_CHECKINS = [
    { id: 'ck-water', name: '喝够 8 杯水', emoji: '💧' },
    { id: 'ck-skincare-am', name: '早间护肤', emoji: '🧴' },
    { id: 'ck-skincare-pm', name: '晚间护肤', emoji: '🌙' },
    { id: 'ck-stretch', name: '拉伸 10 分钟', emoji: '🧘' },
    { id: 'ck-noscreen', name: '睡前 30 分钟不刷手机', emoji: '📵' },
    { id: 'ck-review', name: '睡前 5 分钟复盘', emoji: '📝' },
    { id: 'ck-english', name: '英语 / 文献 10 分钟', emoji: '📖' }
  ];

  var TIMETABLE_SEED = [];

  function makeDefaults() {
    var now = new Date();
    return {
      schema: SCHEMA,
      meta: {
        app: '心妍的工作台',
        version: '1.1.0',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        seededExams: true,
        seededHabits: true,
        orgV2: false,
        careerV3: false,
        petV4: false
      },
      profile: {
        name: '心妍',
        fullName: '',
        birthday: '',
        birthTime: '',
        zodiac: '',
        school: '',
        major: '',
        grade: '',
        lab: '',
        labPI: '',
        internship: '',
        wake: '07:30',
        sleep: '23:30',
        internshipDays: [],
        height: 0,
        goals: [],
        partner: { name: '', since: '', birthday: '', note: '' },
        privacyAck: false,
        setupDone: false,
        examMode: false
      },
      settings: {
        accent: 'violet',
        intensity: 'standard',
        pushAt: '08:00',
        aiMode: 'builtin',
        apiBase: '',
        apiKey: '',
        orgQuietUntil: '',
        semesterStart: '',
        lockEnabled: false,
        lockSalt: '',
        lockHash: '',
        syncToken: '',
        syncGistId: '',
        syncAuto: false,
        lastPushAt: '',
        lastSyncAt: '',
        modules: { pet: true },
        showLunar: false
      },
      exams: DEFAULT_EXAMS.map(function (e) { return utils.clone(e); }),
      timetable: TIMETABLE_SEED.map(function (t) { return utils.clone(t); }),
      studyLog: [],
      mistakes: [],
      todos: [],
      plans: {},
      planBusy: {},
      importantDays: [],
      assistant: { messages: [] },
      done: {},
      extraTasks: {},
      checkins: { items: DEFAULT_CHECKINS.map(function (c) { return utils.clone(c); }), log: {} },
      water: { target: 2000, log: {} },
      diet: { target: 1700, log: {} },
      exercise: [],
      sleepLog: {},
      metrics: [],
      cycles: [],
      papers: [],
      researchLog: [],
      internships: [],
      career: {},
      researchProfile: {},
      projects: [],
      roadmapDone: {},
      skills: [],
      skillNotes: [],
      organizations: [{
        id: 'org-redcross',
        name: '某高校学生组织学生分会',
        role: '外联部部长',
        emoji: '❤️',
        meetingDay: 2,
        meetingTime: '22:00–23:30',
        place: '',
        leader: '',
        members: '',
        note: '外联部部长。每两周一次周二例会（22:00–23:30）；12/15 是本学期最后一次例会，与组织部联合团建。会长提醒：期末周别给部员太大压力。'
      }],
      orgTasks: [],
      orgMeetings: [],
      orgEvents: [],
      outfits: [],
      makeupTutorials: [],
      makeupProducts: [],
      skincare: [],
      makeupPlan: { active: false, startDate: '' },
      photos: [],
      moneyGoals: [],
      moneyLog: [],
      stuff: [],
      shopping: [],
      consumables: [],
      family: [],
      friends: [],
      anniversaries: [],
      gifts: [],
      wishlist: [],
      pets: [{
        id: 'pet-niuniu',
        name: '狗狗',
        species: '狗',
        breed: '小黑狗',
        location: '江西老家',
        caregiver: '妈妈',
        withMe: false,
        homeNote: '现在由妈妈在江西老家带，我在深圳上学。',
        birthday: '',
        ageText: '一岁多',
        adoptDate: '',
        weight: '',
        weights: [],
        dewormIn: [],
        dewormOut: [],
        vaccines: [],
        foodOpen: [],
        litter: [],
        notes: [],
        vet: '',
        food: '',
        allergies: '',
        photoId: ''
      }],
      moodMoments: [],
      journal: [],
      reflections: [],
      reports: [],
      fortuneNonce: {},
      fortuneCache: {},
      pushLog: {},
      savedPushes: [],
      ui: { lastRoute: 'today' }
    };
  }

  function mergeDefaults(defaults, loaded) {
    if (!loaded || typeof loaded !== 'object') return defaults;
    var out = Array.isArray(defaults) ? (Array.isArray(loaded) ? loaded.slice() : defaults.slice()) : {};
    if (!Array.isArray(defaults)) {
      Object.keys(defaults).forEach(function (k) { out[k] = defaults[k]; });
    }
    Object.keys(loaded).forEach(function (k) {
      var dv = defaults[k], lv = loaded[k];
      if (Array.isArray(dv)) {
        out[k] = Array.isArray(lv) ? lv : dv;
      } else if (dv && typeof dv === 'object' && lv && typeof lv === 'object' && !Array.isArray(lv)) {
        out[k] = mergeDefaults(dv, lv);
      } else if (lv !== undefined) {
        out[k] = lv;
      }
    });
    return out;
  }

  /* ---------------------------- 读取 ---------------------------- */
  function safeParse(str) {
    try { return JSON.parse(str); } catch (e) { return null; }
  }
  function loadState() {
    var defaults = makeDefaults();
    var raw = null;
    try { raw = global.localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (!raw) return { state: defaults, fresh: true };
    var parsed = safeParse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: defaults, fresh: true };
    var merged = mergeDefaults(defaults, parsed);
    merged.schema = SCHEMA;
    return { state: merged, fresh: false };
  }

  var loaded = loadState();
  ZW.state = loaded.state;
  ZW.isFresh = loaded.fresh;

  /* ---------------------------- 事件 ---------------------------- */
  var listeners = [];
  ZW.bus = {
    on: function (fn) { listeners.push(fn); return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; },
    emit: function (type, detail) {
      listeners.slice().forEach(function (fn) {
        try { fn(type, detail); } catch (e) { console.error('[bus]', e); }
      });
    }
  };

  /* ---------------------------- 保存 ---------------------------- */
  var saveTimer = null, pending = false, quotaWarned = false;
  function writeNow() {
    pending = false;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    ZW.state.meta.updatedAt = new Date().toISOString();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(ZW.state));
      if (quotaWarned) { quotaWarned = false; }
      ZW.bus.emit('saved');
    } catch (e) {
      console.error('[save]', e);
      if (!quotaWarned) {
        quotaWarned = true;
        if (ZW.ui && ZW.ui.toast) ZW.ui.toast('本地存储空间不足，建议到设置里导出备份并清理照片', { type: 'warn', duration: 6000 });
      }
    }
  }
  ZW.save = function (immediate) {
    if (immediate) { writeNow(); return; }
    pending = true;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 180);
  };
  ZW.saveNow = writeNow;
  ZW.commit = function (fn) {
    var r = fn(ZW.state);
    ZW.save();
    ZW.bus.emit('change', r);
    return r;
  };
  global.addEventListener('pagehide', function () { if (pending) writeNow(); });
  global.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && pending) writeNow(); });

  /* ---------------------------- 重置 / 导入导出 ---------------------------- */
  ZW.resetAll = function (keepProfile) {
    var profile = ZW.state.profile;
    var next = makeDefaults();
    if (keepProfile) {
      next.profile = mergeDefaults(next.profile, profile);
      next.profile.privacyAck = true;
      next.profile.setupDone = true;
    }
    ZW.state = next;
    writeNow();
    ZW.bus.emit('change', { reason: 'reset' });
  };

  ZW.exportData = function () {
    return {
      app: 'xinyan-workbench',
      version: ZW.state.meta.version,
      schema: ZW.state.schema,
      exportedAt: new Date().toISOString(),
      state: (function () { var st = JSON.parse(JSON.stringify(ZW.state)); if (st.settings) { delete st.settings.syncToken; delete st.settings.syncGistId; delete st.settings.lockEnabled; delete st.settings.lockSalt; delete st.settings.lockHash; } return st; })()
    };
  };

  ZW.importData = function (obj) {
    if (!obj || typeof obj !== 'object') throw new Error('文件内容无法识别');
    var incoming = obj.state || obj.data || (obj.profile ? obj : null);
    if (!incoming || typeof incoming !== 'object') throw new Error('这不是工作台的备份文件');
    var prev = (ZW.state && ZW.state.settings) || {};
    var merged = mergeDefaults(makeDefaults(), incoming);
    merged.schema = SCHEMA;
    merged.settings = merged.settings || {};
    if (prev.syncToken) { merged.settings.syncToken = prev.syncToken; merged.settings.syncGistId = prev.syncGistId || ''; merged.settings.syncAuto = prev.syncAuto; merged.settings.lastPushAt = prev.lastPushAt || ''; merged.settings.lastSyncAt = prev.lastSyncAt || ''; }
    if (prev.lockEnabled && prev.lockHash) { merged.settings.lockEnabled = true; merged.settings.lockSalt = prev.lockSalt; merged.settings.lockHash = prev.lockHash; }
    ZW.state = merged;
    writeNow();
    ZW.bus.emit('change', { reason: 'import' });
    return true;
  };

  /* ---------------------------- 便捷访问 ---------------------------- */
  ZW.get = function (path, dflt) {
    var parts = String(path).split('.');
    var cur = ZW.state;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return dflt;
      cur = cur[parts[i]];
    }
    return cur == null ? dflt : cur;
  };
  ZW.set = function (path, value) {
    var parts = String(path).split('.');
    var cur = ZW.state;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
    ZW.save();
    ZW.bus.emit('change');
    return value;
  };
  ZW.todayPlan = function () { return ZW.state.plans[utils.todayKey()]; };
  ZW.getCheckinLog = function (key) { return ZW.state.checkins.log[key || utils.todayKey()] || {}; };

  /* 新的一天：把上一天未完成的自定义待办保留，其他靠日期键自然隔离 */
  ZW.refreshDaily = function () {
    var today = utils.todayKey();
    if (ZW.state.meta.lastOpenDay !== today) {
      ZW.state.meta.lastOpenDay = today;
      ZW.save();
    }
  };
  ZW.refreshDaily();

  /* 兼容：模块里直接用 ZW.* 的日期工具 */
  Object.keys(utils).forEach(function (k) { if (ZW[k] === undefined) ZW[k] = utils[k]; });
})(typeof window !== 'undefined' ? window : globalThis);



