/* ==========================================================================
   心妍的工作台 · 恋爱与纪念日
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var tab = 'anniv';
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }

  function anniversaryNext(a) {
    if (a.type === '一次性') return a.date;
    var d = U.toDate(a.date), now = new Date();
    var next = new Date(now.getFullYear(), d.getMonth(), d.getDate());
    if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next.setFullYear(next.getFullYear() + 1);
    return U.dayKey(next);
  }
  function daysTogether() {
    var p = ZW.state.profile.partner || {};
    if (!p.since) return null;
    return U.diffDays(p.since, U.todayKey()) + 1;
  }

  function tabsBar() {
    return ui.tabs([
      { id: 'anniv', label: '纪念日', count: (ZW.state.anniversaries || []).length },
      { id: 'inspo', label: '约会与礼物', emoji: '💌' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }
  function statsRow() {
    var days = daysTogether();
    var list = (ZW.state.anniversaries || []).map(function (a) { return { a: a, next: anniversaryNext(a) }; }).sort(function (x, y) { return U.daysUntil(x.next) - U.daysUntil(y.next); });
    var next = list[0];
    return ui.stats([
      { label: '在一起', value: days == null ? '—' : days, unit: '天', icon: '💞', tone: 'rose', hint: days == null ? '在设置里填恋爱开始日' : '好好珍惜' },
      { label: '纪念日', value: list.length, unit: '个', icon: '🎀', tone: 'brand' },
      { label: '最近的', value: next ? (U.daysUntil(next.next) === 0 ? '今天' : U.daysUntil(next.next) + ' 天') : '—', icon: '⏰', tone: 'gold', hint: next ? next.a.title : '还没有记录' },
      { label: '一起做的事', value: (ZW.state.loveTodo || []).filter(function (x) { return x.done; }).length, unit: '件', icon: '🌷', tone: 'mint' }
    ]);
  }

  function partnerCard() {
    var p = ZW.state.profile.partner || {};
    var days = daysTogether();
    return '<section class="card dark" style="position:relative;overflow:hidden">' +
      '<div class="card-head"><div><div class="card-title">💞 关于我们</div><div class="card-sub">' + (p.name ? esc(p.name) : '还没填他的名字') + '</div></div><button class="icon-btn" data-edit-partner style="color:var(--brand-deep);border-color:var(--violet-200)">✎</button></div>' +
      '<div class="card-body"><div style="font-family:var(--serif);font-size:38px;font-weight:700;line-height:1;color:var(--brand-ink)">' + (days == null ? '—' : days) + '<small style="font-size:13px;font-family:var(--font);font-weight:400;color:var(--muted);margin-left:6px">天</small></div>' +
      '<div class="muted small">' + (p.since ? '从 ' + U.fmtDate(p.since) + ' 开始' : '在设置里记下你们在一起的日子') + '</div>' +
      (p.birthday ? '<div class="small mt-8" style="color:var(--ink-2)">他的生日：' + U.fmtMD(p.birthday) + '</div>' : '') +
      (p.note ? '<div class="small mt-8" style="color:var(--muted)">' + esc(p.note) + '</div>' : '') +
      '<div class="row gap-6 mt-12"><button class="btn btn-sm" style="background:#fff;border-color:var(--violet-100);color:var(--brand-deep)" data-idea-love>约会灵感</button><button class="btn btn-sm" style="background:#fff;border-color:var(--violet-100);color:var(--brand-deep)" data-gift-love>送他什么</button></div></div></section>';
  }

  function annivCard(a) {
    var next = anniversaryNext(a);
    var d = U.daysUntil(next);
    return '<div class="family-card"><div class="row between"><div class="row gap-8"><div class="page-icon" style="width:42px;height:42px;font-size:19px;border-radius:14px">🎀</div>' +
      '<div><div class="family-name">' + esc(a.title) + '</div><div class="family-rel">' + U.fmtMD(a.date) + (a.type === '一次性' ? '' : ' · 每年') + (a.withWhom ? ' · ' + esc(a.withWhom) : '') + '</div></div></div>' +
      '<div class="right"><div class="exam-days ' + (d <= 3 ? 'urgent' : '') + '" style="font-size:22px">' + (d === 0 ? '今天' : d + '<small> 天</small>') + '</div></div></div>' +
      (a.note ? '<div class="hint mt-8">' + esc(a.note) + '</div>' : '') +
      '<div class="row gap-4 mt-8"><button class="icon-btn" data-edit-anniv="' + a.id + '">✎</button><button class="icon-btn danger" data-del-anniv="' + a.id + '">✕</button></div></div>';
  }

  function invitoTab() {
    var l = life(), love = l && l.love;
    if (!love) return ui.empty({ icon: '💌', title: '灵感库还没加载', text: '刷新一下页面试试。' });
    var dates = (love.dateIdeas || []).map(function (x) { return '<div class="look-card"><div class="look-name">' + esc(x.title) + ' <span class="tag gold">' + esc(x.budget || '') + '</span>' + (x.season ? ' <span class="tag grey">' + esc(x.season) + '</span>' : '') + '</div><div class="look-steps">' + esc(x.detail) + '</div><button class="btn btn-sm btn-ghost mt-8" data-love-add="' + esc(x.title) + '">加入一起做的事</button></div>'; }).join('');
    var gifts = (love.gifts || []).map(function (x) { return '<div class="look-card"><div class="look-name">' + esc(x.title) + ' <span class="tag gold">' + esc(x.price || '') + '</span></div><div class="look-steps">' + esc(x.why) + '</div></div>'; }).join('');
    var comm = (love.communication || []).map(function (x) { return '<div class="look-card"><div class="look-name">' + esc(x.title) + '</div><div class="look-steps">' + esc(x.detail) + '</div></div>'; }).join('');
    var todo = (ZW.state.loveTodo || []);
    return '<div class="grid grid-2">' +
      ui.card({ title: '一起做的 100 件小事', emoji: '🌷', sub: '不用一次做完', actions: '<button class="btn btn-sm btn-soft" data-love-custom>＋ 自己加</button>', body: (todo.length ? todo.map(function (x) {
        return '<div class="list-item"><label class="ck"><input type="checkbox" data-love-done="' + x.id + '"' + (x.done ? ' checked' : '') + '><span class="ck-box"></span></label><div class="li-main"><div class="li-title' + (x.done ? ' muted' : '') + '">' + esc(x.title) + '</div></div><button class="icon-btn danger" data-love-del="' + x.id + '">✕</button></div>';
      }).join('') : '<div class="empty-inline">从下面的约会灵感里加几件想一起做的事。</div>') }) +
      ui.card({ title: '约会灵感 · 深圳 / 校园', emoji: '💌', sub: '学生预算也很快乐', body: dates || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '送他 / 送朋友', emoji: '🎁', sub: '心意比价格重要', body: gifts || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '沟通小抄', emoji: '🫶', sub: '吵架后不知道怎么开口时看看', body: comm || '<div class="empty-inline">暂无</div>' }) +
      '</div>';
  }

  function render(el) {
    var list = (ZW.state.anniversaries || []).slice().sort(function (a, b) { return U.daysUntil(anniversaryNext(a)) - U.daysUntil(anniversaryNext(b)); });
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '💞', title: '恋爱与纪念日', desc: '你们的日子、她的生日、一起想做的事。被记住的感觉，比礼物更珍贵。',
      actions: '<button class="btn btn-sm btn-primary" data-add-anniv>＋ 纪念日</button>'
    }) + statsRow() + tabsBar() +
      (tab === 'anniv' ? '<div class="grid grid-2"><div class="stack">' + partnerCard() +
        '<section class="card"><div class="card-head"><div><div class="card-title">🎀 重要日子</div><div class="card-sub">生日、恋爱纪念日、第一次见面……</div></div><button class="btn btn-sm btn-soft" data-add-anniv>＋ 添加</button></div><div class="card-body">' +
        (list.length ? list.map(annivCard).join('') : '<div class="empty-inline">还没有纪念日。加一个你们开始的日子吧。</div>') + '</div></section></div>' +
        '<section class="card"><div class="card-head"><div><div class="card-title">🌷 一起做的事</div><div class="card-sub">加入清单，完成一件勾一件</div></div><button class="btn btn-sm btn-soft" data-love-custom>＋ 自己加</button></div><div class="card-body">' +
        ((ZW.state.loveTodo || []).length ? (ZW.state.loveTodo || []).map(function (x) {
          return '<div class="list-item"><label class="ck"><input type="checkbox" data-love-done="' + x.id + '"' + (x.done ? ' checked' : '') + '><span class="ck-box"></span></label><div class="li-main"><div class="li-title' + (x.done ? ' muted' : '') + '">' + esc(x.title) + '</div></div><button class="icon-btn danger" data-love-del="' + x.id + '">✕</button></div>';
        }).join('') : '<div class="empty-inline">想去哪里、想一起做什么，加进来。到「约会与礼物」里挑也行。</div>') + '</div></section></div>'
        : invitoTab()) +
      '</div>';
    bind(el);
  }

  function partnerForm() {
    var p = ZW.state.profile.partner || {};
    ui.formModal({
      title: '关于我们',
      values: p,
      fields: [
        { key: 'name', label: '他的名字/昵称', placeholder: '例：小陈' },
        { key: 'since', label: '在一起的日子', type: 'date' },
        { key: 'birthday', label: '他的生日', type: 'date' },
        { key: 'note', label: '想记的话', type: 'textarea', rows: 3, placeholder: '例：他喜欢喝冰美式，吃不了太辣' }
      ],
      submitText: '保存',
      onSubmit: function (v) { ZW.state.profile.partner = Object.assign({}, p, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
    });
  }
  function annivForm(a) {
    ui.formModal({
      title: a ? '编辑纪念日' : '新的纪念日',
      values: a || { type: '每年' },
      fields: [
        { key: 'title', label: '是什么日子', required: true, placeholder: '例：在一起一周年' },
        { key: 'date', label: '日期', type: 'date', required: true },
        { key: 'type', label: '类型', type: 'select', options: ['每年', '一次性'], defaultValue: '每年' },
        { key: 'withWhom', label: '和谁', placeholder: '例：和男朋友 / 和爸妈' },
        { key: 'remindDays', label: '提前几天提醒', type: 'number', unit: '天', min: 1, max: 60, defaultValue: 7 },
        { key: 'note', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        if (a) Object.assign(a, v);
        else ZW.state.anniversaries.push(Object.assign({ id: U.uid('anniv') }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-edit-partner]', 'click', partnerForm);
    ui.on(el, '[data-add-anniv]', 'click', function () { annivForm(null); });
    ui.on(el, '[data-edit-anniv]', 'click', function (ev, t) {
      var a = (ZW.state.anniversaries || []).filter(function (x) { return x.id === t.dataset.editAnniv; })[0];
      if (a) annivForm(a);
    });
    ui.on(el, '[data-del-anniv]', 'click', function (ev, t) {
      var id = t.dataset.delAnniv;
      ui.deleteConfirm('这个纪念日', function () { ZW.state.anniversaries = ZW.state.anniversaries.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-love-custom]', 'click', function () {
      ui.formModal({
        title: '加一件想一起做的事',
        fields: [{ key: 'title', label: '想做什么', required: true, placeholder: '例：一起去看一次日出' }],
        onSubmit: function (v) {
          ZW.state.loveTodo = ZW.state.loveTodo || [];
          ZW.state.loveTodo.push({ id: U.uid('love'), title: v.title, done: false });
          ZW.save(true); ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-love-add]', 'click', function (ev, t) {
      ZW.state.loveTodo = ZW.state.loveTodo || [];
      ZW.state.loveTodo.push({ id: U.uid('love'), title: t.dataset.loveAdd, done: false });
      ZW.save(true);
      ui.toast('加进「一起做的事」了', { type: 'success' });
    });
    ui.on(el, '[data-love-done]', 'change', function (ev, t) {
      var x = (ZW.state.loveTodo || []).filter(function (i) { return i.id === t.dataset.loveDone; })[0];
      if (!x) return;
      x.done = t.checked; ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-love-del]', 'click', function (ev, t) {
      var id = t.dataset.loveDel;
      ZW.state.loveTodo = (ZW.state.loveTodo || []).filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-idea-love]', 'click', function () {
      tab = 'inspo'; ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-gift-love]', 'click', function () {
      var l = life();
      var gifts = (l && l.love && l.love.gifts) || [];
      ui.modal({ title: '送什么好', body: gifts.map(function (g) { return '<div class="look-card"><div class="look-name">' + esc(g.title) + ' <span class="tag gold">' + esc(g.price || '') + '</span></div><div class="look-steps">' + esc(g.why) + '</div></div>'; }).join('') || '<div class="empty-inline">暂无</div>', footer: [{ label: '关闭', kind: 'btn-primary' }] });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'anniv', title: '恋爱纪念日', icon: '💞', group: '关系', order: 12, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);

