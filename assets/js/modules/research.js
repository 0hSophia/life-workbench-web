/* ==========================================================================
   心妍的工作台 · 科研与实习
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var tab = 'feed';
  var trackSel = '';

  function lib() { return global.ZWB_RESEARCH || null; }
  function life() { return global.ZWB_LIFE || null; }
  function esc(s) { return ui.esc(s); }
  function tracks() { var l = lib(); return (l && l.tracks) || []; }
  function currentTrack() {
    var t = tracks();
    if (!t.length) return null;
    return t.filter(function (x) { return x.id === trackSel; })[0] || t[0];
  }
  function roadmapKey(trackId, wi, ti) { return trackId + ':' + wi + ':' + ti; }
  function isRoadmapDone(trackId, wi, ti) {
    var m = ZW.state.roadmapDone[trackId] || {};
    return !!m[wi + '-' + ti];
  }
  function setRoadmapDone(trackId, wi, ti, val) {
    ZW.state.roadmapDone[trackId] = ZW.state.roadmapDone[trackId] || {};
    var k = wi + '-' + ti;
    if (val) ZW.state.roadmapDone[trackId][k] = true;
    else delete ZW.state.roadmapDone[trackId][k];
    ZW.save(true);
  }

  function tabsBar() {
    return ui.tabs([
      { id: 'feed', label: '今日推荐', emoji: '✨' },
      { id: 'papers', label: '论文库', count: (ZW.state.papers || []).length },
      { id: 'roadmap', label: '学习路线', emoji: '🧭' },
      { id: 'logs', label: '组会与实习', emoji: '🧪' },
      { id: 'projects', label: '项目与汇报', emoji: '🧩' },
      { id: 'resources', label: '资料入口', emoji: '🔗' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function trackProgress(track) {
    var total = 0, done = 0;
    (track.roadmap || []).forEach(function (w, wi) {
      (w.tasks || []).forEach(function (_, ti) { total++; if (isRoadmapDone(track.id, wi, ti)) done++; });
    });
    return { total: total, done: done, pct: total ? U.pct(done, total) : 0 };
  }

  function statsRow() {
    var papers = ZW.state.papers || [];
    var read = papers.filter(function (p) { return p.status === '已读'; }).length;
    var logs = ZW.state.researchLog || [];
    var talks = logs.filter(function (l) { return l.type === '组会'; }).length;
    var intern = U.sum(ZW.state.internships || [], function (i) { return U.num(i.hours); });
    var mainTrack = currentTrack();
    var rp = mainTrack ? trackProgress(mainTrack) : { pct: 0, done: 0, total: 0 };
    return ui.stats([
      { label: '论文库', value: papers.length, unit: '篇', icon: '📄', tone: 'brand', hint: read + ' 篇已读' },
      { label: '路线进度', value: rp.pct, unit: '%', icon: '🧭', tone: 'mint', hint: rp.done + '/' + rp.total + ' 项' },
      { label: '组会记录', value: talks, unit: '次', icon: '🧪', tone: 'rose', hint: '共 ' + logs.length + ' 条科研日志' },
      { label: '实习投入', value: intern, unit: 'h', icon: '💼', tone: 'gold', hint: (ZW.state.internships || []).length + ' 天记录' }
    ]);
  }

  /* ---------------------------- 今日推荐 ---------------------------- */
  function feedTab() {
    var pushes = eng.pushes(U.todayKey());
    var researchTypes = ['论文', '课程', '工具', '数据集', '路线', '科研方法', '学习法', '期末战术'];
    var items = pushes.filter(function (p) { return researchTypes.indexOf(p.type) >= 0; });
    var saved = (ZW.state.savedPushes || []).slice().reverse().slice(0, 6);
    var body = items.map(function (p) {
      return '<div class="push-item' + (p.read ? ' is-read' : '') + '"><div class="push-ico">' + (p.emoji || '📄') + '</div>' +
        '<div class="push-main"><div class="push-type">' + esc(p.type) + (p.extra ? ' · ' + esc(p.extra) : '') + '</div>' +
        '<div class="push-title">' + esc(p.title) + '</div><div class="push-why">' + esc(p.why || '') + '</div>' +
        (p.tasks && p.tasks.length ? '<div class="push-why">本周任务：' + p.tasks.slice(0, 3).map(esc).join('；') + '</div>' : '') + '</div>' +
        '<div class="push-actions">' + (p.url ? '<a class="icon-btn" href="' + esc(p.url) + '" target="_blank" rel="noopener" title="打开">↗</a>' : '') +
        '<button class="icon-btn" data-feed-save="' + p.id + '" title="收藏">' + ((ZW.state.savedPushes || []).some(function (s) { return s.title === p.title; }) ? '★' : '☆') + '</button></div></div>';
    }).join('');
    var savedHTML = saved.map(function (s) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' : esc(s.title)) + '</div>' +
        '<div class="li-sub">' + esc(s.type || '') + ' · 收藏于 ' + (s.savedAt || '').slice(0, 10) + '</div></div></div>';
    }).join('');
    var trackCards = tracks().map(function (t) {
      var p = trackProgress(t);
      return '<div class="track-card"><div class="row between"><div class="track-emoji">' + (t.emoji || '🧠') + '</div><span class="tag ' + (p.pct === 100 ? 'mint' : '') + '">' + p.pct + '%</span></div>' +
        '<div class="track-title">' + esc(t.title) + '</div><div class="track-sum">' + esc(t.summary || '') + '</div>' +
        '<div class="progress thin mt-8"><div class="progress-bar" style="width:' + p.pct + '%"></div></div>' +
        '<button class="btn btn-sm btn-ghost mt-8" data-go-track="' + t.id + '">看路线 →</button></div>';
    }).join('');
    return '<div class="grid grid-2">' +
      ui.card({ title: '今天适合你接触的科研内容', emoji: '🔬', sub: '结合你的方向、考试节奏和路线进度挑的', body: items.length ? body : '<div class="empty-inline">今天的推送还没生成，刷新页面试试。</div>' }) +
      '<div class="stack">' + ui.card({ title: '收藏夹', emoji: '★', sub: '在今日推送里点星标就会出现在这里', body: savedHTML || '<div class="empty-inline">还没有收藏。看到好资料点一下星标。</div>' }) +
      ui.card({ title: '你的方向', emoji: '🧭', sub: '点进任意方向看 8 周落地路线', body: '<div class="stack sm">' + trackCards + '</div>' }) + '</div></div>';
  }

  function bindFeed(el) {
    ui.on(el, '[data-feed-save]', 'click', function (ev, t) {
      var p = (ZW.state.pushLog[U.todayKey()] || []).filter(function (x) { return x.id === t.dataset.feedSave; })[0];
      if (!p) return;
      if (p.saved) { p.saved = false; ZW.state.savedPushes = (ZW.state.savedPushes || []).filter(function (s) { return s.title !== p.title; }); ui.toast('已取消收藏', { type: 'info' }); }
      else { p.saved = true; ZW.state.savedPushes.push({ id: U.uid('saved'), title: p.title, why: p.why, url: p.url, type: p.type, savedAt: new Date().toISOString() }); ui.toast('收藏了', { type: 'success' }); }
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-go-track]', 'click', function (ev, t) { trackSel = t.dataset.goTrack; tab = 'roadmap'; ZW.rerender({ keepScroll: true }); });
  }

  /* ---------------------------- 论文库 ---------------------------- */
  function papersTab() {
    var papers = (ZW.state.papers || []).slice().sort(function (a, b) { return (a.status === '已读' ? 1 : 0) - (b.status === '已读' ? 1 : 0) || (a.addedAt < b.addedAt ? 1 : -1); });
    var items = papers.map(function (p) {
      return '<div class="paper-row"><div class="paper-main"><div class="paper-title">' + (p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.title) + '</a>' : esc(p.title)) + '</div>' +
        '<div class="paper-meta"><span>' + esc([p.authors, p.year, p.venue].filter(Boolean).join(' · ') || '未填写出处') + '</span>' +
        '<span class="tag ' + (p.status === '已读' ? 'mint' : p.status === '在读' ? 'gold' : 'grey') + '">' + esc(p.status || '想读') + '</span>' +
        (p.tags && p.tags.length ? '<span>' + p.tags.map(function (t) { return '#' + esc(t); }).join(' ') + '</span>' : '') + '</div>' +
        (p.why ? '<div class="paper-why">' + esc(p.why) + '</div>' : '') + '</div>' +
        '<div class="li-side"><button class="icon-btn" data-edit-paper="' + p.id + '" title="编辑/写笔记">✎</button><button class="icon-btn danger" data-del-paper="' + p.id + '" title="删除">✕</button></div></div>';
    }).join('');
    return ui.card({
      title: '论文库', emoji: '📄', sub: '不用读完再记，先收藏、标状态，组会前翻一翻',
      actions: '<button class="btn btn-sm btn-primary" data-add-paper>＋ 加论文</button>',
      body: items || '<div class="empty-inline">还没有论文。从每日推送里看到感兴趣的，点星标收藏，或者手动添加。</div>'
    });
  }
  function paperForm(p) {
    ui.formModal({
      title: p ? '论文笔记' : '添加论文',
      values: p || { status: '想读' },
      fields: [
        { key: 'title', label: '标题', required: true, span: 2 },
        { key: 'authors', label: '作者/年份', placeholder: '例：Lawhern et al. 2018' },
        { key: 'venue', label: '期刊/会议', placeholder: '例：Journal of Neural Engineering' },
        { key: 'url', label: '链接', placeholder: 'https://…', span: 2 },
        { key: 'status', label: '状态', type: 'select', options: ['想读', '在读', '已读'], defaultValue: '想读' },
        { key: 'tags', label: '标签', type: 'tags', placeholder: 'EEG、BCI、综述' },
        { key: 'why', label: '为什么读它 / 笔记', type: 'textarea', rows: 4, span: 2, placeholder: '一句话说清它和你的方向有什么关系，或者读后的收获' }
      ],
      submitText: p ? '保存' : '添加',
      onSubmit: function (v) {
        if (p) Object.assign(p, v);
        else ZW.state.papers.unshift(Object.assign({ id: U.uid('paper'), addedAt: new Date().toISOString() }, v));
        ZW.save(true);
        ZW.rerender({ keepScroll: true });
      }
    });
  }
  function bindPapers(el) {
    ui.on(el, '[data-add-paper]', 'click', function () { paperForm(null); });
    ui.on(el, '[data-edit-paper]', 'click', function (ev, t) {
      var p = (ZW.state.papers || []).filter(function (x) { return x.id === t.dataset.editPaper; })[0];
      if (p) paperForm(p);
    });
    ui.on(el, '[data-del-paper]', 'click', function (ev, t) {
      var id = t.dataset.delPaper;
      ui.deleteConfirm('这篇论文', function () {
        ZW.state.papers = ZW.state.papers.filter(function (x) { return x.id !== id; });
        ZW.save(true);
        ZW.rerender({ keepScroll: true });
      });
    });
  }

  /* ---------------------------- 路线图 ---------------------------- */
  function roadmapTab() {
    var t = currentTrack();
    if (!t) return ui.empty({ icon: '🧭', title: '路线数据还没加载', text: '刷新一下页面试试。' });
    var p = trackProgress(t);
    var sel = '<div class="scroll-x">' + tracks().map(function (x) {
      return ui.chip((x.emoji || '') + ' ' + x.title, { active: x.id === t.id, data: { track: x.id } });
    }).join('') + '</div>';
    var weeks = (t.roadmap || []).map(function (w, wi) {
      var total = (w.tasks || []).length;
      var done = (w.tasks || []).filter(function (_, ti) { return isRoadmapDone(t.id, wi, ti); }).length;
      var allDone = total && done === total;
      return '<div class="rm-week' + (allDone ? ' is-done' : '') + '">' +
        '<div class="rm-head"><div class="rm-badge">W' + (w.week || wi + 1) + '</div><div class="flex-1"><div class="rm-title">' + esc(w.title) + '</div><div class="rm-goal">' + esc(w.goal || '') + '</div></div>' +
        '<span class="tag ' + (allDone ? 'mint' : 'grey') + '">' + done + '/' + total + '</span></div>' +
        '<div class="rm-body"><div class="rm-tasks">' + (w.tasks || []).map(function (task, ti) {
          return '<label class="ck"><input type="checkbox" data-roadmap="' + t.id + ':' + wi + ':' + ti + '"' + (isRoadmapDone(t.id, wi, ti) ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label">' + esc(task) + '</span></label>';
        }).join('') + '</div>' +
        (w.deliverable ? '<div class="hint">产出：' + esc(w.deliverable) + '</div>' : '') +
        '<div class="row wrap gap-6">' + (w.resources || []).map(function (r) { return '<a class="resource-link" href="' + esc(r.url) + '" target="_blank" rel="noopener">↗ ' + esc(r.label) + '</a>'; }).join('') + '</div></div></div>';
    }).join('');
    return '<div class="card"><div class="card-head"><div><div class="card-title">🧭 ' + esc(t.title) + '</div><div class="card-sub">' + esc(t.summary || '') + ' · 总进度 ' + p.pct + '%（' + p.done + '/' + p.total + '）</div></div></div>' +
      '<div class="card-body">' + sel + '<div class="progress mt-8"><div class="progress-bar" style="width:' + p.pct + '%"></div></div><div class="roadmap mt-16">' + weeks + '</div></div></div>';
  }
  function bindRoadmap(el) {
    ui.on(el, '[data-track]', 'click', function (ev, t) { trackSel = t.dataset.track; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-roadmap]', 'change', function (ev, t) {
      var parts = t.dataset.roadmap.split(':');
      setRoadmapDone(parts[0], U.num(parts[1]), U.num(parts[2]), t.checked);
      if (t.checked) ui.toast('完成一项，离上手更近了', { type: 'success', duration: 1500 });
      ZW.rerender({ keepScroll: true });
    });
  }

  /* ---------------------------- 组会与实习 ---------------------------- */
  function logsTab() {
    var logs = (ZW.state.researchLog || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var intern = (ZW.state.internships || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var logItems = logs.slice(0, 12).map(function (l) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(l.content || '（无内容）') + '</div>' +
        '<div class="li-sub">' + esc(l.type) + ' · ' + U.fmtMD(l.date) + (l.minutes ? ' · ' + l.minutes + ' 分钟' : '') + '</div>' +
        (l.next ? '<div class="li-meta">下一步：' + esc(l.next) + '</div>' : '') + '</div>' +
        '<button class="icon-btn danger" data-del-rlog="' + l.id + '">✕</button></div>';
    }).join('');
    var internItems = intern.slice(0, 12).map(function (l) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(l.content || '实习日常') + '</div>' +
        '<div class="li-sub">' + U.fmtMD(l.date) + ' · ' + esc(l.mode || '到岗') + ' · ' + (l.hours || 0) + ' 小时</div>' +
        (l.learned ? '<div class="li-meta">学到：' + esc(l.learned) + '</div>' : '') + '</div>' +
        '<button class="icon-btn danger" data-del-intern="' + l.id + '">✕</button></div>';
    }).join('');
    return '<div class="grid grid-2">' +
      ui.card({ title: '科研日志', emoji: '🧪', sub: '组会、实验、代码、汇报，都记在这里', actions: '<button class="btn btn-sm btn-primary" data-add-rlog>＋ 记一条</button>', body: logItems || '<div class="empty-inline">还没有记录。下次组会结束后顺手写三行。</div>' }) +
      ui.card({ title: '实习日志', emoji: '💼', sub: '实习单位 · 记录你每周的成长', actions: '<button class="btn btn-sm btn-primary" data-add-intern>＋ 记一天</button>', body: internItems || '<div class="empty-inline">还没有实习记录。下班路上写一句就够。</div>' }) +
      '</div>';
  }
  function bindLogs(el) {
    ui.on(el, '[data-add-rlog]', 'click', function () {
      ui.formModal({
        title: '记一条科研日志',
        fields: [
          { key: 'type', label: '类型', type: 'select', options: ['组会', '实验', '代码', '汇报', '读论文', '其他'], defaultValue: '组会' },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'content', label: '今天做了什么 / 听到了什么', type: 'textarea', rows: 3, required: true },
          { key: 'next', label: '下一步', type: 'textarea', rows: 2, placeholder: '下次组会前要完成的' },
          { key: 'minutes', label: '投入时长', type: 'number', unit: '分钟', min: 0, max: 600 }
        ],
        submitText: '保存',
        onSubmit: function (v) {
          ZW.state.researchLog.unshift(Object.assign({ id: U.uid('rlog') }, v));
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-add-intern]', 'click', function () {
      ui.formModal({
        title: '记一天实习',
        fields: [
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'mode', label: '形式', type: 'select', options: ['到岗', '远程', '半天'], defaultValue: '到岗' },
          { key: 'hours', label: '时长', type: 'number', unit: '小时', min: 0, max: 24, defaultValue: 7 },
          { key: 'content', label: '做了什么', type: 'textarea', rows: 3, required: true },
          { key: 'learned', label: '学到的一件事', type: 'textarea', rows: 2 }
        ],
        submitText: '保存',
        onSubmit: function (v) {
          ZW.state.internships.unshift(Object.assign({ id: U.uid('intern') }, v));
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-del-rlog]', 'click', function (ev, t) {
      var id = t.dataset.delRlog;
      ZW.state.researchLog = ZW.state.researchLog.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-intern]', 'click', function (ev, t) {
      var id = t.dataset.delIntern;
      ZW.state.internships = ZW.state.internships.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  /* ---------------------------- 项目与汇报 ---------------------------- */
  function projectCard(p) {
    var steps = p.nextSteps || [];
    var done = steps.filter(function (s) { return s.done; }).length;
    return '<section class="card"><div class="card-head"><div><div class="card-title">' + (p.type === '科研' ? '🧪' : '💼') + ' ' + esc(p.name) + '</div>' +
      '<div class="card-sub">' + esc([p.role, p.lead ? '带我的：' + p.lead : '', p.meeting].filter(Boolean).join(' · ')) + '</div></div>' +
      '<button class="icon-btn" data-edit-project="' + p.id + '" title="编辑">✎</button></div>' +
      '<div class="card-body">' +
      (p.focus && p.focus.length ? '<div class="row wrap gap-6">' + p.focus.map(function (f) { return '<span class="tag">' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="card-sub mt-8">下一步 · ' + done + '/' + steps.length + '</div>' +
      (steps.length ? steps.map(function (s) {
        return '<label class="ck plain" style="min-height:32px"><input type="checkbox" data-project-step="' + p.id + '|' + s.id + '"' + (s.done ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label small">' + esc(s.text) + '</span></label>';
      }).join('') : '<div class="hint">还没有下一步。先想一个 30 分钟能动手的小任务。</div>') +
      '<button class="btn btn-sm btn-soft mt-8" data-add-project-step="' + p.id + '">＋ 加下一步</button>' +
      (p.goal ? '<div class="hint mt-8">目标：' + esc(p.goal) + '</div>' : '') +
      (p.note ? '<div class="hint mt-4">' + esc(p.note) + '</div>' : '') +
      '</div></section>';
  }
  function packCard(title, emoji, sub, items, packKey) {
    return '<section class="card"><div class="card-head"><div><div class="card-title">' + emoji + ' ' + esc(title) + '</div><div class="card-sub">' + esc(sub) + '</div></div></div>' +
      '<div class="card-body stack sm">' + (items.length ? items.map(function (it, i) {
        return '<div class="look-card"><div class="look-name">' + esc(it.title) + '</div>' +
          '<div class="look-steps">' + (it.why ? esc(it.why) + '<br>' : '') +
          (it.steps || []).map(function (s) { return '· ' + esc(s); }).join('<br>') + '</div>' +
          (it.prompt ? '<button class="btn btn-sm btn-ghost mt-8" data-copy-rs="' + packKey + '|' + i + '">复制这句提示词</button>' : '') +
          '</div>';
      }).join('') : '<div class="empty-inline">暂无</div>') + '</div></section>';
  }
  function projectsTab() {
    var rp = ZW.state.researchProfile || {};
    var rs = (life() || {}).researchSkills || {};
    var cards = (ZW.state.projects || []).map(projectCard).join('');
    return '<section class="card soft"><div class="card-head"><div><div class="card-title">🧩 现在手上的项目</div>' +
      '<div class="card-sub">' + esc([rp.lab, rp.direction, rp.meeting].filter(Boolean).join(' · ')) + '</div></div></div>' +
      '<div class="card-body"><div class="grid grid-2">' + (cards || '<div class="empty-inline">还没有项目卡</div>') + '</div>' +
      '<div class="notice mt-12"><span class="n-ico">⏳</span><div>期末后每天留 <b>' + (rp.selfStudyMinutes || 120) + ' 分钟</b>自学。计划会自动把「项目下一步」排进当天；勾掉计划块，就等于勾掉项目的下一步。</div></div>' +
      (rp.goals && rp.goals.length ? '<div class="row wrap gap-6 mt-8">' + rp.goals.map(function (g) { return '<span class="tag mint">' + esc(g) + '</span>'; }).join('') + '</div>' : '') +
      '</div></section>' +
      '<div class="grid grid-2">' +
      packCard('文献汇报急救包', '📑', '10 分钟读法 + 3 页 PPT + 被问住时怎么答', (rs.paperTalk || []), 'paperTalk') +
      packCard('代码复现规矩', '💻', '不当伸手党：让 AI 讲，你手写核心', (rs.codeReplication || []), 'codeReplication') +
      packCard('报告 / PPT 小巧思', '🎨', '学生汇报也能干净专业', (rs.slides || []), 'slides') +
      '</div>';
  }
  function bindProjects(el) {
    ui.on(el, '[data-project-step]', 'change', function (ev, t) {
      var parts = t.dataset.projectStep.split('|');
      var p = (ZW.state.projects || []).filter(function (x) { return x.id === parts[0]; })[0];
      if (!p) return;
      var s = (p.nextSteps || []).filter(function (x) { return x.id === parts[1]; })[0];
      if (!s) return;
      s.done = t.checked;
      s.doneAt = t.checked ? new Date().toISOString() : '';
      ZW.save(true);
      if (t.checked) ui.toast('项目往前走了一步', { type: 'success', duration: 1400 });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-project-step]', 'click', function (ev, t) {
      var p = (ZW.state.projects || []).filter(function (x) { return x.id === t.dataset.addProjectStep; })[0];
      if (!p) return;
      ui.formModal({
        title: '给「' + p.name + '」加下一步',
        sub: '写成一个 30 分钟内能动手的动作',
        fields: [{ key: 'text', label: '下一步', required: true, placeholder: '例：跟蓝老师约一次 15 分钟沟通' }],
        onSubmit: function (v) {
          p.nextSteps = p.nextSteps || [];
          p.nextSteps.push({ id: U.uid('ps'), text: v.text, done: false });
          ZW.save(true); ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-edit-project]', 'click', function (ev, t) {
      var p = (ZW.state.projects || []).filter(function (x) { return x.id === t.dataset.editProject; })[0];
      if (!p) return;
      ui.formModal({
        title: '编辑项目', values: p,
        fields: [
          { key: 'name', label: '项目名', required: true },
          { key: 'role', label: '我的角色' },
          { key: 'lead', label: '带我的老师 / 师兄师姐' },
          { key: 'meeting', label: '组会 / 例会' },
          { key: 'goal', label: '这段想达到什么', type: 'textarea', rows: 2 },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        onSubmit: function (v) { Object.assign(p, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-copy-rs]', 'click', function (ev, t) {
      var parts = t.dataset.copyRs.split('|');
      var rs = ((life() || {}).researchSkills || {})[parts[0]] || [];
      var item = rs[U.num(parts[1])];
      if (item && item.prompt) ui.copy(item.prompt);
      else ui.toast('这条没有提示词，按上面的步骤做就好', { type: 'info' });
    });
  }

  /* ---------------------------- 资料入口 ---------------------------- */
  function resourcesTab() {
    var l = lib();
    if (!l) return ui.empty({ icon: '🔗', title: '资料还没加载', text: '刷新一下页面试试。' });
    var search = (l.searchLinks || []).map(function (x) { return '<a class="resource-link" href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.why) + '">🔎 ' + esc(x.label) + '</a>'; }).join(' ');
    var news = (l.newsSources || []).map(function (x) { return '<div class="list-item"><div class="li-main"><div class="li-title"><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.name) + '</a></div><div class="li-sub">' + esc(x.why) + '</div></div><span class="tag grey">' + esc(x.freq || '') + '</span></div>'; }).join('');
    var trackBlocks = tracks().map(function (t) {
      var courses = (t.courses || []).map(function (c) {
        return '<div class="list-item"><div class="li-main"><div class="li-title"><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.title) + '</a></div>' +
          '<div class="li-sub">' + esc(c.why || '') + '</div><div class="li-meta"><span>' + esc(c.platform || '') + '</span>' + (c.hours ? '<span>' + esc(c.hours) + '</span>' : '') + '<span class="tag grey">' + esc(c.level || '') + '</span></div></div></div>';
      }).join('');
      var tools = (t.tools || []).map(function (x) { return '<a class="resource-link" href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.why) + '">🛠 ' + esc(x.name) + '</a>'; }).join(' ');
      var data = (t.datasets || []).map(function (x) { return '<a class="resource-link" href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.why) + '">🗂 ' + esc(x.name) + '</a>'; }).join(' ');
      return '<section class="card"><div class="card-head"><div><div class="card-title">' + (t.emoji || '') + ' ' + esc(t.title) + '</div><div class="card-sub">' + esc(t.summary || '') + '</div></div><span class="tag">' + esc(t.level || '') + '</span></div>' +
        '<div class="card-body"><div class="row wrap gap-6">' + search + '</div>' +
        (courses ? '<div class="card-sub mt-8">课程</div>' + courses : '') +
        (tools ? '<div class="card-sub mt-8">工具</div><div class="row wrap gap-6">' + tools + '</div>' : '') +
        (data ? '<div class="card-sub mt-8">数据集</div><div class="row wrap gap-6">' + data + '</div>' : '') +
        '</div></section>';
    }).join('');
    var labNotes = ((l.labNotes) || []).map(function (n) { return '<div class="look-card"><div class="look-name">' + esc(n.title) + ' <span class="tag mint">' + esc(n.tag || '') + '</span></div><div class="look-steps">' + esc(n.detail) + '</div></div>'; }).join('');
    return '<div class="card"><div class="card-head"><div><div class="card-title">🔎 常用检索入口</div></div></div><div class="card-body"><div class="row wrap gap-6">' + search + '</div></div></div>' +
      '<div class="grid grid-2">' + trackBlocks + '</div>' +
      '<div class="grid grid-2">' +
      ui.card({ title: '信息源', emoji: '📡', sub: '每周花 10 分钟扫一眼就够', body: news || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '课题组生存指南', emoji: '🧑‍🔬', sub: '给大二刚进组的你', body: '<div class="stack sm">' + (labNotes || '<div class="empty-inline">暂无</div>') + '</div>' }) +
      '</div>';
  }

  function render(el) {
    var body = tab === 'feed' ? feedTab()
      : tab === 'papers' ? papersTab()
      : tab === 'roadmap' ? roadmapTab()
      : tab === 'logs' ? logsTab()
      : tab === 'projects' ? projectsTab()
      : resourcesTab();
    el.innerHTML = '<div class="page">' +
      ui.pageHead({
        icon: '🧬', title: '科研与实习', desc: '课题组 · 情感脑机 / 实习单位实习。项目、组会汇报、代码复现都在这里。',
        actions: '<button class="btn btn-sm btn-soft" data-quick-paper>＋ 论文</button><button class="btn btn-sm btn-primary" data-quick-rlog>＋ 日志</button>'
      }) + statsRow() + tabsBar() + body + '</div>';
    bind(el);
    if (tab === 'feed') bindFeed(el);
    if (tab === 'papers') bindPapers(el);
    if (tab === 'roadmap') bindRoadmap(el);
    if (tab === 'logs') bindLogs(el);
    if (tab === 'projects') bindProjects(el);
  }

  function bind(el) {
    // 顶部快捷按钮在所有 tab 都可用
    ui.on(el, '[data-quick-paper]', 'click', function () { paperForm(null); });
    ui.on(el, '[data-quick-rlog]', 'click', function () {
      ui.formModal({
        title: '记一条科研日志',
        fields: [
          { key: 'type', label: '类型', type: 'select', options: ['组会', '实验', '代码', '汇报', '读论文', '其他'], defaultValue: '组会' },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'content', label: '今天做了什么 / 听到了什么', type: 'textarea', rows: 3, required: true },
          { key: 'next', label: '下一步', type: 'textarea', rows: 2 },
          { key: 'minutes', label: '投入时长', type: 'number', unit: '分钟', min: 0, max: 600 }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.researchLog.unshift(Object.assign({ id: U.uid('rlog') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'research', title: '科研·实习', icon: '🧬', group: '学业', order: 3, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
