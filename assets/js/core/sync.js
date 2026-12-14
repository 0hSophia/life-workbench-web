/* ==========================================================================
   心妍的工作台 · 云同步（GitHub 私有 Gist + 应用密码加密）
   - 只有开启应用锁后才能同步
   - 上传前用应用密码派生 AES-GCM 密钥加密
   - token 只存在本机
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, ui = ZW.ui;
  var timer = null, pulling = false, pushing = false, applying = false, started = false;
  var FILE = 'xinyan-workbench.json';

  function cfg() { return ZW.state.settings; }
  function configured() { return !!(cfg().syncToken && cfg().syncGistId); }
  function canSync() {
    return configured() && ZW.lock && ZW.lock.isEnabled() && ZW.lock.isUnlocked();
  }
  function headers() {
    return {
      Authorization: 'Bearer ' + cfg().syncToken,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
  }
  async function api(url, opts) {
    opts = opts || {};
    var res = await fetch(url, Object.assign({}, opts, { headers: headers() }));
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) {}
    if (!res.ok) throw new Error((data && data.message) || ('HTTP ' + res.status));
    return data;
  }
  function cleanState() {
    var data = ZW.exportData();
    var st = data.state;
    st.settings = st.settings || {};
    ['syncToken', 'syncGistId', 'syncAuto', 'lastPushAt', 'lastSyncAt', 'lockEnabled', 'lockSalt', 'lockHash'].forEach(function (k) {
      delete st.settings[k];
    });
    return st;
  }
  async function buildPayload() {
    if (!ZW.lock || !ZW.lock.isEnabled()) throw new Error('请先在「应用锁」里设置密码，再启用云同步');
    if (!ZW.lock.isUnlocked()) throw new Error('应用已锁定，请先解锁');
    var box = await ZW.lock.encrypt(JSON.stringify(cleanState()));
    return {
      app: 'xinyan-workbench', syncVersion: 2, enc: true,
      savedAt: new Date().toISOString(), salt: box.salt, iv: box.iv, data: box.data
    };
  }
  function saveCfg() { ZW.save(true); }

  async function createGist() {
    if (!ZW.lock || !ZW.lock.isEnabled()) throw new Error('请先在「应用锁」里设置密码，再创建云同步');
    if (!cfg().syncToken) throw new Error('先填 GitHub token（只需 gist 权限）');
    var p = await buildPayload();
    var body = {
      description: '个人生活工作台 · 加密云同步',
      public: false,
      files: {}
    };
    body.files[FILE] = { content: JSON.stringify(p) };
    var data = await api('https://api.github.com/gists', { method: 'POST', body: JSON.stringify(body) });
    cfg().syncGistId = data.id;
    cfg().syncAuto = true;
    cfg().lastPushAt = p.savedAt;
    cfg().lastSyncAt = p.savedAt;
    saveCfg();
    started = true;
    return data;
  }

  async function pull() {
    if (!configured()) return { skip: true };
    if (!ZW.lock || !ZW.lock.isEnabled()) return { locked: true, reason: 'lock' };
    if (!ZW.lock.isUnlocked()) return { locked: true };
    if (pulling) return { skip: true };
    pulling = true;
    try {
      var gist = await api('https://api.github.com/gists/' + cfg().syncGistId);
      var file = gist.files && gist.files[FILE];
      if (!file || !file.content) return { skip: true };
      var remote;
      try { remote = JSON.parse(file.content); } catch (e) { throw new Error('云端同步文件格式不对'); }
      var state = null;
      if (remote.enc) {
        var plain = await ZW.lock.decrypt(remote);
        state = JSON.parse(plain);
      } else {
        state = remote.state;
      }
      if (!state) return { skip: true };
      var lastPush = cfg().lastPushAt || '';
      if (remote.savedAt && lastPush && remote.savedAt <= lastPush) {
        return { applied: false, savedAt: remote.savedAt };
      }
      var keep = {
        syncToken: cfg().syncToken, syncGistId: cfg().syncGistId, syncAuto: cfg().syncAuto,
        lockEnabled: cfg().lockEnabled, lockSalt: cfg().lockSalt, lockHash: cfg().lockHash
      };
      applying = true;
      try {
        ZW.importData({ state: state });
      } finally {
        cfg().syncToken = keep.syncToken;
        cfg().syncGistId = keep.syncGistId;
        cfg().syncAuto = keep.syncAuto;
        if (keep.lockEnabled) {
          cfg().lockEnabled = true;
          cfg().lockSalt = keep.lockSalt;
          cfg().lockHash = keep.lockHash;
        }
        cfg().lastSyncAt = remote.savedAt || new Date().toISOString();
        cfg().lastPushAt = remote.savedAt || new Date().toISOString();
        saveCfg();
        applying = false;
      }
      try { ZW.rerender({ keepScroll: true }); } catch (e) {}
      return { applied: true, savedAt: remote.savedAt };
    } catch (e) {
      if (/OperationError|解密|decrypt/i.test(e.message)) throw new Error('密码不匹配，或云端数据损坏');
      throw e;
    } finally {
      pulling = false;
    }
  }

  async function push() {
    if (!canSync()) return { skip: true };
    if (pushing) return { skip: true };
    pushing = true;
    try {
      var p = await buildPayload();
      var body = { files: {} };
      body.files[FILE] = { content: JSON.stringify(p) };
      await api('https://api.github.com/gists/' + cfg().syncGistId, { method: 'PATCH', body: JSON.stringify(body) });
      cfg().lastPushAt = p.savedAt;
      cfg().lastSyncAt = p.savedAt;
      saveCfg();
      return { pushed: true, savedAt: p.savedAt };
    } finally {
      pushing = false;
    }
  }

  function start() {
    if (started || !canSync()) return;
    started = true;
    pull().catch(function (e) { console.warn('[sync pull]', e.message); });
  }

  async function syncNow() {
    if (!configured()) throw new Error('请先填 token 和 Gist ID');
    if (!ZW.lock || !ZW.lock.isEnabled()) throw new Error('请先开启应用锁');
    if (!ZW.lock.isUnlocked()) throw new Error('应用已锁定');
    var r = await pull();
    if (r && r.applied) return r;
    return push();
  }

  var PUBLIC_URL = 'https://0hsophia.github.io/life-workbench-web/';
  function b64encode(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64decode(str) { return decodeURIComponent(escape(atob(str))); }
  function makePairLink() {
    if (!configured()) throw new Error('先在电脑上完成云同步配置');
    if (!ZW.lock || !ZW.lock.isEnabled() || !ZW.lock.isUnlocked()) throw new Error('先开启并解锁应用锁');
    var data = { t: cfg().syncToken, g: cfg().syncGistId, p: ZW.lock.password() };
    return PUBLIC_URL + '#sync=' + encodeURIComponent(b64encode(JSON.stringify(data)));
  }
  function handlePairLink() {
    if (location.hash.indexOf('#sync=') !== 0) return Promise.resolve(false);
    var data;
    try {
      data = JSON.parse(b64decode(decodeURIComponent(location.hash.slice(6))));
    } catch (e) {
      ui.toast('连接链接无效', { type: 'warn' });
      history.replaceState(null, '', location.pathname + '#/today');
      return Promise.resolve(false);
    }
    ZW.state.profile = ZW.state.profile || {};
    ZW.state.profile.privacyAck = true;
    ZW.state.profile.setupDone = true;
    ZW.state.profile.name = ZW.state.profile.name || '心妍';
    ZW.state.meta = ZW.state.meta || {};
    ZW.state.meta.nameFixed = true;
    ZW.save(true);
    var prepare = ZW.lock.isEnabled() ? ZW.lock.unlock(data.p) : ZW.lock.setPassword(data.p);
    return prepare.then(function () {
      cfg().syncToken = data.t;
      cfg().syncGistId = data.g;
      cfg().syncAuto = true;
      saveCfg();
      history.replaceState(null, '', location.pathname + '#/today');
      return syncNow();
    }).then(function () {
      ui.toast('手机已连接，正在同步', { type: 'success', duration: 2200 });
      try { ZW.rerender({ keepScroll: true }); } catch (e) {}
      return true;
    }).catch(function (e) {
      console.warn('[pair]', e.message);
      ui.toast('自动连接失败：' + e.message, { type: 'warn', duration: 4000 });
      return false;
    });
  }

  function schedulePush() {
    if (!canSync() || !cfg().syncAuto || applying) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      syncNow().catch(function (e) { console.warn('[sync]', e.message); });
    }, 4500);
  }

  ZW.sync = {
    configured: configured,
    canSync: canSync,
    createGist: createGist,
    pull: pull,
    push: push,
    syncNow: syncNow,
    start: start,
    makePairLink: makePairLink,
    handlePairLink: handlePairLink,
    disconnect: function () {
      cfg().syncToken = '';
      cfg().syncGistId = '';
      cfg().syncAuto = false;
      cfg().lastSyncAt = '';
      cfg().lastPushAt = '';
      saveCfg();
    },
    status: function () {
      if (!ZW.lock || !ZW.lock.isEnabled()) return { ok: false, text: '需先开启应用锁' };
      if (!configured()) return { ok: false, text: '未连接' };
      if (!ZW.lock.isUnlocked()) return { ok: false, text: '已锁定' };
      return { ok: true, text: cfg().lastSyncAt ? '上次同步 ' + new Date(cfg().lastSyncAt).toLocaleString('zh-CN') : '已连接，还没同步' };
    }
  };

  ZW.bus.on('saved', schedulePush);
  ZW.bus.on('unlocked', function () { started = false; start(); });
  ZW.bus.on('locked', function () { started = false; });
  if (canSync()) setTimeout(start, 1800);
  setInterval(function () { if (canSync() && cfg().syncAuto) pull().catch(function () {}); }, 60000);
  global.addEventListener('online', function () { if (canSync() && cfg().syncAuto) syncNow().catch(function () {}); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && canSync() && cfg().syncAuto) pull().catch(function () {});
  });
})(typeof window !== 'undefined' ? window : globalThis);
