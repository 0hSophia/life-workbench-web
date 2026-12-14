/* ==========================================================================
   心妍的工作台 · 生活相册
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  var starOnly = false;
  var monthFilter = '';
  var moduleFilter = '';
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }

  function monthOptions() {
    var set = {};
    (ZW.state.photos || []).forEach(function (p) { set[p.date.slice(0, 7)] = true; });
    return Object.keys(set).sort().reverse().map(function (m) { return { value: m, label: m.replace('-', ' 年 ') + ' 月' }; });
  }
  function filterPhotos() {
    return (ZW.state.photos || []).filter(function (p) {
      if (starOnly && !p.star) return false;
      if (monthFilter && p.date.slice(0, 7) !== monthFilter) return false;
      if (moduleFilter && p.module !== moduleFilter) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function statsRow() {
    var all = ZW.state.photos || [];
    var thisMonth = U.monthKey(new Date());
    var monthCount = all.filter(function (p) { return p.date.slice(0, 7) === thisMonth; }).length;
    var starred = all.filter(function (p) { return p.star; }).length;
    var body = all.filter(function (p) { return p.module === 'body'; }).length;
    return ui.stats([
      { label: '全部照片', value: all.length, unit: '张', icon: '📷', tone: 'brand' },
      { label: '本月记录', value: monthCount, unit: '张', icon: '🌙', tone: 'rose', hint: '不用每天拍，有感觉就拍' },
      { label: '星标', value: starred, unit: '张', icon: '★', tone: 'gold' },
      { label: '体态照片', value: body, unit: '张', icon: '⚖️', tone: 'mint' }
    ]);
  }

  function toolbar() {
    return '<div class="toolbar">' +
      '<button class="btn btn-primary" data-upload-photo>＋ 上传照片</button>' +
      '<button class="chip' + (starOnly ? ' is-active' : '') + '" data-star-only>★ 只看星标</button>' +
      '<select class="select input sm" style="max-width:150px" data-month-filter><option value="">全部月份</option>' + monthOptions().map(function (m) { return '<option value="' + m.value + '"' + (monthFilter === m.value ? ' selected' : '') + '>' + esc(m.label) + '</option>'; }).join('') + '</select>' +
      '<select class="select input sm" style="max-width:130px" data-module-filter>' + ['', 'photos', 'body', 'outfit'].map(function (m) { return '<option value="' + m + '"' + (moduleFilter === m ? ' selected' : '') + '>' + ({ '': '全部类型', photos: '生活随拍', body: '体态', outfit: '穿搭' }[m]) + '</option>'; }).join('') + '</select>' +
      '<div class="spacer"></div><span class="hint">照片只存在本机浏览器，备份请用「设置 → 导出全部数据」</span></div>';
  }

  function ideaCard() {
    var l = life();
    var ideas = (l && l.photo && l.photo.dailyIdeas) || [];
    var idea = ideas.length ? ideas[U.dayOfYear(new Date()) % ideas.length] : null;
    if (!idea) return '';
    return '<div class="notice"><span class="n-ico">📷</span><div><b>今天可以拍：' + esc(idea.title) + '</b><br>' + esc(idea.detail) + '</div></div>';
  }

  function grid() {
    var photos = filterPhotos();
    var cells = photos.map(function (p) {
      return '<div class="photo-cell" data-photo-cell="' + p.id + '"><img data-photo="' + p.id + '" alt="' + esc(p.caption || '生活照') + '">' +
        (p.star ? '<span class="photo-star">★</span>' : '') +
        '<div class="photo-cap">' + U.fmtMD(p.date) + (p.caption ? ' · ' + esc(p.caption) : '') + '</div></div>';
    }).join('');
    return '<div class="photo-grid">' + '<button class="photo-add" data-upload-photo><span class="plus">＋</span><span>添加</span></button>' + cells + '</div>' +
      (photos.length ? '' : '<div class="empty-inline center mt-12">这个筛选下还没有照片。</div>');
  }

  function diaryStrip() {
    var list = (ZW.state.photos || []).filter(function (p) { return p.module === 'photos' && p.caption; }).slice(0, 8);
    if (!list.length) return '';
    return '<div class="diary-strip">' + list.map(function (p) {
      return '<div class="diary-card" data-photo-cell="' + p.id + '"><div class="diary-thumb"><img data-photo="' + p.id + '" alt=""></div>' +
        '<div class="diary-text"><div class="diary-date">' + U.fmtMD(p.date) + '</div><div class="diary-cap">' + esc(p.caption) + '</div></div></div>';
    }).join('') + '</div>';
  }

  function render(el) {
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '📷', title: '生活相册', desc: '不用会摄影，也不用发朋友圈。拍下今天的一束光、一顿饭、一只狗，就是给自己的记录。',
      actions: '<button class="btn btn-sm btn-primary" data-upload-photo>＋ 上传照片</button>'
    }) + statsRow() + toolbar() + ideaCard() +
      '<div class="card"><div class="card-head"><div><div class="card-title">🖼 照片墙</div><div class="card-sub">' + filterPhotos().length + ' 张 · 点开可以写一句说明</div></div></div><div class="card-body">' + grid() + '</div></div>' +
      (diaryStrip() ? '<div class="card"><div class="card-head"><div><div class="card-title">📔 最近写下的瞬间</div></div></div><div class="card-body">' + diaryStrip() + '</div></div>' : '') +
      '</div>';
    bind(el);
    ZW.hydratePhotos(el);
  }

  function pickMulti() {
    return new Promise(function (resolve) {
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*'; input.multiple = true;
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        var files = Array.prototype.slice.call(input.files || []);
        setTimeout(function () { input.remove(); }, 100);
        resolve(files);
      });
      input.click();
    });
  }

  function upload() {
    pickMulti().then(function (files) {
      if (!files.length) return;
      files.forEach(function (file) {
        ZW.photos.add(file, { module: 'photos', date: U.todayKey(), caption: '', tags: [], star: false });
      });
      ui.toast('正在保存 ' + files.length + ' 张照片…', { type: 'info' });
      setTimeout(function () {
        ui.toast('存好了，点开照片可以写一句说明', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      }, 600);
    });
  }

  function openViewer(id) {
    var list = filterPhotos();
    var idx = list.findIndex(function (p) { return p.id === id; });
    if (idx < 0) idx = 0;
    var viewer = document.createElement('div');
    viewer.className = 'photo-viewer';
    document.body.appendChild(viewer);
    function show(i) {
      var p = list[i];
      if (!p) return;
      ZW.photos.fullURL(p.id).then(function (url) {
        viewer.innerHTML = '<button class="pv-close" data-pv-close>✕</button>' +
          (i > 0 ? '<button class="pv-nav prev" data-pv-prev>‹</button>' : '') +
          (i < list.length - 1 ? '<button class="pv-nav next" data-pv-next>›</button>' : '') +
          '<img src="' + (url || '') + '" alt="' + esc(p.caption || '照片') + '">' +
          '<div class="pv-meta"><div class="pv-cap">' + esc(p.caption || '还没有写说明') + '</div><div class="pv-sub">' + U.fmtMD(p.date) + ' · ' + (p.module === 'body' ? '体态照片' : p.module === 'outfit' ? '穿搭照片' : '生活随拍') + (p.star ? ' · ★ 星标' : '') + '</div>' +
          (p.tags && p.tags.length ? '<div class="pv-sub">' + p.tags.map(function (t) { return '#' + esc(t); }).join(' ') + '</div>' : '') + '</div>' +
          '<div class="pv-actions"><button class="btn" data-pv-edit>编辑说明</button><button class="btn" data-pv-star>' + (p.star ? '取消星标' : '设为星标') + '</button><button class="btn" data-pv-delete>删除</button></div>';
        viewer.querySelector('[data-pv-close]').onclick = function () { viewer.remove(); };
        viewer.querySelector('[data-pv-prev]') && (viewer.querySelector('[data-pv-prev]').onclick = function () { show(i - 1); });
        viewer.querySelector('[data-pv-next]') && (viewer.querySelector('[data-pv-next]').onclick = function () { show(i + 1); });
        viewer.querySelector('[data-pv-edit]').onclick = function () {
          ui.formModal({
            title: '编辑这张照片', values: p,
            fields: [
              { key: 'date', label: '日期', type: 'date' },
              { key: 'caption', label: '写一句', type: 'textarea', rows: 3, placeholder: '例：考完试路过操场，天特别好看' },
              { key: 'tags', label: '标签', type: 'tags' },
              { key: 'star', label: '设为本月最爱', type: 'check', checkLabel: '是的，很值得记住' }
            ],
            onSubmit: function (v) {
              p.date = v.date || p.date; p.caption = v.caption; p.tags = v.tags; p.star = v.star;
              ZW.save(true); viewer.remove(); ZW.rerender({ keepScroll: true });
            }
          });
        };
        viewer.querySelector('[data-pv-star]').onclick = function () { p.star = !p.star; ZW.save(true); show(i); };
        viewer.querySelector('[data-pv-delete]').onclick = function () {
          ui.confirm({ title: '删除照片', text: '这张照片会从本机永久删除，确定吗？', confirmText: '删除', danger: true }).then(function (ok) {
            if (!ok) return;
            ZW.photos.remove(p.id).then(function () { viewer.remove(); ZW.rerender({ keepScroll: true }); ui.toast('已删除', { type: 'info' }); });
          });
        };
      });
    }
    show(idx);
  }

  function bind(el) {
    ui.on(el, '[data-upload-photo]', 'click', upload);
    ui.on(el, '[data-photo-cell]', 'click', function (ev, t) { openViewer(t.dataset.photoCell); });
    ui.on(el, '[data-star-only]', 'click', function () { starOnly = !starOnly; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-month-filter]', 'change', function (ev) { monthFilter = ev.target.value; ZW.rerender({ keepScroll: true }); });
    ui.on(el, '[data-module-filter]', 'change', function (ev) { moduleFilter = ev.target.value; ZW.rerender({ keepScroll: true }); });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'photos', title: '生活相册', icon: '📷', group: '身体与形象', order: 7, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
