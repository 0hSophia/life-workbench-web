/* ==========================================================================
   心妍的工作台 · 复盘日记
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var tab = 'today';
  var reviewTarget = U.addDaysKey(U.todayKey(), -2);
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }
  function journalOf(key) { return (ZW.state.journal || []).filter(function (j) { return j.date === key; })[0]; }

  function tabsBar() {
    return ui.tabs([
      { id: 'today', label: '今日复盘', emoji: '🌙' },
      { id: 'review', label: '前天回看', emoji: '🪞' },
      { id: 'history', label: '历史', count: (ZW.state.journal || []).length },
      { id: 'mood', label: '情绪曲线', emoji: '📈' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }
  function statsRow() {
    var list = ZW.state.journal || [];
    var withMood = list.filter(function (j) { return j.mood; });
    var avg = withMood.length ? U.round(U.sum(withMood, function (j) { return U.num(j.mood); }) / withMood.length, 1) : 0;
    var last30 = [];
    for (var i = 29; i >= 0; i--) last30.push(U.addDaysKey(U.todayKey(), -i));
    var days30 = last30.filter(function (k) { return journalOf(k); }).length;
    var streak = eng.streak(U.todayKey(), function (k) { return !!journalOf(k); });
    return ui.stats([
      { label: '复盘次数', value: list.length, unit: '篇', icon: '📝', tone: 'brand' },
      { label: '平均心情', value: avg || '—', unit: '/5', icon: '🌤', tone: 'gold' },
      { label: '近 30 天', value: days30, unit: '天', icon: '📅', tone: 'mint', hint: '写一行也算' },
      { label: '连续复盘', value: streak, unit: '天', icon: '🔥', tone: 'rose' }
    ]);
  }

  function moodPicker(selected) {
    var emojis = [
      { v: 1, e: '😢', t: '很低落' }, { v: 2, e: '😔', t: '有点累' }, { v: 3, e: '😐', t: '一般' },
      { v: 4, e: '🙂', t: '还可以' }, { v: 5, e: '😄', t: '很好' }
    ];
    return '<div class="journal-mood" data-mood-pick>' + emojis.map(function (m) {
      return '<button type="button" class="mood-dot' + (U.num(selected) === m.v ? ' is-active' : '') + '" data-mood="' + m.v + '" title="' + m.t + '">' + m.e + '</button>';
    }).join('') + '</div>';
  }

  function prompts() {
    var l = life();
    var list = (l && l.emotion && l.emotion.prompts) || [];
    if (!list.length) return '';
    var start = U.dayOfYear(new Date()) % list.length;
    return list.slice(start, start + 2).map(function (p) { return '<div class="journal-prompt">💭 ' + esc(p.q) + '</div>'; }).join('');
  }

  function todayTab() {
    var j = journalOf(U.todayKey()) || {};
    var sleep = (ZW.state.sleepLog || {})[U.todayKey()] || {};
    return '<div class="grid grid-2">' +
      '<section class="card soft"><div class="card-head"><div><div class="card-title">🌙 今天怎么样</div><div class="card-sub">' + U.fmtDate(new Date()) + ' · 不用写得好，写得真就好</div></div></div>' +
      '<div class="card-body"><div class="card-sub mb-8">今天的心情</div>' + moodPicker(j.mood) +
      '<div class="form-grid mt-16">' +
      '<div class="field full"><label>今天最想记住的一件事</label><textarea class="textarea" id="j-good" rows="3" placeholder="哪怕很小：食堂新出的菜、狗狗摇尾巴、终于看懂一个定理">' + esc(j.good || j.summary || '') + '</textarea></div>' +
      '<div class="field full"><label>有一点点难的 / 没做好的</label><textarea class="textarea" id="j-bad" rows="2" placeholder="写出来就放下，不用自责">' + esc(j.bad || '') + '</textarea></div>' +
      '<div class="field full"><label>明天最重要的一件事</label><input class="input" id="j-tomorrow" value="' + esc(j.tomorrow || '') + '" placeholder="只写一件"></div>' +
      '<div class="field"><label>想感谢的人或事</label><input class="input" id="j-gratitude" value="' + esc(j.gratitude || '') + '"></div>' +
      '<div class="field"><label>今晚睡了多久</label><div class="input-group"><input class="input" type="number" id="j-sleep" step="0.5" min="0" max="16" value="' + (sleep.hours || '') + '" placeholder="小时"><span class="unit">h</span></div></div>' +
      '</div>' +
      '<div class="row gap-8 mt-12"><button class="btn btn-primary" data-save-journal>保存复盘</button><span class="hint">' + (j.id ? '已保存于 ' + ui.timeOf(j.createdAt) : '写多少算多少') + '</span></div>' +
      '</div></section>' +
      '<div class="stack">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💭 今天可以想一想</div><div class="card-sub">选一个回答就行</div></div></div><div class="card-body stack sm">' + (prompts() || '<div class="empty-inline">暂无提示</div>') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📊 今天的数据</div><div class="card-sub">不用评价，只是看见</div></div></div><div class="card-body">' +
      '<div class="row wrap gap-8"><span class="tag">完成 ' + eng.planProgress(U.todayKey()).done + ' 件</span><span class="tag mint">专注 ' + ui.min(eng.studyMinutes(U.todayKey())) + '</span><span class="tag sky">喝水 ' + eng.waterOf(U.todayKey()) + 'ml</span><span class="tag gold">心情 ' + (j.mood || '—') + '/5</span></div>' +
      '<div class="notice mt-12"><span class="n-ico">🌿</span><div>复盘不是为了挑错，是为了让明天更轻一点。今天已经过去了，辛苦了。</div></div>' +
      '</div></section></div></div>';
  }

  function reviewTab() {
    var key = reviewTarget;
    var j = journalOf(key) || {};
    var prog = eng.planProgress(key);
    var study = eng.studyMinutes(key);
    var water = eng.waterOf(key);
    var existing = (ZW.state.reflections || []).filter(function (r) { return r.targetDate === key; })[0];
    var daysAgo = Math.abs(U.daysUntil(key));
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🪞 回看 ' + U.fmtDate(U.toDate(key)) + '</div><div class="card-sub">' + daysAgo + ' 天前的你</div></div>' +
      '<div class="row gap-6"><button class="icon-btn" data-review-prev>‹</button><button class="icon-btn" data-review-next>›</button></div></div>' +
      '<div class="card-body"><div class="row wrap gap-8"><span class="tag">完成 ' + prog.done + '/' + prog.total + ' 件</span><span class="tag mint">专注 ' + ui.min(study) + '</span><span class="tag sky">饮水 ' + water + 'ml</span>' + (j.mood ? '<span class="tag gold">心情 ' + j.mood + '/5</span>' : '') + '</div>' +
      (j.good ? '<div class="form-note mt-12">那天你写：<br>' + ui.nl2br(j.good) + '</div>' : '') +
      (j.bad ? '<div class="form-note mt-8">有点难的：' + ui.nl2br(j.bad) + '</div>' : '') +
      '<div class="card-sub mt-16">现在的我怎么说</div>' +
      '<textarea class="textarea mt-4" id="reflect-content" rows="5" placeholder="那天最难的是什么？如果重来一次，你会怎么安排？">' + esc(existing ? existing.content : '') + '</textarea>' +
      '<button class="btn btn-primary mt-8" data-save-reflect>保存回看</button>' +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📖 那天的小结</div><div class="card-sub">计划完成度和身体数据</div></div></div><div class="card-body">' +
      (eng.planProgress(key).total ? '<div class="hint">计划完成 ' + eng.planProgress(key).pct + '%。' + (eng.planProgress(key).pct < 50 ? '看起来那天状态不太好，你已经撑过来了。' : '那天完成得不错。') + '</div>' : '<div class="hint">那天没有生成计划。</div>') +
      '<div class="mt-8">' + (eng.planProgress(key).total ? ui.progress(eng.planProgress(key).pct) : '') + '</div>' +
      '<div class="notice mint mt-12"><span class="n-ico">💚</span><div>回看的意义是理解，不是审判。那时候的你已经做了当下能做的选择。</div></div>' +
      '</div></section></div>';
  }

  function historyTab() {
    var list = (ZW.state.journal || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var emoji = ['', '😢', '😔', '😐', '🙂', '😄'];
    var items = list.map(function (j) {
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + emoji[U.num(j.mood)] + ' ' + U.fmtMD(j.date) + ' ' + U.weekdayCN(j.date) + ' · 心情 ' + (j.mood || '—') + '/5</div>' +
        (j.good ? '<div class="li-sub">' + esc(j.good.slice(0, 90)) + '</div>' : '') +
        (j.tomorrow ? '<div class="li-meta">明天最重要：' + esc(j.tomorrow) + '</div>' : '') + '</div>' +
        '<button class="icon-btn" data-edit-journal="' + j.id + '">✎</button><button class="icon-btn danger" data-del-journal="' + j.id + '">✕</button></div>';
    }).join('');
    return ui.card({ title: '复盘历史', emoji: '📚', sub: '你写过的每一个晚上', body: items || '<div class="empty-inline">还没有复盘记录。今天睡前写一句就好。</div>' });
  }

  function moodTab() {
    var days = [];
    for (var i = 29; i >= 0; i--) days.push(U.addDaysKey(U.todayKey(), -i));
    var values = days.map(function (k) { return eng.moodOf(k); });
    var labels = days.map(function (k) { return U.fmtShort(k); });
    var energies = days.map(function (k) { var j = journalOf(k); return j ? U.num(j.energy) : 0; });
    var known = values.filter(Boolean);
    var avg = known.length ? U.round(U.sum(known) / known.length, 1) : 0;
    var dist = [0, 0, 0, 0, 0];
    known.forEach(function (v) { dist[U.clamp(Math.round(v), 1, 5) - 1]++; });
    var l = life();
    var exercises = (l && l.emotion && l.emotion.exercises) || [];
    var lowMood = (l && l.emotion && l.emotion.lowMood) || [];
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">📈 最近 30 天心情</div><div class="card-sub">平均 ' + (avg || '—') + ' / 5 · 有记录 ' + known.length + ' 天</div></div></div>' +
      '<div class="card-body">' + (known.length >= 2 ? ui.lineChart(values, { labels: labels, height: 130, min: 0, max: 5, labelEvery: 5 }) : '<div class="empty-inline">记录两三天后就能看到曲线。</div>') +
      '<div class="mt-12">' + ['😢', '😔', '😐', '🙂', '😄'].map(function (e, i) { return '<div class="meter-row" style="margin-bottom:6px"><span class="meter-label">' + e + '</span><div class="progress flex-1"><div class="progress-bar" style="width:' + (known.length ? dist[i] / known.length * 100 : 0) + '%"></div></div><span class="tiny muted">' + dist[i] + ' 天</span></div>'; }).join('') + '</div>' +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🌿 情绪工具箱</div><div class="card-sub">状态不好时，挑一个做</div></div></div><div class="card-body">' +
      exercises.map(function (e) { return '<div class="look-card"><div class="look-name">' + esc(e.name) + '</div><div class="look-steps">' + (e.steps || []).map(function (s) { return '· ' + esc(s); }).join('<br>') + '</div></div>'; }).join('') +
      (lowMood.length ? '<div class="card-sub mt-12">低落的时候</div>' + lowMood.map(function (x) { return '<div class="look-card"><div class="look-name">' + esc(x.title) + '</div><div class="look-steps">' + esc(x.detail) + '</div></div>'; }).join('') : '') +
      '<div class="notice mt-12"><span class="n-ico">⚠</span><div>如果低落、失眠或焦虑持续两周以上，影响吃饭和上课，请一定告诉信任的人，或去学校心理中心聊聊。这不是软弱。</div></div>' +
      '</div></section></div>';
  }

  function render(el) {
    var body = tab === 'today' ? todayTab() : tab === 'review' ? reviewTab() : tab === 'history' ? historyTab() : moodTab();
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🌙', title: '复盘日记', desc: '每天睡前 3 分钟，记录、回看、放过自己。前天的自己，也值得被重新理解。',
      actions: '<button class="btn btn-sm btn-soft" data-export-journal>导出文字版</button>'
    }) + statsRow() + tabsBar() + body + '</div>';
    bind(el);
  }

  function saveJournalFrom(parent) {
    var moodEl = parent.querySelector('[data-mood].is-active');
    var good = (parent.querySelector('#j-good') || {}).value || '';
    var bad = (parent.querySelector('#j-bad') || {}).value || '';
    var tomorrow = (parent.querySelector('#j-tomorrow') || {}).value || '';
    var gratitude = (parent.querySelector('#j-gratitude') || {}).value || '';
    var sleep = (parent.querySelector('#j-sleep') || {}).value || '';
    if (!moodEl && !good.trim()) { ui.toast('选个心情或写一句再保存吧', { type: 'warn' }); return; }
    var j = journalOf(U.todayKey());
    var payload = {
      date: U.todayKey(),
      mood: moodEl ? U.num(moodEl.dataset.mood) : (j ? j.mood : 0),
      energy: j ? j.energy : 3,
      good: good, summary: good.slice(0, 60), bad: bad, tomorrow: tomorrow, gratitude: gratitude,
      createdAt: j ? j.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (j) Object.assign(j, payload);
    else ZW.state.journal.unshift(Object.assign({ id: U.uid('j') }, payload));
    if (sleep) {
      ZW.state.sleepLog[U.todayKey()] = { hours: U.num(sleep), quality: (ZW.state.sleepLog[U.todayKey()] || {}).quality || 3 };
    }
    ZW.save(true);
    ui.toast('保存好了，晚安', { type: 'success' });
    ZW.rerender({ keepScroll: true });
  }

  function bind(el) {
    ui.on(el, '[data-mood]', 'click', function (ev, t) {
      el.querySelectorAll('[data-mood]').forEach(function (x) { x.classList.remove('is-active'); });
      t.classList.add('is-active');
    });
    ui.on(el, '[data-save-journal]', 'click', function (ev, t) { saveJournalFrom(el); });
    ui.on(el, '[data-review-prev]', 'click', function () { reviewTarget = U.addDaysKey(reviewTarget, -1); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-review-next]', 'click', function () { reviewTarget = U.addDaysKey(reviewTarget, 1); ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-save-reflect]', 'click', function () {
      var ta = el.querySelector('#reflect-content');
      if (!ta || !ta.value.trim()) { ui.toast('写一句再保存吧', { type: 'warn' }); return; }
      var existing = (ZW.state.reflections || []).filter(function (r) { return r.targetDate === reviewTarget; })[0];
      if (existing) { existing.content = ta.value.trim(); existing.updatedAt = new Date().toISOString(); }
      else ZW.state.reflections.push({ id: U.uid('ref'), targetDate: reviewTarget, content: ta.value.trim(), createdAt: new Date().toISOString() });
      ZW.save(true); ui.toast('回看已保存', { type: 'success' }); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-edit-journal]', 'click', function (ev, t) {
      var j = (ZW.state.journal || []).filter(function (x) { return x.id === t.dataset.editJournal; })[0];
      if (!j) return;
      ui.formModal({
        title: '编辑复盘 · ' + U.fmtMD(j.date), values: j,
        fields: [
          { key: 'mood', label: '心情', type: 'select', options: [{ value: 1, label: '😢 很低落' }, { value: 2, label: '😔 有点累' }, { value: 3, label: '😐 一般' }, { value: 4, label: '🙂 还可以' }, { value: 5, label: '😄 很好' }] },
          { key: 'good', label: '最想记住的一件事', type: 'textarea', rows: 3 },
          { key: 'bad', label: '没做好的', type: 'textarea', rows: 2 },
          { key: 'tomorrow', label: '明天最重要', },
          { key: 'gratitude', label: '想感谢' }
        ],
        onSubmit: function (v) { Object.assign(j, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-journal]', 'click', function (ev, t) {
      var id = t.dataset.delJournal;
      ui.deleteConfirm('这篇复盘', function () { ZW.state.journal = ZW.state.journal.filter(function (x) { return x.id !== id; }); ZW.save(true); ZW.rerender({ keepScroll: true }); });
    });
    ui.on(el, '[data-export-journal]', 'click', function () {
      var text = (ZW.state.journal || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (j) {
        return U.fmtDate(j.date) + ' 心情 ' + (j.mood || '—') + '/5\n' + (j.good ? '记住：' + j.good + '\n' : '') + (j.bad ? '难处：' + j.bad + '\n' : '') + (j.tomorrow ? '明天：' + j.tomorrow + '\n' : '');
      }).join('\n— — —\n');
      ui.download('心妍的复盘日记.txt', text || '还没有复盘记录');
      ui.toast('已导出文字版', { type: 'success' });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'journal', title: '复盘日记', icon: '🌙', group: '复盘', order: 15, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
