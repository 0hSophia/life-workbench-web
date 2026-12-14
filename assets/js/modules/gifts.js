/* ==========================================================================
   心妍的工作台 · 人情台账
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var filter = '全部';
  function esc(s) { return ui.esc(s); }
  var TAGS = ['全部', '生日', '喜事', '节日', '随礼', '其他'];

  function statsRow() {
    var list = ZW.state.gifts || [];
    var giveCash = U.sum(list, function (g) { return U.num(g.cash); });
    var giveItem = U.sum(list, function (g) { return U.num(g.giveValue); });
    var recv = U.sum(list, function (g) { return U.num(g.receivedValue); });
    return ui.stats([
      { label: '记录', value: list.length, unit: '条', icon: '🤝', tone: 'brand' },
      { label: '送出的礼金', value: U.fmtMoney(giveCash), icon: '🧧', tone: 'rose', hint: giveItem ? '礼物另约 ' + U.fmtMoney(giveItem) : '' },
      { label: '收回的礼金', value: U.fmtMoney(recv), icon: '🎁', tone: 'mint' },
      { label: '人情差额', value: U.fmtMoney(recv - giveCash - giveItem), icon: '⚖️', tone: 'gold', hint: '只是个参考，别太计较' }
    ]);
  }

  function render(el) {
    var list = (ZW.state.gifts || []).filter(function (g) { return filter === '全部' || g.tag === filter; }).slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    var rows = list.map(function (g) {
      return '<tr><td>' + esc(g.who) + '</td><td>' + (g.date ? U.fmtMD(g.date) : '—') + '</td>' +
        '<td>' + (g.give ? esc(g.give) : '') + (g.giveValue ? ' <span class="muted tiny">(' + U.fmtMoney(g.giveValue) + ')</span>' : '') + '</td>' +
        '<td class="num">' + (g.cash ? U.fmtMoney(g.cash) : '—') + '</td>' +
        '<td class="num">' + (g.receivedValue ? U.fmtMoney(g.receivedValue) : '—') + '</td>' +
        '<td>' + esc(g.note || '') + '</td>' +
        '<td><button class="icon-btn" data-edit-gift="' + g.id + '">✎</button><button class="icon-btn danger" data-del-gift="' + g.id + '">✕</button></td></tr>';
    }).join('');
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🤝', title: '人情台账', desc: '随礼、生日、回礼，记清楚不是计较，是让自己有备无患。',
      actions: '<button class="btn btn-sm btn-primary" data-add-gift>＋ 记一笔</button>'
    }) + statsRow() +
      '<div class="scroll-x">' + TAGS.map(function (t) { return ui.chip(t, { active: filter === t, data: { gtag: t } }); }).join('') + '</div>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📒 往来记录</div><div class="card-sub">' + list.length + ' 条</div></div></div><div class="card-body">' +
      (list.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>对方</th><th>日期</th><th>我方送出</th><th>礼金</th><th>对方回赠</th><th>备注</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty-inline">还没有人情记录。第一次随礼或收到回礼时记一笔，之后就有参考了。</div>') +
      '</div></section></div>';
    bind(el);
  }

  function form(g) {
    ui.formModal({
      title: g ? '编辑人情记录' : '记一笔人情',
      values: g || { tag: '生日' },
      fields: [
        { key: 'who', label: '对方', required: true, placeholder: '例：室友小林' },
        { key: 'date', label: '发生日期', type: 'date', defaultValue: U.todayKey(), required: true },
        { key: 'tag', label: '场合', type: 'select', options: ['生日', '喜事', '节日', '随礼', '其他'], defaultValue: '生日' },
        { key: 'give', label: '我方送出（礼物）', placeholder: '例：一支口红' },
        { key: 'giveValue', label: '礼物价值', type: 'number', unit: '元', min: 0 },
        { key: 'cash', label: '礼金', type: 'number', unit: '元', min: 0 },
        { key: 'receivedValue', label: '对方回赠价值', type: 'number', unit: '元', min: 0 },
        { key: 'note', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        if (g) Object.assign(g, v);
        else ZW.state.gifts.unshift(Object.assign({ id: U.uid('gift'), createdAt: new Date().toISOString() }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-add-gift]', 'click', function () { form(null); });
    ui.on(el, '[data-edit-gift]', 'click', function (ev, t) {
      var g = (ZW.state.gifts || []).filter(function (x) { return x.id === t.dataset.editGift; })[0];
      if (g) form(g);
    });
    ui.on(el, '[data-del-gift]', 'click', function (ev, t) {
      var id = t.dataset.delGift;
      ui.deleteConfirm('这条人情记录', function () { ZW.state.gifts = ZW.state.gifts.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-gtag]', 'click', function (ev, t) { filter = t.dataset.gtag; ZW.rerender({ keepScroll: true }); });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'gifts', title: '人情台账', icon: '🤝', group: '关系', order: 13, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
