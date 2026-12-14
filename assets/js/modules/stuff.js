/* ==========================================================================
   心妍的工作台 · 物品管理（库存 / 采购 / 耗材）
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var tab = 'inventory';
  function esc(s) { return ui.esc(s); }

  function tabsBar() {
    return ui.tabs([
      { id: 'inventory', label: '物品库存', count: (ZW.state.stuff || []).length },
      { id: 'shopping', label: '采购清单', count: (ZW.state.shopping || []).filter(function (s) { return !s.done; }).length },
      { id: 'consumables', label: '耗材提醒', count: (ZW.state.consumables || []).length }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }
  function dueOf(c) {
    var base = c.lastChange || c.openedAt;
    if (!base || !c.cycleDays) return null;
    return U.addDaysKey(base, U.num(c.cycleDays));
  }
  function statsRow() {
    var items = ZW.state.stuff || [];
    var low = items.filter(function (s) { return U.num(s.remain) <= 1; }).length;
    var expiring = items.filter(function (s) { return s.expireDate && U.daysUntil(s.expireDate) <= 14; }).length;
    var shopping = (ZW.state.shopping || []).filter(function (s) { return !s.done; }).length;
    var due = (ZW.state.consumables || []).filter(function (c) { var d = dueOf(c); return d && U.daysUntil(d) <= 7; }).length;
    return ui.stats([
      { label: '库存物品', value: items.length, unit: '件', icon: '🗃️', tone: 'brand', hint: low + ' 件快用完' },
      { label: '临期物品', value: expiring, unit: '件', icon: '⏳', tone: 'gold', hint: '14 天内到期/过期' },
      { label: '待采购', value: shopping, unit: '项', icon: '🛒', tone: 'rose' },
      { label: '该换耗材', value: due, unit: '件', icon: '🧴', tone: 'mint', hint: '7 天内到期' }
    ]);
  }

  function inventoryTab() {
    var items = (ZW.state.stuff || []).slice().sort(function (a, b) { return U.num(a.remain) - U.num(b.remain); });
    var rows = items.map(function (s) {
      var remain = U.num(s.remain);
      var pct = s.capacity ? U.clamp(remain / U.num(s.capacity) * 100, 0, 100) : U.clamp(remain * 20, 0, 100);
      var expireDays = s.expireDate ? U.daysUntil(s.expireDate) : null;
      return '<div class="item-row"><div class="item-ico">' + (s.emoji || '📦') + '</div><div class="item-main"><div class="item-name">' + esc(s.name) + ' <span class="tag ' + (remain <= 1 ? 'rose' : 'grey') + '">' + remain + ' ' + esc(s.unit || '件') + '</span></div>' +
        '<div class="item-sub">购入 ' + (s.buyDate ? U.fmtMD(s.buyDate) : '未记') + (expireDays != null ? ' · ' + (expireDays < 0 ? '已过期 ' + Math.abs(expireDays) + ' 天' : '还有 ' + expireDays + ' 天保质期') : '') + (s.note ? ' · ' + esc(s.note) : '') + '</div>' +
        '<div class="remain-bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="item-side"><button class="btn btn-sm btn-soft" data-use-stuff="' + s.id + '">用掉 1</button><div class="row gap-4 mt-4" style="justify-content:flex-end"><button class="icon-btn" data-edit-stuff="' + s.id + '">✎</button><button class="icon-btn danger" data-del-stuff="' + s.id + '">✕</button></div></div></div>';
    }).join('');
    return ui.card({
      title: '物品库存', emoji: '🗃️', sub: '护肤品、日用品、食材，用掉一次点一下，防止囤货遗忘',
      actions: '<button class="btn btn-sm btn-primary" data-add-stuff>＋ 加物品</button>',
      body: rows || '<div class="empty-inline">还没有物品。先把容易过期的东西录进来：护肤品、囤的零食、常用药。</div>'
    });
  }

  function shoppingTab() {
    var list = (ZW.state.shopping || []).slice().sort(function (a, b) { return (a.done === b.done) ? 0 : (a.done ? 1 : -1); });
    var pending = list.filter(function (s) { return !s.done; });
    var done = list.filter(function (s) { return s.done; });
    var rows = function (arr) {
      return arr.map(function (s) {
        return '<div class="list-item"><label class="ck"><input type="checkbox" data-shopping="' + s.id + '"' + (s.done ? ' checked' : '') + '><span class="ck-box"></span></label>' +
          '<div class="li-main"><div class="li-title">' + esc(s.name) + '</div><div class="li-meta">' + (s.qty ? '<span>' + esc(s.qty) + '</span>' : '') + (s.price ? '<span>' + U.fmtMoney(s.price) + '</span>' : '') + (s.note ? '<span>' + esc(s.note) + '</span>' : '') + '</div></div>' +
          '<button class="icon-btn danger" data-del-shopping="' + s.id + '">✕</button></div>';
      }).join('');
    };
    return ui.card({
      title: '采购清单', emoji: '🛒', sub: '想到什么先加进来，逛超市时直接照着买',
      actions: '<button class="btn btn-sm btn-primary" data-add-shopping>＋ 加一项</button>',
      body: '<div class="todo-add"><input class="input" id="shopping-quick" placeholder="缺什么？回车加入清单"><button class="btn btn-primary btn-icon" data-shopping-quick>＋</button></div>' +
        (pending.length ? rows(pending) : '<div class="empty-inline">清单空空的，挺好的。</div>') +
        (done.length ? '<div class="card-sub mt-12">已买到</div>' + rows(done) + '<button class="btn btn-sm btn-ghost mt-8" data-clear-shopping>清空已买</button>' : '')
    });
  }

  function consumablesTab() {
    var items = (ZW.state.consumables || []).slice().sort(function (a, b) {
      var da = dueOf(a), db = dueOf(b);
      if (!da) return 1; if (!db) return -1;
      return U.daysUntil(da) - U.daysUntil(db);
    });
    var rows = items.map(function (c) {
      var due = dueOf(c);
      var days = due ? U.daysUntil(due) : null;
      var status = days == null ? '<span class="status-pill ok">未设周期</span>' : days < 0 ? '<span class="status-pill danger">已到期 ' + Math.abs(days) + ' 天</span>' : days <= 7 ? '<span class="status-pill warn">' + days + ' 天后换</span>' : '<span class="status-pill ok">' + days + ' 天后</span>';
      return '<div class="item-row"><div class="item-ico">' + (c.emoji || '🧴') + '</div><div class="item-main"><div class="item-name">' + esc(c.name) + ' ' + status + '</div>' +
        '<div class="item-sub">开封 ' + (c.openedAt ? U.fmtMD(c.openedAt) : '—') + ' · 建议 ' + (c.cycleDays || '—') + ' 天更换' + (c.lastChange ? ' · 上次换新 ' + U.fmtMD(c.lastChange) : '') + (c.note ? ' · ' + esc(c.note) : '') + '</div></div>' +
        '<div class="item-side"><button class="btn btn-sm btn-soft" data-renew="' + c.id + '">已换新</button><div class="row gap-4 mt-4" style="justify-content:flex-end"><button class="icon-btn" data-edit-consumable="' + c.id + '">✎</button><button class="icon-btn danger" data-del-consumable="' + c.id + '">✕</button></div></div></div>';
    }).join('');
    return '<div class="grid grid-2">' +
      ui.card({ title: '耗材更换提醒', emoji: '🧴', sub: '隐形眼镜、牙刷头、内衣、粉扑、毛巾……有周期的东西', actions: '<button class="btn btn-sm btn-primary" data-add-consumable>＋ 加一件</button>', body: rows || '<div class="empty-inline">还没有耗材记录。加一件需要定期更换的东西试试。</div>' }) +
      '<section class="card"><div class="card-head"><div><div class="card-title">💡 什么是耗材</div></div></div><div class="card-body">' +
      '<div class="notice"><span class="n-ico">⏰</span><div>开封后按周期提醒更换：隐形眼镜（月抛/季抛）、电动牙刷头（3 个月）、内衣（6–12 个月）、美妆粉扑（1–2 个月）、毛巾（3 个月）、猫狗驱虫（按医嘱）。</div></div>' +
      '<div class="hint mt-8">到期的会在「今日」顶部提醒，也会在这里标红。换新后点一下「已换新」就会重新计时。</div></div></section></div>';
  }

  function render(el) {
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🗃️', title: '物品管理', desc: '库存、采购、耗材更换——把「又买重了」「过期了」这类小浪费管住。',
      actions: '<button class="btn btn-sm btn-soft" data-add-stuff>＋ 库存</button><button class="btn btn-sm btn-primary" data-add-shopping>＋ 采购</button>'
    }) + statsRow() + tabsBar() + (tab === 'inventory' ? inventoryTab() : tab === 'shopping' ? shoppingTab() : consumablesTab()) + '</div>';
    bind(el);
  }

  function bind(el) {
    ui.on(el, '[data-add-stuff]', 'click', function () {
      ui.formModal({
        title: '加一件物品',
        fields: [
          { key: 'name', label: '物品名称', required: true, placeholder: '例：修护面霜' },
          { key: 'emoji', label: '图标', defaultValue: '📦' },
          { key: 'buyDate', label: '购入日期', type: 'date', defaultValue: U.todayKey() },
          { key: 'remain', label: '现有数量', type: 'number', min: 0, step: 1, defaultValue: 1, required: true },
          { key: 'unit', label: '单位', defaultValue: '件', placeholder: '件 / 瓶 / 袋' },
          { key: 'capacity', label: '总容量', type: 'number', min: 1, tip: '用于显示余量条，可不填' },
          { key: 'expireDate', label: '到期日期', type: 'date' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.stuff.unshift(Object.assign({ id: U.uid('stuff') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-use-stuff]', 'click', function (ev, t) {
      var s = (ZW.state.stuff || []).filter(function (x) { return x.id === t.dataset.useStuff; })[0];
      if (!s) return;
      s.remain = Math.max(0, U.num(s.remain) - 1);
      s.records = s.records || [];
      s.records.push({ date: U.todayKey(), delta: -1 });
      if (s.remain === 0) ui.toast(s.name + ' 用完了，记得加进采购清单', { type: 'warn' });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-edit-stuff]', 'click', function (ev, t) {
      var s = (ZW.state.stuff || []).filter(function (x) { return x.id === t.dataset.editStuff; })[0];
      if (!s) return;
      ui.formModal({
        title: '编辑 · ' + s.name, values: s,
        fields: [{ key: 'name', label: '名称', required: true }, { key: 'remain', label: '余量', type: 'number', min: 0 }, { key: 'unit', label: '单位' }, { key: 'expireDate', label: '到期日期', type: 'date' }, { key: 'note', label: '备注', type: 'textarea', rows: 2 }],
        onSubmit: function (v) { Object.assign(s, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-stuff]', 'click', function (ev, t) {
      var id = t.dataset.delStuff;
      ui.deleteConfirm('这件物品', function () { ZW.state.stuff = ZW.state.stuff.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-add-shopping]', 'click', function () {
      ui.formModal({
        title: '加一项采购',
        fields: [{ key: 'name', label: '要买什么', required: true }, { key: 'qty', label: '数量', placeholder: '例：1 瓶' }, { key: 'price', label: '预计价格', type: 'number', min: 0, unit: '元' }, { key: 'note', label: '备注' }],
        onSubmit: function (v) { ZW.state.shopping.unshift(Object.assign({ id: U.uid('shop'), done: false }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-shopping-quick]', 'click', function () {
      var input = el.querySelector('#shopping-quick');
      if (!input || !input.value.trim()) return;
      ZW.state.shopping.unshift({ id: U.uid('shop'), name: input.value.trim(), done: false });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.target && ev.target.id === 'shopping-quick' && ev.key === 'Enter') { ev.preventDefault(); var b = el.querySelector('[data-shopping-quick]'); if (b) b.click(); }
    });
    ui.on(el, '[data-shopping]', 'change', function (ev, t) {
      var s = (ZW.state.shopping || []).filter(function (x) { return x.id === t.dataset.shopping; })[0];
      if (!s) return; s.done = t.checked; ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-shopping]', 'click', function (ev, t) {
      var id = t.dataset.delShopping;
      ZW.state.shopping = ZW.state.shopping.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-clear-shopping]', 'click', function () {
      ZW.state.shopping = (ZW.state.shopping || []).filter(function (x) { return !x.done; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-consumable]', 'click', function () {
      ui.formModal({
        title: '加一件耗材',
        fields: [
          { key: 'name', label: '名称', required: true, placeholder: '例：电动牙刷头' },
          { key: 'emoji', label: '图标', defaultValue: '🧴' },
          { key: 'openedAt', label: '开封日期', type: 'date', defaultValue: U.todayKey() },
          { key: 'cycleDays', label: '建议更换周期', type: 'number', unit: '天', min: 1, defaultValue: 90, required: true },
          { key: 'note', label: '备注' }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.consumables.push(Object.assign({ id: U.uid('cons'), lastChange: v.openedAt }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-renew]', 'click', function (ev, t) {
      var c = (ZW.state.consumables || []).filter(function (x) { return x.id === t.dataset.renew; })[0];
      if (!c) return;
      c.lastChange = U.todayKey();
      ZW.save(true); ZW.rerender({ keepScroll: true });
      ui.toast('已换新，重新开始计时', { type: 'success' });
    });
    ui.on(el, '[data-edit-consumable]', 'click', function (ev, t) {
      var c = (ZW.state.consumables || []).filter(function (x) { return x.id === t.dataset.editConsumable; })[0];
      if (!c) return;
      ui.formModal({
        title: '编辑 · ' + c.name, values: c,
        fields: [{ key: 'name', label: '名称', required: true }, { key: 'cycleDays', label: '周期（天）', type: 'number', min: 1 }, { key: 'lastChange', label: '上次换新', type: 'date' }, { key: 'note', label: '备注' }],
        onSubmit: function (v) { Object.assign(c, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-consumable]', 'click', function (ev, t) {
      var id = t.dataset.delConsumable;
      ZW.state.consumables = ZW.state.consumables.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'stuff', title: '物品管理', icon: '🗃️', group: '钱与物', order: 9, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
