/* ==========================================================================
   心妍的工作台 · 身体管理
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var tab = 'weight';
  var dietDate = U.todayKey();
  var compareA = '', compareB = '';
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }

  function tabsBar() {
    var water = eng.waterOf(U.todayKey());
    return ui.tabs([
      { id: 'weight', label: '体重围度', emoji: '⚖️' },
      { id: 'water', label: '饮水睡眠', emoji: '💧' },
      { id: 'cycle', label: '生理期', emoji: '🌸' },
      { id: 'diet', label: '饮食热量', emoji: '🍱' },
      { id: 'exercise', label: '运动', emoji: '🏃' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function statsRow() {
    var metrics = (ZW.state.metrics || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var latest = metrics[0];
    var first = metrics[metrics.length - 1];
    var delta = latest && first && latest !== first ? U.round(U.num(latest.weight) - U.num(first.weight), 1) : 0;
    var cy = eng.cycle();
    var water = eng.waterOf(U.todayKey());
    var target = U.num(ZW.state.water.target, 2000);
    var cal = eng.calorie(U.todayKey());
    return ui.stats([
      { label: '最新体重', value: latest ? latest.weight : '—', unit: 'kg', icon: '⚖️', tone: 'brand', hint: latest ? U.fmtMD(latest.date) + ' · 变化 ' + (delta > 0 ? '+' : '') + delta + 'kg' : '还没记录' },
      { label: '腰围', value: latest && latest.waist ? latest.waist : '—', unit: 'cm', icon: '📏', tone: 'rose', hint: latest && latest.hip ? '臀围 ' + latest.hip + 'cm' : '记录一次就有趋势' },
      { label: '今日饮水', value: water, unit: 'ml', icon: '💧', tone: 'mint', hint: '目标 ' + target + 'ml' },
      { label: '热量缺口', value: cal.intake ? (cal.balance <= 0 ? '−' : '+') + Math.abs(cal.balance) : '—', unit: 'kcal', icon: '🔥', tone: 'gold', hint: cal.intake ? '摄入 ' + cal.intake + ' · 消耗 ' + (cal.baseBurn + cal.exercise) : '记录饮食后可算' }
    ]);
  }

  /* ---------------------------- 体重围度 ---------------------------- */
  function weightTab() {
    var metrics = (ZW.state.metrics || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var recent = metrics.slice(-14);
    var labels = recent.map(function (m) { return U.fmtShort(m.date); });
    var values = recent.map(function (m) { return U.num(m.weight); });
    var bodyPhotos = ZW.photos.byModule('body');
    var comparePhotos = bodyPhotos.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var optA = comparePhotos.map(function (p) { return { value: p.id, label: U.fmtMD(p.date) + (p.caption ? ' · ' + p.caption : '') }; });
    var options = function (sel) { return '<option value="">选择一张</option>' + optA.map(function (o) { return '<option value="' + o.value + '"' + (sel === o.value ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join(''); };
    var history = metrics.slice().reverse().slice(0, 14).map(function (m) {
      return '<tr><td>' + U.fmtMD(m.date) + '</td><td class="num">' + (m.weight || '—') + '</td><td class="num">' + (m.waist || '—') + '</td><td class="num">' + (m.hip || '—') + '</td><td class="num">' + (m.chest || '—') + '</td><td class="num">' + (m.thigh || '—') + '</td><td class="num">' + (m.arm || '—') + '</td><td>' + (m.note ? esc(m.note) : '') + '</td><td><button class="icon-btn danger" data-del-metric="' + m.id + '">✕</button></td></tr>';
    }).join('');
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">⚖️ 体重趋势</div><div class="card-sub">每次记录一下，趋势比单次数字重要</div></div><button class="btn btn-sm btn-primary" data-add-metric>＋ 记录</button></div>' +
      '<div class="card-body">' + (values.length >= 2 ? ui.lineChart(values, { labels: labels, height: 130, labelEvery: Math.ceil(labels.length / 5) }) : '<div class="empty-inline">至少记录两次才能画趋势，先称一次吧。</div>') +
      (metrics.length ? '<div class="row wrap gap-8 mt-8"><span class="tag">初始 ' + metrics[0].weight + 'kg</span><span class="tag mint">最新 ' + metrics[metrics.length - 1].weight + 'kg</span></div>' : '') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📷 体态对比</div><div class="card-sub">照片存在本机，可对比不同时期</div></div><button class="btn btn-sm btn-soft" data-add-body-photo>＋ 传照片</button></div>' +
      '<div class="card-body"><div class="compare-grid">' +
      '<div class="compare-cell">' + (compareA ? '<span class="tag">A</span><img data-photo="' + compareA + '" alt="体态照片 A">' : '选择 A 照片') + '</div>' +
      '<div class="compare-cell">' + (compareB ? '<span class="tag">B</span><img data-photo="' + compareB + '" alt="体态照片 B">' : '选择 B 照片') + '</div></div>' +
      '<div class="row gap-8 mt-8"><select class="select input sm" data-compare-a>' + options(compareA) + '</select><select class="select input sm" data-compare-b>' + options(compareB) + '</select></div>' +
      (bodyPhotos.length ? '<div class="photo-grid mt-12">' + bodyPhotos.slice(0, 9).map(function (p) { return '<div class="photo-cell" data-view-photo="' + p.id + '"><img data-photo="' + p.id + '" alt="' + esc(p.caption || '体态照片') + '"><div class="photo-cap">' + U.fmtMD(p.date) + '</div></div>'; }).join('') + '</div>' : '<div class="hint mt-8">还没有体态照片。换好衣服对着同样的光线拍一张，之后对比会很有成就感。</div>') + '</div></section>' +
      '</div>' +
      '<section class="card mt-16"><div class="card-head"><div><div class="card-title">📋 历史记录</div></div></div><div class="table-wrap"><table class="table"><thead><tr><th>日期</th><th>体重</th><th>腰</th><th>臀</th><th>胸</th><th>大腿</th><th>手臂</th><th>备注</th><th></th></tr></thead><tbody>' +
      (history || '<tr><td colspan="9"><div class="empty-inline">还没有记录</div></td></tr>') + '</tbody></table></div></section>';
  }

  /* ---------------------------- 饮水 / 睡眠 ---------------------------- */
  function waterTab() {
    var target = U.num(ZW.state.water.target, 2000);
    var today = U.todayKey();
    var water = eng.waterOf(today);
    var week = [];
    for (var i = 6; i >= 0; i--) { var k = U.addDaysKey(today, -i); week.push({ label: U.weekday(k), value: eng.waterOf(k), display: eng.waterOf(k) + '' }); }
    var hit = week.filter(function (d) { return d.value >= target; }).length;
    var sleepWeek = [];
    for (var j = 6; j >= 0; j--) { var kk = U.addDaysKey(today, -j); sleepWeek.push({ key: kk, hours: eng.sleepOf(kk), rec: (ZW.state.sleepLog || {})[kk] }); }
    var sleepVals = sleepWeek.map(function (s) { return s.hours; });
    var sleepRows = sleepWeek.map(function (s) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + U.fmtMD(s.key) + ' ' + U.weekdayCN(s.key) + '</div><div class="li-sub">' + (s.rec ? '睡眠 ' + s.rec.hours + ' 小时 · 质量 ' + (s.rec.quality || 3) + '/5' : '还没记录') + '</div></div>' +
        '<button class="icon-btn" data-sleep-edit="' + s.key + '">' + (s.rec ? '✎' : '＋') + '</button></div>';
    }).join('');
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💧 今日饮水</div><div class="card-sub">目标 ' + target + 'ml · 本周达标 ' + hit + '/7 天</div></div><button class="btn btn-sm btn-ghost" data-water-target>改目标</button></div>' +
      '<div class="card-body"><div class="water-ring">' + ui.ring(water, target, { size: 112, stroke: 10, center: water, centerSub: 'ml', label: '已完成 ' + U.pct(water, target) + '%' }) +
      '<div class="flex-1"><div class="water-actions">' +
      '<button class="btn btn-soft" data-water-add="200">＋200ml</button><button class="btn btn-soft" data-water-add="300">＋300ml</button><button class="btn btn-primary" data-water-add="500">＋500ml</button>' +
      '</div><div class="hint mt-8">' + (water >= target ? '达标啦，剩下的时间小口喝就好。' : '还差 ' + (target - water) + 'ml，下一杯什么时候喝？') + '</div>' +
      '<div class="hook mt-8">' + (water ? '<button class="btn btn-sm btn-ghost" data-water-reset>重置今天</button>' : '') + '</div></div></div>' +
      ui.bars(week, { max: Math.max(target, 1), showValue: true }) + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🌙 睡眠</div><div class="card-sub">平均 ' + (U.sum(sleepVals.filter(Boolean)) ? (U.sum(sleepVals) / sleepVals.filter(Boolean).length).toFixed(1) : '—') + ' 小时</div></div></div>' +
      '<div class="card-body">' + (sleepVals.some(Boolean) ? ui.lineChart(sleepVals.map(function (x) { return x || 0; }), { labels: sleepWeek.map(function (s) { return U.weekday(s.key); }), height: 100, min: 0, max: 12, labelEvery: 1 }) : '') +
      '<div class="mt-8">' + sleepRows + '</div></div></section></div>';
  }

  /* ---------------------------- 生理期 ---------------------------- */
  function cycleTab() {
    var cy = eng.cycle();
    var cycles = (ZW.state.cycles || []).slice().sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    var items = cycles.map(function (c, i) {
      var len = i < cycles.length - 1 ? U.diffDays(cycles[i + 1].start, c.start) : null;
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + U.fmtMD(c.start) + ' – ' + (c.end ? U.fmtMD(c.end) : '进行中') + '</div>' +
        '<div class="li-sub">' + (c.flow ? '量：' + esc(c.flow) : '') + (c.note ? ' · ' + esc(c.note) : '') + (len ? ' · 周期 ' + len + ' 天' : '') + '</div></div>' +
        '<button class="icon-btn danger" data-del-cycle="' + c.id + '">✕</button></div>';
    }).join('');
    var advice = '';
    var l = life();
    if (l && l.body && l.body.cycle) {
      var match = l.body.cycle.filter(function (c) { return (c.phase || '').indexOf(cy.phase.replace('期', '')) >= 0; })[0];
      advice = match ? esc(match.what || '') + ' ' + esc(match.detail || '') : '';
    }
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🌸 周期状态</div><div class="card-sub">只存在本机，不会上传</div></div><button class="btn btn-sm btn-primary" data-add-cycle>＋ 记录一次</button></div>' +
      '<div class="card-body">' +
      (cy.known ? '<div class="row wrap gap-8"><span class="phase-pill ' + (cy.phaseKey === 'period' ? '' : cy.phaseKey) + '">' + cy.phase + ' · 第 ' + cy.dayInCycle + ' 天</span>' +
        (cy.nextStart ? '<span class="tag">预计下次 ' + U.fmtMD(cy.nextStart) + '</span>' : '') + '<span class="tag grey">平均周期 ' + cy.avgLen + ' 天</span></div>' +
        (advice ? '<div class="notice mt-12"><span class="n-ico">🌿</span><div>' + advice + '</div></div>' : '') +
        '<div class="form-note mt-8">计划会根据周期自动降强度：经期约六成，经前期约八成。身体不舒服那天，完不成计划也没关系。</div>'
        : '<div class="empty-inline">记录第一次月经开始日期，之后就能预测下一次，计划也会跟着调整强度。</div>') +
      '<div class="mt-12">' + (items || '') + '</div>' +
      '<div class="hint mt-8">周期记录仅作生活参考，不构成医疗建议。如果长期不规律或明显不适，请咨询医生。</div>' +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📖 四阶段怎么过</div></div></div><div class="card-body">' +
      ((l && l.body && l.body.cycle) || []).map(function (c) { return '<div class="look-card mt-8"><div class="look-name">' + esc(c.phase) + ' <span class="tag grey">' + esc(c.days) + '</span></div><div class="look-steps">' + esc(c.what) + '<br>' + esc(c.detail) + '</div></div>'; }).join('') +
      '</div></section></div>';
  }

  /* ---------------------------- 饮食 ---------------------------- */
  function dietTab() {
    var meals = (ZW.state.diet.log || {})[dietDate] || [];
    var cal = eng.calorie(dietDate);
    var target = U.num(ZW.state.diet.target, 1700);
    var mealNames = ['早餐', '午餐', '晚餐', '加餐'];
    var rows = mealNames.map(function (name) {
      var list = meals.filter(function (m) { return (m.meal || '午餐') === name; });
      var total = U.sum(list, function (m) { return U.num(m.kcal); });
      return '<div class="card-sub mt-12">' + name + ' · ' + total + ' kcal</div>' +
        (list.length ? list.map(function (m) {
          return '<div class="meal-row"><span class="meal-name">' + esc(m.name) + (m.portion ? ' <span class="muted tiny">' + esc(m.portion) + '</span>' : '') + '</span><span class="meal-kcal">' + U.num(m.kcal) + ' kcal</span><button class="icon-btn danger" data-del-meal="' + m.id + '">✕</button></div>';
        }).join('') : '<div class="hint">还没记录</div>');
    }).join('');
    var dateNav = '<div class="row gap-6"><button class="icon-btn" data-diet-prev>‹</button><input class="input sm" type="date" value="' + dietDate + '" data-diet-date style="max-width:150px"><button class="icon-btn" data-diet-next>›</button></div>';
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🍱 吃了什么 · ' + U.fmtMD(dietDate) + '</div><div class="card-sub">摄入和消耗分开看，不用精算到个位数</div></div>' + dateNav + '</div>' +
      '<div class="card-body"><div class="row between"><div><div class="stat-label">今日摄入</div><div class="stat-value">' + cal.intake + '<small>kcal</small></div></div>' +
      '<div class="right"><div class="stat-label">目标</div><div class="stat-value" style="color:var(--brand-deep)">' + target + '<small>kcal</small></div></div></div>' +
      '<div class="kcal-bar mt-8"><span class="in" style="width:' + U.clamp(cal.intake / Math.max(target, 1) * 100, 0, 100) + '%"></span></div>' +
      '<div class="kcal-legend"><span>● 摄入 ' + cal.intake + '</span><span>● 基础消耗约 ' + cal.baseBurn + '</span><span>● 运动 ' + cal.exercise + '</span></div>' +
      '<div class="notice mt-12 ' + (cal.balance > 0 ? 'warn' : 'mint') + '"><span class="n-ico">' + (cal.balance > 0 ? '🍰' : '🔥') + '</span><div>' +
      (cal.intake === 0 ? '记录今天的饮食后，这里会自动算热量缺口。' : cal.balance > 0 ? '今天大约盈余 ' + Math.round(cal.balance) + ' kcal，晚饭清淡一点就回来了。' : '今天大约缺口 ' + Math.abs(Math.round(cal.balance)) + ' kcal，' + (Math.abs(cal.balance) > 600 ? '有点大，记得吃点蛋白质。' : '保持得不错。')) +
      '</div></div>' +
      '<div class="row gap-6 mt-12"><button class="btn btn-sm btn-primary" data-add-meal>＋ 记一餐</button><button class="btn btn-sm btn-soft" data-quick-meal>从食堂灵感选</button><button class="btn btn-sm btn-ghost" data-diet-target>改目标</button></div>' +
      '<div class="mt-12">' + rows + '</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🍽 今日拆解</div></div></div><div class="card-body">' +
      ui.ring(cal.intake, Math.max(cal.baseBurn + cal.exercise, target), { size: 100, stroke: 9, center: cal.intake, centerSub: 'kcal', label: '摄入 / 消耗' }) +
      '<div class="mt-12">' + ui.hbars([
        { label: '基础消耗', value: cal.baseBurn, display: cal.baseBurn + ' kcal', max: cal.baseBurn + cal.exercise + 200 },
        { label: '运动消耗', value: cal.exercise, display: cal.exercise + ' kcal', max: cal.baseBurn + cal.exercise + 200 },
        { label: '目标摄入', value: target, display: target + ' kcal', max: cal.baseBurn + cal.exercise + 200 }
      ]) + '</div>' +
      '<div class="hint mt-12">基础消耗按你的体重和身高估算；没有身高体重数据时会用估算值，仅供参考，不替代营养师建议。</div></div></section></div>';
  }

  /* ---------------------------- 运动 ---------------------------- */
  function exerciseTab() {
    var list = (ZW.state.exercise || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var week = [];
    for (var i = 6; i >= 0; i--) {
      var k = U.addDaysKey(U.todayKey(), -i);
      week.push({ label: U.weekday(k), value: U.sum((ZW.state.exercise || []).filter(function (x) { return x.date === k; }), function (x) { return U.num(x.minutes); }), display: '' });
    }
    var totalMin = U.sum(list.filter(function (x) { return x.date >= U.addDaysKey(U.todayKey(), -6); }), function (x) { return U.num(x.minutes); });
    var items = list.slice(0, 10).map(function (x) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(x.type) + ' · ' + x.minutes + ' 分钟</div><div class="li-sub">' + U.fmtMD(x.date) + ' · ' + esc(x.intensity || '中等') + ' · 约消耗 ' + Math.round(eng.exerciseKcal(x.date)) + ' kcal</div></div>' +
        '<button class="icon-btn danger" data-del-exercise="' + x.id + '">✕</button></div>';
    }).join('');
    var plans = (life() && life().body && life().body.exercisePlans) || [];
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🏃 本周运动</div><div class="card-sub">共 ' + totalMin + ' 分钟</div></div><button class="btn btn-sm btn-primary" data-add-exercise>＋ 记一次</button></div>' +
      '<div class="card-body">' + ui.bars(week, { showValue: true, max: Math.max.apply(null, week.map(function (x) { return x.value; }).concat([60])) }) +
      '<div class="mt-12">' + (items || '<div class="empty-inline">还没有运动记录。散步 20 分钟也算。</div>') + '</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🌿 练什么</div><div class="card-sub">按生理期和场地挑</div></div></div><div class="card-body">' +
      plans.map(function (p) {
        return '<div class="look-card mt-8"><div class="look-name">' + esc(p.name) + ' <span class="tag grey">' + esc(p.level || '') + '</span></div><div class="look-steps">' +
          (p.items || []).map(function (it) { return '· ' + esc(it.name) + ' ' + (it.minutes || '') + ' 分钟'; }).join('<br>') + '</div></div>';
      }).join('') + '</div></section></div>';
  }

  function render(el) {
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🌿', title: '身体管理', desc: '体重、围度、饮水、睡眠、生理期、饮食、运动，一处记录，自动算趋势和热量。',
      actions: '<button class="btn btn-sm btn-soft" data-add-metric>＋ 体重</button><button class="btn btn-sm btn-primary" data-add-exercise>＋ 运动</button>'
    }) + statsRow() + tabsBar() +
      (tab === 'weight' ? weightTab() : tab === 'water' ? waterTab() : tab === 'cycle' ? cycleTab() : tab === 'diet' ? dietTab() : exerciseTab()) + '</div>';
    bind(el);
    ZW.hydratePhotos(el);
  }

  function bind(el) {
    ui.on(el, '[data-add-metric]', 'click', function () {
      ui.formModal({
        title: '记录身体数据',
        sub: '不想填的留空就好',
        fields: [
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'weight', label: '体重', type: 'number', step: 0.1, unit: 'kg', placeholder: '例：52.3' },
          { key: 'waist', label: '腰围', type: 'number', step: 0.5, unit: 'cm' },
          { key: 'hip', label: '臀围', type: 'number', step: 0.5, unit: 'cm' },
          { key: 'chest', label: '胸围', type: 'number', step: 0.5, unit: 'cm' },
          { key: 'thigh', label: '大腿围', type: 'number', step: 0.5, unit: 'cm' },
          { key: 'arm', label: '手臂围', type: 'number', step: 0.5, unit: 'cm' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2, placeholder: '例：早上空腹 / 经期' }
        ],
        submitText: '保存',
        onSubmit: function (v) {
          if (!v.weight && !v.waist && !v.hip && !v.chest) { ui.toast('至少填一项数据', { type: 'warn' }); return false; }
          ZW.state.metrics.push(Object.assign({ id: U.uid('met') }, v));
          ZW.save(true);
          ui.toast('记下了', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-del-metric]', 'click', function (ev, t) {
      var id = t.dataset.delMetric;
      ui.deleteConfirm('这条记录', function () {
        ZW.state.metrics = ZW.state.metrics.filter(function (x) { return x.id !== id; });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-add-body-photo]', 'click', function () {
      ui.pickImage().then(function (file) {
        if (!file) return;
        ui.toast('正在压缩保存…', { type: 'info', duration: 1200 });
        ZW.photos.add(file, { module: 'body', date: U.todayKey(), caption: '体态记录' }).then(function () {
          ui.toast('照片已存到本机', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        }).catch(function (e) { ui.toast(e.message || '照片保存失败', { type: 'warn' }); });
      });
    });
    ui.on(el, '[data-compare-a]', 'change', function (ev) { compareA = ev.target.value; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-compare-b]', 'change', function (ev) { compareB = ev.target.value; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-view-photo]', 'click', function (ev, t) {
      var id = t.dataset.viewPhoto;
      ZW.photos.fullURL(id).then(function (url) {
        if (!url) return;
        ui.modal({ title: '体态照片', body: '<img src="' + url + '" style="width:100%;border-radius:14px" alt="体态照片">', footer: [{ label: '关闭', kind: 'btn-primary' }] });
      });
    });
    ui.on(el, '[data-water-add]', 'click', function (ev, t) {
      var day = U.todayKey();
      ZW.state.water.log[day] = U.num(ZW.state.water.log[day]) + U.num(t.dataset.waterAdd);
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-water-reset]', 'click', function () {
      ZW.state.water.log[U.todayKey()] = 0; ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-water-target]', 'click', function () {
      ui.formModal({
        title: '每日饮水目标', values: { target: ZW.state.water.target },
        fields: [{ key: 'target', label: '目标', type: 'number', unit: 'ml', min: 500, max: 5000, step: 100, required: true }],
        onSubmit: function (v) { ZW.state.water.target = v.target; ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-sleep-edit]', 'click', function (ev, t) {
      var key = t.dataset.sleepEdit;
      var rec = (ZW.state.sleepLog || {})[key] || {};
      ui.formModal({
        title: '记录睡眠 · ' + U.fmtMD(key),
        values: { hours: rec.hours || 7, quality: rec.quality || 3 },
        fields: [
          { key: 'hours', label: '睡了多久', type: 'number', step: 0.5, min: 0, max: 16, unit: '小时', required: true },
          { key: 'quality', label: '质量', type: 'range', min: 1, max: 5, step: 1 }
        ],
        onSubmit: function (v) { ZW.state.sleepLog[key] = { hours: v.hours, quality: v.quality }; ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-add-cycle]', 'click', function () {
      ui.formModal({
        title: '记录一次生理期',
        fields: [
          { key: 'start', label: '开始日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'end', label: '结束日期', type: 'date' },
          { key: 'flow', label: '量', type: 'select', options: ['少', '正常', '多'], defaultValue: '正常' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        onSubmit: function (v) { ZW.state.cycles.push(Object.assign({ id: U.uid('cycle') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-cycle]', 'click', function (ev, t) {
      var id = t.dataset.delCycle;
      ZW.state.cycles = ZW.state.cycles.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-diet-date]', 'change', function (ev) { dietDate = ev.target.value; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-diet-prev]', 'click', function () { dietDate = U.addDaysKey(dietDate, -1); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-diet-next]', 'click', function () { dietDate = U.addDaysKey(dietDate, 1); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-add-meal]', 'click', function () {
      ui.formModal({
        title: '记一餐',
        fields: [
          { key: 'meal', label: '哪一餐', type: 'select', options: ['早餐', '午餐', '晚餐', '加餐'], defaultValue: '午餐' },
          { key: 'name', label: '吃了什么', required: true, placeholder: '例：食堂鸡腿饭 + 青菜' },
          { key: 'portion', label: '分量', placeholder: '例：一份 / 半碗' },
          { key: 'kcal', label: '热量', type: 'number', unit: 'kcal', min: 0, max: 3000, defaultValue: 450 },
          { key: 'protein', label: '蛋白质', type: 'number', unit: 'g', min: 0, max: 200 }
        ],
        submitText: '记录',
        onSubmit: function (v) {
          ZW.state.diet.log[dietDate] = ZW.state.diet.log[dietDate] || [];
          ZW.state.diet.log[dietDate].push(Object.assign({ id: U.uid('meal') }, v));
          ZW.save(true); ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-quick-meal]', 'click', function () {
      var l = life();
      var meals = (l && l.body && l.body.easyMeals) || [];
      if (!meals.length) { ui.toast('食堂灵感还没加载', { type: 'warn' }); return; }
      var body = '<div class="stack sm" style="max-height:50vh;overflow:auto">' + meals.map(function (m, i) {
        return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(m.name) + ' <span class="tag grey">' + m.kcal + ' kcal</span></div><div class="li-sub">' + (m.ingredients || []).map(esc).join('、') + '</div></div><button class="btn btn-sm btn-soft" data-pick-meal="' + i + '">记下</button></div>';
      }).join('') + '</div>';
      var m = ui.modal({ title: '从食堂灵感里选', sub: '热量是估算，够用就好', body: body, footer: [{ label: '关闭', kind: 'btn-ghost' }] });
      m.modal.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-pick-meal]');
        if (!b) return;
        var meal = meals[U.num(b.dataset.pickMeal)];
        var mealName = new Date().getHours() < 10 ? '早餐' : new Date().getHours() < 15 ? '午餐' : '晚餐';
        ZW.state.diet.log[dietDate] = ZW.state.diet.log[dietDate] || [];
        ZW.state.diet.log[dietDate].push({ id: U.uid('meal'), meal: mealName, name: meal.name, kcal: meal.kcal, portion: '一份' });
        ZW.save(true); m.close(); ZW.rerender({ keepScroll: true });
        ui.toast('已添加：' + meal.name, { type: 'success' });
      });
    });
    ui.on(el, '[data-del-meal]', 'click', function (ev, t) {
      var id = t.dataset.delMeal;
      ZW.state.diet.log[dietDate] = (ZW.state.diet.log[dietDate] || []).filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-diet-target]', 'click', function () {
      ui.formModal({
        title: '每日热量目标', values: { target: ZW.state.diet.target },
        fields: [{ key: 'target', label: '目标摄入', type: 'number', unit: 'kcal', min: 1000, max: 3500, step: 50, required: true, tip: '学生减脂一般不建议低于 1500 kcal，别太激进' }],
        onSubmit: function (v) { ZW.state.diet.target = v.target; ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-add-exercise]', 'click', function () {
      ui.formModal({
        title: '记一次运动',
        fields: [
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'type', label: '类型', type: 'select', options: ['跑步', '快走', '走路', '跳绳', '骑行', '游泳', '羽毛球', '瑜伽', '拉伸', '力量训练', '舞蹈', '其他'], defaultValue: '快走' },
          { key: 'minutes', label: '时长', type: 'number', unit: '分钟', min: 5, max: 300, defaultValue: 30, required: true },
          { key: 'intensity', label: '强度', type: 'select', options: ['轻松', '中等', '偏高'], defaultValue: '中等' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        onSubmit: function (v) { ZW.state.exercise.unshift(Object.assign({ id: U.uid('ex') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-exercise]', 'click', function (ev, t) {
      var id = t.dataset.delExercise;
      ZW.state.exercise = ZW.state.exercise.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'body', title: '身体管理', icon: '🌿', group: '身体与形象', order: 5, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
