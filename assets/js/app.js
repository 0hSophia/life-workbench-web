/* ==========================================================================
   心妍的工作台 · 应用外壳（导航 / 路由 / 引导 / 在线状态）
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW = global.ZW || {};
  var U = ZW.utils, ui = ZW.ui;
  var state = function () { return ZW.state; };

  var GROUP_ORDER = ['今天', '学业', '身体与形象', '钱与物', '关系', '复盘', '系统'];
  var GROUP_ICON = { '今天': '✦', '学业': '❖', '身体与形象': '❀', '生活': '◇', '关系': '♡', '复盘': '✧', '系统': '⚙' };
  var MOBILE_NAV = [
    { id: 'today', label: '今日', emoji: '🌅' },
    { id: 'finals', label: '期末', emoji: '📚' },
    { id: 'body', label: '身体', emoji: '🏃' },
    { id: 'photos', label: '相册', emoji: '📷' },
    { id: '__more', label: '更多', emoji: '☰' }
  ];
  var ROUTE_ALIAS = { '': 'today', home: 'today', dashboard: 'today' };

  var modules = [];
  var routes = {};
  var currentRoute = null;
  var scrollPositions = {};

  function registerModules() {
    modules = (ZW.modules || []).slice().sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
    modules.forEach(function (m) { routes[m.id] = m; });
  }
  ZW.modules = ZW.modules || [];

  function groupedModules() {
    var groups = {};
    var petOn = !(ZW.state.settings && ZW.state.settings.modules && ZW.state.settings.modules.pet === false);
    modules.forEach(function (m) {
      if (m.id === 'pet' && !petOn) return;
      var g = m.group || '生活';
      (groups[g] = groups[g] || []).push(m);
    });
    var out = [];
    GROUP_ORDER.forEach(function (g) {
      if (groups[g]) out.push({ name: g, items: groups[g] });
      delete groups[g];
    });
    Object.keys(groups).forEach(function (g) { out.push({ name: g, items: groups[g] }); });
    return out;
  }

  function activeRoute() {
    var hash = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    var id = ROUTE_ALIAS[hash] || hash || 'today';
    return routes[id] ? id : 'today';
  }

  /* ============================ 导航 ============================ */
  function navHTML(active) {
    var out = '';
    groupedModules().forEach(function (g) {
      out += '<div class="nav-group"><div class="nav-group-title">' + ui.esc(g.name) + '</div>';
      g.items.forEach(function (m) {
        var count = '';
        if (m.id === 'finals') {
          var n = (state().exams || []).length;
          if (n) count = '<span class="nav-count">' + n + '</span>';
        }
        out += '<a class="nav-link' + (m.id === active ? ' is-active' : '') + '" href="#/' + m.id + '" data-nav="' + m.id + '">' +
          '<span class="nav-emoji">' + (m.icon || '✦') + '</span><span class="nav-label">' + ui.esc(m.title) + '</span>' + count + '</a>';
      });
      out += '</div>';
    });
    return out;
  }

  function buildSidebar(active) {
    var sidebar = document.getElementById('sidebar');
    var s = state();
    var next = ZW.engine.nextExam();
    var nextText = next ? '《' + next.course + '》还有 ' + U.daysUntil(next.date) + ' 天' : '期末已结束';
    var almanac = null;
    try { almanac = ZW.engine.almanac(U.todayKey()); } catch (e) {}
    sidebar.innerHTML =
      '<div class="brand"><div class="brand-mark">心</div><div class="brand-text">' +
      '<div class="brand-name">' + ui.esc((ZW.state.profile && ZW.state.profile.name) || '我的') + '的工作台</div><div class="brand-sub">LIFE OS</div></div></div>' +
      '<nav class="nav">' + navHTML(active) + '</nav>' +
      '<div class="sidebar-foot">' +
      '<div class="sidebar-note"><b>期末倒计时</b><br>' + ui.esc(nextText) + (almanac && almanac.found ? '<br><span style="color:var(--muted)">农历 ' + ui.esc(almanac.lunar) + (almanac.term ? ' · ' + ui.esc(almanac.term) : '') + '</span>' : '') + '</div>' +
      '<div class="sidebar-version">v' + (s.meta.version || '1.0') + ' · 数据只存本机</div>' +
      '</div>';
  }

  function buildTopbar(active) {
    var m = routes[active];
    var top = document.getElementById('topbar');
    var d = new Date();
    var almanac = null;
    try { almanac = ZW.engine.almanac(U.todayKey()); } catch (e) {}
    top.innerHTML =
      '<button class="icon-ghost menu-btn" data-open-drawer aria-label="打开菜单">☰</button>' +
      '<div class="topbar-title"><span>' + (m ? (GROUP_ICON[m.group] || '✦') : '✦') + '</span>' +
      '<span>' + ui.esc(m ? m.group : '') + '</span><span class="muted">/</span>' +
      '<span class="crumb-current">' + ui.esc(m ? m.title : '今日') + '</span></div>' +
      '<div class="topbar-spacer"></div>' +
      (almanac && almanac.found ? '<button class="pill-soft hide-mobile" data-fortune-chip title="查看今日历法参考">📅 农历 ' + ui.esc(almanac.lunar) + '</button>' : '') +
      '<div class="topbar-date"><span class="date-text">' + U.fmtDate(d) + '</span><span class="weekday">' + U.weekdayCN(d) + '</span></div>' +
      '<div class="topbar-actions">' +
      '<button class="icon-ghost hide-mobile" data-export-quick title="导出全部数据备份">⬇</button>' +
      '<a class="icon-ghost" href="#/settings" title="设置" style="border:1px solid var(--line);background:rgba(255,255,255,.7)">⚙</a>' +
      '<button class="avatar" data-avatar title="个人信息">' + ui.esc((state().profile.name || '心').slice(0, 1)) + '</button>' +
      '</div>';
  }

  function buildMobileNav(active) {
    var nav = document.getElementById('mobile-nav');
    var isMore = !MOBILE_NAV.some(function (m) { return m.id === active; });
    nav.innerHTML = MOBILE_NAV.map(function (item) {
      var isActive = item.id === '__more' ? isMore : item.id === active;
      return '<button class="mnav-item' + (isActive ? ' is-active' : '') + '" data-mnav="' + item.id + '">' +
        '<span class="mnav-emoji">' + item.emoji + '</span><span>' + item.label + '</span></button>';
    }).join('');
  }

  function openDrawer() {
    if (document.querySelector('.drawer')) return;
    var active = currentRoute;
    var wrap = document.createElement('div');
    wrap.innerHTML = '<div class="drawer-mask"></div><aside class="drawer">' +
      '<button class="drawer-close" data-close-drawer aria-label="关闭">✕</button>' +
      '<div class="brand"><div class="brand-mark">心</div><div class="brand-text"><div class="brand-name">' + ui.esc((ZW.state.profile && ZW.state.profile.name) || '我的') + '的工作台</div><div class="brand-sub">LIFE OS</div></div></div>' +
      '<nav class="nav">' + navHTML(active) + '</nav>' +
      '<div class="sidebar-foot"><div class="sidebar-note">所有数据只保存在这台设备上，记得定期导出备份。</div></div>' +
      '</aside>';
    document.getElementById('drawer-root').appendChild(wrap);
    var mask = wrap.querySelector('.drawer-mask');
    var drawer = wrap.querySelector('.drawer');
    setTimeout(function () { mask.classList.add('is-open'); drawer.classList.add('is-open'); }, 10);
    function close() {
      mask.classList.remove('is-open'); drawer.classList.remove('is-open');
      setTimeout(function () { wrap.remove(); }, 320);
    }
    mask.addEventListener('click', close);
    wrap.querySelector('[data-close-drawer]').addEventListener('click', close);
    wrap.querySelectorAll('[data-nav]').forEach(function (a) { a.addEventListener('click', close); });
  }

  /* ============================ 渲染 ============================ */
  function render() {
    var active = activeRoute();
    var m = routes[active];
    if (!m) { active = 'today'; m = routes.today; }
    if (!m) return;
    var view = document.getElementById('view');
    if (currentRoute && currentRoute !== active) scrollPositions[currentRoute] = window.scrollY;
    currentRoute = active;
    buildSidebar(active);
    buildTopbar(active);
    buildMobileNav(active);
    view.innerHTML = '';
    try {
      m.render(view, { route: active });
    } catch (err) {
      console.error('[render:' + active + ']', err);
      view.innerHTML = '<div class="page">' + ui.pageHead({ icon: '🛠', title: '页面出了点小问题', desc: '不用担心，数据还在。可以刷新页面，或回到今日页。' }) +
        '<div class="card"><div class="card-body"><div class="notice warn"><span class="n-ico">!</span><div><b>错误信息：</b>' + ui.esc(err && err.message || String(err)) + '<br><br>如果反复出现，可以到设置里导出备份后重新导入。</div></div>' +
        '<div class="row gap-8"><a class="btn btn-primary" href="#/today">回到今日</a><button class="btn btn-soft" onclick="location.reload()">刷新页面</button></div></div></div></div>';
    }
    var target = scrollPositions[active];
    window.scrollTo({ top: target || 0, behavior: 'instant' in document.documentElement.style ? 'auto' : 'auto' });
    state().ui.lastRoute = active;
    ZW.save();
    if (ZW.hydratePhotos) ZW.hydratePhotos(view);
    updateStorageHint();
  }
  ZW.rerender = function (opts) {
    var y = window.scrollY;
    var root = document.documentElement;
    if (ZW._rerenderTimer) clearTimeout(ZW._rerenderTimer);
    root.classList.add('is-rerendering');
    render();
    if (opts && opts.keepScroll) window.scrollTo(0, y);
    ZW._rerenderTimer = setTimeout(function () { root.classList.remove('is-rerendering'); }, 900);
  };
  ZW.navigate = function (route) {
    if (location.hash === '#/' + route) render();
    else location.hash = '#/' + route;
  };
  ZW.currentRoute = function () { return currentRoute; };
  ZW.routes = routes;

  function updateStorageHint() {
    var el = document.getElementById('storage-usage');
    if (!el) return;
    try {
      var bytes = 0;
      var raw = localStorage.getItem('xinyan.workbench.v1') || '';
      bytes = raw.length * 2;
      var kb = Math.round(bytes / 1024);
      el.textContent = '本机数据约 ' + (kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB') + ' · 照片 ' + ZW.photos.count() + ' 张';
    } catch (e) { el.textContent = ''; }
  }

  /* ============================ 事件 ============================ */
  function bindGlobal() {
    document.getElementById('topbar').addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-open-drawer]');
      if (t) { openDrawer(); return; }
      if (ev.target.closest('[data-export-quick]')) { exportQuick(); return; }
      if (ev.target.closest('[data-fortune-chip]')) { openFortuneDetail(); return; }
      if (ev.target.closest('[data-avatar]')) { ZW.navigate('settings'); return; }
    });
    document.getElementById('mobile-nav').addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-mnav]');
      if (!t) return;
      var id = t.dataset.mnav;
      if (id === '__more') openDrawer();
      else ZW.navigate(id);
    });
    window.addEventListener('hashchange', function () { render(); });
    window.addEventListener('beforeprint', function () {});
    ZW.bus.on('saved', updateStorageHint);
    ZW.bus.on('change', function () {
      // 只刷新顶部与侧边的小信息，不重绘页面，避免打断输入
      var active = currentRoute;
      if (active) { buildTopbar(active); }
    });
  }

  function exportQuick() {
    var data = ZW.exportData();
    var name = '心妍的工作台-备份-' + U.todayKey() + '.json';
    ui.download(name, JSON.stringify(data, null, 2), 'application/json');
    ui.toast('已导出结构化数据（照片请到设置里完整导出）', { type: 'success', duration: 3500 });
  }

  function openFortuneDetail() {
    var info = ZW.engine.almanac(U.todayKey());
    if (!info.found) {
      ui.modal({
        title: '今日参考',
        body: '<p style="font-size:13.5px;line-height:1.8;color:var(--ink-2)">' + ui.esc(info.note) + '</p>',
        footer: [{ label: '知道了', kind: 'btn-primary' }]
      });
      return;
    }
    var sign = info.sign ? info.sign.emoji + ' ' + info.sign.name : '';
    var facts = [
      ['公历', U.fmtDate(new Date()) + ' ' + U.weekdayCN(new Date())],
      ['农历', info.lunarMonth + info.lunarDay],
      ['节气', info.term || (info.nextTerm ? '下一个：' + info.nextTerm.name + '（' + U.fmtMD(info.nextTerm.date) + '，' + info.nextTerm.days + ' 天后）' : '—')],
      ['干支', info.yearGanzhi + '年 · ' + info.dayGanzhi + '日'],
      ['生肖 / 星座', info.zodiac + ' / ' + sign],
      ['月相（近似）', info.moon]
    ];
    var body = '<div class="fortune" style="border-radius:20px;padding:20px">' +
      '<div class="fortune-head"><div><div class="fortune-label">今日参考 · 历法信息</div><div class="fortune-sign">' + U.fmtDate(new Date()) + '</div></div></div>' +
      '<div class="fortune-body"><div class="fortune-score" style="font-size:40px">' + ui.esc(info.lunarDay) + '<small> 农历' + ui.esc(info.lunarMonth) + '</small></div>' +
      '<div><div class="fortune-card-name">' + ui.esc(info.yearGanzhi) + '年 · ' + ui.esc(info.dayGanzhi) + '日</div><div class="fortune-card-text">生肖' + ui.esc(info.zodiac) + ' · 月相' + ui.esc(info.moon) + ' · 太阳星座' + ui.esc(sign) + '</div></div></div>' +
      '<div class="fortune-yiji">' + info.tips.map(function (tip) {
        return '<div class="fortune-col ' + (tip.kind === 'body' ? 'yi' : 'ji') + '"><h5>' + ui.esc(tip.icon) + ' ' + ui.esc(tip.basis) + '</h5><ul><li>' + ui.esc(tip.text) + '</li></ul></div>';
      }).join('') + '</div></div>' +
      '<div class="table-wrap mt-12"><table class="table"><tbody>' + facts.map(function (f) {
        return '<tr><th style="width:110px">' + f[0] + '</th><td>' + ui.esc(f[1]) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="notice mt-12"><span class="n-ico">📚</span><div><b>数据来源与边界</b><br>' +
      '农历与节气逐日取自<a href="' + info.sourceUrl + '" target="_blank" rel="noopener">香港天文台公历与农历日期对照表</a>；' +
      '<a href="' + info.datasetUrl + '" target="_blank" rel="noopener">data.gov.hk</a> 有公开 CSV；节气时间可在' +
      '<a href="https://nddc.pmo.ac.cn/calculation/lunar" target="_blank" rel="noopener">紫金山天文台公农历与二十四节气查询</a>交叉核验。<br>' +
      '日干支按传统历法推算并已用公开黄历交叉核对；年干支按立春换年；传统黄历部分流派以 23 点换日，可能与本页差一日。<br>' +
      '<b>运势、宜忌没有科学依据，也没有统一的官方标准</b>，本应用不再生成分数、宜忌、幸运色或任何预测。</div></div>' +
      '<div class="hint mt-12">' + ui.esc(info.note) + '</div>';
    ui.modal({
      title: '今日参考 · 历法依据',
      sub: '农历/节气可核验；建议来自你自己的记录，不是预测',
      body: body,
      wide: true,
      footer: [{ label: '知道了', kind: 'btn-primary' }]
    });
  }

  /* ============================ 首次引导 ============================ */
  function privacyModal() {
    return new Promise(function (resolve) {
      ui.modal({
        title: '欢迎来到心妍的工作台',
        sub: '先花 10 秒看一件事',
        body: '<div style="font-size:13px;line-height:1.85;color:var(--ink-2)">' +
          '<p>这里所有数据——你的计划、心情、照片、收支、身体状况、宠物记录——<b>只保存在你当前这台设备的浏览器里</b>，不上传任何服务器，也不会同步给别人。</p>' +
          '<p class="mt-8">因此：<b>换设备、清浏览器缓存前，一定要到「设置 → 导出全部数据备份」保存一份文件。</b></p>' +
          '<div class="notice mt-12"><span class="n-ico">🔒</span><div>这是一个本地网页应用。你可以把它添加到手机主屏幕，像 App 一样打开；电脑上的数据和手机上的数据是各自独立的，不会自动互通。</div></div>' +
          '<label class="ck mt-16 plain" style="min-height:40px"><input type="checkbox" id="privacy-check"><span class="ck-box"></span><span class="ck-label">我了解了，数据只存在本机，会定期备份</span></label>' +
          '</div>',
        closable: false,
        footer: [{
          label: '开始使用', kind: 'btn-primary', onClick: function (close) {
            var checked = document.getElementById('privacy-check');
            if (!checked || !checked.checked) { ui.toast('勾选一下上面的说明就好', { type: 'warn' }); return; }
            state().profile.privacyAck = true;
            ZW.save(true);
            close();
            resolve(true);
          }
        }],
        focus: false
      });
    });
  }

  function setupModal() {
    return new Promise(function (resolve) {
      var p = state().profile;
      var exams = state().exams;
      var days = [1, 2, 3, 4, 5, 6, 0];
      var dayNames = { 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 0: '周日' };
      var goals = ['期末绩点', '科研入门', '实习表现', '身体与作息', '化妆与穿搭', '摄影与生活记录', '存钱', '恋爱与社交', '情绪与复盘'];
      var selectedGoals = (p.goals || []).slice();
      var selectedDays = (p.internshipDays || []).slice();
      var body = document.createElement('div');
      body.innerHTML =
        '<div class="form-grid">' +
        '<div class="field full"><label>怎么称呼你 <span class="req">*</span></label><input class="input" id="setup-name" value="' + ui.esc(p.name || '心妍') + '"></div>' +
        '<div class="field"><label>阳历生日</label><input class="input" type="date" id="setup-birthday" value="' + ui.esc(p.birthday || '') + '"><div class="tip">用于星座运势与年龄计算，只存本机</div></div>' +
        '<div class="field"><label>出生时间（可选）</label><input class="input" type="time" id="setup-birthtime" value="' + ui.esc(p.birthTime || '11:30') + '"><div class="tip">只影响运势的趣味程度</div></div>' +
        '<div class="field"><label>身高</label><div class="input-group"><input class="input" type="number" id="setup-height" min="120" max="220" value="' + (p.height || '') + '" placeholder="用于热量估算"><span class="unit">cm</span></div></div>' +
        '<div class="field"><label>起床</label><input class="input" type="time" id="setup-wake" value="' + ui.esc(p.wake || '08:30') + '"></div>' +
        '<div class="field"><label>睡觉</label><input class="input" type="time" id="setup-sleep" value="' + ui.esc(p.sleep || '00:30') + '"></div>' +
        '<div class="field full"><label>实习日（每周几天）</label><div class="row wrap gap-6" id="setup-days">' +
        days.map(function (d) { return '<button type="button" class="chip' + (selectedDays.indexOf(d) >= 0 ? ' is-active' : '') + '" data-day="' + d + '">' + dayNames[d] + '</button>'; }).join('') +
        '</div><div class="tip">选中的日子，计划会自动按「实习日」降强度、排通勤</div></div>' +
        '<div class="field full"><label>未来 1–3 个月想盯住的事</label><div class="row wrap gap-6" id="setup-goals">' +
        goals.map(function (g) { return '<button type="button" class="chip' + (selectedGoals.indexOf(g) >= 0 ? ' is-active' : '') + '" data-goal="' + ui.esc(g) + '">' + ui.esc(g) + '</button>'; }).join('') +
        '</div></div>' +
        '</div>' +
        '<div class="form-note mt-16"><b>当前已录入的考试：</b><br>' +
        exams.map(function (e) { return '· ' + e.date.slice(5).replace('-', '/') + ' ' + ui.esc(e.course) + '（' + ui.esc(e.place || '') + '）'; }).join('<br>') +
        '<br><span class="muted">如果信息有变，随时到「期末冲刺」里改。</span></div>' +
        '<div class="hint mt-12">这些之后都能在「设置」里改。</div>';

      var m = ui.modal({
        title: '把工作台调成你的样子',
        sub: '3 分钟完成，之后每天打开就能用',
        body: body,
        wide: true,
        closable: false,
        footer: [{ label: '完成，开始使用', kind: 'btn-primary', onClick: save }],
        onMount: function () {
          body.querySelector('#setup-days').addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-day]'); if (!b) return;
            b.classList.toggle('is-active');
          });
          body.querySelector('#setup-goals').addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-goal]'); if (!b) return;
            b.classList.toggle('is-active');
          });
        }
      });
      function save() {
        var name = body.querySelector('#setup-name').value.trim();
        if (!name) { ui.toast('先写下怎么称呼你', { type: 'warn' }); return; }
        var birthday = body.querySelector('#setup-birthday').value;
        p.name = name;
        p.birthday = birthday;
        var birthTimeEl = body.querySelector('#setup-birthtime');
        p.birthTime = birthTimeEl ? birthTimeEl.value : (p.birthTime || '');
        p.zodiac = birthday ? (engineSign(birthday) || '') : '';
        p.height = U.num(body.querySelector('#setup-height').value, 0);
        p.wake = body.querySelector('#setup-wake').value || '08:30';
        p.sleep = body.querySelector('#setup-sleep').value || '00:30';
        p.internshipDays = Array.prototype.map.call(body.querySelectorAll('#setup-days .chip.is-active'), function (b) { return U.num(b.dataset.day); });
        p.goals = Array.prototype.map.call(body.querySelectorAll('#setup-goals .chip.is-active'), function (b) { return b.dataset.goal; });
        p.setupDone = true;
        ZW.save(true);
        m.close();
        ui.toast('设置好了，心妍。今天就从最小的一件事开始。', { type: 'success', duration: 3600 });
        ZW.rerender();
        resolve(true);
      }
    });
  }
  function engineSign(birthday) {
    var s = ZW.engine.signOf(birthday);
    return s ? s.name : '';
  }

  /* ============================ 启动 ============================ */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol !== 'https:' && !isLocal) return;
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  function boot() {
    registerModules();
    // 旧公网版把称呼存成了“同学”，一次性改回“心妍”；之后用户自己改名字不再覆盖
    try {
      if (!state().meta.nameFixed) {
        if (!state().profile.name || state().profile.name === '同学' || state().profile.name === '我的') state().profile.name = '心妍';
        state().meta.nameFixed = true;
        ZW.save(true);
      }
    } catch (e) {}
    try { document.body.setAttribute('data-accent', (state().settings && state().settings.accent) || 'violet'); } catch (e) {}
    if (!routes.today) {
      document.getElementById('view').innerHTML = '<div class="empty"><div class="empty-icon">🛠</div><div class="empty-title">模块还在加载</div><div class="empty-text">如果一直这样，请刷新页面。</div></div>';
    }
    if (location.hash.indexOf('#sync=') === 0) { try { ZW.sync.handlePairLink(); } catch (e) {} }
    bindGlobal();
    render();
    registerSW();

    // 确保今天的计划、历法参考、推送已经生成
    try {
      ZW.engine.generatePlan(U.todayKey(), { force: true });
      ZW.engine.almanac(U.todayKey());
      ZW.engine.pushes(U.todayKey());
    } catch (e) { console.warn('[boot init]', e); }

    if (!state().profile.privacyAck) {
      privacyModal().then(function () {
        if (!state().profile.setupDone) setupModal();
        else ZW.rerender();
      });
    } else if (!state().profile.setupDone) {
      setupModal();
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        var drawer = document.querySelector('.drawer');
        if (drawer) {
          var mask = document.querySelector('.drawer-mask');
          if (mask) mask.click();
        }
      }
    });
  }

  ZW.app = { render: render, openDrawer: openDrawer, openSetup: setupModal, privacy: privacyModal, openFortune: openFortuneDetail };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
