/* ==========================================================================
   心妍的工作台 · UI 组件库（无依赖）
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW = global.ZW || {};
  var U = ZW.utils;
  var ui = ZW.ui = {};
  var esc = ui.esc = function (s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var attr = ui.attr = esc;
  ui.nl2br = function (s) { return esc(s).replace(/\n/g, '<br>'); };
  ui.uid = U.uid;
  ui.fmtDate = U.fmtDate;
  ui.fmtMD = U.fmtMD;
  ui.money = U.fmtMoney;
  ui.min = U.fmtMinutes;
  ui.timeOf = function (iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    } catch (e) { return ''; }
  };

  /* ---------------------------- 基础 DOM ---------------------------- */
  ui.h = function (tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null) return;
        if (k === 'class' || k === 'className') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'dataset') Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; });
        else el.setAttribute(k, v);
      });
    }
    if (children != null) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null) return;
        el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return el;
  };
  ui.el = ui.h;
  ui.mount = function (container, html) {
    container.innerHTML = html || '';
    if (ZW.hydratePhotos) ZW.hydratePhotos(container);
    return container;
  };
  ui.qs = function (sel, root) { return (root || document).querySelector(sel); };
  ui.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  ui.on = function (root, selector, type, handler) {
    if (typeof selector === 'function') { root.addEventListener(type || 'click', selector); return; }
    root.addEventListener(type, function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest(selector) : null;
      if (target && root.contains(target)) handler(ev, target);
    });
  };
  ui.esc = esc;

  /* ---------------------------- Toast ---------------------------- */
  ui.toast = function (msg, opts) {
    opts = opts || {};
    var root = document.getElementById('toast-root') || (function () {
      var r = document.createElement('div');
      r.id = 'toast-root'; r.className = 'toast-root';
      document.body.appendChild(r); return r;
    })();
    var icons = { success: '✓', warn: '!', info: '✦', error: '✕' };
    var type = opts.type || 'info';
    var el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = '<span class="toast-ico">' + (opts.icon || icons[type] || '✦') + '</span><span>' + esc(msg) + '</span>';
    root.appendChild(el);
    var dur = opts.duration == null ? 2600 : opts.duration;
    if (dur > 0) {
      setTimeout(function () {
        el.classList.add('out');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
      }, dur);
    }
    return el;
  };

  /* ---------------------------- Modal ---------------------------- */
  var modalStack = [];
  function lockBody() {
    document.body.classList.add('modal-open');
  }
  function unlockBody() {
    if (!modalStack.length) document.body.classList.remove('modal-open');
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !modalStack.length) return;
    var top = modalStack[modalStack.length - 1];
    if (top && top.closable !== false) { ev.preventDefault(); top.close(); }
  });

  ui.modal = function (opts) {
    opts = opts || {};
    var mask = document.createElement('div');
    mask.className = 'modal-mask';
    var modal = document.createElement('div');
    modal.className = 'modal' + (opts.wide ? ' wide' : '') + (opts.xwide ? ' xwide' : '') + (opts.className ? ' ' + opts.className : '');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    var head = '';
    if (opts.title || opts.sub) {
      head = '<div class="modal-head"><div><h3>' + esc(opts.title || '') + '</h3>' +
        (opts.sub ? '<div class="sub">' + esc(opts.sub) + '</div>' : '') +
        '</div>' + (opts.closable === false ? '' : '<button class="modal-close" data-close aria-label="关闭">✕</button>') + '</div>';
    }
    var foot = '';
    if (opts.footer && opts.footer.length) {
      foot = '<div class="modal-foot">' + opts.footer.map(function (b, i) {
        if (typeof b === 'string') return b;
        return '<button class="btn ' + (b.kind || 'btn-ghost') + '" data-footer="' + i + '">' + esc(b.label) + '</button>';
      }).join('') + '</div>';
    }
    modal.innerHTML = head + '<div class="modal-body"></div>' + foot;
    var body = modal.querySelector('.modal-body');
    if (typeof opts.body === 'string') body.innerHTML = opts.body;
    else if (opts.body) body.appendChild(opts.body);
    mask.appendChild(modal);
    document.body.appendChild(mask);
    lockBody();

    var entry = { el: mask, modal: modal, closable: opts.closable !== false, onClose: opts.onClose };
    function close() {
      if (!mask.parentNode) return;
      modalStack = modalStack.filter(function (x) { return x !== entry; });
      mask.style.animation = 'fadeIn .16s reverse';
      modal.style.animation = 'popIn .16s reverse';
      setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); unlockBody(); }, 160);
      if (typeof opts.onClose === 'function') opts.onClose();
    }
    entry.close = close;
    modalStack.push(entry);

    if (opts.closable !== false) {
      mask.addEventListener('click', function (ev) { if (ev.target === mask) close(); });
      var closeBtn = modal.querySelector('[data-close]');
      if (closeBtn) closeBtn.addEventListener('click', close);
    }
    if (opts.footer) {
      (opts.footer || []).forEach(function (b, i) {
        if (typeof b === 'string') return;
        var btn = modal.querySelector('[data-footer="' + i + '"]');
        if (btn) btn.addEventListener('click', function () { b.onClick ? b.onClick(close) : close(); });
      });
    }
    if (typeof opts.onMount === 'function') opts.onMount(body, modal, close);
    if (opts.focus !== false) {
      setTimeout(function () {
        var first = modal.querySelector('input:not([type=hidden]), textarea, select');
        if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
      }, 60);
    }
    if (ZW.hydratePhotos) ZW.hydratePhotos(modal);
    return entry;
  };

  ui.closeAllModals = function () {
    modalStack.slice().forEach(function (m) { m.close(); });
  };

  ui.confirm = function (opts) {
    if (typeof opts === 'string') opts = { text: opts };
    return new Promise(function (resolve) {
      var m = ui.modal({
        title: opts.title || '确认一下',
        body: '<p style="font-size:13.5px;line-height:1.75;color:var(--ink-2)">' + ui.nl2br(opts.text || '确定要执行这个操作吗？') + '</p>',
        footer: [
          { label: opts.cancelText || '取消', kind: 'btn-ghost', onClick: function (close) { close(); resolve(false); } },
          { label: opts.confirmText || '确定', kind: opts.danger ? 'btn-danger' : 'btn-primary', onClick: function (close) { close(); resolve(true); } }
        ],
        onClose: function () { resolve(false); },
        focus: false
      });
      return m;
    });
  };

  /* ---------------------------- 表单 ---------------------------- */
  var fieldCounter = 0;
  function fieldHtml(f, value) {
    var span = f.span === 2 || f.type === 'textarea' ? ' full' : '';
    var id = 'f-' + (f.key || 'k') + '-' + (++fieldCounter);
    var label = f.label ? '<label for="' + id + '">' + esc(f.label) + (f.required ? ' <span class="req">*</span>' : '') + '</label>' : '';
    var val = value == null ? (f.defaultValue == null ? '' : f.defaultValue) : value;
    var input = '';
    if (f.type === 'textarea') {
      input = '<textarea class="textarea" id="' + id + '" name="' + attr(f.key) + '" rows="' + (f.rows || 4) + '" placeholder="' + attr(f.placeholder || '') + '"' + (f.required ? ' required' : '') + (f.disabled ? ' disabled' : '') + '>' + esc(val) + '</textarea>';
    } else if (f.type === 'select') {
      input = '<select class="select" id="' + id + '" name="' + attr(f.key) + '"' + (f.multiple ? ' multiple' : '') + (f.required ? ' required' : '') + (f.disabled ? ' disabled' : '') + '>' +
        (f.placeholder ? '<option value="">' + esc(f.placeholder) + '</option>' : '') +
        (f.options || []).map(function (o) {
          var ov = typeof o === 'string' ? o : o.value;
          var ol = typeof o === 'string' ? o : o.label;
          var sel = f.multiple ? (val || []).indexOf(ov) >= 0 : String(val) === String(ov);
          return '<option value="' + attr(ov) + '"' + (sel ? ' selected' : '') + '>' + esc(ol) + '</option>';
        }).join('') + '</select>';
    } else if (f.type === 'check') {
      input = '<label class="ck plain" style="min-height:44px"><input type="checkbox" name="' + attr(f.key) + '"' + (val ? ' checked' : '') + '><span class="ck-box"></span><span class="ck-label">' + esc(f.checkLabel || f.placeholder || '是') + '</span></label>';
    } else if (f.type === 'range') {
      input = '<div class="row"><input class="range" type="range" id="' + id + '" name="' + attr(f.key) + '" min="' + (f.min == null ? 0 : f.min) + '" max="' + (f.max == null ? 10 : f.max) + '" step="' + (f.step || 1) + '" value="' + attr(val || f.min || 0) + '" data-range><output class="small bold" style="min-width:38px;text-align:right">' + esc(val || f.min || 0) + '</output></div>';
    } else if (f.type === 'tags') {
      input = '<input class="input" id="' + id + '" name="' + attr(f.key) + '" value="' + attr(Array.isArray(val) ? val.join('、') : val) + '" placeholder="' + attr(f.placeholder || '用顿号或逗号分隔') + '">';
    } else {
      var itype = f.type || 'text';
      input = '<div class="input-group"><input class="input" type="' + (itype === 'number' ? 'number' : itype) + '" id="' + id + '" name="' + attr(f.key) + '" value="' + attr(val) + '" placeholder="' + attr(f.placeholder || '') + '"' +
        (f.min != null ? ' min="' + attr(f.min) + '"' : '') + (f.max != null ? ' max="' + attr(f.max) + '"' : '') +
        (f.step != null ? ' step="' + attr(f.step) + '"' : '') + (f.required ? ' required' : '') + (f.disabled ? ' disabled' : '') + '>' +
        (f.unit ? '<span class="unit">' + esc(f.unit) + '</span>' : '') + '</div>';
    }
    return '<div class="field' + span + '" data-field="' + attr(f.key) + '">' + label + input +
      (f.tip ? '<div class="tip">' + esc(f.tip) + '</div>' : '') +
      (f.hint ? '<div class="tip">' + esc(f.hint) + '</div>' : '') + '</div>';
  }
  ui.fieldHtml = fieldHtml;
  ui.fieldsHtml = function (fields, values) {
    values = values || {};
    return '<div class="form-grid">' + fields.map(function (f) { return fieldHtml(f, values[f.key]); }).join('') + '</div>';
  };

  ui.collectForm = function (formEl, fields) {
    var out = {};
    fields.forEach(function (f) {
      var el = formEl.querySelector('[name="' + f.key + '"]');
      if (!el) { out[f.key] = f.type === 'check' ? false : ''; return; }
      if (f.type === 'check') out[f.key] = !!el.checked;
      else if (f.type === 'number' || f.type === 'range') out[f.key] = el.value === '' ? '' : U.num(el.value);
      else if (f.type === 'tags') out[f.key] = el.value.split(/[，,、\s]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      else if (f.type === 'select' && f.multiple) out[f.key] = Array.prototype.filter.call(el.options, function (o) { return o.selected; }).map(function (o) { return o.value; });
      else out[f.key] = el.value.trim ? el.value.trim() : el.value;
    });
    return out;
  };

  ui.validateForm = function (formEl, fields) {
    var ok = true;
    formEl.querySelectorAll('.field').forEach(function (fd) { fd.classList.remove('has-error'); });
    fields.forEach(function (f) {
      if (!f.required) return;
      var el = formEl.querySelector('[name="' + f.key + '"]');
      if (f.type === 'check') return;
      if (!el || !String(el.value || '').trim()) {
        ok = false;
        var wrap = formEl.querySelector('[data-field="' + f.key + '"]');
        if (wrap) {
          wrap.classList.add('has-error');
          if (!wrap.querySelector('.form-error')) {
            var d = document.createElement('div');
            d.className = 'form-error'; d.textContent = '这一项还没填';
            wrap.appendChild(d);
          }
        }
      }
    });
    if (!ok) ui.toast('还有必填项没填完', { type: 'warn' });
    return ok;
  };

  ui.formModal = function (opts) {
    opts = opts || {};
    var fields = opts.fields || [];
    var form = document.createElement('form');
    form.setAttribute('novalidate', 'novalidate');
    form.innerHTML = ui.fieldsHtml(fields, opts.values || {}) +
      (opts.note ? '<div class="form-note mt-12">' + opts.note + '</div>' : '') +
      '<button type="submit" class="sr-only">提交</button>';
    var m = ui.modal({
      title: opts.title || '新增',
      sub: opts.sub,
      body: form,
      wide: opts.wide,
      closeOnSubmit: false,
      footer: [
        { label: opts.cancelText || '取消', kind: 'btn-ghost' },
        { label: opts.submitText || '保存', kind: 'btn-primary', onClick: function () { trySubmit(); } }
      ],
      onMount: function () {
        form.addEventListener('submit', function (ev) { ev.preventDefault(); trySubmit(); });
        form.addEventListener('change', function (ev) {
          var r = ev.target.closest('[data-range]');
          if (r && r.nextElementSibling) r.nextElementSibling.textContent = r.value;
        });
        form.addEventListener('input', function (ev) {
          var r = ev.target.closest('[data-range]');
          if (r && r.nextElementSibling) r.nextElementSibling.textContent = r.value;
        });
        if (typeof opts.onMount === 'function') opts.onMount(form, m);
      }
    });
    var submitted = false;
    function trySubmit() {
      if (submitted) return;
      if (!ui.validateForm(form, fields)) return;
      var values = ui.collectForm(form, fields);
      var result;
      try { result = opts.onSubmit ? opts.onSubmit(values, form, m) : null; } catch (e) { console.error(e); ui.toast(e.message || '保存失败', { type: 'error' }); return; }
      if (result && typeof result.then === 'function') {
        submitted = true;
        var btn = m.modal.querySelector('[data-footer="1"]');
        if (btn) { btn.textContent = '保存中…'; btn.disabled = true; }
        result.then(function (keepOpen) {
          submitted = false;
          if (keepOpen !== false) m.close();
        }).catch(function (e) {
          submitted = false;
          if (btn) { btn.textContent = opts.submitText || '保存'; btn.disabled = false; }
          console.error(e);
          ui.toast(e.message || '保存失败', { type: 'error' });
        });
      } else if (result !== false) {
        m.close();
      }
    }
    return m;
  };
  ui.openForm = ui.formModal;

  /* ---------------------------- 下载 / 复制 ---------------------------- */
  ui.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { ui.toast('已复制到剪贴板', { type: 'success' }); })
        .catch(function () { ui.toast('复制失败，请手动选择文本', { type: 'warn' }); });
    }
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); ui.toast('已复制到剪贴板', { type: 'success' }); } catch (e) { ui.toast('复制失败', { type: 'warn' }); }
    document.body.removeChild(ta);
  };
  ui.download = function (filename, content, mime) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); document.body.removeChild(a); }, 300);
  };
  ui.readFile = function (file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error('文件读取失败')); };
      fr.readAsText(file);
    });
  };

  /* ---------------------------- 页面结构 ---------------------------- */
  ui.pageHead = function (o) {
    return '<div class="page-head">' +
      '<div class="page-icon">' + (o.icon || '✦') + '</div>' +
      '<div class="page-title-wrap"><h1 class="page-title">' + esc(o.title || '') +
      (o.badge ? ' ' + o.badge : '') + '</h1>' +
      (o.desc ? '<div class="page-desc">' + o.desc + '</div>' : '') +
      '</div>' +
      (o.actions ? '<div class="page-actions">' + o.actions + '</div>' : '') +
      '</div>';
  };
  ui.card = function (o) {
    o = o || {};
    return '<section class="card ' + (o.cls || '') + '"' + (o.id ? ' id="' + attr(o.id) + '"' : '') + '>' +
      ((o.title || o.actions) ? '<div class="card-head"><div><div class="card-title">' + (o.emoji ? '<span class="emoji">' + o.emoji + '</span>' : '') + esc(o.title || '') + '</div>' +
        (o.sub ? '<div class="card-sub">' + o.sub + '</div>' : '') + '</div>' + (o.actions ? '<div class="row gap-6">' + o.actions + '</div>' : '') + '</div>' : '') +
      '<div class="card-body">' + (o.body || '') + '</div>' +
      (o.footer || '') + '</section>';
  };
  ui.stat = function (o) {
    return '<div class="stat ' + (o.tone || '') + '"><div class="stat-label">' + (o.icon ? o.icon + ' ' : '') + esc(o.label || '') + '</div>' +
      '<div class="stat-value">' + (o.value == null ? '—' : o.value) + (o.unit ? '<small>' + esc(o.unit) + '</small>' : '') + '</div>' +
      (o.hint ? '<div class="stat-hint">' + esc(o.hint) + '</div>' : '') + '</div>';
  };
  ui.stats = function (items) { return '<div class="stats">' + items.map(ui.stat).join('') + '</div>'; };
  ui.empty = function (o) {
    o = o || {};
    return '<div class="empty"><div class="empty-icon">' + (o.icon || '✦') + '</div>' +
      '<div class="empty-title">' + esc(o.title || '这里还是空的') + '</div>' +
      (o.text ? '<div class="empty-text">' + o.text + '</div>' : '') +
      (o.action ? '<div class="mt-8">' + o.action + '</div>' : '') + '</div>';
  };
  ui.chip = function (label, o) {
    o = o || {};
    return '<button type="button" class="chip' + (o.active ? ' is-active' : '') + (o.static ? ' static' : '') + '"' +
      (o.data ? Object.keys(o.data).map(function (k) { return ' data-' + k + '="' + attr(o.data[k]) + '"'; }).join('') : '') +
      (o.attrs || '') + '>' + esc(label) + '</button>';
  };
  ui.tag = function (label, cls) { return '<span class="tag ' + (cls || '') + '">' + esc(label) + '</span>'; };
  var tabSeq = 0;
  var tabCallbacks = {};
  ui.tabs = function (items, active, onSelect) {
    var key = 'tabs' + (++tabSeq);
    tabCallbacks[key] = onSelect;
    return '<div class="tabs" data-tabskey="' + key + '">' + items.map(function (it) {
      return '<button type="button" class="tab' + (it.id === active ? ' is-active' : '') + '" data-tabid="' + attr(it.id) + '">' +
        esc(it.label) + (it.emoji ? ' ' + it.emoji : '') + (it.count ? ' <span class="count">' + it.count + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-tabid]') : null;
      if (!btn) return;
      var wrap = btn.closest('[data-tabskey]');
      if (!wrap) return;
      var cb = tabCallbacks[wrap.getAttribute('data-tabskey')];
      if (cb) cb(btn.getAttribute('data-tabid'));
    });
  }
  ui.progress = function (pct, cls) {
    return '<div class="progress ' + (cls || '') + '"><div class="progress-bar" style="width:' + U.clamp(Math.round(pct), 0, 100) + '%"></div></div>';
  };
  ui.checkbox = function (o) {
    o = o || {};
    return '<label class="ck ' + (o.cls || '') + '"><input type="checkbox"' + (o.checked ? ' checked' : '') +
      (o.data ? Object.keys(o.data).map(function (k) { return ' data-' + k + '="' + attr(o.data[k]) + '"'; }).join('') : '') +
      '><span class="ck-box"></span><span class="ck-label">' + (o.rawLabel || esc(o.label || '')) + '</span></label>';
  };
  ui.iconBtn = function (glyph, o) {
    o = o || {};
    return '<button type="button" class="icon-btn ' + (o.cls || '') + '" title="' + attr(o.title || '') + '"' +
      (o.data ? Object.keys(o.data).map(function (k) { return ' data-' + k + '="' + attr(o.data[k]) + '"'; }).join('') : '') + '>' + glyph + '</button>';
  };
  ui.stars = function (n, o) {
    o = o || {};
    var out = '<span class="stars' + (o.cls ? ' ' + o.cls : '') + '">';
    for (var i = 1; i <= 5; i++) {
      out += '<span class="s' + (i <= n ? ' on' : '') + '"' + (o.data ? ' data-score="' + i + '"' : '') + '>★</span>';
    }
    return out + '</span>';
  };
  ui.countdown = function (label, days) {
    return '<span class="countdown-pill">' + esc(label) + ' <b>' + days + '</b> 天</span>';
  };

  /* ---------------------------- 图表 ---------------------------- */
  var gCounter = 0;
  ui.ring = function (value, max, o) {
    o = o || {};
    var size = o.size || 76, stroke = o.stroke || 7;
    var pct = max > 0 ? U.clamp(value / max, 0, 1) : 0;
    var r = (size - stroke) / 2;
    var c = 2 * Math.PI * r;
    var gid = 'ring' + (++gCounter);
    var color = o.color || 'var(--brand)';
    var svg = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + (o.gradA || '#9B7FD0') + '"/><stop offset="60%" stop-color="' + (o.gradB || '#C3ABE8') + '"/><stop offset="100%" stop-color="' + (o.gradC || '#EDE2FA') + '"/>' +
      '</linearGradient></defs>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (o.trail || '#F3ECFB') + '" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - pct)) + '" style="transition:stroke-dashoffset .7s cubic-bezier(.22,.61,.36,1)"/>' +
      '</svg>';
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px">' + svg +
      '<div class="ring-center"><div class="ring-value" style="' + (o.valueStyle || '') + '">' + (o.center != null ? o.center : Math.round(pct * 100)) + (o.centerSub ? '<small>' + esc(o.centerSub) + '</small>' : '') + '</div>' +
      (o.label ? '<div class="ring-label">' + esc(o.label) + '</div>' : '') + '</div></div>';
  };
  ui.bars = function (items, o) {
    o = o || {};
    var max = o.max || Math.max.apply(null, items.map(function (i) { return U.num(i.value); }).concat([1]));
    return '<div class="bars ' + (o.cls || '') + '">' + items.map(function (it) {
      var h = max > 0 ? U.clamp(it.value / max, 0, 1) * 100 : 0;
      return '<div class="bar-col" title="' + attr((it.label || '') + '：' + (it.display != null ? it.display : it.value)) + '">' +
        (o.showValue ? '<span class="bar-val">' + esc(it.display != null ? it.display : it.value) + '</span>' : '') +
        '<div class="bar-track"><div class="bar-fill" style="height:' + Math.max(2, h) + '%;' + (it.color ? 'background:' + it.color : '') + '"></div></div>' +
        '<span class="bar-label">' + esc(it.label) + '</span></div>';
    }).join('') + '</div>';
  };
  ui.hbars = function (items) {
    return '<div class="hbar">' + items.map(function (it) {
      var max = it.max || Math.max.apply(null, items.map(function (x) { return U.num(x.value); }).concat([1]));
      return '<div class="hbar-row"><span class="hbar-label" title="' + attr(it.label) + '">' + esc(it.label) + '</span>' +
        '<span class="hbar-track"><span class="hbar-fill" style="width:' + U.clamp(it.value / max * 100, 0, 100) + '%;' + (it.color ? 'background:' + it.color : '') + '"></span></span>' +
        '<span class="hbar-val">' + esc(it.display != null ? it.display : it.value) + '</span></div>';
    }).join('') + '</div>';
  };
  function smoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length < 3) return 'M' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' L');
    var d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var cp1x = p1[0] + (p2[0] - p0[0]) / 6, cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      var cp2x = p2[0] - (p3[0] - p1[0]) / 6, cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + cp1x.toFixed(1) + ',' + cp1y.toFixed(1) + ' ' + cp2x.toFixed(1) + ',' + cp2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  ui.lineChart = function (values, o) {
    o = o || {};
    var W = o.width || 340, H = o.height || 110;
    var pad = { l: 26, r: 8, t: 12, b: 20 };
    var innerW = W - pad.l - pad.r, innerH = H - pad.t - pad.b;
    var max = o.max != null ? o.max : Math.max.apply(null, values.concat([1]));
    var min = o.min != null ? o.min : Math.min.apply(null, values.concat([0]));
    if (max === min) max = min + 1;
    var pts = values.map(function (v, i) {
      var x = pad.l + (values.length <= 1 ? innerW / 2 : i / (values.length - 1) * innerW);
      var y = pad.t + innerH - ((v - min) / (max - min)) * innerH;
      return [x, y];
    });
    var gid = 'line' + (++gCounter), aid = 'area' + gCounter;
    var path = smoothPath(pts);
    var area = path + ' L' + (pts.length ? pts[pts.length - 1][0] : innerW + pad.l) + ',' + (H - pad.b) + ' L' + (pts.length ? pts[0][0] : pad.l) + ',' + (H - pad.b) + ' Z';
    var grid = '';
    for (var g = 0; g <= 2; g++) {
      var gy = pad.t + innerH * g / 2;
      grid += '<line class="grid-line" x1="' + pad.l + '" y1="' + gy + '" x2="' + (W - pad.r) + '" y2="' + gy + '"/>';
      grid += '<text class="axis-label" x="2" y="' + (gy + 3) + '">' + (max - (max - min) * g / 2).toFixed(max - min < 5 ? 1 : 0) + '</text>';
    }
    var xlabels = '';
    (o.labels || []).forEach(function (lb, i) {
      if (o.labelEvery && i % o.labelEvery !== 0 && i !== values.length - 1) return;
      if (!o.labels || values.length < 2) return;
      var x = pad.l + i / (values.length - 1) * innerW;
      xlabels += '<text class="axis-label" x="' + x + '" y="' + (H - 5) + '" text-anchor="middle">' + esc(lb) + '</text>';
    });
    var dots = pts.map(function (p, i) {
      if (o.dots === false) return '';
      if (values.length > 24 && i % Math.ceil(values.length / 24) !== 0) return '';
      return '<circle class="pt" cx="' + p[0] + '" cy="' + p[1] + '" r="2.6"><title>' + ((o.labels && o.labels[i]) || '') + '：' + values[i] + '</title></circle>';
    }).join('');
    return '<svg class="linechart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9B7FD0"/><stop offset="100%" stop-color="#EADFF9"/></linearGradient>' +
      '<linearGradient id="' + aid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#B7A0E0" stop-opacity=".28"/><stop offset="100%" stop-color="#B7A0E0" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path class="area" d="' + area + '" fill="url(#' + aid + ')"/><path class="series-line" d="' + path + '" stroke="url(#' + gid + ')"/>' + dots + xlabels + '</svg>';
  };
  ui.heatmap = function (map, o) {
    o = o || {};
    var weeks = o.weeks || 16;
    var today = U.toDate(o.end || new Date());
    var end = U.startOfWeek(today, 1);
    var start = U.addDays(end, -(weeks - 1) * 7);
    var levels = o.levels || [1, 2, 3, 4];
    var maxVal = Math.max.apply(null, Object.keys(map).map(function (k) { return U.num(map[k]); }).concat([1]));
    var cells = [];
    for (var i = 0; i < weeks * 7; i++) {
      var d = U.addDays(start, i);
      var key = U.dayKey(d);
      var v = U.num(map[key]);
      var lv = 0;
      if (v > 0) {
        lv = 1;
        levels.forEach(function (th, idx) { if (v >= th) lv = idx + 1; });
        lv = U.clamp(lv, 1, 4);
      }
      cells.push('<span class="heat-cell" data-lv="' + lv + '" title="' + key + '：' + (v || '无记录') + '" style="' + (d > today ? 'opacity:.35' : '') + '"></span>');
    }
    return '<div class="heat" style="grid-template-rows:repeat(7,1fr)">' + cells.join('') + '</div>' +
      '<div class="heat-legend">少 <span class="heat-cell" data-lv="0"></span><span class="heat-cell" data-lv="1"></span><span class="heat-cell" data-lv="2"></span><span class="heat-cell" data-lv="3"></span><span class="heat-cell" data-lv="4"></span> 多</div>';
  };

  /* 照片选择：返回 Promise<File> */
  ui.pickImage = function (opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      if (opts.capture) input.setAttribute('capture', opts.capture);
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        setTimeout(function () { if (input.parentNode) input.parentNode.removeChild(input); }, 100);
        resolve(file || null);
      });
      input.click();
    });
  };
  ui.addPhotoButton = function (label, onClick) {
    return '<button type="button" class="photo-add" data-photo-add>' + (label || '<span class="plus">＋</span>添加照片') + '</button>';
  };

  /* 通用确认删除 */
  ui.deleteConfirm = function (name, onConfirm) {
    ui.confirm({
      title: '删除确认',
      text: '要删除「' + (name || '这一条') + '」吗？删除后无法恢复。',
      confirmText: '删除',
      danger: true
    }).then(function (ok) { if (ok) onConfirm(); });
  };

  ui.todayLabel = function () {
    var t = new Date();
    return U.fmtMD(t) + ' ' + U.weekdayCN(t);
  };
})(typeof window !== 'undefined' ? window : globalThis);

