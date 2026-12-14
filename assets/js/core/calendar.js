/* ==========================================================================
   心妍的工作台 · 日历 / 重要日子
   内置节日来自官方历法日期（香港天文台），不含调休；
   自定义的重要日子存在本机，可同步。
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils;
  var cal = ZW.calendar = {};
  var holidayCache = null;

  var LUNAR_MONTH = { '正': 1, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12 };
  var DAY_NUM = { '初一': 1, '初二': 2, '初三': 3, '初四': 4, '初五': 5, '初六': 6, '初七': 7, '初八': 8, '初九': 9, '初十': 10, '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15, '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20, '廿一': 21, '廿二': 22, '廿三': 23, '廿四': 24, '廿五': 25, '廿六': 26, '廿七': 27, '廿八': 28, '廿九': 29, '三十': 30 };
  function lunarParts(l) {
    var m = String(l || '').match(/^(闰)?(正|一|二|三|四|五|六|七|八|九|十|十一|十二)月(.*)$/);
    if (!m) return null;
    return { leap: !!m[1], month: LUNAR_MONTH[m[2]], day: DAY_NUM[m[3]] || 0 };
  }
  function builtinHolidays() {
    if (holidayCache) return holidayCache;
    var A = global.ZWB_ALMANAC;
    var out = [];
    if (!A || !A.days) { holidayCache = out; return out; }
    var gregorian = {
      '01-01': '元旦', '03-08': '妇女节', '05-01': '劳动节', '05-04': '青年节',
      '06-01': '儿童节', '09-10': '教师节', '10-01': '国庆节', '12-25': '圣诞节'
    };
    var lunar = {
      '1-1': '春节', '1-15': '元宵节', '5-5': '端午节', '8-15': '中秋节', '9-9': '重阳节'
    };
    var terms = { '清明': '清明节', '冬至': '冬至' };
    var keys = Object.keys(A.days).sort();
    keys.forEach(function (key) {
      var rec = A.days[key];
      var md = key.slice(5);
      if (gregorian[md]) out.push({ date: key, title: gregorian[md], type: '节日', emoji: '🎉', source: 'builtin' });
      if (rec.t && terms[rec.t]) out.push({ date: key, title: terms[rec.t], type: '节气', emoji: rec.t === '冬至' ? '🍲' : '🌿', source: 'builtin' });
      var lp = lunarParts(rec.l);
      if (lp && !lp.leap) {
        var lk = lp.month + '-' + lp.day;
        if (lunar[lk]) out.push({ date: key, title: lunar[lk], type: '节日', emoji: '🏮', source: 'builtin' });
      }
    });
    // 除夕：每个正月初一的前一天
    keys.forEach(function (key) {
      var rec = A.days[key];
      var lp = lunarParts(rec.l);
      if (lp && !lp.leap && lp.month === 1 && lp.day === 1) {
        var prev = U.addDaysKey(key, -1);
        if (A.days[prev]) out.push({ date: prev, title: '除夕', type: '节日', emoji: '🧧', source: 'builtin' });
      }
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    holidayCache = out;
    return out;
  }

  function list() {
    ZW.state.importantDays = ZW.state.importantDays || [];
    return ZW.state.importantDays;
  }
  function typeEmoji(type) {
    return ({ '生日': '🎂', '纪念日': '💞', '考试': '📝', '答辩': '🎓', '汇报': '📊', '节日': '🎉', '出行': '🚄', '其他': '📌' })[type] || '📌';
  }
  function defaultLead(type) {
    return type === '考试' || type === '答辩' || type === '汇报' ? 7 : type === '生日' || type === '纪念日' ? 3 : 1;
  }
  function suggest(item) {
    var title = item.title || '';
    var type = item.type || '其他';
    if (type === '生日' || /生日/.test(title)) return '要不要准备礼物、蛋糕，或提前打个电话？';
    if (type === '考试' || type === '答辩' || type === '汇报' || /考试|答辩|汇报|面试/.test(title)) return '要不要提前准备材料、PPT、证件，留出复习时间？';
    if (type === '纪念日' || /纪念日|恋爱/.test(title)) return '要不要订个地方、准备一份小礼物？';
    if (type === '出行' || /回家|出发|旅行|机票|高铁/.test(title)) return '要不要先看票、收拾行李？';
    if (type === '节日' || /节|元旦|春节|中秋|端午|圣诞/.test(title)) return '要不要提前给家人或朋友准备一点什么？';
    return '要不要提前准备点什么，或先记下需要带的东西？';
  }
  function decorate(item, date) {
    var d = date || item.date;
    return Object.assign({}, item, {
      date: d,
      emoji: item.emoji || typeEmoji(item.type),
      days: U.daysUntil(d),
      when: U.relDay(d),
      suggestion: item.suggestion || suggest(item)
    });
  }
  function customOccurrences(item) {
    var out = [];
    if (!item || !item.date) return out;
    out.push({ item: item, date: item.date });
    if (item.repeatYearly) {
      var today = U.todayKey();
      var y = U.toDate(today).getFullYear();
      var md = item.date.slice(5);
      for (var yy = y; yy <= y + 2; yy++) {
        var d = yy + '-' + md;
        if (d >= today && d !== item.date) out.push({ item: item, date: d });
      }
    }
    return out;
  }
  cal.holidays = builtinHolidays;
  cal.list = list;
  cal.upcoming = function (limit, fromDate) {
    var from = fromDate || U.todayKey();
    var items = builtinHolidays().map(function (h) { return decorate(h); });
    list().forEach(function (e) {
      customOccurrences(e).forEach(function (o) {
        if (o.date >= from) items.push(decorate(o.item, o.date));
      });
    });
    var seen = {};
    items = items.filter(function (x) {
      if (x.date < from) return false;
      var k = x.date + '|' + x.title;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return items.slice(0, limit || 6);
  };
  cal.onDate = function (dateKey) {
    return cal.upcoming(50, dateKey).filter(function (x) { return x.date === dateKey; });
  };
  cal.add = function (data) {
    var date = data.date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('日期格式不对');
    var title = String(data.title || '').trim();
    if (!title) throw new Error('写一下是什么日子');
    var item = {
      id: U.uid('day'), date: date, title: title,
      type: data.type || '其他', leadDays: U.num(data.leadDays) || defaultLead(data.type),
      note: data.note || '', repeatYearly: !!data.repeatYearly,
      createdAt: new Date().toISOString()
    };
    list().push(item);
    ZW.save();
    return item;
  };
  cal.remove = function (id) {
    ZW.state.importantDays = list().filter(function (x) { return x.id !== id; });
    ZW.save();
  };
  cal.edit = function (id, data) {
    var item = list().filter(function (x) { return x.id === id; })[0];
    if (!item) return null;
    Object.assign(item, data);
    ZW.save();
    return item;
  };
  cal.suggest = suggest;
  cal.decorate = decorate;
  cal.typeEmoji = typeEmoji;
})(typeof window !== 'undefined' ? window : globalThis);
