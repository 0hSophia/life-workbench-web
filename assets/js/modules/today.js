/* ==========================================================================
   心妍的工作台 · 今日作战台
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var todoFilter = '全部';
  var pushOpen = {};

  function today() { return U.todayKey(); }
  function esc(s) { return ui.esc(s); }

  function planProgressRow(prog) {
    return '<div class="plan-progress-row">' +
      ui.ring(prog.done, Math.max(prog.total, 1), { size: 56, stroke: 5, center: prog.pct, centerSub: '%', label: '完成' }) +
      '<div class="flex-1"><div class="between small"><span>硬任务 ' + prog.done + ' / ' + prog.total + ' 件</span><span class="muted">专注 ' + ui.min(prog.focusDone) + ' / ' + ui.min(prog.focusTotal) + '</span></div>' +
      ui.progress(prog.pct) + '</div></div>';
  }

  function planCard(plan) {
    if (!plan) return '<div class="card"><div class="empty"><div class="empty-icon">🌱</div><div class="empty-title">今天还没有计划</div><div class="empty-text">点下面的按钮，让我按你的考试、作息和精力曲线排一份。</div></div></div>';
    var prog = eng.planProgress(today());
    var isNow = function (b) {
      var now = new Date();
      var mins = now.getHours() * 60 + now.getMinutes();
      return mins >= b.startMin && mins < b.endMin;
    };
    var intensity = plan.intensity || 'standard';
    var blocks = plan.blocks || [];
    var timeline = blocks.map(function (b) {
      var cat = eng.CAT[b.cat] || eng.CAT.life;
      var done = b.done;
      return '<div class="tl-item' + (done ? ' is-done' : '') + '">' +
        '<div class="tl-time">' + esc(b.start) + '</div>' +
        '<div class="tl-rail"><span class="tl-dot"></span></div>' +
        '<div class="tl-body"><label class="ck tl-card" data-block="' + b.id + '" style="--c:' + cat.color + '">' +
        '<input type="checkbox" data-block-input="' + b.id + '"' + (done ? ' checked' : '') + '>' +
        '<span class="ck-box"></span>' +
        '<span class="tl-main"><span class="tl-title">' + esc(b.title) + (isNow(b) && !done ? '<span class="tl-now">现在</span>' : '') + '</span>' +
        (b.sub || b.why ? '<span class="tl-sub">' + esc([b.sub, b.why].filter(Boolean).join(' · ')) + '</span>' : '') +
        '</span><span class="tl-min">' + (b.minutes || 0) + '′</span></label></div></div>';
    }).join('');
    return '<section class="card">' +
      '<div class="card-head"><div><div class="card-title">📋 今日计划 <span class="tag">' + esc(plan.mode || '') + '</span></div>' +
      '<div class="card-sub">' + esc(plan.summary || '') + '</div></div>' +
      '<div class="row gap-6">' +
      '<div class="seg" data-intensity>' +
      ['light:轻', 'standard:标准', 'sprint:冲刺'].map(function (x) { var p = x.split(':'); return '<button data-set-intensity="' + p[0] + '" class="' + (intensity === p[0] ? 'is-active' : '') + '">' + p[1] + '</button>'; }).join('') +
      '</div>' +
      '<button class="btn btn-sm btn-soft" data-replan title="重新生成今日计划">重排</button>' +
      '<button class="btn btn-sm btn-primary" data-add-task>＋ 加一件</button>' +
      '</div></div>' +
      planProgressRow(prog) +
      '<div class="timeline mt-8">' + timeline + '</div>' +
      '</section>';
  }

  function referenceCard(info) {
    if (!info || !info.found) {
      return '<section class="fortune" data-fortune-detail style="cursor:pointer" title="查看说明">' +
        '<div class="fortune-head"><div><div class="fortune-label">今日参考</div><div class="fortune-sign">' + U.fmtDate(new Date()) + ' ' + U.weekdayCN(new Date()) + '</div></div></div>' +
        '<div class="fortune-advice">这一天不在内置的官方历法数据（2026–2027）范围内。本应用不会编造农历、运势或宜忌，只显示公历和你的计划。</div></section>';
    }
    var bodyTips = info.tips.filter(function (x) { return x.kind === 'body'; }).slice(0, 2);
    var studyTips = info.tips.filter(function (x) { return x.kind === 'study'; }).slice(0, 2);
    var first = info.tips[0] || { icon: '✦', text: '今天按计划走。' };
    function tipList(arr) {
      return arr.map(function (x) { return '<li>' + esc(x.text) + '</li>'; }).join('');
    }
    return '<section class="fortune" data-fortune-detail style="cursor:pointer" title="点开看历法来源与建议依据">' +
      '<div class="fortune-head"><div><div class="fortune-label">今日参考 · 可核验历法</div><div class="fortune-sign">' + U.fmtDate(new Date()) + ' ' + U.weekdayCN(new Date()) + '</div></div>' +
      '<div class="fortune-sign">' + (info.term ? info.term : (info.nextTerm ? '距' + esc(info.nextTerm.name) + ' ' + info.nextTerm.days + ' 天' : '')) + '</div></div>' +
      '<div class="fortune-body"><div class="fortune-score">' + esc(info.lunarDay) + '<small> 农历' + esc(info.lunarMonth) + '</small></div>' +
      '<div><div class="fortune-card-name">' + esc(info.yearGanzhi) + '年 · ' + esc(info.dayGanzhi) + '日</div><div class="fortune-card-text">生肖' + esc(info.zodiac) + ' · 月相' + esc(info.moon) + ' · 太阳星座' + esc(info.sign ? info.sign.name : '—') + '</div></div></div>' +
      '<div class="fortune-advice">' + esc(first.icon) + ' ' + esc(first.text) + (info.nextTerm ? '<br><span style="opacity:.7">下一个节气：' + esc(info.nextTerm.name) + '（' + U.fmtMD(info.nextTerm.date) + '）</span>' : '') + '</div>' +
      '<div class="fortune-yiji">' +
      '<div class="fortune-col yi"><h5>🌿 身体与节奏</h5><ul>' + (bodyTips.length ? tipList(bodyTips) : '<li>今天没有足够的睡眠/周期记录。</li>') + '</ul></div>' +
      '<div class="fortune-col ji"><h5>📚 学习与提醒</h5><ul>' + (studyTips.length ? tipList(studyTips) : '<li>按今天的计划走。</li>') + '</ul></div></div>' +
      '<div class="fortune-lucky"><span>农历/节气：香港天文台</span><span>日干支：传统历法</span><span>不生成运势/宜忌</span></div>' +
      '</section>';
  }

  function checkinCard() {
    var log = ZW.getCheckinLog(today());
    var items = ZW.state.checkins.items || [];
    var done = items.filter(function (i) { return log[i.id]; }).length;
    var rows = items.map(function (it) {
      var isDone = !!log[it.id];
      var streak = eng.streak(today(), function (k) { return (ZW.state.checkins.log[k] || {})[it.id]; });
      return '<div class="habit-row"><span class="habit-emoji">' + esc(it.emoji || '·') + '</span>' +
        '<label class="ck flex-1"><input type="checkbox" data-checkin="' + it.id + '"' + (isDone ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label">' + esc(it.name) + '</span></label>' +
        (streak > 1 ? '<span class="habit-streak">' + streak + ' 天</span>' : '') +
        '<button class="icon-btn danger habit-del" data-checkin-del="' + it.id + '" title="删除这个打卡项">✕</button></div>';
    }).join('');
    return ui.card({
      title: '今日打卡', emoji: '✅', sub: '已完成 ' + done + ' / ' + items.length + '，不预设任务，你自己定',
      actions: '<button class="btn btn-sm btn-soft" data-add-checkin>＋ 新打卡</button>',
      body: items.length ? rows : '<div class="empty-inline">还没有打卡项，点右上角加一个。</div>'
    });
  }

  function todoOf(filter) {
    var arr = (ZW.state.todos || []).filter(function (t) { return filter === '全部' ? true : t.cat === filter; });
    return arr.sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      var ad = a.due ? U.daysUntil(a.due) : 99, bd = b.due ? U.daysUntil(b.due) : 99;
      if (ad !== bd) return ad - bd;
      return (b.priority || 2) - (a.priority || 2);
    });
  }
  function todoCard() {
    var list = todoOf(todoFilter);
    var open = (ZW.state.todos || []).filter(function (t) { return !t.done; }).length;
    var cats = ['全部', '学业', '科研', '生活', '恋爱'];
    var items = list.slice(0, 9).map(function (t) {
      var due = t.due ? U.daysUntil(t.due) : null;
      var dueTag = due == null ? '' : due < 0 ? '<span class="tag rose">逾期 ' + Math.abs(due) + ' 天</span>' : due <= 1 ? '<span class="tag gold">' + (due === 0 ? '今天截止' : '明天截止') + '</span>' : due <= 7 ? '<span class="tag grey">' + due + ' 天后</span>' : '';
      return '<div class="todo-item' + (t.done ? ' done' : '') + '">' +
        '<label class="ck"><input type="checkbox" data-todo="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="ck-box"></span></label>' +
        '<div class="flex-1"><div class="todo-title">' + esc(t.title) + '</div><div class="todo-meta"><span class="tag grey">' + esc(t.cat || '杂事') + '</span>' + dueTag + (t.estMin ? '<span class="tiny muted">约 ' + t.estMin + '′</span>' : '') + '</div></div>' +
        '<button class="icon-btn danger" data-todo-del="' + t.id + '" title="删除">✕</button></div>';
    }).join('');
    return ui.card({
      title: '待办清单', emoji: '📝', sub: '未完成 ' + open + ' 件 · 学习 / 科研 / 生活 / 恋爱分开记',
      actions: '<button class="btn btn-sm btn-soft" data-add-todo>＋ 新待办</button>',
      body: '<div class="todo-add"><input class="input" id="todo-quick-input" placeholder="快速加一条，回车保存" maxlength="60"><button class="btn btn-primary btn-icon" data-quick-todo title="添加">＋</button></div>' +
        '<div class="todo-cat">' + cats.map(function (c) { return ui.chip(c, { active: todoFilter === c, data: { tcat: c } }); }).join('') + '</div>' +
        (items || '<div class="empty-inline">这一类还没有待办。</div>')
    });
  }

  function pushesCard(pushes) {
    var items = pushes.map(function (p) {
      return '<div class="push-item' + (p.read ? ' is-read' : '') + '">' +
        '<div class="push-ico">' + (p.emoji || '✦') + '</div>' +
        '<div class="push-main"><div class="push-type">' + esc(p.type) + (p.extra ? ' · ' + esc(p.extra) : '') + '</div>' +
        '<div class="push-title">' + esc(p.title) + '</div>' +
        (p.why ? '<div class="push-why">' + esc(p.why) + '</div>' : '') +
        (p.tasks && p.tasks.length ? '<div class="push-why">任务：' + p.tasks.slice(0, 2).map(esc).join('；') + '</div>' : '') +
        '</div>' +
        '<div class="push-actions">' +
        (p.url ? '<a class="icon-btn" href="' + esc(p.url) + '" target="_blank" rel="noopener" data-push-open="' + p.id + '" title="打开链接">↗</a>' : '') +
        '<button class="icon-btn" data-push-read="' + p.id + '" title="' + (p.read ? '标为未读' : '标为已读') + '">' + (p.read ? '↺' : '✓') + '</button>' +
        '<button class="icon-btn" data-push-save="' + p.id + '" title="收藏">' + (p.saved ? '★' : '☆') + '</button>' +
        '</div></div>';
    }).join('');
    return ui.card({
      title: '今日推送', emoji: '📬', sub: '按你的方向和最近状态挑的，点标题看，看完可以收藏',
      actions: '<a class="btn btn-sm btn-ghost" href="#/research">资料库 →</a>',
      body: items || '<div class="empty-inline">今天的推送还没生成，刷新一下试试。</div>'
    });
  }

  function quickCard() {
    var water = U.num((ZW.state.water.log || {})[today()]);
    var target = U.num(ZW.state.water.target, 2000);
    var j = (ZW.state.journal || []).filter(function (x) { return x.date === today(); })[0];
    var w = eng.weightLatest();
    var moodEmoji = j && j.mood ? ['😄', '🙂', '😐', '😔', '😢'][U.num(j.mood) - 1] : '·';
    return ui.card({
      title: '1 秒记录', emoji: '⚡', sub: '不想写长文的时候，就点一下',
      body: '<div class="quick-row">' +
        '<button class="quick-btn" data-quick-water><span class="q-emoji">💧</span><span class="q-value">' + water + ' / ' + target + '</span><span class="q-label">喝一杯 +250ml</span></button>' +
        '<button class="quick-btn" data-quick-mood><span class="q-emoji">' + (moodEmoji === '·' ? '🌤' : moodEmoji) + '</span><span class="q-value">' + (j && j.mood ? '心情 ' + j.mood + '/5' : '记一下') + '</span><span class="q-label">记下此刻</span></button>' +
        '<button class="quick-btn" data-quick-photo><span class="q-emoji">📷</span><span class="q-value">' + ZW.photos.count() + ' 张</span><span class="q-label">随手拍一张</span></button>' +
        '</div>'
    });
  }

  function reflectionCard() {
    var target = U.addDaysKey(today(), -2);
    var prog = eng.planProgress(target);
    var study = eng.studyMinutes(target);
    var journal = (ZW.state.journal || []).filter(function (j) { return j.date === target; })[0];
    var water = eng.waterOf(target);
    var existing = (ZW.state.reflections || []).filter(function (r) { return r.targetDate === target; })[0];
    var mood = journal && journal.mood ? ['', '😄', '🙂', '😐', '😔', '😢'][U.num(journal.mood)] : '';
    var d = U.fmtMD(target);
    return ui.card({
      title: '前天回看 · ' + d, emoji: '🪞', sub: '隔一天再看，会看得更清楚',
      actions: '<a class="btn btn-sm btn-ghost" href="#/journal">写复盘 →</a>',
      body: '<div class="row wrap gap-8">' +
        '<span class="tag">完成 ' + prog.done + '/' + prog.total + ' 件</span>' +
        '<span class="tag mint">专注 ' + ui.min(study) + '</span>' +
        (water ? '<span class="tag sky">喝水 ' + water + 'ml</span>' : '') +
        (mood ? '<span class="tag gold">心情 ' + mood + '</span>' : '') +
        '</div>' +
        (journal ? '<div class="form-note mt-8">那天你写：' + esc((journal.good || journal.summary || '').slice(0, 80)) + '</div>' : '<div class="hint mt-8">那天没有写复盘，现在补一句也来得及。</div>') +
        (existing ? '<div class="notice mint mt-8"><span class="n-ico">✎</span><div>' + esc(existing.content) + '</div></div>' : '') +
        '<button class="btn btn-sm btn-soft mt-8" data-reflect="' + target + '">' + (existing ? '再补一句' : '现在的我怎么看那天') + '</button>'
    });
  }

  function remindersStrip(reminders) {
    if (!reminders.length) return '';
    return '<div class="reminder-strip">' + reminders.map(function (r) {
      return '<button class="reminder ' + (r.tone || '') + '" data-route="' + r.route + '" title="点一下去处理"><span class="r-dot"></span><span>' + r.icon + ' ' + esc(r.text) + '</span></button>';
    }).join('') + '</div>';
  }

  function hero(info, plan) {
    var next = eng.nextExam();
    var countdown = next ? '<span class="countdown-pill">期末考试 <b>' + U.daysUntil(next.date) + '</b> 天后开始</span>' : '';
    var firstTask = (plan && plan.blocks || []).filter(function (b) { return b.cat !== 'routine' && b.cat !== 'reward' && !b.done; })[0];
    var gentle = plan && plan.blocks && plan.blocks.filter(function (b) { return b.cat === 'study' && !b.done; }).length;
    var cycle = eng.cycle(today());
    var cycleChip = cycle.known ? '<span class="tag rose">' + cycle.phase + '第 ' + cycle.dayInCycle + ' 天</span>' : '';
    return '<section class="hero">' +
      '<div class="hero-main">' +
      '<div class="hero-greet">' + U.greeting() + '，' + ui.esc(ZW.state.profile.name || '你') + ' · ' + U.fmtDate(new Date()) + ' ' + U.weekdayCN(new Date()) + '</div>' +
      '<h1 class="hero-title">今天，<span class="name">先把最重要的一件事做好</span></h1>' +
      '<div class="hero-desc">' + (firstTask ? '现在最值得先做的是：<b>' + esc(firstTask.title) + '</b>。' + (firstTask.why ? esc(firstTask.why) : '') : '今天的计划已经排好，按顺序开始就好。') + '</div>' +
      '<div class="hero-meta">' + countdown + cycleChip +
      (gentle ? '<span class="pill-soft">📚 还有 ' + gentle + ' 块复习</span>' : '') +
      (info && info.found ? '<span class="pill-soft">📅 农历 ' + esc(info.lunar) + '</span>' : '') +
      '</div></div>' +
      '<div class="hero-actions">' +
      '<div class="row gap-6"><a class="btn btn-sm btn-primary" href="#/finals">去期末冲刺</a><button class="btn btn-sm btn-soft" data-assistant-open>💬 小助手</button><a class="btn btn-sm btn-soft" href="#/journal">写今日复盘</a></div>' +
      '<div class="hero-date">' + (plan ? '计划生成于 ' + ui.timeOf(plan.generatedAt) : '') + '</div>' +
      '</div></section>';
  }

  function classesCard() {
    var day = U.toDate(today()).getDay();
    var week = eng.weekOf(today());
    var list = (ZW.state.timetable || []).filter(function (c) {
      return U.num(c.day) === day && (!c.weeks || eng.weekMatches(c.weeks, week));
    }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var body = list.length ? list.map(function (c) {
      return '<div class="item-row"><div class="item-ico">' + (c.type === '组会' ? '🧪' : '🏫') + '</div><div class="item-main"><div class="item-name">' + esc(c.title) + '</div><div class="item-sub">' + esc(c.start) + '–' + esc(c.end) + ' · 📍 ' + esc(c.place || '地点未填') + (c.teacher ? ' · ' + esc(c.teacher) : '') + '</div></div></div>';
    }).join('') : '<div class="empty-inline">今天没课，按自己的计划走。</div>';
    return '<section class="card"><div class="card-head"><div><div class="card-title">📅 今天有课 <span class="tag">第' + week + '周</span></div><div class="card-sub">时间、地点、老师都在这里；计划会自动避开上课</div></div><a class="btn btn-sm btn-soft" href="#/timetable">完整课表</a></div><div class="card-body">' + body + '</div></section>';
  }

  function importantCard() {
    var ups = ZW.calendar ? ZW.calendar.upcoming(4) : [];
    var body = ups.length ? ups.slice(0, 4).map(function (x) {
      var when = x.days === 0 ? '今天' : x.days === 1 ? '明天' : x.days === 2 ? '后天' : '还有 ' + x.days + ' 天';
      return '<div class="item-row"><div class="item-ico">' + esc(x.emoji || '📌') + '</div><div class="item-main"><div class="item-name">' + esc(x.title) + ' <span class="tag ' + (x.type === '节日' || x.type === '节气' ? 'gold' : 'grey') + '">' + esc(x.type || '') + '</span></div><div class="item-sub">' + U.fmtMD(x.date) + ' · ' + when + (x.days <= (x.leadDays || 3) ? ' · ' + esc(x.suggestion) : '') + '</div></div></div>';
    }).join('') : '<div class="empty-inline">还没有记重要的日子。</div>';
    return '<section class="card"><div class="card-head"><div><div class="card-title">⏳ 最近的重要日子</div><div class="card-sub">节日和你说过的日子；点开日历可加、可改</div></div><a class="btn btn-sm btn-soft" href="#/calendar">打开日历</a></div><div class="card-body">' + body + '</div></section>';
  }

  function render(el) {
    var info = eng.almanac(today());
    var plan = eng.generatePlan(today());
    var pushes = eng.pushes(today());
    var reminders = eng.reminders(today());
    el.innerHTML = '<div class="page">' +
      hero(info, plan) +
      remindersStrip(reminders) +
      '<div class="today-grid">' +
      '<div class="stack">' + planCard(plan) + todoCard() + '</div>' +
      '<div class="stack">' + classesCard() + importantCard() + referenceCard(info) + checkinCard() + quickCard() + '</div>' +
      '</div>' +
      '<div class="grid grid-2">' +
      pushesCard(pushes) +
      reflectionCard() +
      '</div>' +
      '</div>';
    bind(el);
    ZW.hydratePhotos(el);
  }

  function findPush(id) {
    return (ZW.state.pushLog[today()] || []).filter(function (p) { return p.id === id; })[0];
  }

  function bind(el) {
    // 计划：完成/取消
    ui.on(el, '[data-block-input]', 'change', function (ev) {
      ev.stopPropagation();
      var input = ev.target;
      eng.toggleBlock(today(), input.dataset.blockInput);
      var plan = ZW.state.plans[today()];
      var block = (plan && plan.blocks || []).filter(function (b) { return b.id === input.dataset.blockInput; })[0];
      var item = input.closest('.tl-item');
      var card = input.closest('.tl-card');
      if (block) input.checked = !!block.done;
      if (item) item.classList.toggle('is-done', !!(block && block.done));
      if (block && block.done && card) {
        var now = card.querySelector('.tl-now');
        if (now) now.remove();
      }
      var prog = eng.planProgress(today());
      var row = el.querySelector('.plan-progress-row');
      if (row) row.outerHTML = planProgressRow(prog);
      if (prog.pct === 100) ui.toast('今天的计划全部完成了，厉害！', { type: 'success' });
    });
    ui.on(el, '[data-set-intensity]', 'click', function (ev, t) {
      ZW.state.settings.intensity = t.dataset.setIntensity;
      var p = eng.generatePlan(today(), { force: true });
      ZW.save(true);
      ui.toast('计划已按「' + ({ light: '轻量', standard: '标准', sprint: '冲刺' }[t.dataset.setIntensity]) + '」重排', { type: 'success' });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-replan]', 'click', function () {
      eng.generatePlan(today(), { force: true });
      ui.toast('重新排好了，已完成的任务会保留', { type: 'success' });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-task]', 'click', function () {
      ui.formModal({
        title: '加一件事到今日计划',
        fields: [
          { key: 'title', label: '做什么', required: true, placeholder: '例：把电路第 5 章例题做完' },
          { key: 'minutes', label: '预计多久', type: 'number', min: 5, max: 180, unit: '分钟', defaultValue: 30 },
          { key: 'cat', label: '属于', type: 'select', options: [{ value: 'study', label: '学习' }, { value: 'research', label: '科研' }, { value: 'body', label: '身体' }, { value: 'life', label: '生活' }, { value: 'relation', label: '关系' }], defaultValue: 'study' },
          { key: 'why', label: '为什么现在做', placeholder: '可不填' }
        ],
        submitText: '加进计划',
        onSubmit: function (v) { eng.addPlanTask(today(), v); ui.toast('加好了', { type: 'success' }); ZW.rerender({ keepScroll: true }); }
      });
    });

    // 打卡
    ui.on(el, '[data-checkin]', 'change', function (ev, t) {
      var log = ZW.state.checkins.log;
      var day = today();
      log[day] = log[day] || {};
      if (t.checked) log[day][t.dataset.checkin] = true;
      else delete log[day][t.dataset.checkin];
      ZW.save();
      var done = Object.keys(log[day]).length;
      if (t.checked) ui.toast('打卡成功，今天也照顾到自己了', { type: 'success', duration: 1400 });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-checkin-del]', 'click', function (ev, t) {
      ev.preventDefault(); ev.stopPropagation();
      var id = t.dataset.checkinDel;
      var item = ZW.state.checkins.items.filter(function (x) { return x.id === id; })[0];
      ui.deleteConfirm(item ? item.name : '这个打卡项', function () {
        ZW.state.checkins.items = ZW.state.checkins.items.filter(function (x) { return x.id !== id; });
        ZW.save(true);
        ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-add-checkin]', 'click', function () {
      ui.formModal({
        title: '新增打卡项',
        fields: [
          { key: 'name', label: '打卡内容', required: true, placeholder: '例：喝够 8 杯水' },
          { key: 'emoji', label: '选个图标', placeholder: '一个 emoji，例：💧', defaultValue: '✅' }
        ],
        submitText: '添加',
        onSubmit: function (v) {
          ZW.state.checkins.items.push({ id: U.uid('ck'), name: v.name, emoji: v.emoji || '✅' });
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });

    // 待办
    function addTodo(title, cat) {
      if (!title) return;
      ZW.state.todos.unshift({ id: U.uid('todo'), title: title, cat: cat || '生活', priority: 2, done: false, createdAt: new Date().toISOString(), estMin: 30 });
      ZW.save(true);
      ui.toast('已加入待办', { type: 'success', duration: 1300 });
      ZW.rerender({ keepScroll: true });
    }
    ui.on(el, '[data-quick-todo]', 'click', function () {
      var input = el.querySelector('#todo-quick-input');
      if (input) addTodo(input.value.trim(), todoFilter === '全部' ? '生活' : todoFilter);
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.target && ev.target.id === 'todo-quick-input' && ev.key === 'Enter') {
        ev.preventDefault();
        addTodo(ev.target.value.trim(), todoFilter === '全部' ? '生活' : todoFilter);
      }
    });
    ui.on(el, '[data-tcat]', 'click', function (ev, t) {
      todoFilter = t.dataset.tcat;
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-todo]', 'change', function (ev, t) {
      var todo = ZW.state.todos.filter(function (x) { return x.id === t.dataset.todo; })[0];
      if (!todo) return;
      todo.done = t.checked; todo.doneAt = t.checked ? new Date().toISOString() : '';
      ZW.save(true);
      if (t.checked) ui.toast('搞定一件', { type: 'success', duration: 1200 });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-todo-del]', 'click', function (ev, t) {
      var id = t.dataset.todoDel;
      ui.deleteConfirm('这条待办', function () {
        ZW.state.todos = ZW.state.todos.filter(function (x) { return x.id !== id; });
        ZW.save(true);
        ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-add-todo]', 'click', function () {
      ui.formModal({
        title: '新增待办',
        fields: [
          { key: 'title', label: '要做什么', required: true },
          { key: 'cat', label: '分类', type: 'select', options: ['学业', '科研', '生活', '恋爱'], defaultValue: '学业' },
          { key: 'due', label: '截止日期', type: 'date' },
          { key: 'estMin', label: '预计时长', type: 'number', unit: '分钟', min: 5, max: 240, defaultValue: 30 },
          { key: 'priority', label: '优先级', type: 'select', options: [{ value: 3, label: '重要且急' }, { value: 2, label: '普通' }, { value: 1, label: '不着急' }], defaultValue: 2 }
        ],
        submitText: '保存',
        onSubmit: function (v) {
          ZW.state.todos.unshift({ id: U.uid('todo'), title: v.title, cat: v.cat, due: v.due, estMin: v.estMin, priority: v.priority, done: false, createdAt: new Date().toISOString() });
          ZW.save(true);
          ZW.rerender({ keepScroll: true });
        }
      });
    });

    // 推送
    ui.on(el, '[data-push-open]', 'click', function (ev, t) {
      var p = findPush(t.dataset.pushOpen);
      if (p) { p.read = true; ZW.save(); }
    });
    ui.on(el, '[data-push-read]', 'click', function (ev, t) {
      var p = findPush(t.dataset.pushRead);
      if (!p) return;
      p.read = !p.read; ZW.save();
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-push-save]', 'click', function (ev, t) {
      var p = findPush(t.dataset.pushSave);
      if (!p) return;
      p.saved = !p.saved;
      if (p.saved) {
        ZW.state.savedPushes.push({ id: U.uid('saved'), title: p.title, why: p.why, url: p.url, type: p.type, savedAt: new Date().toISOString() });
        ui.toast('收藏了，之后可以在科研/技能页翻到', { type: 'success', duration: 1500 });
      } else {
        ui.toast('已取消收藏', { type: 'info', duration: 1200 });
      }
      ZW.save(true);
      ZW.rerender({ keepScroll: true });
    });

    // 快捷记录
    ui.on(el, '[data-quick-water]', 'click', function () {
      var day = today();
      ZW.state.water.log[day] = U.num(ZW.state.water.log[day]) + 250;
      ZW.save(true);
      var target = U.num(ZW.state.water.target, 2000);
      ui.toast(ZW.state.water.log[day] >= target ? '今日饮水达标，太棒了' : '喝水 +250ml，还差 ' + (target - ZW.state.water.log[day]) + 'ml', { type: 'success', duration: 1500 });
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-quick-mood]', 'click', function () { if (ZW.mood) ZW.mood.open(); else openMood(); });
    ui.on(el, '[data-quick-photo]', 'click', function () { ZW.navigate('photos'); });

    // 小助手
    ui.on(el, '[data-assistant-open]', 'click', function () { if (ZW.assistant) ZW.assistant.open(); });

    // 今日参考详情
    ui.on(el, '[data-fortune-detail]', 'click', function () { if (ZW.app.openFortune) ZW.app.openFortune(); });

    // 提醒跳转
    ui.on(el, '[data-route]', 'click', function (ev, t) { ZW.navigate(t.dataset.route); });

    // 前天回看
    ui.on(el, '[data-reflect]', 'click', function (ev, t) {
      var target = t.dataset.reflect;
      var existing = (ZW.state.reflections || []).filter(function (r) { return r.targetDate === target; })[0];
      ui.formModal({
        title: '回看 ' + U.fmtMD(target),
        sub: '隔一天再看，你可能会发现当时的自己已经很努力了',
        values: { content: existing ? existing.content : '' },
        fields: [{ key: 'content', label: '现在的我想说', type: 'textarea', rows: 5, required: true, placeholder: '那天最难的是什么？如果重来一次，你会怎么安排？' }],
        submitText: '保存回看',
        onSubmit: function (v) {
          if (existing) existing.content = v.content;
          else ZW.state.reflections.push({ id: U.uid('ref'), targetDate: target, content: v.content, createdAt: new Date().toISOString() });
          ZW.save(true);
          ui.toast('写下来了', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        }
      });
    });
  }

  function openMood() {
    var existing = (ZW.state.journal || []).filter(function (j) { return j.date === today(); })[0];
    var emojis = [
      { v: 1, e: '😢', t: '很低落' }, { v: 2, e: '😔', t: '有点累' },
      { v: 3, e: '😐', t: '一般' }, { v: 4, e: '🙂', t: '还可以' }, { v: 5, e: '😄', t: '很好' }
    ];
    var sel = existing ? U.num(existing.mood) : 0;
    var body = '<div class="journal-mood" data-mood-pick>' + emojis.map(function (m) {
      return '<button type="button" class="mood-dot' + (sel === m.v ? ' is-active' : '') + '" data-mood="' + m.v + '" title="' + m.t + '">' + m.e + '</button>';
    }).join('') + '</div>' +
      '<div class="field mt-12"><label>今天一句话（可不填）</label><input class="input" id="mood-note" value="' + esc(existing ? (existing.summary || '') : '') + '" placeholder="例：今天终于把信号与系统第三章看完了"></div>';
    var m = ui.modal({
      title: '今天心情怎么样',
      sub: '1 秒也可以，之后想写长复盘再去日记页',
      body: body,
      footer: [{ label: '取消', kind: 'btn-ghost' }, {
        label: '记录', kind: 'btn-primary', onClick: function (close) {
          var checked = m.modal.querySelector('[data-mood].is-active');
          if (!checked) { ui.toast('先选一个心情', { type: 'warn' }); return; }
          var mood = U.num(checked.dataset.mood);
          var note = m.modal.querySelector('#mood-note').value.trim();
          if (existing) { existing.mood = mood; existing.summary = note || existing.summary; }
          else ZW.state.journal.unshift({ id: U.uid('j'), date: today(), mood: mood, energy: 3, summary: note, good: '', bad: '', tomorrow: '', gratitude: '', createdAt: new Date().toISOString() });
          ZW.save(true);
          close();
          ui.toast('记下了，谢谢你愿意记录', { type: 'success', duration: 1800 });
          ZW.rerender({ keepScroll: true });
        }
      }],
      onMount: function (root) {
        root.querySelector('[data-mood-pick]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-mood]');
          if (!b) return;
          root.querySelectorAll('[data-mood]').forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
        });
      }
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'today', title: '今日', icon: '🌅', group: '今天', order: 1, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);

