/* ==========================================================================
   心妍的工作台 · 狗狗档案（狗狗）
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui;
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }
  function pets() { return ZW.state.pets || []; }
  function pet() { return pets()[0]; }
  function lastOf(arr) {
    var a = (arr || []).slice().sort(function (x, y) { return (x.date || '') < (y.date || '') ? 1 : -1; });
    return a[0] || null;
  }
  function nextDue(record, days) {
    if (!record || !record.date) return null;
    return U.addDaysKey(record.date, days);
  }
  function daysTo(key) { return key ? U.daysUntil(key) : null; }

  function statsRow() {
    var p = pet();
    if (!p) return ui.stats([{ label: '宠物档案', value: 0 }]);
    var weight = U.num(p.weight) || (p.weights && p.weights.length ? U.num(p.weights.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(-1)[0].kg) : 0);
    var inDue = nextDue(lastOf(p.dewormIn), 90);
    var vacDue = nextDue(lastOf(p.vaccines), 365);
    return ui.stats([
      { label: p.name + ' 的体重', value: weight || '—', unit: 'kg', icon: '🐕', tone: 'brand', hint: p.breed || '狗狗' },
      { label: '体内驱虫', value: inDue ? (daysTo(inDue) < 0 ? '该做了' : daysTo(inDue) + ' 天') : '—', icon: '💊', tone: 'rose', hint: lastOf(p.dewormIn) ? '上次 ' + U.fmtMD(lastOf(p.dewormIn).date) : '还没记录' },
      { label: '疫苗', value: vacDue ? (daysTo(vacDue) < 0 ? '该补了' : daysTo(vacDue) + ' 天') : '—', icon: '💉', tone: 'mint', hint: lastOf(p.vaccines) ? '上次 ' + U.fmtMD(lastOf(p.vaccines).date) : '还没记录' },
      { label: '她的照片', value: ZW.photos.byModule('pet').length, unit: '张', icon: '📷', tone: 'gold', hint: '妈妈发来的也算' }
    ]);
  }

  function recordRows(arr, icon, empty) {
    if (!arr || !arr.length) return '<div class="hint">' + empty + '</div>';
    return arr.slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; }).map(function (r) {
      return '<div class="pet-record-row"><span>' + icon + '</span><span class="flex-1">' + U.fmtMD(r.date) + (r.product ? ' · ' + esc(r.product) : '') + (r.note ? ' · ' + esc(r.note) : '') + '</span>' +
        '<button class="icon-btn danger" data-del-pet-record="' + r.id + '">✕</button></div>';
    }).join('');
  }

  function hero() {
    var p = pet();
    if (!p) return ui.empty({ icon: '🐕', title: '还没有宠物档案', text: '添加一只毛孩子，记录疫苗、驱虫和体重。', action: '<button class="btn btn-primary" data-add-pet>添加宠物</button>' });
    var weights = (p.weights || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var age = U.ageFromBirthday(p.birthday);
    return '<div class="pet-hero"><div class="pet-avatar">🐕</div><div class="flex-1"><div class="pet-name">' + esc(p.name) + '</div>' +
      '<div class="pet-meta"><span>' + esc(p.breed || '小黑狗') + '</span><span>' + (age != null ? age + ' 岁' : esc(p.ageText || '年龄待填')) + '</span><span>🏠 ' + esc(p.location || '江西老家') + ' · ' + esc(p.caregiver || '妈妈') + '带</span>' + (p.food ? '<span>吃 ' + esc(p.food) + '</span>' : '') + '</div>' +
      '<div class="hint mt-8">' + (weights.length ? '最近体重 ' + weights[weights.length - 1].kg + ' kg' : '还没记体重') + ' · 狗狗在' + esc(p.location || '江西老家') + '，由' + esc(p.caregiver || '妈妈') + '带着；疫苗驱虫到期会提醒你，记得提前转告妈妈。</div></div>' +
      '<div class="row gap-6"><button class="btn btn-sm btn-soft" data-edit-pet>编辑档案</button><button class="btn btn-sm btn-primary" data-add-record="weight">＋ 记体重</button></div></div>';
  }

  function render(el) {
    var p = pet();
    if (!p) {
      el.innerHTML = '<div class="page">' + ui.pageHead({ icon: '🐕', title: '狗狗档案', desc: '疫苗、驱虫、猫粮狗粮、体重，一处记好。' }) + hero() + '</div>';
      bind(el);
      return;
    }
    var l = life(), dog = l && l.dog;
    var weights = (p.weights || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var wValues = weights.map(function (w) { return U.num(w.kg); });
    var wLabels = weights.map(function (w) { return U.fmtShort(w.date); });
    var dueIn = nextDue(lastOf(p.dewormIn), 90);
    var dueOut = nextDue(lastOf(p.dewormOut), 30);
    var dueVac = nextDue(lastOf(p.vaccines), 365);
    var dueFood = nextDue(lastOf(p.foodOpen), 45);
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🐕', title: '狗狗档案', desc: '狗狗在江西老家，由妈妈带，你在深圳上学。这里记她的疫苗驱虫和体重，也收妈妈发来的照片。',
      actions: '<button class="btn btn-sm btn-soft" data-edit-pet>编辑档案</button><button class="btn btn-sm btn-primary" data-add-record="dewormIn">＋ 记驱虫</button>'
    }) + statsRow() + hero() +
      remoteCard() +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">⚖️ 体重记录</div><div class="card-sub">' + (p.ageText || '一岁多') + '的小黑狗，稳定比数字好看重要</div></div><button class="btn btn-sm btn-primary" data-add-record="weight">＋ 记录</button></div>' +
      '<div class="card-body">' + (wValues.length >= 2 ? ui.lineChart(wValues, { labels: wLabels, height: 120, labelEvery: Math.max(1, Math.ceil(wLabels.length / 4)) }) : '<div class="empty-inline">记录两次以上就能看趋势。</div>') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💊 驱虫与疫苗</div><div class="card-sub">到期会出现在今日提醒</div></div></div>' +
      '<div class="card-body">' +
      '<div class="card-sub">体内驱虫 · 建议每 3 个月</div>' + recordRows(p.dewormIn, '💊', '还没有记录') +
      '<button class="btn btn-sm btn-ghost mt-4" data-add-record="dewormIn">＋ 记一次体内</button>' +
      '<div class="card-sub mt-12">体外驱虫 · 建议每月</div>' + recordRows(p.dewormOut, '🧴', '还没有记录') +
      '<button class="btn btn-sm btn-ghost mt-4" data-add-record="dewormOut">＋ 记一次体外</button>' +
      '<div class="card-sub mt-12">疫苗 · 每年加强</div>' + recordRows(p.vaccines, '💉', '还没有记录') +
      '<button class="btn btn-sm btn-ghost mt-4" data-add-record="vaccines">＋ 记一次疫苗</button>' +
      '<div class="card-sub mt-12">狗粮开封 · 建议 45 天内吃完</div>' + recordRows(p.foodOpen, '🍖', '还没有记录') +
      '<button class="btn btn-sm btn-ghost mt-4" data-add-record="foodOpen">＋ 记一袋开封</button>' +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🧠 日常照护</div><div class="card-sub">可以转发给妈妈，她在家更方便照做</div></div></div><div class="card-body">' +
      ((dog && dog.dailyCare) || []).slice(0, 8).map(function (t) { return '<div class="look-card"><div class="look-name">' + esc(t.title) + ' <span class="tag grey">' + esc(t.cycle || '') + '</span></div><div class="look-steps">' + esc(t.detail) + '</div></div>'; }).join('') +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🎓 训练小课堂</div></div></div><div class="card-body">' +
      ((dog && dog.training) || []).map(function (t) { return '<div class="look-card"><div class="look-name">' + esc(t.name) + '</div><div class="look-steps">' + (t.steps || []).map(function (s) { return '· ' + esc(s); }).join('<br>') + '</div></div>'; }).join('') +
      '<div class="card-sub mt-12">健康观察</div>' +
      ((dog && dog.health) || []).slice(0, 5).map(function (t) { return '<div class="look-card"><div class="look-name">' + esc(t.title) + '</div><div class="look-steps">' + esc(t.detail) + (t.redFlag ? '<br><span style="color:var(--danger)">⚠ ' + esc(t.redFlag) + '</span>' : '') + '</div></div>'; }).join('') +
      '</div></section>' +
      '</div></div>';
    bind(el);
  }

  function remoteCard() {
    var p = pet();
    var photos = ZW.photos.byModule('pet');
    return '<section class="card"><div class="card-head"><div><div class="card-title">📱 远程陪伴 · 狗狗在' + esc((p && p.location) || '江西老家') + '</div>' +
      '<div class="card-sub">由' + esc((p && p.caregiver) || '妈妈') + '带，你不在身边，但这些事还能做</div></div>' +
      '<button class="btn btn-sm btn-primary" data-add-pet-photo>＋ 妈妈发来的照片</button></div>' +
      '<div class="card-body"><div class="row wrap gap-6">' +
      ['每周和妈妈视频一次，顺便看看狗狗', '每月让妈妈拍一张照片', '驱虫疫苗提前提醒妈妈', '回家前给她带点零食'].map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('') +
      '</div>' +
      (photos.length ? '<div class="photo-grid mt-12">' + photos.map(function (ph) {
        return '<div class="photo-cell" data-view-pet-photo="' + ph.id + '"><img data-photo="' + ph.id + '" alt="狗狗"><div class="photo-cap">' + U.fmtMD(ph.date) + (ph.caption ? ' · ' + esc(ph.caption) : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="hint mt-12">还没有照片。下次妈妈发狗狗的照片，存一张在这里；想她的时候可以翻。</div>') +
      '</div></section>';
  }

  function addRecord(kind) {
    var p = pet();
    if (!p) return;
    var titles = { weight: '记录体重', dewormIn: '体内驱虫', dewormOut: '体外驱虫', vaccines: '疫苗', foodOpen: '狗粮开封' };
    var fields = [{ key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true }];
    if (kind === 'weight') {
      fields.push({ key: 'kg', label: '体重', type: 'number', unit: 'kg', step: 0.1, min: 0, required: true });
    } else {
      fields.push({ key: 'product', label: '用的什么 / 品牌', placeholder: '可不填' });
      fields.push({ key: 'note', label: '备注', placeholder: '剂量、医院、下次时间等' });
    }
    ui.formModal({
      title: titles[kind] || '记录',
      fields: fields,
      submitText: '保存',
      onSubmit: function (v) {
        if (kind === 'weight') {
          p.weight = v.kg;
          p.weights = p.weights || [];
          p.weights.push({ id: U.uid('pw'), date: v.date, kg: v.kg });
        } else {
          p[kind] = p[kind] || [];
          p[kind].push({ id: U.uid('pr'), date: v.date, product: v.product, note: v.note });
        }
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function petForm() {
    var p = pet() || {};
    ui.formModal({
      title: p.name ? '编辑 ' + p.name + ' 的档案' : '添加宠物',
      values: p,
      fields: [
        { key: 'name', label: '名字', required: true, placeholder: '例：狗狗' },
        { key: 'species', label: '种类', type: 'select', options: ['狗', '猫', '其他'], defaultValue: '狗' },
        { key: 'breed', label: '品种/毛色', placeholder: '例：小黑狗' },
        { key: 'location', label: '现在在哪', placeholder: '例：江西老家' },
        { key: 'caregiver', label: '谁在带', placeholder: '例：妈妈' },
        { key: 'ageText', label: '年龄描述', placeholder: '例：一岁多' },
        { key: 'birthday', label: '生日（知道再填）', type: 'date' },
        { key: 'food', label: '吃什么粮', placeholder: '例：XX 牌成犬粮' },
        { key: 'vet', label: '常去的医院', placeholder: '可不填' },
        { key: 'allergies', label: '过敏/忌口', placeholder: '可不填' },
        { key: 'note', label: '备注', type: 'textarea', rows: 2 }
      ],
      submitText: '保存',
      onSubmit: function (v) {
        var cur = pet();
        if (cur) Object.assign(cur, v);
        else {
          v.id = U.uid('pet');
          v.weights = []; v.dewormIn = []; v.dewormOut = []; v.vaccines = []; v.foodOpen = []; v.litter = []; v.notes = [];
          ZW.state.pets = ZW.state.pets || [];
          ZW.state.pets.push(v);
        }
        ZW.save(true); ZW.rerender({ keepScroll: true });
      }
    });
  }

  function bind(el) {
    ui.on(el, '[data-add-pet-photo]', 'click', function () {
      var p = pet();
      ui.pickImage().then(function (file) {
        if (!file) return;
        ZW.photos.add(file, { module: 'pet', date: U.todayKey(), linkedId: p ? p.id : '', caption: '狗狗近照' }).then(function () {
          ui.toast('照片存好了，想她的时候可以翻', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        }).catch(function (e) { ui.toast(e.message || '照片保存失败', { type: 'warn' }); });
      });
    });
    ui.on(el, '[data-view-pet-photo]', 'click', function (ev, t) {
      ZW.photos.fullURL(t.dataset.viewPetPhoto).then(function (url) {
        if (!url) return;
        ui.modal({ title: '狗狗', body: '<img src="' + url + '" style="width:100%;border-radius:14px" alt="狗狗">', footer: [{ label: '关闭', kind: 'btn-primary' }] });
      });
    });
    ui.on(el, '[data-add-pet]', 'click', petForm);
    ui.on(el, '[data-edit-pet]', 'click', petForm);
    ui.on(el, '[data-add-record]', 'click', function (ev, t) { addRecord(t.dataset.addRecord); });
    ui.on(el, '[data-del-pet-record]', 'click', function (ev, t) {
      var p = pet();
      if (!p) return;
      var id = t.dataset.delPetRecord;
      ['dewormIn', 'dewormOut', 'vaccines', 'foodOpen', 'weights'].forEach(function (k) {
        if (p[k]) p[k] = p[k].filter(function (r) { return r.id !== id; });
      });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'pet', title: '狗狗狗狗', icon: '🐕', group: '关系', order: 14, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
