/* ==========================================================================
   心妍的工作台 · 愿望清单
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var filter = '全部';
  function esc(s) { return ui.esc(s); }
  var CATS = ['全部', '旅行', '学习', '体验', '物品', '关系', '其他'];
  var EMOJI = { 旅行: '✈️', 学习: '📚', 体验: '🎢', 物品: '🎁', 关系: '💞', 其他: '✨' };

  function statsRow() {
    var list = ZW.state.wishlist || [];
    var done = list.filter(function (w) { return w.done; });
    var pending = list.filter(function (w) { return !w.done; });
    var cost = U.sum(pending, function (w) { return U.num(w.cost); });
    return ui.stats([
      { label: '愿望总数', value: list.length, unit: '个', icon: '🌠', tone: 'brand' },
      { label: '已经实现', value: done.length, unit: '个', icon: '✅', tone: 'mint', hint: list.length ? U.pct(done.length, list.length) + '%' : '' },
      { label: '还在等', value: pending.length, unit: '个', icon: '⏳', tone: 'rose' },
      { label: '预计花费', value: U.fmtMoney(cost), icon: '💰', tone: 'gold', hint: '不急着都实现' }
    ]);
  }

  function card(w) {
    return '<div class="card hoverable" style="' + (w.done ? 'background:linear-gradient(135deg,#F7FFF9,#FBFAFF)' : '') + '">' +
      '<div class="between"><div class="row gap-8"><div class="page-icon" style="width:42px;height:42px;font-size:20px;border-radius:14px">' + (EMOJI[w.category] || '✨') + '</div>' +
      '<div><div class="card-title">' + esc(w.title) + '</div><div class="card-sub">' + esc(w.category || '其他') + (w.targetDate ? ' · 想在 ' + U.fmtMD(w.targetDate) + ' 前' : '') + '</div></div></div>' +
      (w.cost ? '<span class="tag gold">' + U.fmtMoney(w.cost) + '</span>' : '') + '</div>' +
      (w.note ? '<p class="small muted mt-8">' + esc(w.note) + '</p>' : '') +
      '<div class="row between mt-12"><div class="row gap-6">' +
      '<label class="ck plain"><input type="checkbox" data-wish-done="' + w.id + '"' + (w.done ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label">' + (w.done ? '实现了' : '标记实现') + '</span></label></div>' +
      '<div class="row gap-4">' + (w.url ? '<a class="icon-btn" href="' + esc(w.url) + '" target="_blank" rel="noopener">↗</a>' : '') +
      '<button class="icon-btn" data-edit-wish="' + w.id + '">✎</button><button class="icon-btn danger" data-del-wish="' + w.id + '">✕</button></div></div></div>';
  }

  function render(el) {
    var list = (ZW.state.wishlist || []).filter(function (w) { return filter === '全部' || w.category === filter; }).slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); });
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '✈️', title: '愿望清单', desc: '把想做的事写下来，它们才有机会发生。小到一顿想吃的店，大到一次旅行都算。',
      actions: '<button class="btn btn-sm btn-primary" data-add-wish>＋ 加一个愿望</button>'
    }) + statsRow() +
      '<div class="scroll-x">' + CATS.map(function (c) { return ui.chip(c, { active: filter === c, data: { wcat: c } }); }).join('') + '</div>' +
      (list.length ? '<div class="grid grid-3">' + list.map(card).join('') + '</div>' : ui.empty({ icon: '🌠', title: '还没有愿望', text: '写下一个你真正想要的东西。不用很大，能让你眼睛亮一下就好。', action: '<button class="btn btn-primary" data-add-wish>写第一个愿望</button>' })) +
      '</div>';
    bind(el);
  }

  function form(w) {
    ui.formModal({
      title: w ? '编辑愿望' : '新的愿望',
      values: w || { category: '体验', targetDate: '' },
      fields: [
        { key: 'title', label: '想要什么', required: true, placeholder: '例：和男朋友去看一次海' },
        { key: 'category', label: '分类', type: 'select', options: ['旅行', '学习', '体验', '物品', '关系', '其他'], defaultValue: '体验' },
        { key: 'cost', label: '预计花费', type: 'number', unit: '元', min: 0 },
        { key: 'targetDate', label: '想在什么时候前实现', type: 'date' },
        { key: 'url', label: '链接（可选）', placeholder: 'https://…' },
        { key: 'note', label: '为什么想要它', type: 'textarea', rows: 3 }
      ],
      submitText: w ? '保存' : '加入清单',
      onSubmit: function (v) {
        if (w) Object.assign(w, v);
        else ZW.state.wishlist.unshift(Object.assign({ id: U.uid('wish'), done: false, createdAt: new Date().toISOString() }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-add-wish]', 'click', function () { form(null); });
    ui.on(el, '[data-edit-wish]', 'click', function (ev, t) {
      var w = (ZW.state.wishlist || []).filter(function (x) { return x.id === t.dataset.editWish; })[0];
      if (w) form(w);
    });
    ui.on(el, '[data-del-wish]', 'click', function (ev, t) {
      var id = t.dataset.delWish;
      ui.deleteConfirm('这个愿望', function () { ZW.state.wishlist = ZW.state.wishlist.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-wish-done]', 'change', function (ev, t) {
      var w = (ZW.state.wishlist || []).filter(function (x) { return x.id === t.dataset.wishDone; })[0];
      if (!w) return;
      w.done = t.checked; w.doneAt = t.checked ? new Date().toISOString() : '';
      ZW.save(true);
      if (t.checked) ui.toast('又实现一个愿望，恭喜你', { type: 'success', duration: 2200 });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-wcat]', 'click', function (ev, t) { filter = t.dataset.wcat; ZW.rerender({ keepScroll: true }); });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'wishlist', title: '愿望清单', icon: '✈️', group: '钱与物', order: 10, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
