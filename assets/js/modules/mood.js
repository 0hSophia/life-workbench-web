/* ==========================================================================
   我心安处 · 心情片段
   按时间点记录：此刻心情（1-5）+ 具体感受 + 发生场景 + 为什么
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var moodApi = ZW.mood = {};

  var MOODS = [
    { v: 5, e: '😄', t: '很好' },
    { v: 4, e: '🙂', t: '还可以' },
    { v: 3, e: '😐', t: '一般' },
    { v: 2, e: '😔', t: '低落' },
    { v: 1, e: '😢', t: '很难过' }
  ];
  var EMOTIONS = ['挫败', '失落', '焦虑', '愤怒', '委屈', '无助', '疲惫', '紧张', '平静', '开心', '满足', '期待', '被理解', '被否定'];
  var SCENES = ['会议', '汇报', '学习', '科研', '实习', '组会', '人际', '家庭', '恋爱', '身体', '其他'];

  function esc(s) { return ui.esc(s); }
  function todayKey() { return U.todayKey(); }
  function list() {
    ZW.state.moodMoments = ZW.state.moodMoments || [];
    return ZW.state.moodMoments;
  }
  function moodInfo(v) { return MOODS.filter(function (m) { return m.v === U.num(v); })[0] || null; }
  function nowHM() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function atText(m) {
    return U.fmtMD(m.date) + ' ' + (m.time || '') + ' · ' + (moodInfo(m.mood) ? moodInfo(m.mood).t : '');
  }
  function sorted() {
    return list().slice().sort(function (a, b) {
      var ka = (a.date || '') + ' ' + (a.time || '');
      var kb = (b.date || '') + ' ' + (b.time || '');
      return ka < kb ? 1 : -1;
    });
  }
  function syncDailyMood(dateKey, mood) {
    var j = (ZW.state.journal || []).filter(function (x) { return x.date === dateKey; })[0];
    if (j) { j.mood = mood; return; }
    ZW.state.journal = ZW.state.journal || [];
    ZW.state.journal.unshift({
      id: U.uid('j'), date: dateKey, mood: mood, energy: 3, summary: '',
      good: '', bad: '', tomorrow: '', gratitude: '', createdAt: new Date().toISOString()
    });
  }

  moodApi.list = list;
  moodApi.latest = function () { return sorted()[0] || null; };
  moodApi.add = function (data) {
    if (!data || !data.mood) throw new Error('先选一个此刻的心情');
    var date = data.date || todayKey();
    var time = data.time || nowHM();
    var item = {
      id: U.uid('mm'), date: date, time: time,
      at: date + 'T' + time + ':00',
      mood: U.num(data.mood), emotions: data.emotions || [], scenes: data.scenes || [],
      reason: data.reason || '', createdAt: new Date().toISOString()
    };
    list().unshift(item);
    syncDailyMood(date, item.mood);
    ZW.save();
    return item;
  };
  moodApi.remove = function (id) {
    ZW.state.moodMoments = list().filter(function (x) { return x.id !== id; });
    ZW.save();
  };
  moodApi.edit = function (id, data) {
    var item = list().filter(function (x) { return x.id === id; })[0];
    if (!item) return null;
    ['date', 'time', 'mood', 'emotions', 'scenes', 'reason'].forEach(function (k) { if (data[k] !== undefined) item[k] = data[k]; });
    item.at = item.date + 'T' + item.time + ':00';
    item.mood = U.num(item.mood);
    ZW.save();
    return item;
  };

  function chip(label, selected, attr) {
    return '<button type="button" class="mood-chip' + (selected ? ' is-active' : '') + '" data-mood-' + attr + '="' + esc(label) + '">' + esc(label) + '</button>';
  }

  moodApi.open = function (editId) {
    var existing = editId ? list().filter(function (x) { return x.id === editId; })[0] : null;
    var body = document.createElement('div');
    body.className = 'mood-form';
    var selectedMood = existing ? U.num(existing.mood) : 0;
    var emotions = existing ? (existing.emotions || []).slice() : [];
    var scenes = existing ? (existing.scenes || []).slice() : [];
    body.innerHTML =
      '<div class="mood-pick" data-mood-pick>' + MOODS.map(function (m) {
        return '<button type="button" class="mood-choice' + (selectedMood === m.v ? ' is-active' : '') + '" data-mood-val="' + m.v + '" title="' + m.t + '"><span class="mood-face">' + m.e + '</span><span class="mood-name">' + m.t + '</span></button>';
      }).join('') + '</div>' +
      '<div class="row gap-8 mt-12"><div class="field flex-1"><label>日期</label><input class="input" type="date" id="mood-date" value="' + esc(existing ? existing.date : todayKey()) + '"></div>' +
      '<div class="field flex-1"><label>时间</label><input class="input" type="time" id="mood-time" value="' + esc(existing ? existing.time : nowHM()) + '"></div></div>' +
      '<div class="mood-label mt-12">具体感受（可多选）</div>' +
      '<div class="mood-chips" data-mood-emotions>' + EMOTIONS.map(function (x) { return chip(x, emotions.indexOf(x) >= 0, 'emotion'); }).join('') + '</div>' +
      '<div class="mood-label mt-12">发生在（可多选）</div>' +
      '<div class="mood-chips" data-mood-scenes>' + SCENES.map(function (x) { return chip(x, scenes.indexOf(x) >= 0, 'scene'); }).join('') + '</div>' +
      '<div class="field mt-12"><label>发生了什么 / 为什么会这样</label><textarea class="input" id="mood-reason" rows="4" placeholder="例：下午开会汇报，被问住了，现在有点挫败、失落。">' + esc(existing ? existing.reason : '') + '</textarea></div>';

    var m = ui.modal({
      title: editId ? '编辑心情片段' : '记下此刻的心情',
      sub: '每一小段都可以记：此刻什么感受、为什么',
      body: body,
      wide: true,
      footer: [
        { label: '取消', kind: 'btn-ghost' },
        { label: '保存', kind: 'btn-primary', onClick: function (close) {
          var picked = body.querySelector('.mood-choice.is-active');
          if (!picked) { ui.toast('先选一个此刻的心情', { type: 'warn' }); return; }
          var data = {
            date: body.querySelector('#mood-date').value,
            time: body.querySelector('#mood-time').value,
            mood: U.num(picked.dataset.moodVal),
            emotions: Array.prototype.map.call(body.querySelectorAll('[data-mood-emotion].is-active'), function (x) { return x.dataset.moodEmotion; }),
            scenes: Array.prototype.map.call(body.querySelectorAll('[data-mood-scene].is-active'), function (x) { return x.dataset.moodScene; }),
            reason: body.querySelector('#mood-reason').value.trim()
          };
          try {
            if (editId) moodApi.edit(editId, data); else moodApi.add(data);
            close();
            ui.toast('记下了，谢谢你愿意写下这一刻', { type: 'success', duration: 1800 });
            ZW.rerender({ keepScroll: true });
          } catch (e) { ui.toast(e.message, { type: 'warn' }); }
        } }
      ],
      onMount: function (root) {
        root.addEventListener('click', function (ev) {
          var mood = ev.target.closest('[data-mood-val]');
          if (mood) {
            root.querySelectorAll('[data-mood-val]').forEach(function (x) { x.classList.remove('is-active'); });
            mood.classList.add('is-active');
            return;
          }
          var em = ev.target.closest('[data-mood-emotion]');
          if (em) { em.classList.toggle('is-active'); return; }
          var sc = ev.target.closest('[data-mood-scene]');
          if (sc) { sc.classList.toggle('is-active'); }
        });
      }
    });
    return m;
  };

  moodApi.render = function (el) {
    var items = sorted();
    var today = todayKey();
    var weekStart = U.weekKey(today);
    var todayCount = items.filter(function (x) { return x.date === today; }).length;
    var weekCount = items.filter(function (x) { return x.date >= weekStart; }).length;
    var avg = items.length ? U.round(U.sum(items, function (x) { return U.num(x.mood); }) / items.length, 1) : 0;
    var sceneCount = {};
    items.forEach(function (x) { (x.scenes || []).forEach(function (s) { sceneCount[s] = (sceneCount[s] || 0) + 1; }); });
    var topScene = Object.keys(sceneCount).sort(function (a, b) { return sceneCount[b] - sceneCount[a]; })[0];
    var latest = items[0];
    var rows = items.map(function (x) {
      var info = moodInfo(x.mood);
      return '<div class="mood-entry"><div class="mood-entry-time"><b>' + esc(x.time || '') + '</b><span>' + U.fmtMD(x.date) + '</span></div>' +
        '<div class="mood-entry-main"><div class="mood-entry-head"><span class="mood-entry-face">' + (info ? info.e : '🌤') + '</span><b>' + (info ? info.t : '未选') + '</b>' +
        (x.scenes || []).map(function (s) { return '<span class="tag grey">' + esc(s) + '</span>'; }).join('') +
        (x.emotions || []).map(function (s) { return '<span class="tag soft">' + esc(s) + '</span>'; }).join('') +
        '<span class="mood-entry-actions"><button class="icon-btn" data-mood-edit="' + x.id + '" title="编辑">✎</button><button class="icon-btn danger" data-mood-del="' + x.id + '" title="删除">✕</button></span></div>' +
        (x.reason ? '<div class="mood-entry-reason">' + esc(x.reason) + '</div>' : '') + '</div></div>';
    }).join('');
    el.innerHTML = '<div class="page">' +
      ui.pageHead({
        icon: '🌦', title: '心情片段',
        desc: '按时间点记录此刻的感受和原因；攒多了能看出什么在消耗你、什么在托住你',
        actions: '<button class="btn btn-sm btn-primary" data-add-mood>＋ 记下此刻</button>'
      }) +
      ui.stats([
        { label: '今天', value: todayCount, unit: '条', icon: '📍', tone: 'brand', hint: '心情片段' },
        { label: '本周', value: weekCount, unit: '条', icon: '🗓', tone: 'mint', hint: '近 7 天' },
        { label: '平均心情', value: avg || '—', unit: avg ? '/5' : '', icon: '🫧', tone: 'gold', hint: latest ? '最近：' + (moodInfo(latest.mood) ? moodInfo(latest.mood).t : '') : '还没记录' },
        { label: '最常出现', value: topScene || '—', unit: '', icon: '🏷', tone: 'rose', hint: '按场景统计' }
      ]) +
      '<section class="card"><div class="card-head"><div><div class="card-title">🌦 最近的心情片段</div><div class="card-sub">' + (items.length ? '共 ' + items.length + ' 条，按时间倒序' : '还没有记录') + '</div></div><button class="btn btn-sm btn-soft" data-add-mood>＋ 记一条</button></div><div class="card-body">' +
      (rows || ui.empty({ icon: '🌦', title: '还没有心情片段', text: '下一次情绪起伏时，花 30 秒记下来：发生了什么、你感觉怎样。', action: '<button class="btn btn-primary" data-add-mood>记下第一条</button>' })) +
      '</div></section></div>';
    bind(el);
  };

  function bind(el) {
    ui.on(el, '[data-add-mood]', 'click', function () { moodApi.open(); });
    ui.on(el, '[data-mood-edit]', 'click', function (ev, t) { moodApi.open(t.dataset.moodEdit); });
    ui.on(el, '[data-mood-del]', 'click', function (ev, t) {
      var id = t.dataset.moodDel;
      var item = list().filter(function (x) { return x.id === id; })[0];
      ui.deleteConfirm(item ? (item.time + ' 的这条心情') : '这条心情', function () {
        moodApi.remove(id);
        ui.toast('删掉了', { type: 'info' });
        ZW.rerender({ keepScroll: true });
      });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'mood', title: '心情片段', icon: '🌦', group: '身体与形象', order: 0, render: moodApi.render
  });
})(typeof window !== 'undefined' ? window : globalThis);
