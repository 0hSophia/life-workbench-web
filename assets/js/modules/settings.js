/* ==========================================================================
   心妍的工作台 · 设置与数据
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  function esc(s) { return ui.esc(s); }
  var VERSION = '1.1.0';

  function storageInfo() {
    var bytes = 0;
    try { bytes = (localStorage.getItem('xinyan.workbench.v1') || '').length * 2; } catch (e) {}
    var photos = ZW.photos.count();
    var kb = Math.round(bytes / 1024);
    return { bytes: bytes, photos: photos, label: kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB' };
  }

  function settingRow(label, desc, control) {
    return '<div class="setting-row"><div><div class="setting-label">' + esc(label) + '</div>' + (desc ? '<div class="setting-desc">' + desc + '</div>' : '') + '</div><div class="setting-control">' + control + '</div></div>';
  }

  function render(el) {
    var p = ZW.state.profile, s = ZW.state.settings, st = storageInfo();
    var lastExam = eng.exams().slice(-1)[0];
    var goals = p.goals || [];
    var accValues = { violet: '紫罗兰（默认）', starlight: '星河紫粉', mist: '雾霭薰衣草' };
    var syncStatus = (ZW.sync ? ZW.sync.status() : { ok: false, text: '未连接' });
    var lockOn = !!(ZW.lock && ZW.lock.isEnabled());
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '⚙', title: '设置与数据', desc: '这里的数据只保存在当前浏览器。换设备或清缓存前，一定先导出备份。',
      actions: '<button class="btn btn-sm btn-soft" data-open-setup>重新走一遍引导</button>'
    }) +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">👤 关于我</div><div class="card-sub">影响历法参考、计划和提醒</div></div><button class="btn btn-sm btn-soft" data-edit-profile>编辑</button></div><div class="card-body">' +
      settingRow('称呼', '顶部问候与所有记录的名字', '<span class="bold">' + esc(p.name || '心妍') + '</span>') +
      settingRow('生日 / 星座', '用于历法参考与年龄计算', '<span class="bold">' + (p.birthday ? U.fmtMD(p.birthday) : '未设置') + (p.zodiac ? ' · ' + esc(p.zodiac) : '') + '</span>') +
      settingRow('学校 / 专业', '', '<span class="small">' + esc(p.school || '') + '<br>' + esc(p.major || '') + ' · ' + esc(p.grade || '') + '</span>') +
      settingRow('课题组', '', '<span class="small">' + esc(p.lab || '') + '</span>') +
      settingRow('实习', '实习日会按「实习日」降学习强度', '<span class="small">' + esc(p.internship || '') + ' · ' + (p.internshipDays || []).map(function (d) { return ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'][d]; }).join('/') + '</span>') +
      settingRow('作息', '每日计划按这个时间生成', '<span class="small">' + esc(p.wake || '') + ' 起 · ' + esc(p.sleep || '') + ' 睡</span>') +
      settingRow('期末最后一场', '', '<span class="small">' + (lastExam ? U.fmtMD(lastExam.date) + '《' + esc(lastExam.course) + '》' : '未设置') + '</span>') +
      settingRow('目标', '', '<span class="small">' + (goals.join('、') || '未设置') + '</span>') +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🎨 偏好</div><div class="card-sub">让工作台更像你</div></div></div><div class="card-body">' +
      settingRow('主题色', '紫色渐变的不同气质', '<select class="select input sm" data-accent>' + Object.keys(accValues).map(function (k) { return '<option value="' + k + '"' + (s.accent === k ? ' selected' : '') + '>' + accValues[k] + '</option>'; }).join('') + '</select>') +
      settingRow('默认计划强度', '每天生成计划时的默认量', '<select class="select input sm" data-intensity>' + [['light', '轻量'], ['standard', '标准'], ['sprint', '冲刺']].map(function (x) { return '<option value="' + x[0] + '"' + (s.intensity === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>') +
      settingRow('显示狗狗档案', '狗狗的模块开关', '<label class="switch"><input type="checkbox" data-toggle-pet' + (s.modules && s.modules.pet !== false ? ' checked' : '') + '><span class="switch-track"><span class="switch-thumb"></span></span></label>') +
      settingRow('期末模式', '优先复习，生活类任务自动降级', '<label class="switch"><input type="checkbox" data-toggle-exam' + (p.examMode !== false ? ' checked' : '') + '><span class="switch-track"><span class="switch-thumb"></span></span></label>') +
      '</div></section>' +
      '</div>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💾 数据管理</div><div class="card-sub">本机已使用 ' + st.label + ' · 照片 ' + st.photos + ' 张</div></div></div><div class="card-body">' +
      '<div class="notice"><span class="n-ico">🔐</span><div>换电脑、换手机、清理浏览器数据前，请一定先「导出全部数据」。导入会覆盖当前设备上的数据。</div></div>' +
      '<div class="row wrap gap-8 mt-12">' +
      '<button class="btn btn-primary" data-export-all>⬇ 导出全部数据（含照片）</button>' +
      '<button class="btn btn-soft" data-export-json>⬇ 只导出文字数据（小）</button>' +
      '<button class="btn btn-soft" data-import>⬆ 导入备份文件</button>' +
      '<button class="btn btn-ghost" data-replay-privacy>再看一次隐私说明</button>' +
      '</div>' +
      '<div class="storage-bar mt-12"><i style="width:' + U.clamp(st.bytes / (5 * 1024 * 1024) * 100, 1, 100) + '%"></i></div>' +
      '<div class="hint mt-4">浏览器文字数据上限约 5MB，照片单独存在 IndexedDB，不占这个额度。</div>' +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🔒 应用锁</div><div class="card-sub">打开工作台和云同步都用这个密码；密码本身不保存明文</div></div><span class="tag ' + (lockOn ? 'mint' : 'grey') + '">' + (lockOn ? '已开启' : '未开启') + '</span></div><div class="card-body">' +
      '<div class="notice"><span class="n-ico">🔐</span><div>开启后每次打开要输密码；云同步的文字数据会用这个密码加密。忘记密码时本机数据还在，但云端加密数据无法恢复，请记在安全的地方。</div></div>' +
      '<div class="row wrap gap-8 mt-12">' +
      '<button class="btn btn-primary" data-lock-set>设置 / 修改密码</button>' +
      '<button class="btn btn-soft" data-lock-now>立即锁定</button>' +
      '<button class="btn btn-ghost" data-lock-off>关闭应用锁</button>' +
      '</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">☁️ 云同步</div><div class="card-sub">电脑和手机打开同一个固定网址，文字数据自动同步；照片不参与</div></div><span class="tag ' + (syncStatus.ok ? 'mint' : 'grey') + '">' + esc(syncStatus.text) + '</span></div><div class="card-body">' +
      '<div class="notice"><span class="n-ico">🔐</span><div>需要先开启应用锁。Token 只保存在这台设备，请使用只勾 <b>gist</b> 权限的 token，不要用部署 token；数据用密码加密后存在你的私有 Gist 里。</div></div>' +
      '<div class="form-grid mt-12">' +
      '<div class="field full"><label>GitHub Token（只勾 gist 权限）</label><input class="input" type="password" id="sync-token" value="' + esc(s.syncToken || '') + '" placeholder="ghp_..."></div>' +
      '<div class="field"><label>Gist ID</label><input class="input" id="sync-gist" value="' + esc(s.syncGistId || '') + '" placeholder="创建后自动填入"></div>' +
      '<div class="field"><label>自动同步</label><label class="switch"><input type="checkbox" id="sync-auto"' + (s.syncAuto ? ' checked' : '') + '><span class="switch-track"><span class="switch-thumb"></span></span></label></div>' +
      '</div>' +
      '<div class="row wrap gap-8 mt-12">' +
      '<button class="btn btn-primary" data-sync-create>创建云端同步空间</button>' +
      '<button class="btn btn-soft" data-sync-connect>连接并同步</button>' +
      '<button class="btn btn-soft" data-sync-pull>从云端拉取</button>' +
      '<button class="btn btn-soft" data-sync-push>推到云端</button>' +
      '<button class="btn btn-soft" data-pair-link>手机自动连接</button>' +
      '<button class="btn btn-ghost" data-sync-off>断开</button>' +
      '</div>' +
      '<div class="hint mt-8">第一台设备：填 token → 点「创建」；第二台：填同一个 token + Gist ID → 点「连接并同步」。改动后约 5 秒自动推送；打开或联网时自动拉取。</div>' +
      '</div></section>' +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🤖 智能方式</div><div class="card-sub">当前：内置算法（离线）</div></div></div><div class="card-body">' +
      '<p class="small muted">今日计划、历法参考、每日推送、周报，全部由本地规则和精选资料库生成；只有你主动开启云同步时，文字数据才会写入你的私有 Gist。</p>' +
      '<div class="notice mint mt-8"><span class="n-ico">✓</span><div>内置算法会根据你的考试日期、完成率、生理周期和作息自动调整节奏，数据不离开这台设备。</div></div>' +
      '</div></section>' +
      '<section class="card danger-zone"><div class="card-head"><div><div class="card-title">⚠ 危险操作</div><div class="card-sub">做之前先导出一份备份</div></div></div><div class="card-body">' +
      settingRow('清空所有记录', '保留个人资料与设置，删除计划、记录、照片等', '<button class="btn btn-sm btn-danger" data-reset-keep>清空记录</button>') +
      settingRow('恢复出厂设置', '删除全部数据，包括照片', '<button class="btn btn-sm btn-danger" data-reset-all>全部重置</button>') +
      '</div></section>' +
      '</div>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">ℹ 关于</div></div></div><div class="card-body">' +
      '<p class="small muted">心妍的工作台 v' + VERSION + ' · 为心妍定制 · 数据只存本机</p>' +
      '<p class="small muted mt-8">这是一个本地优先的网页应用：把网址添加到手机主屏，就能像 App 一样打开。开启云同步后，文字数据会在你的设备之间同步；照片不参与，仍然只在本机。</p>' +
      '<p class="small muted mt-8">快捷键：Esc 关闭弹窗；顶部⬇可快速导出。遇到问题先刷新页面，数据不会丢。</p>' +
      '</div></section></div>';
    bind(el);
  }

  function bind(el) {
    ui.on(el, '[data-edit-profile]', 'click', function () { ZW.app.openSetup(); });
    ui.on(el, '[data-open-setup]', 'click', function () { ZW.app.openSetup(); });
    ui.on(el, '[data-replay-privacy]', 'click', function () { ZW.app.privacy(); });
    ui.on(el, '[data-accent]', 'change', function (ev) {
      ZW.state.settings.accent = ev.target.value;
      document.body.setAttribute('data-accent', ev.target.value);
      ZW.save(true);
      ui.toast('已切换主题色', { type: 'success' });
    });
    ui.on(el, '[data-intensity]', 'change', function (ev) {
      ZW.state.settings.intensity = ev.target.value;
      ZW.save(true); ui.toast('默认强度已更新，下次生成计划生效', { type: 'info' });
    });
    ui.on(el, '[data-toggle-pet]', 'change', function (ev) {
      ZW.state.settings.modules = ZW.state.settings.modules || {};
      ZW.state.settings.modules.pet = ev.target.checked;
      ZW.save(true); ui.toast('已更新模块显示', { type: 'success' }); ZW.rerender();
    });
    ui.on(el, '[data-toggle-exam]', 'change', function (ev) {
      ZW.state.profile.examMode = ev.target.checked;
      ZW.save(true); ui.toast(ev.target.checked ? '已切到期末模式' : '已关闭期末模式', { type: 'success' });
      ZW.rerender();
    });
    ui.on(el, '[data-lock-set]', 'click', function () {
      if (!ZW.lock) return;
      ZW.lock.openSetup(ZW.lock.isEnabled());
    });
    ui.on(el, '[data-lock-now]', 'click', function () {
      if (!ZW.lock) return;
      if (!ZW.lock.isEnabled()) return ui.toast('还没有设置应用密码', { type: 'warn' });
      ZW.lock.lock();
    });
    ui.on(el, '[data-lock-off]', 'click', function () {
      if (!ZW.lock) return;
      ZW.lock.openDisable();
    });
    function readSyncInputs(el) {
      var st = ZW.state.settings;
      var token = el.querySelector('#sync-token');
      var gist = el.querySelector('#sync-gist');
      var auto = el.querySelector('#sync-auto');
      st.syncToken = token ? token.value.trim() : '';
      st.syncGistId = gist ? gist.value.trim() : '';
      st.syncAuto = auto ? auto.checked : false;
      ZW.save(true);
    }
    ui.on(el, '[data-sync-create]', 'click', function () {
      if (!ZW.sync) return ui.toast('同步模块还没加载', { type: 'warn' });
      readSyncInputs(el);
      ui.toast('正在创建私有 Gist…', { type: 'info' });
      ZW.sync.createGist().then(function (g) {
        ui.toast('已创建云同步空间，Gist ID：' + g.id, { type: 'success', duration: 5000 });
        ZW.rerender({ keepScroll: true });
      }).catch(function (e) { ui.toast('创建失败：' + e.message, { type: 'warn', duration: 5000 }); });
    });
    ui.on(el, '[data-sync-connect]', 'click', function () {
      if (!ZW.sync) return ui.toast('同步模块还没加载', { type: 'warn' });
      readSyncInputs(el);
      ui.toast('正在同步…', { type: 'info' });
      ZW.sync.syncNow().then(function (r) {
        ui.toast(r && r.applied ? '已从云端拉取最新数据' : '已连接并推送本机数据', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      }).catch(function (e) { ui.toast('同步失败：' + e.message, { type: 'warn', duration: 5000 }); });
    });
    ui.on(el, '[data-sync-pull]', 'click', function () {
      if (!ZW.sync) return ui.toast('同步模块还没加载', { type: 'warn' });
      readSyncInputs(el);
      ZW.sync.pull().then(function (r) {
        ui.toast(r && r.applied ? '已拉取云端最新数据' : '云端没有更新的数据', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      }).catch(function (e) { ui.toast('拉取失败：' + e.message, { type: 'warn', duration: 5000 }); });
    });
    ui.on(el, '[data-sync-push]', 'click', function () {
      if (!ZW.sync) return ui.toast('同步模块还没加载', { type: 'warn' });
      readSyncInputs(el);
      ZW.sync.push().then(function () {
        ui.toast('已推送到云端', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      }).catch(function (e) { ui.toast('推送失败：' + e.message, { type: 'warn', duration: 5000 }); });
    });
    ui.on(el, '[data-pair-link]', 'click', function () {
      if (!ZW.sync) return;
      var link;
      try { link = ZW.sync.makePairLink(); } catch (e) { return ui.toast(e.message, { type: 'warn' }); }
      var body = document.createElement('div');
      body.innerHTML = '<p class="small muted">把下面的链接发到手机上，用 Safari / Chrome 打开。手机会自动设置同步、拉取数据，不需要导入备份，也不需要重新填名字生日。</p>' +
        '<textarea class="input mt-8" id="pair-link" rows="4" readonly>' + ui.esc(link) + '</textarea>' +
        '<div class="hint mt-8">链接里包含同步 token 和加密密码，只发给自己的手机；不要发到群里或公开。</div>';
      ui.modal({
        title: '手机自动连接', sub: '电脑已经建好云端同步，手机打开链接就能接管', body: body, wide: true,
        footer: [{ label: '关闭', kind: 'btn-ghost' }, { label: '复制链接', kind: 'btn-primary', onClick: function (close) { ui.copy(link); } }]
      });
    });
    ui.on(el, '[data-sync-off]', 'click', function () {
      if (!ZW.sync) return;
      ui.confirm({ title: '断开云同步', text: '只会清除这台设备上的 token 和 Gist ID，不影响云端数据和另一台设备。', confirmText: '断开' }).then(function (ok) {
        if (!ok) return;
        ZW.sync.disconnect();
        ui.toast('已断开云同步', { type: 'success' });
        ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '#sync-auto', 'change', function (ev) { ZW.state.settings.syncAuto = ev.target.checked; ZW.save(true); });
    ui.on(el, '[data-export-all]', 'click', function () {
      ui.toast('正在打包照片，稍等…', { type: 'info' });
      ZW.db.all().then(function (photos) {
        var data = ZW.exportData();
        data.photos = photos;
        var name = '心妍的工作台-完整备份-' + U.todayKey() + '.json';
        var blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        ui.download(name, blob);
        ui.toast('完整备份已下载（包含 ' + Object.keys(photos).length + ' 张照片）', { type: 'success', duration: 4000 });
      }).catch(function (e) {
        console.error(e);
        var data = ZW.exportData();
        ui.download('心妍的工作台-文字备份-' + U.todayKey() + '.json', JSON.stringify(data, null, 2), 'application/json');
        ui.toast('照片打包失败，已导出文字数据', { type: 'warn', duration: 4000 });
      });
    });
    ui.on(el, '[data-export-json]', 'click', function () {
      ui.download('心妍的工作台-文字备份-' + U.todayKey() + '.json', JSON.stringify(ZW.exportData(), null, 2), 'application/json');
      ui.toast('文字数据已导出（照片不包含）', { type: 'success' });
    });
    ui.on(el, '[data-import]', 'click', function () {
      var input = document.createElement('input');
      input.type = 'file'; input.accept = '.json,application/json';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        ui.confirm({ title: '导入备份', text: '导入会覆盖当前设备上的所有记录。确定继续吗？建议先导出一份现在的数据。', confirmText: '确定导入', danger: true }).then(function (ok) {
          if (!ok) return;
          ui.readFile(file).then(function (text) {
            var obj;
            try { obj = JSON.parse(text); } catch (e) { throw new Error('文件不是有效的 JSON'); }
            var photos = obj.photos || null;
            delete obj.photos;
            ZW.importData(obj);
            if (photos) {
              var ids = Object.keys(photos);
              ui.toast('正在恢复 ' + ids.length + ' 张照片…', { type: 'info' });
              Promise.all(ids.map(function (id) { return ZW.db.put(id, photos[id]); })).then(function () {
                ui.toast('导入完成，含 ' + ids.length + ' 张照片', { type: 'success', duration: 3500 });
                setTimeout(function () { location.reload(); }, 900);
              });
            } else {
              ui.toast('导入完成', { type: 'success' });
              setTimeout(function () { location.reload(); }, 700);
            }
          }).catch(function (e) {
            console.error(e);
            ui.toast('导入失败：' + (e.message || '文件格式不对'), { type: 'warn', duration: 4000 });
          });
        });
      });
      input.click();
    });
    ui.on(el, '[data-reset-keep]', 'click', function () {
      ui.confirm({ title: '清空所有记录', text: '会删除所有计划、记录、照片，但保留你的称呼、生日和作息。建议先导出备份。', confirmText: '清空记录', danger: true }).then(function (ok) {
        if (!ok) return;
        ZW.db.clear().catch(function () {});
        ZW.resetAll(true);
        ui.toast('已清空，重新开始', { type: 'success' });
        setTimeout(function () { location.reload(); }, 600);
      });
    });
    ui.on(el, '[data-reset-all]', 'click', function () {
      ui.confirm({ title: '全部重置', text: '所有数据（含照片、个人资料、设置）都会删除，无法恢复。真的要重置吗？', confirmText: '全部删除', danger: true }).then(function (ok) {
        if (!ok) return;
        ui.confirm({ title: '再确认一次', text: '这是最后一次确认。删除后无法找回。', confirmText: '确定删除', danger: true }).then(function (ok2) {
          if (!ok2) return;
          try { localStorage.removeItem('xinyan.workbench.v1'); } catch (e) {}
          ZW.db.clear().catch(function () {});
          ui.toast('已重置，刷新后回到初始状态', { type: 'info' });
          setTimeout(function () { location.reload(); }, 700);
        });
      });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'settings', title: '设置与数据', icon: '⚙', group: '系统', order: 17, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);

