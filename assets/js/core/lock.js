/* ==========================================================================
   心妍的工作台 · 应用锁 / 本地加密
   - 应用密码只保存 PBKDF2 哈希，不保存明文
   - 云同步数据用密码派生 AES-GCM 密钥加密
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, ui = ZW.ui;
  var lock = ZW.lock = {};
  var memory = { password: '', overlay: null };

  function enc() { return new TextEncoder(); }
  function b64(buf) {
    var bytes = new Uint8Array(buf), s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  function unb64(s) {
    var raw = atob(s), arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }
  function randomB64(n) {
    var a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return b64(a);
  }
  function subtle() {
    if (!global.crypto || !global.crypto.subtle) throw new Error('当前浏览器不支持加密，请用 HTTPS 或最新版 Chrome/Safari');
    return global.crypto.subtle;
  }
  function pbkdf2Key(password, saltBytes, usage) {
    var s = subtle();
    return s.importKey('raw', enc().encode(password), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return s.deriveKey(
        { name: 'PBKDF2', salt: saltBytes, iterations: 150000, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, usage
      );
    });
  }
  function hashPassword(password, saltB64) {
    var s = subtle();
    return s.importKey('raw', enc().encode(password), 'PBKDF2', false, ['deriveBits']).then(function (base) {
      return s.deriveBits(
        { name: 'PBKDF2', salt: unb64(saltB64), iterations: 150000, hash: 'SHA-256' },
        base, 256
      );
    }).then(b64);
  }

  function cfg() { return ZW.state.settings; }
  lock.isEnabled = function () { return !!(cfg().lockEnabled && cfg().lockHash && cfg().lockSalt); };
  lock.isUnlocked = function () { return !lock.isEnabled() || !!memory.password; };
  lock.password = function () { return memory.password; };

  lock.setPassword = function (password) {
    password = String(password || '');
    if (password.length < 6) return Promise.reject(new Error('密码至少 6 位'));
    if (cfg().syncGistId) return Promise.reject(new Error('云同步已连接，请先断开云同步再修改密码'));
    var salt = randomB64(16);
    return hashPassword(password, salt).then(function (hash) {
      cfg().lockEnabled = true;
      cfg().lockSalt = salt;
      cfg().lockHash = hash;
      memory.password = password;
      ZW.save(true);
      lock.hide();
      ZW.bus.emit('unlocked', {});
      return true;
    });
  };
  lock.verify = function (password) {
    if (!lock.isEnabled()) return Promise.resolve(true);
    return hashPassword(password, cfg().lockSalt).then(function (hash) {
      if (hash !== cfg().lockHash) throw new Error('密码不对');
      return true;
    });
  };
  lock.unlock = function (password) {
    return lock.verify(password).then(function () {
      memory.password = password;
      lock.hide();
      ZW.bus.emit('unlocked', {});
      return true;
    });
  };
  lock.disable = function (password) {
    if (cfg().syncGistId) return Promise.reject(new Error('云同步已连接，请先断开云同步再关闭应用锁'));
    return lock.verify(password).then(function () {
      cfg().lockEnabled = false;
      cfg().lockSalt = '';
      cfg().lockHash = '';
      memory.password = '';
      ZW.save(true);
      return true;
    });
  };
  lock.lock = function () {
    memory.password = '';
    if (lock.isEnabled()) { lock.show(); ZW.bus.emit('locked', {}); }
  };

  lock.openDisable = function () {
    var body = document.createElement('div');
    body.innerHTML = '<p class="small muted">关闭后，打开工作台不再需要密码；云同步也会停止，直到你重新开启。</p>' +
      '<div class="field mt-12"><label>当前应用密码</label><input class="input" id="lock-off-pw" type="password" placeholder="输入当前密码"></div>' +
      '<div class="lock-error" id="lock-off-error"></div>';
    ui.modal({
      title: '关闭应用锁', wide: false, body: body,
      footer: [{ label: '取消', kind: 'btn-ghost' }, {
        label: '关闭', kind: 'btn-danger', onClick: function (close) {
          var pw = body.querySelector('#lock-off-pw').value;
          var err = body.querySelector('#lock-off-error');
          lock.disable(pw).then(function () { close(); ui.toast('应用锁已关闭', { type: 'success' }); ZW.rerender({ keepScroll: true }); })
            .catch(function (e) { err.textContent = e.message; });
        }
      }]
    });
  };

  lock.encrypt = function (text) {
    if (!lock.isUnlocked()) return Promise.reject(new Error('应用已锁定，请先解锁'));
    var salt = randomB64(16), iv = randomB64(12);
    return pbkdf2Key(memory.password, unb64(salt), ['encrypt']).then(function (key) {
      return subtle().encrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, enc().encode(text));
    }).then(function (cipher) {
      return { enc: true, salt: salt, iv: iv, data: b64(cipher) };
    });
  };
  lock.decrypt = function (box) {
    if (!lock.isUnlocked()) return Promise.reject(new Error('应用已锁定，请先解锁'));
    return pbkdf2Key(memory.password, unb64(box.salt), ['decrypt']).then(function (key) {
      return subtle().decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data));
    }).then(function (plain) {
      return new TextDecoder().decode(plain);
    });
  };

  lock.show = function () {
    if (memory.overlay) return;
    var box = document.createElement('div');
    box.className = 'lock-screen';
    box.innerHTML = '<div class="lock-card">' +
      '<div class="lock-mark">心</div>' +
      '<div class="lock-title">工作台已锁定</div>' +
      '<div class="lock-sub">输入应用密码继续。密码只用于解锁和加密同步。</div>' +
      '<input class="input" id="lock-pw" type="password" placeholder="应用密码" autocomplete="current-password">' +
      '<div class="lock-error" id="lock-error"></div>' +
      '<button class="btn btn-primary btn-block" id="lock-go">解锁</button>' +
      '<div class="lock-hint">忘记密码：本机数据还在浏览器里，但云端加密数据无法恢复；所以请把密码记在安全的地方。</div>' +
      '</div>';
    document.body.appendChild(box);
    memory.overlay = box;
    var input = box.querySelector('#lock-pw');
    var err = box.querySelector('#lock-error');
    function go() {
      var pw = input.value;
      if (!pw) { err.textContent = '请输入密码'; return; }
      err.textContent = '';
      lock.unlock(pw).catch(function (e) { err.textContent = e.message; input.select(); });
    }
    box.querySelector('#lock-go').addEventListener('click', go);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    setTimeout(function () { input.focus(); }, 80);
  };
  lock.hide = function () {
    if (memory.overlay) { memory.overlay.remove(); memory.overlay = null; }
  };

  /* 设置/修改密码 */
  lock.openSetup = function (changing) {
    var body = document.createElement('div');
    body.innerHTML = '<p class="small muted">密码至少 6 位。开启后，每次打开工作台都要输入；云同步的数据会用这个密码加密。</p>' +
      '<div class="field mt-12"><label>新密码</label><input class="input" id="lock-new" type="password" autocomplete="new-password" placeholder="至少 6 位"></div>' +
      '<div class="field mt-8"><label>再输入一次</label><input class="input" id="lock-new2" type="password" autocomplete="new-password" placeholder="再输一次"></div>' +
      '<div class="lock-error" id="lock-set-error"></div>';
    var m = ui.modal({
      title: changing ? '修改应用密码' : '设置应用密码',
      sub: '开启后，打开工作台需要密码；云同步内容会加密',
      body: body, wide: false,
      footer: [
        { label: '取消', kind: 'btn-ghost' },
        {
          label: '保存', kind: 'btn-primary', onClick: function (close) {
            var p1 = body.querySelector('#lock-new').value;
            var p2 = body.querySelector('#lock-new2').value;
            var err = body.querySelector('#lock-set-error');
            if (p1.length < 6) { err.textContent = '至少 6 位'; return; }
            if (p1 !== p2) { err.textContent = '两次输入不一致'; return; }
            err.textContent = '';
            lock.setPassword(p1).then(function () {
              close();
              ui.toast('应用密码已设置，云同步会使用它加密', { type: 'success' });
              ZW.rerender({ keepScroll: true });
            }).catch(function (e) { err.textContent = e.message; });
          }
        }
      ]
    });
    setTimeout(function () { var x = body.querySelector('#lock-new'); if (x) x.focus(); }, 80);
    return m;
  };

  if (lock.isEnabled()) lock.show();
})(typeof window !== 'undefined' ? window : globalThis);
