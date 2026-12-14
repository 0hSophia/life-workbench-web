/* ==========================================================================
   心妍的工作台 · 周报与月报
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var tab = 'weekly';
  var offset = 0;
  var reportCache = null;
  function esc(s) { return ui.esc(s); }

  function periodKey() {
    var base = tab === 'weekly' ? U.weekKey(new Date()) : U.monthKey(new Date());
    if (tab === 'weekly') return U.addDaysKey(base, offset * 7);
    var d = new Date();
    var x = new Date(d.getFullYear(), d.getMonth() + offset, 1);
    return U.monthKey(x);
  }
  function getReport() {
    if (reportCache && reportCache.__key === tab + ':' + periodKey()) return reportCache;
    var r = eng.report(tab, periodKey());
    r.__key = tab + ':' + periodKey();
    reportCache = r;
    return r;
  }
  function reportText(r) {
    var lines = [];
    lines.push('心妍的' + (r.type === 'weekly' ? '周报' : '月报') + ' · ' + r.label);
    lines.push('');
    lines.push('【核心数据】');
    lines.push('专注时长：' + U.fmtMinutes(r.stats.focusTotal));
    lines.push('计划完成：' + r.stats.doneTasks + '/' + r.stats.tasks + '（' + r.stats.completion + '%）');
    lines.push('饮水达标：' + r.stats.waterHit + '/' + r.stats.waterDays + ' 天');
    lines.push('运动：' + r.stats.exerciseDays + ' 次 / ' + r.stats.exerciseMin + ' 分钟');
    if (r.stats.avgMood) lines.push('平均心情：' + r.stats.avgMood + '/5');
    if (r.stats.avgSleep) lines.push('平均睡眠：' + r.stats.avgSleep + ' 小时');
    if (r.stats.money.expense) lines.push('支出：' + U.fmtMoney(r.stats.money.expense) + '，存下 ' + U.fmtMoney(r.stats.money.saved));
    lines.push('');
    lines.push('【小结】');
    (r.text || []).forEach(function (t) { lines.push('· ' + t); });
    if (r.highlights && r.highlights.length) {
      lines.push('');
      lines.push('【亮点】');
      r.highlights.forEach(function (h) { lines.push('· ' + h.label + '：' + h.text); });
    }
    lines.push('');
    lines.push('【下' + (r.type === 'weekly' ? '周' : '月') + '建议】');
    (r.suggestions || []).forEach(function (s) { lines.push('· ' + s); });
    return lines.join('\n');
  }

  function renderReport(r) {
    var chartFocus = r.charts.focusByDay;
    var maxFocus = Math.max.apply(null, chartFocus.concat([60]));
    var moodVals = r.charts.moodByDay;
    return '<section class="report-sheet print-target">' +
      '<div class="report-head"><div><div class="report-title">' + (r.type === 'weekly' ? '这一周' : '这个月') + '，心妍</div>' +
      '<div class="report-range">' + esc(r.label) + ' · 生成于 ' + U.fmtMD(new Date()) + (r.saved ? ' · 已保存' : ' · 实时') + '</div></div>' +
      '<div class="right"><div class="tag">' + (r.type === 'weekly' ? 'WEEKLY' : 'MONTHLY') + '</div><div class="hint mt-4">数据只在本机</div></div></div>' +
      ui.stats([
        { label: '专注投入', value: Math.round(r.stats.focusTotal / 6) / 10, unit: 'h', tone: 'brand' },
        { label: '计划完成率', value: r.stats.completion, unit: '%', tone: 'mint', hint: r.stats.doneTasks + '/' + r.stats.tasks + ' 件' },
        { label: '饮水达标', value: r.stats.waterHit + '/' + r.stats.waterDays, unit: '天', tone: 'sky' },
        { label: '平均心情', value: r.stats.avgMood || '—', unit: '/5', tone: 'gold' }
      ]) +
      '<div class="report-block"><h4>📊 每天的专注</h4>' +
      ui.bars(r.charts.focusByDay.map(function (v, i) { return { label: r.charts.focusLabels[i], value: v, display: Math.round(v) }; }), { max: maxFocus, showValue: false, tall: true }) + '</div>' +
      (r.stats.byExam && r.stats.byExam.length ? '<div class="report-block"><h4>📚 时间花在哪些科目</h4>' + ui.hbars(r.stats.byExam) + '</div>' : '') +
      (moodVals.some(Boolean) ? '<div class="report-block"><h4>🌤 心情走势</h4>' + ui.lineChart(moodVals, { labels: r.charts.focusLabels, height: 100, min: 0, max: 5, labelEvery: 2 }) + '</div>' : '') +
      '<div class="report-block"><h4>✍️ 这' + (r.type === 'weekly' ? '周发生了什么' : '个月发生了什么') + '</h4>' +
      (r.text || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      (r.highlights && r.highlights.length ? '<div class="report-block"><h4>✨ 本周亮点</h4><div class="report-highlight">' + r.highlights.map(function (h) { return '<div class="rh"><b>' + esc(h.label) + '</b>' + esc(h.text) + '</div>'; }).join('') + '</div></div>' : '') +
      '<div class="report-block"><h4>🌱 下' + (r.type === 'weekly' ? '周' : '月') + '可以试试</h4><ul>' + (r.suggestions || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      (r.quote ? '<div class="report-quote">“' + esc(r.quote.text) + '”' + (r.quote.from ? ' —— ' + esc(r.quote.from) : '') + '</div>' : '') +
      (r.note ? '<div class="report-block"><h4>💭 我自己的话</h4><p>' + ui.nl2br(r.note) + '</p></div>' : '') +
      '</section>';
  }

  function render(el) {
    var r = getReport();
    var history = (ZW.state.reports || []).slice().sort(function (a, b) { return (a.createdAt || '') < (b.createdAt || '') ? 1 : -1; }).slice(0, 8);
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '📊', title: '周报与月报', desc: '数据自动汇总，不用自己填。生成后可以复制文字、打印成 PDF，也可以存下来给自己看。',
      actions: '<button class="btn btn-sm btn-soft" data-copy-report>复制文字</button><button class="btn btn-sm btn-primary" data-print-report>打印 / 存 PDF</button>'
    }) +
      ui.tabs([{ id: 'weekly', label: '周报', emoji: '🗓' }, { id: 'monthly', label: '月报', emoji: '🌙' }], tab, function (id) { tab = id; offset = 0; reportCache = null; ZW.rerender({ keepScroll: true }); }) +
      '<div class="toolbar no-print"><button class="icon-btn" data-period-prev>‹</button><span class="pill-soft">' + esc(r.label) + '</span><button class="icon-btn" data-period-next>›</button><div class="spacer"></div>' +
      '<button class="btn btn-sm btn-soft" data-save-report>' + (r.saved ? '更新已保存的这份' : '保存本期报告') + '</button>' +
      '<button class="btn btn-sm btn-ghost" data-edit-report-note>＋ 写几句</button></div>' +
      renderReport(r) +
      (history.length ? '<section class="card no-print"><div class="card-head"><div><div class="card-title">📁 已保存的报告</div><div class="card-sub">回头看会很有意思</div></div></div><div class="card-body">' +
        history.map(function (h) {
          return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(h.label || (h.type === 'weekly' ? '周报' : '月报')) + '</div><div class="li-sub">' + new Date(h.createdAt).toLocaleString('zh-CN') + '</div></div>' +
            '<button class="icon-btn" data-view-report="' + h.id + '">↗</button><button class="icon-btn danger" data-del-report="' + h.id + '">✕</button></div>';
        }).join('') + '</div></section>' : '') +
      '</div>';
    bind(el);
  }

  function bind(el) {
    ui.on(el, '[data-period-prev]', 'click', function () { offset--; reportCache = null; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-period-next]', 'click', function () { if (offset < 0) { offset++; reportCache = null; ZW.rerender({ keepScroll: true }); } });
    ui.on(el, '[data-save-report]', 'click', function () {
      var r = getReport();
      eng.saveReport(r, r.note || '');
      reportCache = null;
      ui.toast('报告已保存', { type: 'success' });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-copy-report]', 'click', function () { ui.copy(reportText(getReport())); });
    ui.on(el, '[data-print-report]', 'click', function () { window.print(); });
    ui.on(el, '[data-edit-report-note]', 'click', function () {
      var r = getReport();
      ui.formModal({
        title: '写给自己的几句话',
        values: { note: r.note || '' },
        fields: [{ key: 'note', label: '这个' + (r.type === 'weekly' ? '周' : '月') + '我想说', type: 'textarea', rows: 4 }],
        submitText: '保存到报告',
        onSubmit: function (v) {
          r.note = v.note;
          eng.saveReport(r, v.note);
          reportCache = null;
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-view-report]', 'click', function (ev, t) {
      var h = (ZW.state.reports || []).filter(function (x) { return x.id === t.dataset.viewReport; })[0];
      if (!h) return;
      var data = h.data;
      ui.modal({ title: (h.type === 'weekly' ? '周报' : '月报') + ' · ' + (h.label || ''), body: '<div style="max-height:65vh;overflow:auto">' + renderReport(data) + '</div>', wide: true, footer: [{ label: '关闭', kind: 'btn-primary' }] });
    });
    ui.on(el, '[data-del-report]', 'click', function (ev, t) {
      var id = t.dataset.delReport;
      ui.deleteConfirm('这份报告', function () { ZW.state.reports = ZW.state.reports.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'reports', title: '周报月报', icon: '📊', group: '复盘', order: 16, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
