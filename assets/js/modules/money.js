/* ==========================================================================
   心妍的工作台 · 存钱与记账
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var tab = 'goals';
  var month = U.monthKey(new Date());
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }
  function categories() {
    var l = life();
    return (l && l.money && l.money.categories) || [
      { name: '餐饮', emoji: '🍜' }, { name: '交通', emoji: '🚇' }, { name: '购物', emoji: '🛍' },
      { name: '学习', emoji: '📚' }, { name: '娱乐', emoji: '🎬' }, { name: '身体', emoji: '💪' },
      { name: '人情', emoji: '🎁' }, { name: '其他', emoji: '📦' }
    ];
  }
  function monthLogs(m) {
    return (ZW.state.moneyLog || []).filter(function (t) { return (t.date || '').slice(0, 7) === m; });
  }
  function goalSaved(id) {
    return U.sum((ZW.state.moneyLog || []).filter(function (t) { return t.type === '存钱' && t.goalId === id; }), function (t) { return U.num(t.amount); });
  }
  function allSaved() {
    return U.sum((ZW.state.moneyLog || []).filter(function (t) { return t.type === '存钱'; }), function (t) { return U.num(t.amount); });
  }

  function tabsBar() {
    return ui.tabs([{ id: 'goals', label: '存钱目标', count: (ZW.state.moneyGoals || []).length }, { id: 'log', label: '收支明细', emoji: '🧾' }], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function statsRow() {
    var logs = monthLogs(month);
    var expense = U.sum(logs.filter(function (t) { return t.type === '支出'; }), function (t) { return U.num(t.amount); });
    var income = U.sum(logs.filter(function (t) { return t.type === '收入'; }), function (t) { return U.num(t.amount); });
    var saved = U.sum(logs.filter(function (t) { return t.type === '存钱'; }), function (t) { return U.num(t.amount); });
    var goals = ZW.state.moneyGoals || [];
    var target = U.sum(goals, function (g) { return U.num(g.target); });
    return ui.stats([
      { label: '本月支出', value: U.fmtMoney(expense), icon: '🧾', tone: 'rose' },
      { label: '本月收入', value: U.fmtMoney(income), icon: '💰', tone: 'mint' },
      { label: '本月存下', value: U.fmtMoney(saved), icon: '🏦', tone: 'brand' },
      { label: '存款 / 目标', value: U.fmtMoney(allSaved()), unit: ' / ' + U.fmtMoney(target), icon: '🎯', tone: 'gold' }
    ]);
  }

  function goalsTab() {
    var goals = ZW.state.moneyGoals || [];
    if (!goals.length) {
      return ui.empty({ icon: '🏦', title: '还没有存钱目标', text: '给自己一个具体的理由：一台相机、一次旅行、应急金。有名字的目标更容易存下来。', action: '<button class="btn btn-primary" data-add-goal>设第一个目标</button>' });
    }
    var cards = goals.map(function (g) {
      var saved = goalSaved(g.id);
      var pct = g.target ? Math.round(saved / U.num(g.target) * 100) : 0;
      var days = g.deadline ? U.daysUntil(g.deadline) : null;
      return '<div class="goal-card"><div class="between"><div class="goal-emoji">' + (g.emoji || '🏦') + '</div><span class="tag ' + (pct >= 100 ? 'mint' : '') + '">' + pct + '%</span></div>' +
        '<div class="goal-amount"><b>' + U.fmtMoney(saved) + '</b><span>/ ' + U.fmtMoney(g.target) + '</span></div>' +
        '<div class="card-sub">' + esc(g.name) + (days != null ? ' · ' + (days > 0 ? '还有 ' + days + ' 天' : '已到期') : '') + '</div>' +
        '<div class="progress mt-8"><div class="progress-bar" style="width:' + U.clamp(pct, 0, 100) + '%"></div></div>' +
        '<div class="row gap-4 mt-8"><button class="btn btn-sm btn-primary" data-save-goal="' + g.id + '">＋ 存入一笔</button>' +
        '<button class="icon-btn" data-edit-goal="' + g.id + '">✎</button><button class="icon-btn danger" data-del-goal="' + g.id + '">✕</button></div></div>';
    }).join('');
    return '<div class="grid grid-3">' + cards + '</div>' +
      '<div class="toolbar mt-8"><button class="btn btn-soft" data-add-goal>＋ 新目标</button><div class="spacer"></div><span class="hint">存钱不是抠门，是给未来的自己留选择权。</span></div>';
  }

  function logTab() {
    var logs = (ZW.state.moneyLog || []).filter(function (t) { return (t.date || '').slice(0, 7) === month; }).sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    var cats = categories();
    var byCat = {};
    logs.filter(function (t) { return t.type === '支出'; }).forEach(function (t) { byCat[t.category || '其他'] = (byCat[t.category || '其他'] || 0) + U.num(t.amount); });
    var catData = Object.keys(byCat).map(function (k) { return { label: k, value: byCat[k], display: U.fmtMoney(byCat[k]) }; }).sort(function (a, b) { return b.value - a.value; });
    var monthOpts = [];
    var m = new Date();
    for (var i = 0; i < 8; i++) {
      var key = m.getFullYear() + '-' + ('0' + (m.getMonth() + 1)).slice(-2);
      monthOpts.push({ value: key, label: key.replace('-', ' 年 ') + ' 月' });
      m.setMonth(m.getMonth() - 1);
    }
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🧾 本月明细</div><div class="card-sub">' + logs.length + ' 笔</div></div>' +
      '<div class="row gap-6"><select class="select input sm" data-month>' + monthOpts.map(function (o) { return '<option value="' + o.value + '"' + (o.value === month ? ' selected' : '') + '>' + o.label + '</option>'; }).join('') + '</select><button class="btn btn-sm btn-primary" data-add-tx>＋ 记一笔</button></div></div>' +
      '<div class="card-body">' + (logs.length ? logs.map(function (t) {
        return '<div class="tx-row"><div class="tx-ico">' + (t.type === '收入' ? '💰' : t.type === '存钱' ? '🏦' : (cats.filter(function (c) { return c.name === t.category; })[0] || {}).emoji || '🧾') + '</div>' +
          '<div class="tx-main"><div class="tx-title">' + esc(t.category || t.type) + (t.note ? ' · ' + esc(t.note) : '') + '</div><div class="tx-date">' + U.fmtMD(t.date) + (t.goalId ? ' · ' + esc((ZW.state.moneyGoals || []).filter(function (g) { return g.id === t.goalId; }).map(function (g) { return g.name; })[0] || '') : '') + '</div></div>' +
          '<div class="tx-amount ' + (t.type === '收入' ? 'income' : t.type === '支出' ? 'expense' : '') + '">' + (t.type === '支出' ? '−' : t.type === '收入' ? '+' : '') + U.fmtMoney(t.amount) + '</div>' +
          '<button class="icon-btn danger" data-del-tx="' + t.id + '">✕</button></div>';
      }).join('') : '<div class="empty-inline">这个月还没有记账。先记一笔今天的花销试试。</div>') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📊 花在哪儿了</div></div></div><div class="card-body">' +
      (catData.length ? ui.hbars(catData) : '<div class="empty-inline">还没有支出记录。</div>') +
      '<div class="mt-16"><div class="card-sub mb-8">常用分类</div><div class="row wrap gap-6">' + cats.map(function (c) { return '<span class="tag">' + c.emoji + ' ' + esc(c.name) + '</span>'; }).join('') + '</div></div>' +
      '</div></section></div>';
  }

  function render(el) {
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '💰', title: '存钱与记账', desc: '学生时代存下的不只是钱，是一种「我可以为自己做主」的底气。',
      actions: '<button class="btn btn-sm btn-soft" data-add-goal>＋ 目标</button><button class="btn btn-sm btn-primary" data-add-tx>＋ 记一笔</button>'
    }) + statsRow() + tabsBar() + (tab === 'goals' ? goalsTab() : logTab()) + '</div>';
    bind(el);
  }

  function bind(el) {
    ui.on(el, '[data-add-goal]', 'click', function () {
      ui.formModal({
        title: '新的存钱目标',
        fields: [
          { key: 'name', label: '为了什么', required: true, placeholder: '例：暑假旅行基金' },
          { key: 'emoji', label: '图标', defaultValue: '🏦' },
          { key: 'target', label: '目标金额', type: 'number', unit: '元', min: 1, required: true, placeholder: '例：3000' },
          { key: 'deadline', label: '计划完成时间', type: 'date' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        submitText: '创建',
        onSubmit: function (v) { ZW.state.moneyGoals.push(Object.assign({ id: U.uid('goal') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-save-goal]', 'click', function (ev, t) {
      var g = (ZW.state.moneyGoals || []).filter(function (x) { return x.id === t.dataset.saveGoal; })[0];
      if (!g) return;
      ui.formModal({
        title: '存入 · ' + g.name,
        fields: [
          { key: 'amount', label: '存入金额', type: 'number', unit: '元', min: 1, required: true },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'note', label: '备注', placeholder: '例：生活费省下来的' }
        ],
        submitText: '存入',
        onSubmit: function (v) {
          ZW.state.moneyLog.unshift({ id: U.uid('tx'), type: '存钱', amount: v.amount, date: v.date, category: '存钱', note: v.note, goalId: g.id });
          ZW.save(true); ZW.rerender({ keepScroll: true });
          ui.toast('存下 ' + U.fmtMoney(v.amount) + '，离目标更近了', { type: 'success' });
        }
      });
    });
    ui.on(el, '[data-edit-goal]', 'click', function (ev, t) {
      var g = (ZW.state.moneyGoals || []).filter(function (x) { return x.id === t.dataset.editGoal; })[0];
      if (g) ui.formModal({
        title: '编辑目标', values: g,
        fields: [{ key: 'name', label: '名称', required: true }, { key: 'target', label: '目标金额', type: 'number', min: 1 }, { key: 'deadline', label: '完成时间', type: 'date' }, { key: 'note', label: '备注', type: 'textarea', rows: 2 }],
        onSubmit: function (v) { Object.assign(g, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-goal]', 'click', function (ev, t) {
      var g = (ZW.state.moneyGoals || []).filter(function (x) { return x.id === t.dataset.delGoal; })[0];
      if (!g) return;
      ui.deleteConfirm(g.name, function () {
        ZW.state.moneyGoals = ZW.state.moneyGoals.filter(function (x) { return x.id !== g.id; });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-add-tx]', 'click', function () {
      var cats = categories();
      var goals = ZW.state.moneyGoals || [];
      ui.formModal({
        title: '记一笔',
        fields: [
          { key: 'type', label: '类型', type: 'select', options: ['支出', '收入', '存钱'], defaultValue: '支出', required: true },
          { key: 'amount', label: '金额', type: 'number', unit: '元', min: 0.01, required: true },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'category', label: '分类', type: 'select', options: cats.map(function (c) { return c.name; }).concat(['存钱']) },
          { key: 'goalId', label: '存到哪个目标', type: 'select', options: [{ value: '', label: '不指定' }].concat(goals.map(function (g) { return { value: g.id, label: g.name }; })) },
          { key: 'note', label: '备注', placeholder: '可选' }
        ],
        onSubmit: function (v) {
          ZW.state.moneyLog.unshift(Object.assign({ id: U.uid('tx') }, v));
          ZW.save(true); ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-del-tx]', 'click', function (ev, t) {
      var id = t.dataset.delTx;
      ZW.state.moneyLog = ZW.state.moneyLog.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-month]', 'change', function (ev) { month = ev.target.value; ZW.rerender({ keepScroll: true }); });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'money', title: '存钱记账', icon: '💰', group: '钱与物', order: 8, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
