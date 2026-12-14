/* ==========================================================================
   心妍的工作台 · 日历 / 重要日子
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, cal = ZW.calendar;
  var viewYM = '';
  var selectedDate = '';
  var TYPE_OPTIONS = ['生日', '纪念日', '考试', '答辩', '汇报', '节日', '出行', '其他'];

  function esc(s) { return ui.esc(s); }
  function todayKey() { return U.todayKey(); }
  function monthOf(dateKey) { return String(dateKey || todayKey()).slice(0, 7); }
  function ymLabel(ym) {
    var p = ym.split('-');
    return p[0] + ' 年 ' + U.num(p[1]) + ' 月';
  }
  function addMonth(ym, n) {
    var p = ym.split('-');
    var d = new Date(U.num(p[0]), U.num(p[1]) - 1 + n, 1);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
  }
  function monthDays(ym) {
    var p = ym.split('-'), y = U.num(p[0]), m = U.num(p[1]);
    var first = new Date(y, m - 1, 1);
    var days = new Date(y, m, 0).getDate();
    var offset = (first.getDay() + 6) % 7; // 周一开头
    var cells = [];
    for (var i = 0; i < offset; i++) cells.push(null);
    for (var d = 1; d <= days; d++) cells.push(y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2));
    return cells;
  }
  function countdownLabel(x) {
    if (x.days === 0) return '今天';
    if (x.days === 1) return '明天';
    if (x.days === 2) return '后天';
    return '还有 ' + x.days + ' 天';
  }
  function eventLine(x, editable) {
    return '<div class="cal-item"><div class="cal-ico">' + esc(x.emoji || '📌') + '</div>' +
      '<div class="cal-main"><div class="cal-title">' + esc(x.title) + ' <span class="tag ' + (x.type === '节日' || x.type === '节气' ? 'gold' : 'grey') + '">' + esc(x.type || '其他') + '</span></div>' +
      '<div class="cal-sub">' + U.fmtMD(x.date) + ' · ' + countdownLabel(x) + (x.note ? ' · ' + esc(x.note) : '') + '</div>' +
      (x.days <= (x.leadDays || 7) ? '<div class="cal-tip">💡 ' + esc(x.suggestion) + '</div>' : '') + '</div>' +
      (editable && x.id ? '<div class="row gap-4"><button class="icon-btn" data-edit-day="' + x.id + '" title="编辑">✎</button><button class="icon-btn danger" data-del-day="' + x.id + '" title="删除">✕</button></div>' : '') +
      '</div>';
  }

  function render(el) {
    if (!viewYM) viewYM = monthOf(todayKey());
    if (!selectedDate) selectedDate = todayKey();
    var holidays = cal.upcoming(400, viewYM + '-01');
    var dayMap = {};
    holidays.forEach(function (x) { if (x.date.slice(0, 7) === viewYM) (dayMap[x.date] = dayMap[x.date] || []).push(x); });
    var cells = monthDays(viewYM);
    var dows = ['一', '二', '三', '四', '五', '六', '日'];
    var grid = cells.map(function (k) {
      if (!k) return '<div class="cal-cell is-blank"></div>';
      var list = dayMap[k] || [];
      var isToday = k === todayKey();
      var isSel = k === selectedDate;
      var d = U.num(k.slice(8));
      return '<button class="cal-cell' + (isToday ? ' is-today' : '') + (isSel ? ' is-sel' : '') + '" data-cal-day="' + k + '">' +
        '<span class="cal-num">' + d + '</span>' +
        (list.length ? '<span class="cal-dots">' + list.slice(0, 3).map(function (x) { return '<i class="cal-dot ' + (x.type === '节日' || x.type === '节气' ? 'is-holiday' : '') + '"></i>'; }).join('') + '</span>' : '') +
        '<span class="cal-cell-title">' + (list[0] ? esc(list[0].title) : '') + (list.length > 1 ? ' +' + (list.length - 1) : '') + '</span></button>';
    }).join('');
    var upcoming = cal.upcoming(8);
    var selected = cal.upcoming(50, selectedDate).filter(function (x) { return x.date === selectedDate; });
    var next = upcoming[0];
    var within30 = upcoming.filter(function (x) { return x.days <= 30; }).length;
    var customCount = (ZW.state.importantDays || []).length;

    el.innerHTML = '<div class="page">' +
      ui.pageHead({
        icon: '🗓', title: '日历',
        desc: '重要的日子、节日和倒计时；对小助手说“12月20日答辩”“三天后妈妈生日”就会记到这里',
        actions: '<button class="btn btn-sm btn-primary" data-add-day>＋ 记一个日子</button>'
      }) +
      ui.stats([
        { label: '最近一个', value: next ? next.days : '—', unit: next ? '天' : '', icon: next ? next.emoji : '⏳', tone: 'brand', hint: next ? next.title + ' · ' + U.fmtMD(next.date) : '还没有' },
        { label: '未来 30 天', value: within30, unit: '个', icon: '📌', tone: 'mint', hint: '含节日' },
        { label: '我记的日子', value: customCount, unit: '个', icon: '✍️', tone: 'rose', hint: '可编辑 / 删除' },
        { label: '今天的日子', value: cal.onDate(todayKey()).length, unit: '个', icon: '✨', tone: 'gold', hint: '今天' }
      ]) +
      '<div class="grid grid-2 cal-layout">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📅 ' + ymLabel(viewYM) + '</div><div class="card-sub">点日期查看当天；点右上角记一个日子</div></div>' +
      '<div class="row gap-4"><button class="btn btn-sm btn-ghost" data-cal-prev>←</button><button class="btn btn-sm btn-soft" data-cal-today>今天</button><button class="btn btn-sm btn-ghost" data-cal-next>→</button></div></div>' +
      '<div class="card-body"><div class="cal-grid">' + dows.map(function (d) { return '<div class="cal-dow">' + d + '</div>'; }).join('') + grid + '</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">' + U.fmtMD(selectedDate) + ' ' + U.weekdayCN(selectedDate) + '</div><div class="card-sub">' + (selectedDate === todayKey() ? '今天' : '这一天') + '的安排</div></div><button class="btn btn-sm btn-soft" data-add-day="' + selectedDate + '">＋ 加日子</button></div><div class="card-body">' +
      (selected.length ? selected.map(function (x) { return eventLine(x, x.id); }).join('') : '<div class="empty-inline">这一天还没有记事情。节日和你的重要日子会显示在这里。</div>') +
      '<div class="hint mt-8">节日日期来自官方历法，不含调休；自定义的日子只存在本机，开启云同步后会加密同步。</div></div></section>' +
      '</div>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">⏳ 最近的重要日子</div><div class="card-sub">最近的 ' + upcoming.length + ' 个，含节日和自定义</div></div></div><div class="card-body">' +
      (upcoming.length ? upcoming.map(function (x) { return eventLine(x, x.id); }).join('') : '<div class="empty-inline">还没有临近的日子。</div>') +
      '</div></section></div>';
    bind(el);
  }

  function openAdd(date) {
    var fields = [
      { key: 'date', label: '日期', type: 'date', required: true, defaultValue: date || selectedDate || todayKey() },
      { key: 'title', label: '是什么日子', required: true, placeholder: '例：妈妈生日 / 电路期末考 / 组会汇报' },
      { key: 'type', label: '类型', type: 'select', options: TYPE_OPTIONS, defaultValue: '其他' },
      { key: 'leadDays', label: '提前提醒', type: 'number', defaultValue: 3, min: 0, max: 60, unit: '天' },
      { key: 'repeatYearly', label: '每年重复', type: 'check', checkLabel: '每年都提醒（生日、纪念日）' },
      { key: 'note', label: '备注', type: 'textarea', rows: 2, placeholder: '可不填；例如要准备什么' }
    ];
    ui.formModal({
      title: '记一个重要的日子', fields: fields, submitText: '保存',
      onSubmit: function (v) {
        try {
          cal.add(v);
          selectedDate = v.date;
          viewYM = monthOf(v.date);
          ui.toast('记到日历了', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        } catch (e) { ui.toast(e.message, { type: 'warn' }); }
      }
    });
  }

  function openEdit(id) {
    var item = (ZW.state.importantDays || []).filter(function (x) { return x.id === id; })[0];
    if (!item) return;
    ui.formModal({
      title: '编辑这个日子',
      values: item,
      fields: [
        { key: 'date', label: '日期', type: 'date', required: true },
        { key: 'title', label: '是什么日子', required: true },
        { key: 'type', label: '类型', type: 'select', options: TYPE_OPTIONS },
        { key: 'leadDays', label: '提前提醒', type: 'number', defaultValue: 3, min: 0, max: 60, unit: '天' },
        { key: 'repeatYearly', label: '每年重复', type: 'check', checkLabel: '每年都提醒' },
        { key: 'note', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        cal.edit(id, v);
        selectedDate = v.date; viewYM = monthOf(v.date);
        ui.toast('改好了', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-cal-prev]', 'click', function () { viewYM = addMonth(viewYM, -1); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-cal-next]', 'click', function () { viewYM = addMonth(viewYM, 1); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-cal-today]', 'click', function () { viewYM = monthOf(todayKey()); selectedDate = todayKey(); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-cal-day]', 'click', function (ev, t) { selectedDate = t.dataset.calDay; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-add-day]', 'click', function (ev, t) { openAdd(t.dataset.addDay || selectedDate); });
    ui.on(el, '[data-edit-day]', 'click', function (ev, t) { openEdit(t.dataset.editDay); });
    ui.on(el, '[data-del-day]', 'click', function (ev, t) {
      var id = t.dataset.delDay;
      var item = (ZW.state.importantDays || []).filter(function (x) { return x.id === id; })[0];
      ui.deleteConfirm(item ? item.title : '这个日子', function () {
        cal.remove(id);
        ui.toast('删掉了', { type: 'info' });
        ZW.rerender({ keepScroll: true });
      });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'calendar', title: '日历', icon: '🗓', group: '今天', order: 1, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
