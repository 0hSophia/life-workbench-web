/* ==========================================================================
   心妍的工作台 · 形象（穿搭 / 妆容 / 护肤 / 彩妆收纳）
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var tab = 'outfits';
  function esc(s) { return ui.esc(s); }
  function life() { return global.ZWB_LIFE || null; }

  function tabsBar() {
    return ui.tabs([
      { id: 'outfits', label: '穿搭记录', count: (ZW.state.outfits || []).length },
      { id: 'inspo', label: '搭配灵感', emoji: '🎨' },
      { id: 'makeup', label: '妆容路线', emoji: '💄' },
      { id: 'care', label: '彩妆与护肤', emoji: '🧴' }
    ], tab, function (id) { tab = id; ZW.rerender({ keepScroll: true }); });
  }

  function statsRow() {
    var mp = eng.makeupPlanInfo();
    var products = ZW.state.makeupProducts || [];
    var nextCare = (ZW.state.skincare || []).filter(function (s) { return s.cycleDays; }).map(function (s) {
      return { s: s, due: U.addDaysKey(s.date, U.num(s.cycleDays)), days: U.daysUntil(U.addDaysKey(s.date, U.num(s.cycleDays))) };
    }).sort(function (a, b) { return a.days - b.days; })[0];
    return ui.stats([
      { label: '穿搭记录', value: (ZW.state.outfits || []).length, unit: '套', icon: '👗', tone: 'brand', hint: '拍照留档更有参考价值' },
      { label: '彩妆护肤', value: products.length, unit: '件', icon: '💄', tone: 'rose', hint: (ZW.state.makeupTutorials || []).length + ' 个教程收藏' },
      { label: '化妆计划', value: mp.unlocked ? (mp.active ? '已启动' : '可启动') : '待解锁', icon: '🎀', tone: 'gold', hint: mp.unlocked ? '考后第 1 周开始' : mp.label },
      { label: '下次护理', value: nextCare ? (nextCare.days <= 0 ? '该做了' : nextCare.days + ' 天') : '—', icon: '✨', tone: 'mint', hint: nextCare ? nextCare.s.type : '记录后可提醒' }
    ]);
  }

  /* ---------------------------- 穿搭 ---------------------------- */
  function outfitCard(o) {
    var photos = (ZW.state.photos || []).filter(function (p) { return p.module === 'outfit' && p.linkedId === o.id; });
    return '<div class="outfit-card"><div class="outfit-cover">' + (photos.length ? '<img data-photo="' + photos[0].id + '" alt="' + esc(o.scene || '穿搭') + '">' : '👗') + '</div>' +
      '<div class="outfit-body"><div class="outfit-name">' + esc(o.date ? U.fmtMD(o.date) : '') + ' · ' + esc(o.scene || '日常') + ' <span class="stars">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="s' + (i <= (o.rating || 0) ? ' on' : '') + '">★</span>'; }).join('') + '</span></div>' +
      '<div class="outfit-items">' + [o.top, o.bottom, o.shoes, o.acc].filter(Boolean).map(esc).join(' / ') + '</div>' +
      (o.tip ? '<div class="hint mt-4">' + esc(o.tip) + '</div>' : '') +
      '<div class="row gap-4 mt-8"><button class="icon-btn" data-add-outfit-photo="' + o.id + '" title="加照片">📷</button><button class="icon-btn" data-edit-outfit="' + o.id + '">✎</button><button class="icon-btn danger" data-del-outfit="' + o.id + '">✕</button></div></div></div>';
  }
  function outfitsTab() {
    var list = (ZW.state.outfits || []).slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    return '<div class="toolbar mb-8"><button class="btn btn-primary" data-add-outfit>＋ 记一套今天的穿搭</button><button class="btn btn-soft" data-suggest-outfit>✨ 帮我配一套</button><div class="spacer"></div><span class="hint">记录是为了找到「我穿什么好看」的规律</span></div>' +
      (list.length ? '<div class="grid grid-3">' + list.map(outfitCard).join('') + '</div>' : ui.empty({ icon: '👗', title: '还没有穿搭记录', text: '今天出门前拍一张，记下上衣、下装、鞋子，过一段时间就能看出自己适合什么。', action: '<button class="btn btn-primary" data-add-outfit>记录第一套</button>' }));
  }

  function suggestOutfit() {
    var body = '<div class="form-grid">' +
      '<div class="field"><label>今天去干嘛</label><select class="select" id="so-scene"><option>上课</option><option>图书馆</option><option>实习</option><option>约会</option><option>和朋友吃饭</option><option>拍照</option><option>运动</option></select></div>' +
      '<div class="field"><label>想要的感觉</label><select class="select" id="so-style"><option>干净简单</option><option>温柔一点</option><option>酷一点</option><option>显瘦显高</option><option>舒服为主</option></select></div>' +
      '<div class="field"><label>今天温度</label><select class="select" id="so-temp"><option>很热（28℃+）</option><option>舒服（20–28℃）</option><option>有点凉（15–20℃）</option><option>冷（15℃以下）</option></select></div>' +
      '<div class="field"><label>现有单品（可不填）</label><input class="input" id="so-items" placeholder="例：白衬衫、牛仔裤、帆布鞋"></div></div>' +
      '<div class="hint mt-8">会根据你的围度数据和灵感库给建议，不满意可以换几次。</div>';
    var m = ui.modal({
      title: '今天穿什么', sub: '回答三个小问题就够',
      body: body, wide: true,
      footer: [{ label: '取消', kind: 'btn-ghost' }, {
        label: '生成搭配建议', kind: 'btn-primary', onClick: function (close) {
          var scene = m.modal.querySelector('#so-scene').value;
          var styleWant = m.modal.querySelector('#so-style').value;
          var temp = m.modal.querySelector('#so-temp').value;
          var items = m.modal.querySelector('#so-items').value.trim();
          close();
          showSuggestion(scene, styleWant, temp, items);
        }
      }]
    });
  }

  function showSuggestion(scene, styleWant, temp, items) {
    var l = life();
    var style = l && l.style;
      var metrics = (ZW.state.metrics || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var latest = metrics[metrics.length - 1];
      var shape = '直筒型';
      if (latest && latest.waist && latest.hip) {
        var ratio = U.num(latest.waist) / U.num(latest.hip);
        shape = ratio < 0.72 ? '梨形' : ratio <= 0.8 ? '沙漏型' : '直筒型';
      }
      var formulas = (style && style.formulas) || [];
      var formula = formulas.filter(function (f) { return (f.scene || '').indexOf(scene) >= 0; })[0] || formulas[Math.floor(Math.random() * formulas.length)];
      var colorRule = (style && style.colorRules && style.colorRules[Math.floor(Math.random() * style.colorRules.length)]) || null;
      var shapeAdvice = (style && style.bodyShapes || []).filter(function (s) { return (s.shape || '').indexOf(shape.replace('型', '')) >= 0; })[0];
      var tips = [];
      if (formula) tips.push('公式：' + formula.name + ' —— ' + (formula.items || []).join('；') + '。');
      if (formula && formula.colors) tips.push('配色：' + formula.colors + '。');
      if (colorRule) tips.push('配色小规则：' + colorRule.title + '，' + colorRule.detail);
      if (shapeAdvice) tips.push('你的身形偏『' + shape + '』：' + (shapeAdvice.advice || []).join('；') + '。');
      if (temp.indexOf('很热') === 0) tips.push('温度：选轻薄棉麻、短袖或吊带外搭薄衬衫，颜色尽量浅。');
      else if (temp.indexOf('舒服') === 0) tips.push('温度：短袖 + 薄外套，下装可选中长裙或直筒裤，最不容易出错。');
      else if (temp.indexOf('有点凉') === 0) tips.push('温度：叠穿一件针织或卫衣，外面加薄外套，方便早晚穿脱。');
      else tips.push('温度：大衣/羽绒 + 内搭，注意脚踝和脖子保暖，显高就选同色系内搭。');
      if (styleWant.indexOf('显瘦') >= 0) tips.push('显瘦显高：上短下长、同色系延伸、把腰线露出来；避免又宽又长的上下装同时出现。');
      if (styleWant.indexOf('温柔') >= 0) tips.push('温柔感：降低饱和度，选奶白/灰粉/雾霾蓝，配一点金属小配饰。');
      if (styleWant.indexOf('酷') >= 0) tips.push('酷一点：深色 + 直线条，配马丁靴或运动鞋，配饰不要超过两件。');
      if (items) tips.push('你提到的单品：' + items + '。优先用它们，不合季节的再换同色替代。');
      var result = '<div class="stack sm">' + tips.map(function (t) { return '<div class="notice"><span class="n-ico">✦</span><div>' + esc(t) + '</div></div>'; }).join('') + '</div>' +
        '<div class="hint mt-12">建议是规则 + 灵感库生成的参考，最终以你自己穿上舒服为准。</div>';
      var resultModal = ui.modal({
        title: '今天的搭配建议', sub: scene + ' · ' + styleWant + ' · ' + shape,
        body: result, wide: true,
        footer: [
          { label: '换一套', kind: 'btn-soft', onClick: function (close) { close(); suggestOutfit(); } },
          {
            label: '存为今天的穿搭', kind: 'btn-primary', onClick: function (close) {
        ZW.state.outfits.unshift({
          id: U.uid('outfit'), date: U.todayKey(), scene: scene,
          top: formula && formula.items ? formula.items[0] : '', bottom: formula && formula.items ? formula.items[1] : '',
          shoes: formula && formula.items ? (formula.items[2] || '') : '', acc: '',
          style: styleWant, rating: 0, tip: tips.join(' ')
        });
        ZW.save(true);
        close();
        ui.toast('存好了，穿上后记得拍张照', { type: 'success' });
        ZW.rerender({ keepScroll: true });
          }
        }]
      });
      return resultModal;
  }

  /* ---------------------------- 灵感 ---------------------------- */
  function inspoTab() {
    var l = life(), style = l && l.style;
    if (!style) return ui.empty({ icon: '🎨', title: '灵感库还没加载', text: '刷新一下页面试试。' });
    var formulas = (style.formulas || []).map(function (f) {
      return '<div class="look-card"><div class="look-name">' + esc(f.name) + ' <span class="tag rose">' + esc(f.scene || '') + '</span></div><div class="look-steps">' + esc((f.items || []).join(' / ')) + '<br><span class="muted">' + esc(f.colors || '') + '</span><br>' + esc(f.tips || '') + '</div></div>';
    }).join('');
    var colors = (style.colorRules || []).map(function (c) { return '<div class="look-card"><div class="look-name">' + esc(c.title) + '</div><div class="look-steps">' + esc(c.detail) + '</div></div>'; }).join('');
    var shapes = (style.bodyShapes || []).map(function (s) { return '<div class="look-card"><div class="look-name">' + esc(s.shape) + '</div><div class="look-steps">' + esc(s.why || '') + '<br>' + (s.advice || []).map(esc).join('；') + '</div></div>'; }).join('');
    var capsule = (style.capsule || []).map(function (c) { return '<div class="look-card"><div class="look-name">' + esc(c.category) + '</div><div class="look-steps">' + esc((c.items || []).join('、')) + '<br><span class="muted">' + esc(c.why || '') + '</span></div></div>'; }).join('');
    return '<div class="grid grid-2">' +
      ui.card({ title: '搭配公式', emoji: '🧩', sub: '照着穿就不会错', body: formulas || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '配色规则', emoji: '🎨', sub: '衣服的颜色比款式更影响气质', body: colors || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '按身形穿', emoji: '📐', sub: '先接纳，再扬长避短', body: shapes || '<div class="empty-inline">暂无</div>' }) +
      ui.card({ title: '胶囊衣橱', emoji: '🧺', sub: '学生党精简版', body: capsule || '<div class="empty-inline">暂无</div>' }) +
      '</div>';
  }

  /* ---------------------------- 妆容 ---------------------------- */
  function makeupTab() {
    var l = life(), mk = l && l.makeup;
    var mp = eng.makeupPlanInfo();
    var tutorials = (ZW.state.makeupTutorials || []).map(function (t) {
      var icon = t.type === '图文' ? '📝' : '🎬';
      return '<div class="list-item"><label class="ck"><input type="checkbox" data-tutorial="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="ck-box"></span></label>' +
        '<div class="li-main"><div class="li-title">' + icon + ' ' + (t.url ? '<a href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.title) + '</a>' : esc(t.title)) + '</div>' +
        '<div class="li-sub">' + esc(t.blogger || '') + (t.type ? ' · ' + esc(t.type) : '') + (t.note ? ' · ' + esc(t.note) : '') + '</div></div>' +
        '<button class="icon-btn danger" data-del-tutorial="' + t.id + '">✕</button></div>';
    }).join('');
    var stages = ((mk && mk.zeroBasedRoadmap) || []).map(function (st) {
      return '<div class="makeup-stage"><div class="stage-dot">' + st.stage + '</div><div class="stage-main">' +
        '<div class="stage-title">' + esc(st.title) + ' <span class="tag gold">' + esc(st.weeks) + '</span></div>' +
        '<div class="stage-goal">' + esc(st.goal) + '</div>' +
        '<div class="look-steps mt-4">' + (st.steps || []).map(function (s) { return '· ' + esc(s); }).join('<br>') + '</div>' +
        (st.need && st.need.length ? '<div class="row wrap gap-6 mt-8">' + st.need.map(function (n) { return '<span class="tag">' + esc(n.item) + (n.budget ? ' · ' + esc(n.budget) : '') + '</span>'; }).join('') + '</div>' : '') +
        (st.resources && st.resources.length ? '<div class="row wrap gap-6 mt-8">' + st.resources.map(function (r) { return r.url ? '<a class="resource-link" href="' + esc(r.url) + '" target="_blank" rel="noopener">▶ ' + esc(r.label) + '</a>' : '<span class="tag grey">' + esc(r.label) + '</span>'; }).join('') + '</div>' : '') +
        '</div></div>';
    }).join('');
    var looks = ((mk && mk.looks) || []).map(function (lk) {
      return '<div class="look-card"><div class="look-name">' + esc(lk.name) + ' <span class="tag rose">' + esc(lk.scene) + '</span></div><div class="look-steps">' + (lk.steps || []).map(function (s) { return '· ' + esc(s); }).join('<br>') + (lk.tips ? '<br><span class="muted">' + esc(lk.tips) + '</span>' : '') + '</div></div>';
    }).join('');
    var pitfalls = ((mk && mk.pitfalls) || []).map(function (p) { return '<div class="look-card"><div class="look-name">⚠ ' + esc(p.title) + '</div><div class="look-steps">' + esc(p.detail) + '</div></div>'; }).join('');
    return '<div class="grid grid-2">' +
      '<div class="stack">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💄 考后化妆计划</div><div class="card-sub">' + (mp.unlocked ? '已解锁，可以开始练了' : '期末月先不学，考完再开始，不占用复习时间') + '</div></div>' +
      '<button class="btn btn-sm ' + (mp.active ? 'btn-soft' : 'btn-primary') + '" data-toggle-makeup>' + (mp.active ? '暂停计划' : (mp.unlocked ? '启动计划' : '到时提醒我')) + '</button></div>' +
      '<div class="card-body">' +
      '<div class="locked-box"><span>🔒</span><div><b>' + esc(mp.label) + '</b>（' + U.fmtMD(mp.startDate) + ' 开始）<br>' +
      '路线按「考后第 1–2 周起步」设计：先学底妆和眉毛，再练完整日常妆。产品清单标注了必需/非必需，学生预算也不会踩坑。</div></div>' +
      (mp.unlocked && mp.active ? '<div class="notice mint"><span class="n-ico">✔</span><div>计划已启动。跟着阶段走，忘了就打开这页看一眼，不用焦虑。</div></div>' : '') +
      '<div class="makeup-stage-wrap mt-8">' + stages + '</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🎬 教程收藏</div><div class="card-sub">现在只收藏，考后再练</div></div><button class="btn btn-sm btn-primary" data-add-tutorial>＋ 收藏</button></div>' +
      '<div class="card-body">' + (tutorials || '<div class="empty-inline">看到好的妆容视频先收藏到这里。</div>') + '</div></section>' +
      '</div>' +
      '<div class="stack">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">🎭 场景妆容</div><div class="card-sub">按场合选，不用全学</div></div></div><div class="card-body stack sm">' + (looks || '<div class="empty-inline">暂无</div>') + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">⚠ 新手别踩</div></div></div><div class="card-body stack sm">' + (pitfalls || '<div class="empty-inline">暂无</div>') + '</div></section>' +
      '</div></div>';
  }

  /* ---------------------------- 彩妆与护肤 ---------------------------- */
  function careTab() {
    var products = (ZW.state.makeupProducts || []);
    var productRows = products.map(function (p) {
      var remain = U.num(p.remain, 100);
      var expire = p.openedAt && p.expireMonths ? U.addDaysKey(p.openedAt, Math.round(U.num(p.expireMonths) * 30.4)) : '';
      var expireDays = expire ? U.daysUntil(expire) : null;
      var expired = expireDays != null && expireDays < 0;
      return '<div class="product-row"><div class="item-ico">' + (p.category === '护肤' ? '🧴' : p.category === '唇妆' ? '💋' : p.category === '眼妆' ? '👁' : '✨') + '</div>' +
        '<div class="item-main"><div class="item-name">' + esc(p.name) + '</div><div class="item-sub">' + esc(p.category || '') + (expire ? ' · ' + (expired ? '已过期' : '还能用 ' + expireDays + ' 天') : '') + '</div>' +
        '<div class="remain-bar"><i style="width:' + remain + '%"></i></div></div>' +
        '<div class="item-side">' + remain + '%<br><button class="btn btn-sm btn-ghost" data-use-product="' + p.id + '">−10%</button><button class="icon-btn danger" data-del-product="' + p.id + '">✕</button></div></div>';
    }).join('');
    var skincare = (ZW.state.skincare || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var careRows = skincare.map(function (s) {
      var due = s.cycleDays ? U.addDaysKey(s.date, U.num(s.cycleDays)) : '';
      var days = due ? U.daysUntil(due) : null;
      var status = days == null ? '一次性' : days < 0 ? '该做了' : days + ' 天后';
      return '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(s.type) + '</div><div class="li-sub">' + U.fmtMD(s.date) + (s.cycleDays ? ' · 每 ' + s.cycleDays + ' 天 · ' + status : '') + (s.note ? ' · ' + esc(s.note) : '') + '</div></div>' +
        '<button class="icon-btn danger" data-del-care="' + s.id + '">✕</button></div>';
    }).join('');
    var l = life();
    var checklist = (l && l.makeup && l.makeup.productChecklist) || [];
    return '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">💄 彩妆收纳</div><div class="card-sub">知道有什么，才不会重复买</div></div><button class="btn btn-sm btn-primary" data-add-product>＋ 加一件</button></div>' +
      '<div class="card-body">' + (productRows || '<div class="empty-inline">还没有登记。慢慢来，先把已有的列出来。</div>') +
      (checklist.length ? '<div class="card-sub mt-16">入门清单（不必一次买齐）</div><div class="row wrap gap-6 mt-8">' + checklist.map(function (c) { return '<span class="tag" title="' + esc(c.why) + '">' + esc(c.category) + '</span>'; }).join('') + '</div>' : '') +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">✨ 护肤护理</div><div class="card-sub">面膜、清洁、医美、身体护理</div></div><button class="btn btn-sm btn-primary" data-add-care>＋ 记一次</button></div>' +
      '<div class="card-body">' + (careRows || '<div class="empty-inline">记录第一次护理后，下次的时间会自动算好提醒。</div>') + '</div></section></div>';
  }

  function render(el) {
    el.innerHTML = '<div class="page">' + ui.pageHead({
      icon: '🎀', title: '形象', desc: '穿搭、妆容、护肤——先记录，再找到属于自己的规律。期末月不出新任务，考后再启动化妆练习。',
      actions: '<button class="btn btn-sm btn-soft" data-add-outfit>＋ 穿搭</button><button class="btn btn-sm btn-primary" data-suggest-outfit>✨ 帮我配一套</button>'
    }) + statsRow() + tabsBar() +
      (tab === 'outfits' ? outfitsTab() : tab === 'inspo' ? inspoTab() : tab === 'makeup' ? makeupTab() : careTab()) + '</div>';
    bind(el);
    ZW.hydratePhotos(el);
  }

  function bind(el) {
    ui.on(el, '[data-add-outfit]', 'click', function () {
      ui.formModal({
        title: '记录今天的穿搭',
        fields: [
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'scene', label: '场合', type: 'select', options: ['上课', '图书馆', '实习', '约会', '和朋友吃饭', '拍照', '运动', '宅家'], defaultValue: '上课' },
          { key: 'top', label: '上衣', placeholder: '例：白衬衫' },
          { key: 'bottom', label: '下装', placeholder: '例：直筒牛仔裤' },
          { key: 'shoes', label: '鞋子', placeholder: '例：帆布鞋' },
          { key: 'acc', label: '配饰', placeholder: '例：细项链' },
          { key: 'rating', label: '穿得舒服/好看吗', type: 'range', min: 1, max: 5, step: 1, defaultValue: 4 },
          { key: 'tip', label: '今天学到什么', type: 'textarea', rows: 2, placeholder: '例：上短下长真的显高' }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.outfits.unshift(Object.assign({ id: U.uid('outfit') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-add-outfit-photo]', 'click', function (ev, t) {
      var id = t.dataset.addOutfitPhoto;
      ui.pickImage().then(function (file) {
        if (!file) return;
        ZW.photos.add(file, { module: 'outfit', date: U.todayKey(), linkedId: id, caption: '穿搭留档' }).then(function () {
          ui.toast('照片已存到本机', { type: 'success' });
          ZW.rerender({ keepScroll: true });
        }).catch(function (e) { ui.toast(e.message || '照片保存失败', { type: 'warn' }); });
      });
    });
    ui.on(el, '[data-edit-outfit]', 'click', function (ev, t) {
      var o = (ZW.state.outfits || []).filter(function (x) { return x.id === t.dataset.editOutfit; })[0];
      if (!o) return;
      ui.formModal({
        title: '编辑穿搭', values: o,
        fields: [{ key: 'scene', label: '场合', type: 'select', options: ['上课', '图书馆', '实习', '约会', '和朋友吃饭', '拍照', '运动', '宅家'] }, { key: 'top', label: '上衣' }, { key: 'bottom', label: '下装' }, { key: 'shoes', label: '鞋子' }, { key: 'acc', label: '配饰' }, { key: 'tip', label: '备注', type: 'textarea', rows: 2 }, { key: 'rating', label: '评分', type: 'range', min: 1, max: 5 }],
        onSubmit: function (v) { Object.assign(o, v); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-outfit]', 'click', function (ev, t) {
      var id = t.dataset.delOutfit;
      ui.deleteConfirm('这套穿搭记录', function () {
        ZW.state.outfits = ZW.state.outfits.filter(function (x) { return x.id !== id; });
        ZW.save(true); ZW.rerender({ keepScroll: true });
      });
    });
    ui.on(el, '[data-suggest-outfit]', 'click', suggestOutfit);
    ui.on(el, '[data-toggle-makeup]', 'click', function () {
      var mp = eng.makeupPlanInfo();
      if (!mp.unlocked) {
        ZW.state.makeupPlan = { active: false, startDate: mp.startDate };
        ZW.save(true);
        ui.toast('到了 ' + U.fmtMD(mp.startDate) + ' 考试结束，工作台会提醒你启动', { type: 'info', duration: 3600 });
      } else {
        ZW.state.makeupPlan = { active: !mp.active, startDate: mp.startDate };
        ZW.save(true);
        ui.toast(mp.active ? '已暂停计划' : '化妆计划启动，先从底妆开始', { type: 'success' });
      }
      ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-tutorial]', 'click', function () {
      ui.formModal({
        title: '收藏化妆教程',
        fields: [
          { key: 'title', label: '标题', required: true, placeholder: '例：方圆脸日常妆' },
          { key: 'blogger', label: '博主 / 作者', placeholder: '可不填' },
          { key: 'url', label: '链接', placeholder: 'https://…' },
          { key: 'type', label: '类型', type: 'select', options: ['视频', '图文'], defaultValue: '视频' },
          { key: 'note', label: '备注', placeholder: '为什么想学这个' }
        ],
        submitText: '收藏',
        onSubmit: function (v) { ZW.state.makeupTutorials.unshift(Object.assign({ id: U.uid('tut'), done: false }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-tutorial]', 'change', function (ev, t) {
      var x = (ZW.state.makeupTutorials || []).filter(function (i) { return i.id === t.dataset.tutorial; })[0];
      if (!x) return;
      x.done = t.checked; ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-tutorial]', 'click', function (ev, t) {
      var id = t.dataset.delTutorial;
      ZW.state.makeupTutorials = ZW.state.makeupTutorials.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-product]', 'click', function () {
      ui.formModal({
        title: '登记彩妆 / 护肤品',
        fields: [
          { key: 'name', label: '产品名', required: true, placeholder: '例：XX 遮瑕' },
          { key: 'category', label: '类别', type: 'select', options: ['底妆', '眼妆', '唇妆', '护肤', '工具', '其他'], defaultValue: '底妆' },
          { key: 'remain', label: '余量', type: 'range', min: 0, max: 100, defaultValue: 100 },
          { key: 'openedAt', label: '开封日期', type: 'date', defaultValue: U.todayKey() },
          { key: 'expireMonths', label: '开封后可用月数', type: 'number', min: 1, max: 60, defaultValue: 12 }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.makeupProducts.unshift(Object.assign({ id: U.uid('prod') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-use-product]', 'click', function (ev, t) {
      var p = (ZW.state.makeupProducts || []).filter(function (x) { return x.id === t.dataset.useProduct; })[0];
      if (!p) return;
      p.remain = U.clamp(U.num(p.remain, 100) - 10, 0, 100);
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-del-product]', 'click', function (ev, t) {
      var id = t.dataset.delProduct;
      ZW.state.makeupProducts = ZW.state.makeupProducts.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
    ui.on(el, '[data-add-care]', 'click', function () {
      ui.formModal({
        title: '记录护理',
        fields: [
          { key: 'type', label: '项目', type: 'select', options: ['面膜', '面部清洁', '医美', '身体护理', '头发护理', '其他'], defaultValue: '面膜' },
          { key: 'date', label: '日期', type: 'date', defaultValue: U.todayKey(), required: true },
          { key: 'cycleDays', label: '间隔天数', type: 'number', unit: '天', min: 0, max: 365, defaultValue: 7, tip: '填 0 表示一次性' },
          { key: 'note', label: '备注', type: 'textarea', rows: 2 }
        ],
        submitText: '保存',
        onSubmit: function (v) { ZW.state.skincare.push(Object.assign({ id: U.uid('care') }, v)); ZW.save(true); ZW.rerender({ keepScroll: true }); }
      });
    });
    ui.on(el, '[data-del-care]', 'click', function (ev, t) {
      var id = t.dataset.delCare;
      ZW.state.skincare = ZW.state.skincare.filter(function (x) { return x.id !== id; });
      ZW.save(true); ZW.rerender({ keepScroll: true });
    });
  }

  (ZW.modules = ZW.modules || []).push({
    id: 'style', title: '形象', icon: '🎀', group: '身体与形象', order: 6, render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);
