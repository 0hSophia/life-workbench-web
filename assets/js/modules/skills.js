/* ==========================================================================
   心妍的工作台 · 技能与课程
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var tab = 'skills';
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }

  function tabsBar() {
    return ui.tabs([
      { id: 'skills', label: '技能清单', count: (ZW.state.skills || []).length },
      { id: 'notes', label: '学习笔记', count: (ZW.state.skillNotes || []).length },
      { id: 'library', label: '教程灵感', emoji: '🎬' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function statsRow() {
    var skills = ZW.state.skills || [];
    var items = [];
    skills.forEach(function (s) { items = items.concat(s.items || []); });
    var done = items.filter(function (i) { return i.done; }).length;
    var minutes = U.sum(items.filter(function (i) { return i.done; }), function (i) { return U.num(i.minutes); });
    return ui.stats([
      { label: '在学技能', value: skills.filter(function (s) { return (s.items || []).some(function (i) { return !i.done; }); }).length, unit: '项', icon: '💡', tone: 'brand' },
      { label: '完成小项', value: done, unit: '/' + items.length, icon: '✅', tone: 'mint' },
      { label: '累计投入', value: Math.round(minutes / 60 * 10) / 10, unit: 'h', icon: '⏱', tone: 'rose' },
      { label: '学习笔记', value: (ZW.state.skillNotes || []).length, unit: '篇', icon: '📝', tone: 'gold' }
    ]);
  }

  function skillCard(s) {
    var items = s.items || [];
    var done = items.filter(function (i) { return i.done; }).length;
    var pct = items.length ? U.pct(done, items.length) : 0;
    var rows = items.map(function (it) {
      return '<div class="list-item"><label class="ck"><input type="checkbox" data-skill-item="' + s.id + '|' + it.id + '"' + (it.done ? ' checked' : '') + '><span class="ck-box"></span></label>' +
        '<div class="li-main"><div class="li-title' + (it.done ? ' muted' : '') + '">' + (it.url ? '<a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.title) + '</a>' : esc(it.title)) + '</div>' +
        '<div class="li-meta"><span class="tag grey">' + esc(it.type || '视频') + '</span>' + (it.minutes ? '<span>' + it.minutes + ' 分钟</span>' : '') + (it.notes ? '<span>' + esc(it.notes.slice(0, 36)) + '</span>' : '') + '</div></div>' +
        '<button class="icon-btn danger" data-del-skill-item="' + s.id + '|' + it.id + '">✕</button></div>';
    }).join('');
    return '<section class="card"><div class="card-head"><div><div class="card-title">' + (s.emoji || '💡') + ' ' + esc(s.name) + '</div>' +
      '<div class="card-sub">' + esc(s.goal || '') + '</div></div><span class="tag">' + done + '/' + items.length + '</span></div>' +
      '<div class="card-body"><div class="progress"><div class="progress-bar" style="width:' + pct + '%"></div></div>' +
      (rows || '<div class="empty-inline">还没有学习条目。加一条视频、一课教程或一个练习。</div>') +
      '<div class="row gap-6 mt-8"><button class="btn btn-sm btn-soft" data-add-skill-item="' + s.id + '">＋ 加学习项</button>' +
      '<button class="btn btn-sm btn-ghost" data-edit-skill="' + s.id + '">编辑</button>' +
      '<button class="btn btn-sm btn-ghost" data-del-skill="' + s.id + '">删除</button></div>' +
      '<div class="hint mt-8">建议：一次只开一个坑，学完再开下一个。期末月先收藏，不急着学。</div></div></section>';
  }

  function skillsTab() {
    var list = ZW.state.skills || [];
    var templates = [
      { name: '化妆入门（考后启动）', emoji: '💄', goal: '考完试用 4 周从零到能化一个干净的日常妆', items: [
        { title: '认识自己的脸型与肤色', type: '图文', minutes: 30 },
        { title: '底妆：遮瑕 + 定妆的顺序', type: '视频', minutes: 20 },
        { title: '眉毛：找到适合自己的眉形', type: '视频', minutes: 20 },
        { title: '一次完整的上手练习', type: '练习', minutes: 40 }
      ] },
      { name: '手机摄影', emoji: '📷', goal: '随手一拍也能有氛围感', items: [
        { title: '三分法与前景', type: '视频', minutes: 15 },
        { title: '找到今天的光', type: '练习', minutes: 10 },
        { title: '学会用裁切修图', type: '练习', minutes: 10 }
      ] },
      { name: 'AI 工具', emoji: '🤖', goal: '让 AI 帮我整理文献、做汇报、写代码', items: [
        { title: '用 AI 读懂一篇论文的摘要', type: '练习', minutes: 20 },
        { title: '搭一个自己的提示词模板库', type: '练习', minutes: 30 }
      ] }
    ];
    return '<div class="toolbar mb-8"><div class="card-sub">技能是长期的事，期末月只记录不逼自己学。</div><div class="spacer"></div>' +
      '<button class="btn btn-sm btn-primary" data-add-skill>＋ 新技能</button>' +
      (list.length ? '' : '<button class="btn btn-sm btn-soft" data-skill-template>用推荐模板开始</button>') + '</div>' +
      '<div class="grid grid-2">' + (list.map(skillCard).join('') || '<div class="empty"><div class="empty-icon">💡</div><div class="empty-title">还没有技能清单</div><div class="empty-text">想学化妆、拍照、剪辑、AI 工具，都可以先建一个「学习项目」，再往里加具体的视频和练习。</div></div>') + '</div>';
  }

  function notesTab() {
    var notes = (ZW.state.skillNotes || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var items = notes.map(function (n) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(n.title) + '</div>' +
        '<div class="li-sub">' + U.fmtMD(n.date) + (n.tags && n.tags.length ? ' · ' + n.tags.map(function (t) { return '#' + esc(t); }).join(' ') : '') + '</div>' +
        '<div class="li-sub mt-4" style="white-space:pre-wrap">' + ui.nl2br(n.content) + '</div></div>' +
        '<button class="icon-btn danger" data-del-note="' + n.id + '">✕</button></div>';
    }).join('');
    return ui.card({
      title: '学习笔记', emoji: '📝', sub: '视频看到一半的灵感、软件操作、穿搭观察，都算',
      actions: '<button class="btn btn-sm btn-primary" data-add-note>＋ 写笔记</button>',
      body: items || '<div class="empty-inline">还没有学习笔记。</div>'
    });
  }

  function libraryTab() {
    var l = life();
    if (!l) return ui.empty({ icon: '🎬', title: '教程库还没加载', text: '刷新一下页面试试。' });
    var photoTips = (l.photo && l.photo.tips || []).map(function (t) { return '<div class="look-card"><div class="look-name">📷 ' + esc(t.title) + '</div><div class="look-steps">' + esc(t.detail) + '</div></div>'; }).join('');
    var lessons = (l.photo && l.photo.lessons || []).map(function (x) { return '<div class="list-item"><div class="li-main"><div class="li-title">' + (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a>' : esc(x.title)) + '</div><div class="li-sub">' + esc(x.why || '') + '</div></div></div>'; }).join('');
    var memory = (l.study && l.study.memory || []).map(function (m) { return '<div class="look-card"><div class="look-name">🧠 ' + esc(m.name) + '</div><div class="look-steps">' + esc(m.detail) + '</div></div>'; }).join('');
    var focus = (l.study && l.study.focus || []).map(function (m) { return '<div class="look-card"><div class="look-name">🎯 ' + esc(m.title) + '</div><div class="look-steps">' + esc(m.detail) + '</div></div>'; }).join('');
    return '<div class="grid grid-2">' +
      ui.card({ title: '手机摄影', emoji: '📷', sub: '不花时间也能拍好看', body: (photoTips || '') + (lessons ? '<div class="card-sub mt-12">课程</div>' + lessons : '') }) +
      ui.card({ title: '记忆与专注', emoji: '🧠', sub: '期末能用上的硬技巧', body: (memory || '') + (focus || '') }) +
      '</div>';
  }

  function render(el) {
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '💡', title: '技能与课程', desc: '化妆、摄影、剪辑、AI 工具——先建清单，再慢慢填。期末之后会解锁更多练习。',
      actions: '<button class="btn btn-sm btn-soft" data-add-note>＋ 笔记</button>'
    }) + statsRow() + tabsBar() +
      (tab === 'skills' ? skillsTab() : tab === 'notes' ? notesTab() : libraryTab()) + '</div>';
    bind(el);
  }

  function addSkill() {
    ui.formModal({
      title: '新建学习项目',
      fields: [
        { key: 'name', label: '想学什么', required: true, placeholder: '例：化妆入门' },
        { key: 'emoji', label: '图标', defaultValue: '💡', placeholder: '一个 emoji' },
        { key: 'goal', label: '学完想达到什么程度', type: 'textarea', rows: 2, placeholder: '例：能自己化一个干净的日常妆' }
      ],
      submitText: '创建',
      onSubmit: function (v) {
        ZW.state.skills.unshift({ id: U.uid('skill'), name: v.name, emoji: v.emoji, goal: v.goal, items: [] });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }
  function addSkillItem(skill) {
    ui.formModal({
      title: '加学习项 · ' + skill.name,
      fields: [
        { key: 'title', label: '标题', required: true, placeholder: '例：底妆的正确顺序' },
        { key: 'type', label: '类型', type: 'select', options: ['视频', '图文', '练习', '课程', '其他'], defaultValue: '视频' },
        { key: 'url', label: '链接', placeholder: 'https://…' },
        { key: 'minutes', label: '预计时长', type: 'number', unit: '分钟', min: 1, max: 600, defaultValue: 20 },
        { key: 'notes', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '添加',
      onSubmit: function (v) {
        skill.items = skill.items || [];
        skill.items.push({ id: U.uid('si'), done: false, createdAt: new Date().toISOString(), title: v.title, type: v.type, url: v.url, minutes: v.minutes, notes: v.notes });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-add-skill]', 'click', addSkill);
    ui.on(el, '[data-add-skill-item]', 'click', function (ev, t) {
      var s = (ZW.state.skills || []).filter(function (x) { return x.id === t.dataset.addSkillItem; })[0];
      if (s) addSkillItem(s);
    });
    ui.on(el, '[data-edit-skill]', 'click', function (ev, t) {
      var s = (ZW.state.skills || []).filter(function (x) { return x.id === t.dataset.editSkill; })[0];
      if (s) ui.formModal({
        title: '编辑学习项目', values: s,
        fields: [{ key: 'name', label: '名称', required: true }, { key: 'emoji', label: '图标' }, { key: 'goal', label: '目标', type: 'textarea', rows: 2 }],
        onSubmit: function (v) { s.name = v.name; s.emoji = v.emoji; s.goal = v.goal; ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-skill]', 'click', function (ev, t) {
      var id = t.dataset.delSkill;
      ui.deleteConfirm('这个学习项目', function () {
        ZW.state.skills = ZW.state.skills.filter(function (x) { return x.id !== id; });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-skill-item]', 'change', function (ev, t) {
      var p = t.dataset.skillItem.split('|');
      var s = (ZW.state.skills || []).filter(function (x) { return x.id === p[0]; })[0];
      if (!s) return;
      var it = (s.items || []).filter(function (i) { return i.id === p[1]; })[0];
      if (!it) return;
      it.done = t.checked;
      ZW.save(true);
      if (t.checked) ui.toast('又学会一点', { type: 'success', duration: 1300 });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-skill-item]', 'click', function (ev, t) {
      var p = t.dataset.delSkillItem.split('|');
      var s = (ZW.state.skills || []).filter(function (x) { return x.id === p[0]; })[0];
      if (s) { s.items = (s.items || []).filter(function (i) { return i.id !== p[1]; }); ZW.save(true); ZW.rerender({ keepScroll: true }); }
    });
    ui.on(el, '[data-skill-template]', 'click', function () {
      var templates = [
        { name: '化妆入门（考后启动）', emoji: '💄', goal: '考完试用 4 周从零到能化一个干净的日常妆', items: [
          { title: '认识自己的脸型与肤色', type: '图文', minutes: 30 },
          { title: '底妆：遮瑕 + 定妆的顺序', type: '视频', minutes: 20 },
          { title: '眉毛：找到适合自己的眉形', type: '视频', minutes: 20 },
          { title: '一次完整的上手练习', type: '练习', minutes: 40 }
        ] },
        { name: '手机摄影', emoji: '📷', goal: '随手一拍也能有氛围感', items: [
          { title: '三分法与前景', type: '视频', minutes: 15 },
          { title: '找到今天的光', type: '练习', minutes: 10 },
          { title: '学会用裁切修图', type: '练习', minutes: 10 }
        ] }
      ];
      templates.forEach(function (t) {
        t.items = t.items.map(function (i) { return Object.assign({ id: U.uid('si'), done: false }, i); });
        t.id = U.uid('skill');
        ZW.state.skills.push(t);
      });
      ZW.save(true); ZW.rerender({ keepScroll: true });
      ui.toast('加了两套起步模板，考后再开始', { type: 'success' });
    });
    ui.on(el, '[data-add-note]', 'click', function () {
      ui.formModal({
        title: '写学习笔记',
        fields: [
          { key: 'title', label: '标题', required: true, placeholder: '例：修图时发现的小技巧' },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'tags', label: '标签', type: 'tags', placeholder: '摄影、AI、穿搭' },
          { key: 'content', label: '正文', type: 'textarea', rows: 6, required: true }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.skillNotes.unshift(Object.assign({ id: U.uid('note') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-note]', 'click', function (ev, t) {
      var id = t.dataset.delNote;
      ZW.state.skillNotes = ZW.state.skillNotes.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'skills', title: '技能课程', icon: '💡', group: '学业', order: 4, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
