/* ==========================================================================
   心妍的工作台 · 学生组织
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var tab = 'overview';
  function esc(s) { return ui.esc(s); }
  var DAYS = { 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 0: '周日' };

  function orgs() { return ZW.state.organizations || []; }
  function tasks() { return ZW.state.orgTasks || []; }
  function meetings() { return ZW.state.orgMeetings || []; }
  function events() { return ZW.state.orgEvents || []; }
  function orgName(id) { var o = orgs().filter(function (x) { return x.id === id; })[0]; return o ? o.name : ''; }

  function tabsBar() {
    return ui.tabs([
      { id: 'overview', label: '组织概览', count: orgs().length },
      { id: 'tasks', label: '任务分工', count: tasks().filter(function (t) { return !t.done; }).length },
      { id: 'meetings', label: '会议记录', count: meetings().length },
      { id: 'events', label: '活动策划', count: events().filter(function (e) { return e.status !== '已完成'; }).length }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function statsRow() {
    var pending = tasks().filter(function (t) { return !t.done; });
    var overdue = pending.filter(function (t) { return t.due && U.daysUntil(t.due) < 0; });
    var upcomingEvents = events().filter(function (e) { return e.status !== '已完成'; });
    return ui.stats([
      { label: '组织 / 社团', value: orgs().length, unit: '个', icon: '🏛', tone: 'brand' },
      { label: '待办任务', value: pending.length, unit: '件', icon: '📌', tone: 'rose', hint: overdue.length ? overdue.length + ' 件已逾期' : '都还来得及' },
      { label: '会议记录', value: meetings().length, unit: '次', icon: '🗣', tone: 'mint' },
      { label: '进行中活动', value: upcomingEvents.length, unit: '个', icon: '🎪', tone: 'gold' }
    ]);
  }

  function overviewTab() {
    var list = orgs();
    if (!list.length) {
      return ui.empty({
        icon: '🏛', title: '还没有学生组织档案',
        text: '你在学生组织里负责什么？把组织、例会时间、当前任务记进来，就不会再漏掉通知和分工。',
        action: '<button class="btn btn-primary" data-add-org>添加第一个组织</button>'
      });
    }
    var cards = list.map(function (o) {
      var pending = tasks().filter(function (t) { return t.orgId === o.id && !t.done; }).length;
      return '<section class="card hoverable"><div class="card-head"><div><div class="card-title">🏛 ' + esc(o.name) + '</div><div class="card-sub">' + esc(o.role || '成员') + '</div></div>' +
        '<div class="row gap-4"><button class="icon-btn" data-edit-org="' + o.id + '">✎</button><button class="icon-btn danger" data-del-org="' + o.id + '">✕</button></div></div>' +
        '<div class="card-body"><div class="row wrap gap-8">' +
        (o.meetingDay != null && o.meetingDay !== '' ? '<span class="tag">📅 例会 ' + DAYS[o.meetingDay] + ' ' + esc(o.meetingTime || '') + '</span>' : '') +
        (o.place ? '<span class="tag grey">📍 ' + esc(o.place) + '</span>' : '') +
        (o.members ? '<span class="tag grey">👥 ' + esc(o.members) + '</span>' : '') +
        '<span class="tag ' + (pending ? 'rose' : 'mint') + '">待办 ' + pending + ' 件</span></div>' +
        (o.note ? '<p class="small muted mt-8">' + esc(o.note) + '</p>' : '') +
        (o.leader ? '<div class="hint mt-4">负责人：' + esc(o.leader) + '</div>' : '') +
        '</div></section>';
    }).join('');
    return '<div class="grid grid-2">' + cards + '</div>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💡 学生组织怎么记才不累</div></div></div><div class="card-body">' +
      '<div class="notice"><span class="n-ico">✦</span><div>只记三件事：<b>我负责什么</b>、<b>下次例会</b>、<b>本周要交付什么</b>。通知群里刷屏的信息不用抄，把结论记在会议记录里就够了。</div></div>' +
      '<div class="hint mt-8">期末月建议把组织任务集中到每周固定一个晚上处理，别让它切碎复习时间。</div></div></section>';
  }

  function tasksTab() {
    var list = tasks().slice().sort(function (a, b) { return (a.done === b.done) ? 0 : a.done ? 1 : -1; });
    var items = list.map(function (t) {
      var due = t.due ? U.daysUntil(t.due) : null;
      var dueTag = due == null ? '' : due < 0 ? '<span class="tag rose">逾期 ' + Math.abs(due) + ' 天</span>' : due <= 2 ? '<span class="tag gold">' + (due === 0 ? '今天截止' : due + ' 天后') + '</span>' : '<span class="tag grey">' + due + ' 天后</span>';
      return '<div class="list-item"><label class="ck"><input type="checkbox" data-org-task="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="ck-box"></span></label>' +
        '<div class="li-main"><div class="li-title' + (t.done ? ' muted' : '') + '">' + esc(t.title) + '</div>' +
        '<div class="li-meta"><span class="tag grey">' + esc(orgName(t.orgId) || '未归类') + '</span>' + dueTag + (t.assignee ? '<span>👤 ' + esc(t.assignee) + '</span>' : '') + (t.note ? '<span>' + esc(t.note) + '</span>' : '') + '</div></div>' +
        '<button class="icon-btn" data-edit-org-task="' + t.id + '">✎</button><button class="icon-btn danger" data-del-org-task="' + t.id + '">✕</button></div>';
    }).join('');
    return ui.card({
      title: '任务分工', emoji: '📌', sub: '只记需要你负责或跟进的事',
      actions: '<button class="btn btn-sm btn-primary" data-add-org-task>＋ 加任务</button>',
      body: items || '<div class="empty-inline">还没有组织任务。下次开完会，把分给你的那一两件事记下来。</div>'
    });
  }

  function meetingsTab() {
    var list = meetings().slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    var items = list.map(function (m) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(m.title || '例会') + ' <span class="tag grey">' + esc(orgName(m.orgId) || '') + '</span></div>' +
        '<div class="li-sub">' + U.fmtMD(m.date) + (m.minutes ? ' · ' + m.minutes + ' 分钟' : '') + '</div>' +
        (m.decisions ? '<div class="li-sub mt-4"><b>结论：</b>' + esc(m.decisions) + '</div>' : '') +
        (m.next ? '<div class="li-meta">下一步：' + esc(m.next) + '</div>' : '') + '</div>' +
        '<button class="icon-btn danger" data-del-org-meeting="' + m.id + '">✕</button></div>';
    }).join('');
    return ui.card({
      title: '会议记录', emoji: '🗣', sub: '只写结论和下一步，不用记全程',
      actions: '<button class="btn btn-sm btn-primary" data-add-org-meeting>＋ 记一次</button>',
      body: items || '<div class="empty-inline">还没有会议记录。下次例会结束前花 2 分钟写一下结论。</div>'
    });
  }

  function eventsTab() {
    var list = events().slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    var cards = list.map(function (e) {
      var checks = e.checklist || [];
      var done = checks.filter(function (c) { return c.done; }).length;
      var pct = checks.length ? U.pct(done, checks.length) : 0;
      var days = e.date ? U.daysUntil(e.date) : null;
      return '<section class="card"><div class="card-head"><div><div class="card-title">🎪 ' + esc(e.title) + '</div><div class="card-sub">' + esc(orgName(e.orgId) || '') + (e.date ? ' · ' + U.fmtMD(e.date) : '') + (days != null && e.status !== '已完成' ? ' · ' + (days >= 0 ? '还有 ' + days + ' 天' : '已结束') : '') + '</div></div>' +
        '<div class="row gap-4"><span class="tag ' + (e.status === '已完成' ? 'mint' : 'gold') + '">' + esc(e.status || '筹备中') + '</span><button class="icon-btn" data-edit-org-event="' + e.id + '">✎</button><button class="icon-btn danger" data-del-org-event="' + e.id + '">✕</button></div></div>' +
        '<div class="card-body">' + (checks.length ? '<div class="progress"><div class="progress-bar" style="width:' + pct + '%"></div></div><div class="between small mt-4"><span>筹备 ' + done + '/' + checks.length + '</span><span class="muted">' + pct + '%</span></div>' : '<div class="hint">还没有筹备清单</div>') +
        '<div class="mt-8">' + checks.map(function (c) { return '<label class="ck plain" style="min-height:30px"><input type="checkbox" data-org-event-item="' + e.id + '|' + c.id + '"' + (c.done ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label small">' + esc(c.text) + '</span></label>'; }).join('') + '</div>' +
        '<div class="row gap-6 mt-8"><button class="btn btn-sm btn-soft" data-add-event-item="' + e.id + '">＋ 加筹备项</button>' + (e.budget ? '<span class="tag gold">预算 ' + U.fmtMoney(e.budget) + '</span>' : '') + '</div>' +
        (e.note ? '<div class="hint mt-8">' + esc(e.note) + '</div>' : '') +
        '</div></section>';
    }).join('');
    return '<div class="toolbar mb-8"><span class="hint">活动策划用 checklist 推进，比脑子里记可靠。</span><div class="spacer"></div><button class="btn btn-sm btn-primary" data-add-org-event>＋ 新活动</button></div>' +
      (cards ? '<div class="grid grid-2">' + cards + '</div>' : ui.empty({ icon: '🎪', title: '还没有活动策划', text: '办活动最怕漏事情，把筹备项列成清单就稳了。', action: '<button class="btn btn-primary" data-add-org-event>加一个活动</button>' }));
  }

  function render(el) {
    var body = tab === 'overview' ? overviewTab() : tab === 'tasks' ? tasksTab() : tab === 'meetings' ? meetingsTab() : eventsTab();
    var quiet = (ZW.state.settings.orgQuietUntil || '') >= U.todayKey();
    var quietBanner = quiet ? '<div class="notice mint"><span class="n-ico">🔕</span><div><b>期末静音中</b> · 组织提醒会安静到 ' + U.fmtMD(ZW.state.settings.orgQuietUntil) + '（最后一场考试后），期间只保留一次性重要活动提醒。' +
      '<div class="mt-8"><button class="btn btn-sm btn-ghost" data-org-unquiet>提前恢复提醒</button></div></div></div>' : '';
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🏛', title: '学生组织', desc: '组织、例会、任务、活动，只记结论和需要你做的事。期末月它会自动低调一点。',
      actions: '<button class="btn btn-sm btn-soft" data-add-org>＋ 组织</button><button class="btn btn-sm btn-primary" data-add-org-task>＋ 任务</button>'
    }) + statsRow() + quietBanner + tabsBar() + body + '</div>';
    bind(el);
  }

  function orgForm(o) {
    ui.formModal({
      title: o ? '编辑组织' : '添加学生组织',
      values: o || {},
      fields: [
        { key: 'name', label: '组织名称', required: true, placeholder: '例：院学生会宣传部' },
        { key: 'role', label: '我的角色', placeholder: '例：干事 / 部长 / 组员' },
        { key: 'meetingDay', label: '例会星期', type: 'select', options: [{ value: '', label: '不固定' }].concat(Object.keys(DAYS).map(function (d) { return { value: d, label: DAYS[d] }; })) },
        { key: 'meetingTime', label: '例会时间', placeholder: '例：20:00-21:00' },
        { key: 'place', label: '地点', placeholder: '可不填' },
        { key: 'leader', label: '负责人', placeholder: '可不填' },
        { key: 'members', label: '规模', placeholder: '例：15 人' },
        { key: 'note', label: '我在做什么', type: 'textarea', rows: 3, placeholder: '例：负责海报和推文，每周 1-2 张图' }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        if (o) Object.assign(o, v);
        else ZW.state.organizations.push(Object.assign({ id: U.uid('org') }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function taskForm(t) {
    ui.formModal({
      title: t ? '编辑组织任务' : '新组织任务',
      values: t || { priority: 2 },
      fields: [
        { key: 'title', label: '要做的事', required: true, placeholder: '例：出活动推文初稿' },
        { key: 'orgId', label: '所属组织', type: 'select', options: [{ value: '', label: '不归类' }].concat(orgs().map(function (o) { return { value: o.id, label: o.name }; })) },
        { key: 'due', label: '截止日期', type: 'date' },
        { key: 'assignee', label: '负责人', placeholder: '可不填' },
        { key: 'priority', label: '优先级', type: 'select', options: [{ value: 3, label: '重要且急' }, { value: 2, label: '普通' }, { value: 1, label: '不着急' }], defaultValue: 2 },
        { key: 'note', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        if (t) Object.assign(t, v);
        else ZW.state.orgTasks.unshift(Object.assign({ id: U.uid('otask'), done: false }, v));
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-org-unquiet]', 'click', function () {
      ZW.state.settings.orgQuietUntil = '';
      ZW.save(true);
      ui.toast('组织提醒已提前恢复', { type: 'success' });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-org]', 'click', function () { orgForm(null); });
    ui.on(el, '[data-edit-org]', 'click', function (ev, t) {
      var o = orgs().filter(function (x) { return x.id === t.dataset.editOrg; })[0];
      if (o) orgForm(o);
    });
    ui.on(el, '[data-del-org]', 'click', function (ev, t) {
      var o = orgs().filter(function (x) { return x.id === t.dataset.delOrg; })[0];
      if (!o) return;
      ui.deleteConfirm(o.name, function () {
        ZW.state.organizations = orgs().filter(function (x) { return x.id !== o.id; });
        ZW.state.orgTasks = tasks().filter(function (x) { return x.orgId !== o.id; });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-add-org-task]', 'click', function () { taskForm(null); });
    ui.on(el, '[data-edit-org-task]', 'click', function (ev, t) {
      var x = tasks().filter(function (i) { return i.id === t.dataset.editOrgTask; })[0];
      if (x) taskForm(x);
    });
    ui.on(el, '[data-org-task]', 'change', function (ev, t) {
      var x = tasks().filter(function (i) { return i.id === t.dataset.orgTask; })[0];
      if (!x) return;
      x.done = t.checked; x.doneAt = t.checked ? new Date().toISOString() : '';
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-org-task]', 'click', function (ev, t) {
      var id = t.dataset.delOrgTask;
      ZW.state.orgTasks = tasks().filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-org-meeting]', 'click', function () {
      ui.formModal({
        title: '记一次会议',
        fields: [
          { key: 'orgId', label: '哪个组织', type: 'select', options: orgs().map(function (o) { return { value: o.id, label: o.name }; }) },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'title', label: '主题', placeholder: '例：例会 / 活动筹备会' },
          { key: 'minutes', label: '时长', type: 'number', unit: '分钟', min: 0, max: 300 },
          { key: 'decisions', label: '结论', type: 'textarea', rows: 3, required: true, placeholder: '只记结论，不用记全程' },
          { key: 'next', label: '下一步 / 我负责的', type: 'textarea', rows: 2 }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.orgMeetings.unshift(Object.assign({ id: U.uid('omeet') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-org-meeting]', 'click', function (ev, t) {
      var id = t.dataset.delOrgMeeting;
      ZW.state.orgMeetings = meetings().filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-org-event]', 'click', function () {
      ui.formModal({
        title: '新活动策划',
        fields: [
          { key: 'orgId', label: '所属组织', type: 'select', options: orgs().map(function (o) { return { value: o.id, label: o.name }; }) },
          { key: 'title', label: '活动名称', required: true },
          { key: 'date', label: '活动日期', type: 'date' },
          { key: 'budget', label: '预算', type: 'number', unit: '元', min: 0 },
          { key: 'status', label: '状态', type: 'select', options: ['筹备中', '进行中', '已完成'], defaultValue: '筹备中' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        submitText: '创建',
        onSubmit: function (v) { ZW.state.orgEvents.unshift(Object.assign({ id: U.uid('oevent'), checklist: [] }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-edit-org-event]', 'click', function (ev, t) {
      var e = events().filter(function (x) { return x.id === t.dataset.editOrgEvent; })[0];
      if (!e) return;
      ui.formModal({
        title: '编辑活动', values: e,
        fields: [{ key: 'title', label: '名称', required: true }, { key: 'date', label: '日期', type: 'date' }, { key: 'budget', label: '预算', type: 'number', min: 0 }, { key: 'status', label: '状态', type: 'select', options: ['筹备中', '进行中', '已完成'] }, { key: 'note', label: '备注', type: 'textarea', rows: 2 }],
        onSubmit: function (v) { Object.assign(e, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-org-event]', 'click', function (ev, t) {
      var id = t.dataset.delOrgEvent;
      ZW.state.orgEvents = events().filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-event-item]', 'click', function (ev, t) {
      var e = events().filter(function (x) { return x.id === t.dataset.addEventItem; })[0];
      if (!e) return;
      ui.formModal({
        title: '加筹备项',
        fields: [{ key: 'text', label: '要准备什么', required: true, placeholder: '例：借教室 / 出海报 / 联系嘉宾' }],
        onSubmit: function (v) {
          e.checklist = e.checklist || [];
          e.checklist.push({ id: U.uid('chk'), text: v.text, done: false });
          ZW.save(true); ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-org-event-item]', 'change', function (ev, t) {
      var p = t.dataset.orgEventItem.split('|');
      var e = events().filter(function (x) { return x.id === p[0]; })[0];
      if (!e) return;
      var c = (e.checklist || []).filter(function (x) { return x.id === p[1]; })[0];
      if (!c) return;
      c.done = t.checked;
      if (e.checklist.every(function (x) { return x.done; })) ui.toast('筹备项全部完成，可以办活动了', { type: 'success' });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'org', title: '学生组织', icon: '🏛', group: '学业', order: 5, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
