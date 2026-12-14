/* ==========================================================================
   心妍的工作台 · 家人与朋友
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var tab = 'family';
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }
  function nextBirthday(birthday) {
    if (!birthday) return null;
    var b = U.toDate(birthday), now = new Date();
    var next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
    if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next.setFullYear(next.getFullYear() + 1);
    return { key: U.dayKey(next), days: U.daysUntil(U.dayKey(next)) };
  }

  function tabsBar() {
    return ui.tabs([
      { id: 'family', label: '家人档案', count: (ZW.state.family || []).length },
      { id: 'friends', label: '朋友', count: (ZW.state.friends || []).length },
      { id: 'gift', label: '送礼灵感', emoji: '🎁' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }
  function statsRow() {
    var family = ZW.state.family || [];
    var friends = ZW.state.friends || [];
    var upcoming = family.concat(friends).map(function (p) { return { p: p, b: nextBirthday(p.birthday) }; }).filter(function (x) { return x.b && x.b.days <= 30; }).sort(function (a, b) { return a.b.days - b.b.days; });
    return ui.stats([
      { label: '家人档案', value: family.length, unit: '人', icon: '👨‍👩‍👧', tone: 'brand' },
      { label: '朋友', value: friends.length, unit: '人', icon: '🤝', tone: 'rose' },
      { label: '30 天内生日', value: upcoming.length, unit: '人', icon: '🎂', tone: 'gold', hint: upcoming.length ? upcoming[0].p.name + ' ' + upcoming[0].b.days + ' 天后' : '暂时没有' },
      { label: '尺码档案', value: family.filter(function (f) { return f.shoes || f.clothing; }).length, unit: '份', icon: '📏', tone: 'mint', hint: '买礼物不用再问' }
    ]);
  }

  function familyCard(f) {
    var b = nextBirthday(f.birthday);
    return '<div class="family-card"><div class="row between"><div class="row gap-8"><div class="family-avatar">' + (f.emoji || '👤') + '</div><div><div class="family-name">' + esc(f.name) + '</div><div class="family-rel">' + esc(f.relation || '家人') + (b ? ' · ' + (b.days === 0 ? '今天生日' : b.days <= 30 ? b.days + ' 天后生日' : '') : '') + '</div></div></div>' +
      '<div class="row gap-4"><button class="icon-btn" data-edit-family="' + f.id + '">✎</button><button class="icon-btn danger" data-del-family="' + f.id + '">✕</button></div></div>' +
      '<div class="family-grid">' +
      '<div><span>身高</span>' + (f.height || '—') + ' cm</div><div><span>体重</span>' + (f.weight || '—') + ' kg</div>' +
      '<div><span>上衣尺码</span>' + esc(f.clothing || '—') + '</div><div><span>鞋码</span>' + esc(f.shoes || '—') + '</div>' +
      '<div><span>腰围</span>' + (f.waist || '—') + ' cm</div><div><span>生日</span>' + (f.birthday ? U.fmtMD(f.birthday) : '—') + '</div></div>' +
      (f.likes ? '<div class="hint mt-8">喜欢：' + esc(f.likes) + '</div>' : '') +
      (f.dislikes || f.allergies ? '<div class="hint">忌口/过敏：' + esc([f.dislikes, f.allergies].filter(Boolean).join('、')) + '</div>' : '') +
      (f.note ? '<div class="hint">' + esc(f.note) + '</div>' : '') +
      '<div class="row gap-4 mt-8"><button class="btn btn-sm btn-ghost" data-idea-for="' + esc(f.name) + '">送什么好 →</button></div></div>';
  }

  function friendCard(f) {
    var b = nextBirthday(f.birthday);
    return '<div class="family-card"><div class="row between"><div class="row gap-8"><div class="family-avatar">' + (f.emoji || '🌷') + '</div><div><div class="family-name">' + esc(f.name) + '</div><div class="family-rel">' + (b ? b.days <= 30 ? '生日还有 ' + b.days + ' 天' : '生日 ' + U.fmtMD(f.birthday) : '生日未记') + '</div></div></div>' +
      '<div class="row gap-4"><button class="icon-btn" data-edit-friend="' + f.id + '">✎</button><button class="icon-btn danger" data-del-friend="' + f.id + '">✕</button></div></div>' +
      (f.note ? '<div class="hint mt-8">' + esc(f.note) + '</div>' : '') +
      (f.tags && f.tags.length ? '<div class="row wrap gap-6 mt-8">' + f.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') + '</div>';
  }

  function giftTab() {
    var l = life();
    var ideas = (l && l.family && l.family.giftIdeas) || [];
    var callTopics = (l && l.family && l.family.callTopics) || [];
    return '<div class="grid grid-2">' +
      ui.card({ title: '送长辈 / 父母的灵感', emoji: '🎁', sub: '预算友好，心意优先', body: ideas.map(function (g) {
        return '<div class="look-card"><div class="look-name">' + esc(g.title) + ' <span class="tag gold">' + esc(g.price || '') + '</span></div><div class="look-steps">给' + esc(g.who || '家人') + ' · ' + esc(g.why || '') + '</div></div>';
      }).join('') || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '和家里聊天的话题', emoji: '☎️', sub: '不用每次只聊学习', body: callTopics.map(function (t) {
        return '<div class="look-card"><div class="look-name">' + esc(t.title) + '</div><div class="look-steps">' + esc(t.detail) + '</div></div>';
      }).join('') || '<div class="empty-inline">暂无</div>' }) +
      '</div>';
  }

  function render(el) {
    var list = tab === 'family' ? (ZW.state.family || []) : (ZW.state.friends || []);
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '👨‍👩‍👧', title: '家人与朋友', desc: '记下他们的尺码、喜好和生日，买礼物不用再开口问，也不会忘。',
      actions: '<button class="btn btn-sm btn-soft" data-add-family>＋ 家人</button><button class="btn btn-sm btn-primary" data-add-friend>＋ 朋友</button>'
    }) + statsRow() + tabsBar() +
      (tab === 'gift' ? giftTab() : '<div class="grid grid-3">' + (list.length ? list.map(tab === 'family' ? familyCard : friendCard).join('') : ui.empty({ icon: tab === 'family' ? '👨‍👩‍👧' : '🌷', title: '还没有档案', text: '先加爸妈，再慢慢补上他们的尺码和喜好。', action: '<button class="btn btn-primary" data-add-' + (tab === 'family' ? 'family' : 'friend') + '>添加第一个</button>' })) + '</div>') +
      '</div>';
    bind(el);
  }

  function familyForm(f) {
    ui.formModal({
      title: f ? '编辑家人档案' : '添加家人',
      values: f || {},
      fields: [
        { key: 'name', label: '姓名/称呼', required: true, placeholder: '例：妈妈' },
        { key: 'relation', label: '关系', placeholder: '例：妈妈 / 爸爸 / 弟弟' },
        { key: 'emoji', label: '头像', defaultValue: '👩' },
        { key: 'birthday', label: '生日', type: 'date' },
        { key: 'height', label: '身高', type: 'number', unit: 'cm' },
        { key: 'weight', label: '体重', type: 'number', unit: 'kg' },
        { key: 'clothing', label: '上衣尺码', placeholder: '例：M / 165/88A' },
        { key: 'shoes', label: '鞋码', placeholder: '例：38' },
        { key: 'waist', label: '腰围', type: 'number', unit: 'cm' },
        { key: 'likes', label: '喜欢什么', type: 'textarea', rows: 2 },
        { key: 'dislikes', label: '不喜欢/忌口', type: 'textarea', rows: 2 },
        { key: 'allergies', label: '过敏', placeholder: '可不填' },
        { key: 'note', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        if (f) Object.assign(f, v);
        else ZW.state.family.push(Object.assign({ id: U.uid('fam') }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }
  function friendForm(f) {
    ui.formModal({
      title: f ? '编辑朋友' : '添加朋友',
      values: f || {},
      fields: [
        { key: 'name', label: '名字', required: true },
        { key: 'emoji', label: '头像 emoji', defaultValue: '🌷' },
        { key: 'birthday', label: '生日', type: 'date' },
        { key: 'tags', label: '标签', type: 'tags', placeholder: '大学同学、室友、一起拍照' },
        { key: 'note', label: '备注', type: 'textarea', rows: 3 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        if (f) Object.assign(f, v);
        else ZW.state.friends.push(Object.assign({ id: U.uid('fri') }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-add-family]', 'click', function () { familyForm(null); });
    ui.on(el, '[data-add-friend]', 'click', function () { friendForm(null); });
    ui.on(el, '[data-edit-family]', 'click', function (ev, t) {
      var f = (ZW.state.family || []).filter(function (x) { return x.id === t.dataset.editFamily; })[0];
      if (f) familyForm(f);
    });
    ui.on(el, '[data-edit-friend]', 'click', function (ev, t) {
      var f = (ZW.state.friends || []).filter(function (x) { return x.id === t.dataset.editFriend; })[0];
      if (f) friendForm(f);
    });
    ui.on(el, '[data-del-family]', 'click', function (ev, t) {
      var id = t.dataset.delFamily;
      ui.deleteConfirm('这位家人的档案', function () { ZW.state.family = ZW.state.family.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-del-friend]', 'click', function (ev, t) {
      var id = t.dataset.delFriend;
      ui.deleteConfirm('这位朋友', function () { ZW.state.friends = ZW.state.friends.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-idea-for]', 'click', function (ev, t) {
      var l = life();
      var ideas = (l && l.family && l.family.giftIdeas) || [];
      var body = ideas.map(function (g) { return '<div class="look-card"><div class="look-name">' + esc(g.title) + ' <span class="tag gold">' + esc(g.price || '') + '</span></div><div class="look-steps">给' + esc(g.who || '家人') + ' · ' + esc(g.why || '') + '</div></div>'; }).join('');
      ui.modal({ title: '给' + t.dataset.ideaFor + '送什么', body: body || '<div class="empty-inline">暂无灵感</div>', footer: [{ label: '关闭', kind: 'btn-primary' }] });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'family', title: '家人朋友', icon: '👨‍👩‍👧', group: '关系', order: 11, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
