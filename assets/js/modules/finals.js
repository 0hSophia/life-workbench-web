/* ==========================================================================
   心妍的工作台 · 期末冲刺
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var tab = 'overview';

  function life() { return global.ZWB_LIFE || null; }
  function esc(s) { return ui.esc(s); }

  function examSelectOptions() {
    return eng.exams().map(function (e) { return { value: e.id, label: e.course + '（' + U.fmtMD(e.date) + '）' }; });
  }

  function tabsBar() {
    var tabs = [
      { id: 'overview', label: '科目与章节' },
      { id: 'log', label: '学习记录' },
      { id: 'mistakes', label: '错题本' },
      { id: 'timetable', label: '课表与组会' },
      { id: 'methods', label: '复习方法' }
    ];
    return ui.tabs(tabs, tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function statsRow() {
    var stats = eng.examStats();
    var exams = eng.exams();
    var avgConf = exams.length ? U.round(U.sum(exams, function (e) { return U.num(e.confidence, 3); }) / exams.length, 1) : 0;
    return ui.stats([
      { label: '待考科目', value: stats.upcoming.length, unit: '门', icon: '📚', tone: 'brand', hint: '共 ' + stats.count + ' 门记录' },
      { label: '章节进度', value: stats.doneChapters + '/' + stats.chapters, icon: '📖', tone: 'mint', hint: stats.chapters ? U.pct(stats.doneChapters, stats.chapters) + '% 完成' : '还没建章节' },
      { label: '累计专注', value: stats.studyHours, unit: 'h', icon: '⏱', tone: 'rose', hint: '含计划自动记录' },
      { label: '平均把握', value: avgConf, unit: '/5', icon: '🎯', tone: 'gold', hint: '点科目卡片里的方块调整' }
    ]);
  }

  function examHero() {
    var exam = eng.nextExam();
    if (!exam) return '<div class="exam-hero"><div><div class="big-count">🎉<small> 全部考完</small></div><div class="eh-title">辛苦了，这学期结束了</div><div class="eh-sub">去「形象」页启动化妆计划，或者先睡一整天。</div></div></div>';
    var d = U.daysUntil(exam.date);
    var order = eng.examsUpcoming().slice().sort(function (a, b) { return (U.daysUntil(a.date) + U.num(a.confidence, 3) * 2) - (U.daysUntil(b.date) + U.num(b.confidence, 3) * 2); });
    var first = order[0];
    return '<div class="exam-hero">' +
      '<div><div class="big-count">' + d + '<small>天后</small></div><div class="eh-title">《' + esc(exam.course) + '》' + U.weekdayCN(exam.date) + ' ' + esc(exam.time || '') + '</div>' +
      '<div class="eh-sub">' + esc(exam.place || '') + ' · 把握 ' + (exam.confidence || 3) + '/5</div></div>' +
      '<div class="flex-1"></div>' +
      '<div style="min-width:220px"><div class="hint">按「考试日期 × 把握程度」排，今天最该先动：</div>' +
      '<div class="eh-title mt-4">《' + esc(first.course) + '》· 把握 ' + (first.confidence || 3) + '/5</div>' +
      '<div class="eh-sub">还有 ' + U.daysUntil(first.date) + ' 天</div></div>' +
      '<button class="btn btn-primary" data-add-log>＋ 记一次复习</button></div>';
  }

  function chapterRow(exam, ch) {
    return '<div class="chapter-row"><label class="ck flex-1"><input type="checkbox" data-chapter="' + exam.id + '|' + ch.id + '"' + (ch.done ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label"><span class="chapter-name' + (ch.done ? ' done' : '') + '">' + esc(ch.title) + '</span></span></label>' +
      '<button class="icon-btn danger" data-chapter-del="' + exam.id + '|' + ch.id + '" title="删除章节">✕</button></div>';
  }

  function examCard(exam) {
    var d = U.daysUntil(exam.date);
    var date = U.toDate(exam.date);
    var chapters = exam.chapters || [];
    var done = chapters.filter(function (c) { return c.done; });
    var pct = chapters.length ? U.pct(done.length, chapters.length) : 0;
    var conf = U.num(exam.confidence, 3);
    var tone = d <= 3 ? 'urgent' : d <= 10 ? 'soon' : '';
    return '<div class="card' + (d <= 3 ? ' soft' : '') + '">' +
      '<div class="exam-card" style="border:0;padding:0;background:transparent">' +
      '<div class="exam-date"><div class="d-day">' + date.getDate() + '</div><div class="d-mon">' + (date.getMonth() + 1) + '月 · ' + U.weekdayCN(exam.date) + '</div></div>' +
      '<div class="exam-main">' +
      '<div class="exam-name">' + esc(exam.course) + (exam.code ? ' <span class="tag grey">' + esc(exam.code) + '</span>' : '') + '</div>' +
      '<div class="exam-info"><span>🕐 ' + esc(exam.time || '时间未定') + '</span><span>📍 ' + esc(exam.place || '地点未定') + '</span>' + (exam.college ? '<span>' + esc(exam.college) + '</span>' : '') + '</div>' +
      '<div class="progress-label mt-8"><span>章节 ' + done.length + '/' + chapters.length + '</span><span>把握</span></div>' +
      '<div class="row gap-12"><div class="progress flex-1">' + '<div class="progress-bar" style="width:' + pct + '%"></div></div><span class="conf-dots">' +
      [1, 2, 3, 4, 5].map(function (i) { return '<span class="conf-dot' + (i <= conf ? ' on' : '') + '" data-conf="' + exam.id + '|' + i + '" title="' + i + ' 分把握"></span>'; }).join('') +
      '</span></div>' +
      '<div class="mt-8">' + (chapters.length ? chapters.map(function (c) { return chapterRow(exam, c); }).join('') : '<div class="hint">还没有章节清单。把要复习的章节加进来，计划会自动按章节排。</div>') +
      '<button class="btn btn-sm btn-ghost mt-4" data-add-chapter="' + exam.id + '">＋ 加章节</button></div>' +
      (exam.note ? '<div class="hint mt-4">📝 ' + esc(exam.note) + '</div>' : '') +
      '</div>' +
      '<div class="exam-side"><div class="exam-days ' + tone + '">' + d + '<small> 天</small></div>' +
      '<div class="row gap-4 mt-8" style="justify-content:flex-end">' +
      '<button class="icon-btn" data-edit-exam="' + exam.id + '" title="编辑">✎</button>' +
      '<button class="icon-btn danger" data-del-exam="' + exam.id + '" title="删除">✕</button></div></div>' +
      '</div></div>';
  }

  function overview() {
    var exams = eng.exams();
    return examHero() +
      '<div class="stack">' + exams.map(examCard).join('') + '</div>' +
      (exams.length ? '' : ui.empty({ icon: '📚', title: '还没有考试信息', text: '把科目和考试日期加进来，倒计时和复习计划就会自动生成。', action: '<button class="btn btn-primary" data-add-exam>添加第一门考试</button>' }));
  }

  function examForm(exam) {
    ui.formModal({
      title: exam ? '编辑考试' : '添加考试',
      values: exam || { confidence: 3 },
      fields: [
        { key: 'course', label: '课程名称', required: true, placeholder: '例：医学图像处理' },
        { key: 'code', label: '课程代码', placeholder: '例：BMEB316' },
        { key: 'date', label: '考试日期', type: 'date', required: true },
        { key: 'time', label: '考试时间', placeholder: '例：10:30-12:30' },
        { key: 'place', label: '考场', placeholder: '例：教学楼 101' },
        { key: 'confidence', label: '目前把握', type: 'range', min: 1, max: 5, step: 1, defaultValue: 3 },
        { key: 'note', label: '备注', type: 'textarea', rows: 2, placeholder: '可写注意事项、开卷/闭卷等' }
      ],
      submitText: exam ? '保存修改' : '添加',
      onSubmit: function (v) {
        if (exam) Object.assign(exam, v);
        else ZW.state.exams.push(Object.assign({ id: U.uid('exam'), chapters: [] }, v));
        ZW.save(true);
        ui.toast('考试信息已保存', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bulkImport() {
    ui.formModal({
      title: '批量导入考试',
      sub: '一行一门，用 | 或逗号分隔：课程 | 日期 | 时间 | 地点',
      fields: [{
        key: 'text', label: '考试列表', type: 'textarea', rows: 6, required: true,
        defaultValue: '课程名称 | 2027-01-08 | 10:30-12:30 | 教学楼 101',
        placeholder: '课程 | 2027-01-08 | 10:30-12:30 | 地点'
      }],
      submitText: '导入',
      onSubmit: function (v) {
        var lines = v.text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
        var added = 0;
        lines.forEach(function (line) {
          var parts = line.split(/[|｜,，\t]/).map(function (s) { return s.trim(); });
          if (parts.length < 2) return;
          var date = (parts[1] || '').replace(/[年月]/g, '-').replace(/日/g, '').replace(/\./g, '-');
          if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(date)) return;
          var p = date.split('-');
          var dateKey = p[0] + '-' + ('0' + p[1]).slice(-2) + '-' + ('0' + p[2]).slice(-2);
          ZW.state.exams.push({
            id: U.uid('exam'), course: parts[0], code: '', date: dateKey,
            time: parts[2] || '', place: parts[3] || '', college: '', confidence: 3, chapters: [], note: ''
          });
          added++;
        });
        ZW.save(true);
        ui.toast('已导入 ' + added + ' 门考试', { type: added ? 'success' : 'warn' });
        ZW.rerender({ keepScroll: true });
      }
    });
  }

  function logTab() {
    var logs = (ZW.state.studyLog || []).filter(function (l) { return l.source !== 'plan'; }).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var planLogs = (ZW.state.studyLog || []).filter(function (l) { return l.source === 'plan'; });
    var byExam = eng.studyByExam('2000-01-01', '2999-01-01');
    var items = byExam ? Object.keys(byExam).map(function (k) { return { label: k, value: byExam[k], display: Math.round(byExam[k]) + '′' }; }).sort(function (a, b) { return b.value - a.value; }) : [];
    var recent = logs.slice(0, 25).map(function (l) {
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === l.examId; })[0];
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(exam ? exam.course : (l.topic || '复习')) + ' · ' + esc(l.topic || '') + '</div>' +
        '<div class="li-sub">' + U.fmtMD(l.date) + ' · ' + U.fmtMinutes(l.minutes) + '</div></div>' +
        '<button class="icon-btn danger" data-del-log="' + l.id + '">✕</button></div>';
    }).join('');
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📊 各科投入</div><div class="card-sub">已包含计划里勾选的复习时间</div></div></div>' +
      '<div class="card-body">' + (items.length ? ui.hbars(items) : '<div class="empty-inline">还没有学习记录，先在今日计划里勾掉一块复习，或手动记一次。</div>') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">⏱ 手动记录</div><div class="card-sub">计划自动记录 ' + planLogs.length + ' 条</div></div>' +
      '<button class="btn btn-sm btn-primary" data-add-log>＋ 记一次</button></div>' +
      '<div class="card-body">' + (recent || '<div class="empty-inline">还没有手动记录。计划里的复习会自动计入，不用担心。</div>') + '</div></section>' +
      '</div>';
  }

  function mistakesTab() {
    var list = (ZW.state.mistakes || []).slice().sort(function (a, b) { return (a.done === b.done) ? (a.createdAt < b.createdAt ? 1 : -1) : (a.done ? 1 : -1); });
    var items = list.map(function (m) {
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === m.examId; })[0];
      return '<div class="list-item' + (m.done ? ' is-line-through' : '') + '"><label class="ck"><input type="checkbox" data-mistake="' + m.id + '"' + (m.done ? ' checked' : '') + '><span class="ck-box"></span></label>' +
        '<div class="li-main"><div class="li-title">' + esc(m.title) + '</div>' +
        '<div class="li-sub">' + (exam ? esc(exam.course) + ' · ' : '') + esc(m.detail || '') + '</div></div>' +
        '<button class="icon-btn danger" data-del-mistake="' + m.id + '">✕</button></div>';
    }).join('');
    return ui.card({
      title: '错题与模糊知识点', emoji: '📕', sub: '把不会的写下来，考前只看这里',
      actions: '<button class="btn btn-sm btn-primary" data-add-mistake>＋ 记一个</button>',
      body: items || '<div class="empty-inline">还没有错题记录。做错的题、没懂的概念，随手记一句就行。</div>'
    });
  }

  function timetableTab() {
    var items = (ZW.state.timetable || []).slice().sort(function (a, b) { return (U.num(a.day) - U.num(b.day)) || (a.start < b.start ? -1 : 1); });
    var names = { 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 0: '周日' };
    var rows = items.map(function (t) {
      return '<div class="item-row"><div class="item-ico">' + (t.type === '组会' ? '🧪' : '🏫') + '</div>' +
        '<div class="item-main"><div class="item-name">' + esc(t.title) + ' <span class="tag ' + (t.type === '组会' ? 'mint' : 'grey') + '">' + esc(t.type || '课程') + '</span></div>' +
        '<div class="item-sub">' + names[t.day] + ' ' + esc(t.start) + '–' + esc(t.end) + (t.place ? ' · ' + esc(t.place) : '') + '</div></div>' +
        '<button class="icon-btn danger" data-del-tt="' + t.id + '">✕</button></div>';
    }).join('');
    return '<div class="grid grid-2">' +
      ui.card({
        title: '课表与固定安排', emoji: '🏫', sub: '加进来之后，每日计划会自动避开这些时间',
        actions: '<button class="btn btn-sm btn-primary" data-add-tt>＋ 加一节</button>',
        body: rows || '<div class="empty-inline">还没有固定安排。有课或有组会的话建议加上，计划会绕开。</div>'
      }) +
      '<section class="card"><div class="card-head"><div><div class="card-title">🧪 组会提示</div></div></div><div class="card-body">' +
      '<div class="notice"><span class="n-ico">💡</span><div>课题组的组会如果时间固定，加到课表里并标记「组会」，当天计划会自动给组会留出时间，还会在晚上安排一次 15 分钟的组会复盘。</div></div>' +
      '<div class="hint mt-8">没有固定组会也可以不加，不影响其他功能。</div></div></section></div>';
  }

  function methodsTab() {
    var l = life();
    if (!l || !l.study) return ui.empty({ icon: '📖', title: '资料还没加载', text: '刷新一下页面试试。' });
    var finals = (l.study.finalsTips || []).map(function (t) { return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(t.title) + '</div><div class="li-sub">' + esc(t.detail) + '</div></div></div>'; }).join('');
    var ai = (l.study.aiWorkflow || []).map(function (m, i) {
      return '<div class="look-card"><div class="look-name">🤖 ' + esc(m.title) + '</div>' +
        '<div class="look-steps">' + esc(m.why) + (m.steps && m.steps.length ? '<br>' + m.steps.map(function (s) { return '· ' + esc(s); }).join('<br>') : '') + '</div>' +
        '<button class="btn btn-sm btn-soft mt-8" data-copy-ai="' + i + '">复制给 GPT 的提示词</button></div>';
    }).join('');
    var methods = (l.study.methods || []).map(function (m) {
      return '<div class="look-card"><div class="look-name">' + esc(m.title) + '</div><div class="look-steps"><ol>' + (m.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div></div>';
    }).join('');
    var memory = (l.study.memory || []).map(function (m) { return '<div class="tag gold" style="white-space:normal">' + esc(m.name) + '：' + esc(m.detail) + '</div>'; }).join(' ');
    return '<section class="card"><div class="card-head"><div><div class="card-title">🤖 用 GPT 复习的四步法</div><div class="card-sub">课件 → 讲考点 → 出题 → 往年卷 / 错题。计划里的复习任务会按这个顺序轮换。</div></div></div>' +
      '<div class="card-body"><div class="grid grid-2">' + (ai || '<div class="empty-inline">暂无</div>') + '</div></div></section>' +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🎯 期末战术</div><div class="card-sub">这几天就能用</div></div></div><div class="card-body">' + (finals || '<div class="empty-inline">暂无</div>') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🧠 学习法</div></div></div><div class="card-body stack sm">' + (methods || '<div class="empty-inline">暂无</div>') +
      (memory ? '<div class="mt-8"><div class="card-sub mb-8">记忆技巧</div>' + memory + '</div>' : '') + '</div></section></div>';
  }

  function render(el) {
    var body = tab === 'overview' ? overview()
      : tab === 'log' ? logTab()
      : tab === 'mistakes' ? mistakesTab()
      : tab === 'timetable' ? timetableTab()
      : methodsTab();
    var allExams = eng.exams();
    var lastExam = allExams[allExams.length - 1];
    var badge = '<span class="tag rose">' + allExams.length + ' 门' + (lastExam ? ' · 最后一场 ' + U.fmtMD(lastExam.date) : '') + '</span>';
    el.innerHTML = '<div class="page">' +
      ui.pageHead({
        icon: '📚', title: '期末冲刺', badge: badge,
        desc: '把你的考试日期加进来后，这里会自动生成倒计时和复习顺序。',
        actions: '<button class="btn btn-sm btn-soft" data-bulk-exams>批量导入</button><button class="btn btn-sm btn-primary" data-add-exam>＋ 添加考试</button>'
      }) +
      statsRow() + tabsBar() + body + '</div>';
    bind(el);
  }

  function bind(el) {
    ui.on(el, '[data-copy-ai]', 'click', function (ev, t) {
      var flow = ((life() || {}).study || {}).aiWorkflow || [];
      var m = flow[U.num(t.dataset.copyAi)];
      if (m && m.prompt) ui.copy(m.prompt);
    });
    ui.on(el, '[data-add-exam]', 'click', function () { examForm(null); });
    ui.on(el, '[data-bulk-exams]', 'click', bulkImport);
    ui.on(el, '[data-edit-exam]', 'click', function (ev, t) {
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === t.dataset.editExam; })[0];
      if (exam) examForm(exam);
    });
    ui.on(el, '[data-del-exam]', 'click', function (ev, t) {
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === t.dataset.delExam; })[0];
      if (!exam) return;
      ui.deleteConfirm('《' + exam.course + '》', function () {
        ZW.state.exams = ZW.state.exams.filter(function (e) { return e.id !== exam.id; });
        ZW.save(true);
        ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-add-chapter]', 'click', function (ev, t) {
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === t.dataset.addChapter; })[0];
      if (!exam) return;
      ui.formModal({
        title: '给《' + exam.course + '》加章节',
        sub: '一行一个，可以一次加多个',
        fields: [{ key: 'titles', label: '章节标题', type: 'textarea', rows: 4, required: true, placeholder: '例：第 1 章 图像基础\n第 2 章 空间域增强' }],
        submitText: '添加',
        onSubmit: function (v) {
          v.titles.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (title) {
            exam.chapters = exam.chapters || [];
            exam.chapters.push({ id: U.uid('ch'), title: title, done: false });
          });
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-chapter]', 'change', function (ev, t) {
      var parts = t.dataset.chapter.split('|');
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === parts[0]; })[0];
      if (!exam) return;
      var ch = (exam.chapters || []).filter(function (c) { return c.id === parts[1]; })[0];
      if (!ch) return;
      ch.done = t.checked;
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-chapter-del]', 'click', function (ev, t) {
      var parts = t.dataset.chapterDel.split('|');
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === parts[0]; })[0];
      if (!exam) return;
      exam.chapters = (exam.chapters || []).filter(function (c) { return c.id !== parts[1]; });
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-conf]', 'click', function (ev, t) {
      var parts = t.dataset.conf.split('|');
      var exam = (ZW.state.exams || []).filter(function (e) { return e.id === parts[0]; })[0];
      if (!exam) return;
      exam.confidence = U.num(parts[1]);
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-log]', 'click', function () {
      var opts = examSelectOptions();
      if (!opts.length) { ui.toast('先加一门考试吧', { type: 'warn' }); return; }
      ui.formModal({
        title: '记一次复习',
        fields: [
          { key: 'examId', label: '科目', type: 'select', options: opts, required: true },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'minutes', label: '时长', type: 'number', min: 5, max: 600, unit: '分钟', defaultValue: 60, required: true },
          { key: 'topic', label: '内容', placeholder: '例：第 3 章 + 课后题 1-10', span: 2 }
        ],
        submitText: '记录',
        onSubmit: function (v) {
          ZW.state.studyLog.push({ id: U.uid('sl'), date: v.date, examId: v.examId, minutes: v.minutes, topic: v.topic, source: 'manual', createdAt: new Date().toISOString() });
          ZW.save(true);
          ui.toast('记下了，专注 +' + v.minutes + ' 分钟', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-del-log]', 'click', function (ev, t) {
      var id = t.dataset.delLog;
      ZW.state.studyLog = ZW.state.studyLog.filter(function (l) { return l.id !== id; });
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-mistake]', 'click', function () {
      var opts = examSelectOptions().concat([{ value: '', label: '不关联科目' }]);
      ui.formModal({
        title: '记一个错题 / 模糊点',
        fields: [
          { key: 'examId', label: '科目', type: 'select', options: opts },
          { key: 'title', label: '题目 / 知识点', required: true, placeholder: '一句话说清是什么' },
          { key: 'detail', label: '为什么错 / 正确思路', type: 'textarea', rows: 3 }
        ],
        submitText: '保存',
        onSubmit: function (v) {
          ZW.state.mistakes.unshift({ id: U.uid('mk'), examId: v.examId, title: v.title, detail: v.detail, done: false, createdAt: new Date().toISOString() });
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-mistake]', 'change', function (ev, t) {
      var m = (ZW.state.mistakes || []).filter(function (x) { return x.id === t.dataset.mistake; })[0];
      if (!m) return;
      m.done = t.checked;
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-mistake]', 'click', function (ev, t) {
      var id = t.dataset.delMistake;
      ZW.state.mistakes = ZW.state.mistakes.filter(function (x) { return x.id !== id; });
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-tt]', 'click', function () {
      ui.formModal({
        title: '加固定安排',
        fields: [
          { key: 'title', label: '名称', required: true, placeholder: '例：电路原理课 / 课题组会' },
          { key: 'day', label: '星期', type: 'select', options: [{ value: 1, label: '周一' }, { value: 2, label: '周二' }, { value: 3, label: '周三' }, { value: 4, label: '周四' }, { value: 5, label: '周五' }, { value: 6, label: '周六' }, { value: 0, label: '周日' }], required: true, defaultValue: 1 },
          { key: 'start', label: '开始', type: 'time', required: true, defaultValue: '10:00' },
          { key: 'end', label: '结束', type: 'time', required: true, defaultValue: '11:40' },
          { key: 'place', label: '地点', placeholder: '可不填' },
          { key: 'type', label: '类型', type: 'select', options: ['课程', '组会', '其他'], defaultValue: '课程' }
        ],
        submitText: '添加',
        onSubmit: function (v) {
          ZW.state.timetable.push(Object.assign({ id: U.uid('tt') }, v));
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });
    ui.on(el, '[data-del-tt]', 'click', function (ev, t) {
      var id = t.dataset.delTt;
      ZW.state.timetable = ZW.state.timetable.filter(function (x) { return x.id !== id; });
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'finals', title: '期末冲刺', icon: '📚', group: '学业', order: 2, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
