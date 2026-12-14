/* ==========================================================================
   我的工作台 · 课程表（第 15 周起）
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var viewWeek = 0;

  function esc(s) { return ui.esc(s); }
  function curWeek() { return eng.weekOf(U.todayKey()); }
  function dayNames() { return { 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 0: '周日' }; }
  function allCourses(week) {
    return eng.timetableForWeek(week).slice().sort(function (a, b) {
      return (U.num(a.day) === 0 ? 7 : U.num(a.day)) - (U.num(b.day) === 0 ? 7 : U.num(b.day)) || (a.start < b.start ? -1 : 1);
    });
  }
  function todayWeekday() { return U.toDate(U.todayKey()).getDay(); }
  function nextCourse(courses) {
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes();
    var today = todayWeekday();
    return courses.filter(function (c) {
      return U.num(c.day) === today && U.hmToMin ? false : false;
    })[0] || null;
  }
  function todaysCourses(courses) {
    var d = todayWeekday();
    return courses.filter(function (c) { return U.num(c.day) === d; });
  }
  function courseTime(c) {
    return '<span class="tt-time">' + esc(c.start) + '–' + esc(c.end) + '</span>';
  }
  function courseCard(c, opts) {
    opts = opts || {};
    return '<div class="tt-course' + (c.type === '组会' ? ' is-group' : '') + (opts.today ? ' is-today' : '') + '">' +
      '<div class="tt-course-top">' + courseTime(c) + '<span class="tt-tag">' + esc(c.weeks || '每周') + '</span></div>' +
      '<div class="tt-title">' + esc(c.title) + '</div>' +
      '<div class="tt-place">📍 ' + esc(c.place || '地点未填') + '</div>' +
      (c.teacher ? '<div class="tt-teacher">' + esc(c.teacher) + '</div>' : '') +
      (opts.editable ? '<button class="tt-del" data-del-tt="' + c.id + '" title="删除这节课">✕</button>' : '') +
      '</div>';
  }

  function render(el) {
    var week = viewWeek || curWeek() || 1;
    var courses = allCourses(week);
    var todayCourses = todaysCourses(courses);
    var classes = courses.filter(function (c) { return c.type !== '组会'; });
    var meetings = courses.filter(function (c) { return c.type === '组会'; });
    var range = eng.weekRange(week);
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var next = classes.filter(function (c) { return U.num(c.day) === todayWeekday() && U.num(c.start.split(':')[0]) * 60 + U.num(c.start.split(':')[1]) >= nowMin; })[0] || null;
    var dayMap = {};
    courses.forEach(function (c) { (dayMap[U.num(c.day)] = dayMap[U.num(c.day)] || []).push(c); });
    var names = dayNames();
    var startDate = U.toDate(range.start);
    var days = [1, 2, 3, 4, 5, 6, 0].map(function (d, i) {
      var date = U.addDaysKey(range.start, i);
      var isToday = week === curWeek() && d === todayWeekday();
      var list = dayMap[d] || [];
      return '<div class="tt-day' + (isToday ? ' is-today' : '') + '">' +
        '<div class="tt-day-head"><span>' + names[d] + '</span><span>' + U.fmtMD(date) + (isToday ? ' · 今天' : '') + '</span></div>' +
        '<div class="tt-day-body">' + (list.length ? list.map(function (c) { return courseCard(c, { today: isToday, editable: true }); }).join('') : '<div class="tt-empty-day">没课</div>') + '</div></div>';
    }).join('');

    el.innerHTML = '<div class="page">' +
      ui.pageHead({
        icon: '📅', title: '课程表',
        desc: '2026 秋 · 第 ' + week + ' 周（' + U.fmtMD(range.start) + '–' + U.fmtMD(range.end) + '）· 地点、老师、周次都在这里',
        actions: '<button class="btn btn-sm btn-primary" data-add-tt>＋ 加一节课</button>'
      }) +
      ui.stats([
        { label: '本周课程', value: classes.length, unit: '节', icon: '🏫', tone: 'brand', hint: '第 ' + week + ' 周' },
        { label: '今天课程', value: week === curWeek() ? todayCourses.filter(function (c) { return c.type !== '组会'; }).length : 0, unit: '节', icon: '📌', tone: 'mint', hint: week === curWeek() ? (todayCourses.length ? '含组会' : '今天没课') : '非本周' },
        { label: '下一节', value: next ? next.start : '—', unit: '', icon: '⏰', tone: 'gold', hint: next ? next.title + ' · ' + next.place : '今天课已上完' },
        { label: '组会', value: meetings.length, unit: '次', icon: '🧪', tone: 'rose', hint: '周四 21:00' }
      ]) +
      '<section class="card"><div class="card-head"><div><div class="card-title">📅 周视图</div><div class="card-sub">当前第 ' + curWeek() + ' 周；左右切换会按每门课的周次自动过滤</div></div>' +
      '<div class="tt-week-nav"><button class="btn btn-sm btn-ghost" data-tt-week="-1">← 上一周</button><button class="btn btn-sm btn-soft" data-tt-week="0">回到本周</button><button class="btn btn-sm btn-ghost" data-tt-week="1">下一周 →</button></div></div>' +
      '<div class="card-body"><div class="tt-board">' + days + '</div>' +
      '<div class="hint mt-12">地点写在每节课下面；「周次」是学校课表的周次，单双周会自动判断。期末周（第 17 周起）没有课，计划会自动空出来。</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📋 本周课程清单</div><div class="card-sub">' + courses.length + ' 项固定安排 · 可以直接删掉不上的课</div></div></div><div class="card-body">' +
      (courses.length ? courses.map(function (c) {
        return '<div class="item-row"><div class="item-ico">' + (c.type === '组会' ? '🧪' : '🏫') + '</div><div class="item-main"><div class="item-name">' + esc(c.title) + ' <span class="tag ' + (c.type === '组会' ? 'mint' : 'grey') + '">' + esc(c.type || '课程') + '</span></div>' +
          '<div class="item-sub">' + names[U.num(c.day)] + ' ' + esc(c.start) + '–' + esc(c.end) + ' · 📍 ' + esc(c.place || '地点未填') + (c.teacher ? ' · ' + esc(c.teacher) : '') + ' · ' + esc(c.weeks || '每周') + '</div></div>' +
          '<button class="icon-btn danger" data-del-tt="' + c.id + '">✕</button></div>';
      }).join('') : '<div class="empty-inline">这一周没有课。</div>') +
      '</div></section></div>';
    bind(el);
  }

  function clearFuturePlans() {
    var today = U.todayKey();
    Object.keys(ZW.state.plans || {}).forEach(function (k) { if (k >= today) delete ZW.state.plans[k]; });
  }

  function bind(el) {
    ui.on(el, '[data-tt-week]', 'click', function (ev, t) {
      var d = U.num(t.dataset.ttWeek);
      var cur = viewWeek || curWeek() || 1;
      if (d === 0) viewWeek = curWeek() || 1;
      else viewWeek = Math.max(1, Math.min(20, cur + d));
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-tt]', 'click', function () {
      ui.formModal({
        title: '加一节课 / 固定安排',
        fields: [
          { key: 'title', label: '课程', required: true, placeholder: '例：医学图像处理' },
          { key: 'day', label: '星期', type: 'select', options: [{ value: 1, label: '周一' }, { value: 2, label: '周二' }, { value: 3, label: '周三' }, { value: 4, label: '周四' }, { value: 5, label: '周五' }, { value: 6, label: '周六' }, { value: 0, label: '周日' }], required: true, defaultValue: 1 },
          { key: 'start', label: '开始', type: 'time', required: true, defaultValue: '14:00' },
          { key: 'end', label: '结束', type: 'time', required: true, defaultValue: '15:50' },
          { key: 'place', label: '地点', placeholder: '例：智华楼505机房' },
          { key: 'teacher', label: '老师', placeholder: '可不填' },
          { key: 'weeks', label: '周次', placeholder: '例：1-16 / 1-15单 / 2,6-16双 / 留空=每周' },
          { key: 'type', label: '类型', type: 'select', options: ['课程', '组会', '其他'], defaultValue: '课程' }
        ],
        submitText: '添加',
        onSubmit: function (v) {
          ZW.state.timetable.push(Object.assign({ id: U.uid('tt') }, v));
          clearFuturePlans();
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-del-tt]', 'click', function (ev, t) {
      var id = t.dataset.delTt;
      var c = (ZW.state.timetable || []).filter(function (x) { return x.id === id; })[0];
      ui.deleteConfirm(c ? c.title : '这节课', function () {
        ZW.state.timetable = ZW.state.timetable.filter(function (x) { return x.id !== id; });
        clearFuturePlans();
        ZW.save(true);
        ZW.rerender({ keepScroll: true });
      });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'timetable', title: '课程表', icon: '📅', group: '学业', order: 3, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
