/* ==========================================================================
   心妍的工作台 · 小助手
   离线理解「加临时任务 / 占时间 / 改强度 / 查安排 / 完成 / 取消」，
   并直接调整今天或近几天的计划。不假装是大模型聊天。
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW, U = ZW.utils, ui = ZW.ui, eng = ZW.engine;
  var assistant = ZW.assistant = {};

  function today() { return U.todayKey(); }
  function fmtDay(key) {
    if (key === today()) return '今天';
    if (key === U.addDaysKey(today(), 1)) return '明天';
    if (key === U.addDaysKey(today(), 2)) return '后天';
    return U.fmtMD(key) + ' ' + U.weekdayCN(key);
  }
  function messages() {
    ZW.state.assistant = ZW.state.assistant || { messages: [] };
    ZW.state.assistant.messages = ZW.state.assistant.messages || [];
    return ZW.state.assistant.messages;
  }
  function push(role, text, actions) {
    var list = messages();
    list.push({ id: U.uid('msg'), role: role, text: text, actions: actions || [], at: new Date().toISOString() });
    if (list.length > 80) list.splice(0, list.length - 80);
    ZW.save();
  }

  /* ---------------------------- 时间解析 ---------------------------- */
  function parseDate(text) {
    var t = text;
    var d = null;
    var rel = t.match(/(\d+)\s*天后/);
    if (rel) d = U.addDaysKey(today(), U.num(rel[1]));
    var cn = t.match(/([一二三四五六七八九十]+)\s*天后/);
    if (cn && !d) { var nums = { '一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12 }; d = U.addDaysKey(today(), nums[cn[1]] || 0); }
    if (/大后天/.test(t)) d = U.addDaysKey(today(), 3);
    else if (/后天/.test(t)) d = U.addDaysKey(today(), 2);
    else if (/明天|明早|明晚/.test(t)) d = U.addDaysKey(today(), 1);
    else if (/今天|今晚|今日/.test(t)) d = today();
    var m = t.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);
    if (m) {
      var now = U.toDate(today());
      var y = now.getFullYear();
      var cand = y + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
      if (U.daysUntil(cand) < -180) cand = (y + 1) + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
      d = cand;
    }
    var w = t.match(/周([一二三四五六日天])/);
    if (w) {
      var map = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0 };
      var target = map[w[1]];
      var cur = U.toDate(today()).getDay();
      var diff = (target - cur + 7) % 7;
      if (diff === 0) diff = 7; /* 说“周三”时，如果就是今天，按下一个周三算 */
      d = U.addDaysKey(today(), diff);
    }
    return d;
  }
  function periodHour(period, h) {
    if (h == null) return null;
    if ((period === '下午' || period === '傍晚' || period === '晚上' || period === '夜里') && h < 12) h += 12;
    if (period === '中午' && h < 11) h += 12;
    if (period === '凌晨' && h === 12) h = 0;
    if (period === '晚上' && h === 12) h = 0;
    return h;
  }
  function parseClock(text) {
    var range = text.match(/(上午|早上|中午|下午|傍晚|晚上|夜里|凌晨)?\s*(\d{1,2})\s*[:：点时]\s*(\d{1,2})?\s*(?:-|到|至|~)\s*(上午|早上|中午|下午|傍晚|晚上|夜里|凌晨)?\s*(\d{1,2})\s*[:：点时]\s*(\d{1,2})?/);
    if (range) {
      var p1 = range[1], h1 = periodHour(p1, U.num(range[2])), m1 = U.num(range[3]);
      var p2 = range[4] || p1, h2 = periodHour(p2, U.num(range[5])), m2 = U.num(range[6]);
      if (h2 < h1 || (h2 === h1 && m2 <= m1)) h2 = h2 < 12 ? h2 + 12 : h2;
      return { start: h1 * 60 + m1, end: h2 * 60 + m2 };
    }
    var single = text.match(/(上午|早上|中午|下午|傍晚|晚上|夜里|凌晨)?\s*(\d{1,2})\s*[:：点时]\s*(\d{1,2})?\s*(半)?/);
    if (single) {
      var p = single[1], h = periodHour(p, U.num(single[2]));
      var min = single[4] ? 30 : U.num(single[3]);
      return { start: h * 60 + min, end: null };
    }
    var loose = text.match(/(上午|早上|中午|下午|傍晚|晚上|夜里|凌晨)\s*(\d{1,2})(?:\s*(半))?/);
    if (loose) {
      var pp = loose[1], hh = periodHour(pp, U.num(loose[2]));
      return { start: hh * 60 + (loose[3] ? 30 : 0), end: null };
    }
    return null;
  }
  function parseDuration(text) {
    var m = text.match(/(\d+(?:\.\d+)?)\s*小时/);
    if (m) return Math.round(U.num(m[1]) * 60);
    if (/一个半小时|一个半钟/.test(text)) return 90;
    if (/半小时|半个小时/.test(text)) return 30;
    m = text.match(/(\d+)\s*分钟/);
    if (m) return U.num(m[1]);
    return 60;
  }
  function moodClock(text) {
    var m = text.match(/(凌晨|早上|上午|中午|下午|傍晚|晚上)?\s*([零一二三四五六七八九十\d]{1,2})\s*点/);
    if (!m) return '';
    var map = { '零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12 };
    var h = /^\d+$/.test(m[2]) ? U.num(m[2]) : (map[m[2]] != null ? map[m[2]] : U.num(m[2]));
    var period = m[1] || '';
    if ((period === '下午' || period === '傍晚' || period === '晚上') && h < 12) h += 12;
    if (period === '中午' && h < 11) h += 12;
    if (!period && h <= 6) h += 12;
    h = h % 24;
    return ('0' + h).slice(-2) + ':00';
  }
  function nowHM() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function cleanTitle(text) {
    return text
      .replace(/大后天|后天|明天|明早|明晚|今天|今晚|今日|周[一二三四五六日天]|\d{1,2}\s*月\s*\d{1,2}\s*[日号]?|\d+\s*天后|[一二三四五六七八九十]+\s*天后/g, '')
      .replace(/(上午|早上|中午|下午|傍晚|晚上|夜里|凌晨)?\s*\d{1,2}\s*[:：点时]\s*\d{0,2}\s*(?:-|到|至|~)?\s*(上午|早上|中午|下午|傍晚|晚上|夜里|凌晨)?\s*\d{0,2}\s*[:：点时]?\s*\d{0,2}\s*半?/g, '')
      .replace(/(\d+(?:\.\d+)?)\s*小时|(\d+)\s*分钟|一个半小时|半小时|半个小时/g, '')
      .replace(/^(帮我|麻烦|请|我想|我要|要|得|有个|有一个|接到|临时|新增|加|安排|排一下|一下|去|参加|开|做|进行|是|在)\s*(一个|一件|个|件)?\s*/g, '')
      .replace(/(的话|吧|啊|呀|呢|哦|了|，|,|。|\.|、)+$/g, '')
      .replace(/^[：:，,\s-]+|[：:，,\s-]+$/g, '')
      .trim();
  }

  function planBlocksFor(dateKey) {
    var p = ZW.state.plans[dateKey];
    return p ? (p.blocks || []) : [];
  }
  function findBlock(keyword) {
    var dates = [today(), U.addDaysKey(today(), 1)];
    for (var i = 0; i < dates.length; i++) {
      var blocks = planBlocksFor(dates[i]).filter(function (b) {
        return b.cat !== 'routine' && b.cat !== 'reward' && b.title.indexOf(keyword) >= 0;
      });
      if (blocks.length) return { dateKey: dates[i], block: blocks[0] };
    }
    return null;
  }
  function replan(dateKey, extra) {
    var opts = Object.assign({ force: true }, extra || {});
    return eng.generatePlan(dateKey, opts);
  }

  /* ---------------------------- 意图处理 ---------------------------- */
  assistant.handle = function (input) {
    var text = String(input || '').trim();
    if (!text) return { text: '你想调整哪天的计划？直接说，例如“明天下午三点面试”。', changed: false };
    if (/^(你好|hi|hello|你是谁|你能做什么|帮助|怎么用)/i.test(text)) {
      return {
        text: '我是工作台里的小助手，只会做计划相关的事（不假装是大模型聊天）：\n· “明天下午3点面试” → 帮你占住时间并重排\n· “今天太累了，轻一点” → 把今天的任务量降下来\n· “后天加一个改PPT，1小时” → 加进待办并重排\n· “看看我后天有什么” → 念给你听\n· “完成复习信号与系统” / “取消下午的运动” → 勾掉或删掉\n说错日期也没关系，我会先记下再让你改。',
        changed: false
      };
    }

    var date = parseDate(text) || today();
    var clock = parseClock(text);
    var duration = parseDuration(text);
    var title = cleanTitle(text);

    // 心情片段
    if (ZW.mood && /(心情|情绪|挫败|失落|难过|委屈|生气|愤怒|焦虑|紧张|崩溃|绝望|被质问|被否定|很累|好烦|开心|满足|期待|被理解)/.test(text)) {
      var moodScore = /(崩溃|绝望|特别难受|非常难过)/.test(text) ? 1
        : /(非常|特别|很).{0,2}(挫败|失落|难过|委屈|生气|愤怒|焦虑|紧张)|被质问|被否定/.test(text) ? 2
        : /(开心|高兴|满足|期待|被理解)/.test(text) ? 4 : /(很好|特别开心|太开心)/.test(text) ? 5 : 2;
      var emotions = [];
      ['挫败','失落','焦虑','愤怒','委屈','无助','疲惫','紧张','平静','开心','满足','期待','被理解','被否定'].forEach(function (x) { if (text.indexOf(x) >= 0) emotions.push(x); });
      if (/被质问|被质疑/.test(text) && emotions.indexOf('被否定') < 0) emotions.push('被否定');
      var scenes = [];
      ['会议','汇报','学习','科研','实习','组会','人际','家庭','恋爱','身体'].forEach(function (x) { if (text.indexOf(x) >= 0) scenes.push(x); });
      try {
        var mm = ZW.mood.add({ date: today(), time: moodClock(text) || nowHM(), mood: moodScore, emotions: emotions, scenes: scenes, reason: text });
        var info = ZW.mood.latest();
        return {
          text: '记到心情片段了：' + mm.time + '，' + ({ 5: '很好', 4: '还可以', 3: '一般', 2: '低落', 1: '很难过' }[moodScore]) + (mm.emotions.length ? '（' + mm.emotions.join('、') + '）' : '') + '。\n已经写进「心情片段」，之后可以回看是什么在消耗你。',
          changed: true, date: today(), actions: [{ label: '看心情片段', act: 'mood' }]
        };
      } catch (e) { return { text: e.message, changed: false }; }
    }

    // 日历 / 重要日子
    var calendarQuery = /(日历|重要日子|纪念日|节日)/.test(text) && /(有什么|哪些|还有|最近|看看|显示)/.test(text);
    if (calendarQuery) {
      var ups = ZW.calendar ? ZW.calendar.upcoming(6) : [];
      if (!ups.length) return { text: '日历里还没有临近的重要日子。你可以说“12月20日答辩”，我帮你记上。', changed: false, actions: [{ label: '打开日历', act: 'calendar' }] };
      return {
        text: '最近的重要日子：\n' + ups.map(function (x) { return '· ' + U.fmtMD(x.date) + ' ' + x.title + '（' + (x.days === 0 ? '今天' : x.days === 1 ? '明天' : '还有 ' + x.days + ' 天') + '）'; }).join('\n'),
        changed: false, actions: [{ label: '打开日历', act: 'calendar' }]
      };
    }
    var calendarIntent = /(重要|纪念日|生日|节日|日历|提醒我|记住|别忘了|答辩|考试|面试|汇报)/.test(text) && !/带伞|天气|下雨/.test(text);
    if (calendarIntent && ZW.calendar) {
      var date = parseDate(text);
      var calTitle = cleanTitle(text)
        .replace(/^提醒我|^记住|^别忘了|^日历里|^日历|^有一个|^有个|^重要的日子|^重要/g, '')
        .replace(/^是/, '').replace(/记一下/g, '').trim();
      if (!calTitle) calTitle = '重要的日子';
      if (!date) {
        var hls = ZW.calendar.upcoming(20).filter(function (x) { return calTitle.indexOf(x.title) >= 0 || x.title.indexOf(calTitle) >= 0; });
        if (hls.length) date = hls[0].date;
      }
      if (!date) {
        return { text: '好，这个日子是哪一天？你可以说“12月20日”，我再记到日历里。', changed: false };
      }
      var ctype = /生日/.test(calTitle) ? '生日' : /纪念日|恋爱/.test(calTitle) ? '纪念日' : /答辩/.test(calTitle) ? '答辩' : /考试|考|期末/.test(calTitle) ? '考试' : /汇报|组会|PPT/i.test(calTitle) ? '汇报' : /出行|回家|机票|高铁/.test(calTitle) ? '出行' : /节|元旦|春节|中秋|端午|圣诞/.test(calTitle) ? '节日' : '其他';
      try {
        var item = ZW.calendar.add({ date: date, title: calTitle, type: ctype, repeatYearly: /生日|纪念日/.test(ctype + calTitle) });
        return {
          text: '记到日历了：' + U.fmtMD(date) + '「' + calTitle + '」，' + (U.daysUntil(date) === 0 ? '就是今天' : U.daysUntil(date) === 1 ? '明天' : '还有 ' + U.daysUntil(date) + ' 天') + '。\n' + ZW.calendar.suggest({ title: calTitle, type: ctype }),
          changed: true, date: date, actions: [{ label: '打开日历', act: 'calendar' }]
        };
      } catch (e) {
        return { text: e.message, changed: false };
      }
    }

    // 查安排
    if (/(看看|查|看一下|安排|计划|还有什么|要做什么|有啥)/.test(text) && !/加|新增|安排进|放|占/.test(text.replace(/安排/g, ''))) {
      var plan = ZW.state.plans[date] || replan(date);
      var tasks = (plan.blocks || []).filter(function (b) { return b.cat !== 'routine' && b.cat !== 'reward'; });
      if (!tasks.length) return { text: fmtDay(date) + '还没有排任务，要我按标准强度生成一份吗？', changed: false };
      return {
        text: fmtDay(date) + '的安排：\n' + tasks.slice(0, 7).map(function (b) { return '· ' + b.start + '–' + b.end + ' ' + b.title + (b.done ? '（已完成）' : ''); }).join('\n') + (tasks.length > 7 ? '\n…还有 ' + (tasks.length - 7) + ' 件' : ''),
        changed: false,
        actions: [{ label: '打开今日计划', act: 'today' }]
      };
    }

    // 完成
    if (/(完成了|做完了|搞定了|勾掉|做完)/.test(text)) {
      var kw = text.replace(/完成了|做完了|搞定了|勾掉|做完|了|吧/g, '').replace(/^(我|已经|把)/, '').trim();
      var found = kw ? findBlock(kw) : null;
      if (found) {
        eng.toggleBlock(found.dateKey, found.block.id);
        return { text: '已把' + fmtDay(found.dateKey) + '的「' + found.block.title + '」勾掉了。', changed: true, date: found.dateKey };
      }
      var todo = (ZW.state.todos || []).filter(function (t) { return !t.done && t.title.indexOf(kw) >= 0; })[0];
      if (todo) { todo.done = true; todo.doneAt = new Date().toISOString(); ZW.save(); return { text: '已把待办「' + todo.title + '」勾掉了。', changed: true }; }
      return { text: '我没找到「' + (kw || '这件事') + '」，可以把任务名说得更完整一点吗？', changed: false };
    }

    // 取消
    if (/(取消|删掉|去掉|不做了)/.test(text)) {
      var kw2 = text.replace(/取消|删掉|去掉|不做了|了|吧/g, '').replace(/^(那个|这个|把)/, '').trim();
      var hit = kw2 ? findBlock(kw2) : null;
      if (hit) {
        var p = ZW.state.plans[hit.dateKey];
        p.blocks = p.blocks.filter(function (b) { return b.id !== hit.block.id; });
        ZW.save();
        return { text: '已从' + fmtDay(hit.dateKey) + '的计划里删掉「' + hit.block.title + '」。', changed: true, date: hit.dateKey };
      }
      var busyHits = (ZW.state.planBusy[date] || []).filter(function (b) { return kw2 && b.title.indexOf(kw2) >= 0; });
      if (busyHits.length) {
        busyHits.forEach(function (b) { eng.removeBusy(date, b.id); });
        replan(date);
        return { text: '已取消' + fmtDay(date) + '的临时占用，计划重新排好了。', changed: true, date: date };
      }
      return { text: '没找到要取消的事，可以把标题说全一点。', changed: false };
    }

    // 强度
    if (/(太累|没精力|轻一点|放松|少排|减量|不想学|状态不好)/.test(text)) {
      replan(date, { intensity: 'light' });
      return { text: '好，' + fmtDay(date) + '按轻量排：总量减少，保留最关键的几件，留了更多缓冲。', changed: true, date: date, actions: [{ label: '查看计划', act: 'today' }] };
    }
    if (/(冲刺|多排|加量|紧张|多学点|冲一下)/.test(text)) {
      replan(date, { intensity: 'sprint' });
      return { text: fmtDay(date) + '已切成冲刺强度，任务量加到约 1.25 倍；如果晚上发现做不完，跟我说“轻一点”。', changed: true, date: date, actions: [{ label: '查看计划', act: 'today' }] };
    }

    // 重新排
    if (/(重排|重新排|重新安排)/.test(text)) {
      replan(date);
      return { text: '已经重新排好' + fmtDay(date) + '的计划，已完成的会保留。', changed: true, date: date, actions: [{ label: '查看计划', act: 'today' }] };
    }

    // 有具体时间的安排：占住时间
    if (clock && (title || /面试|开会|组会|例会|实验|课|报告|交|答辩|讲座|活动|约|体检|取|拿/.test(text))) {
      var start = clock.start;
      var end = clock.end || (start + duration);
      if (!clock.end) duration = Math.max(20, Math.min(duration, 240));
      end = Math.max(end, start + 20);
      if (!/今天|今晚|明天|明早|明晚|后天|周|月/.test(text) && start < new Date().getHours() * 60 + new Date().getMinutes()) {
        date = U.addDaysKey(today(), 1);
      }
      var t = title || '临时安排';
      eng.addBusy(date, { start: eng.minToHM(start), end: eng.minToHM(end), title: t });
      replan(date);
      return {
        text: '已把' + fmtDay(date) + ' ' + eng.minToHM(start) + '–' + eng.minToHM(end) + ' 空出来给「' + t + '」，当天的其他任务已经重新避开。',
        changed: true, date: date, actions: [{ label: '看调整后的计划', act: 'today' }]
      };
    }

    // 加任务（没有具体时间）
    if (title && /(加|新增|有个|有个事|接到|临时|要做|得做|安排|帮我)/.test(text)) {
      var todo2 = {
        id: U.uid('todo'), title: title, cat: /科研|实验|组会|论文|师兄|师姐/.test(text) ? '科研' : /男朋友|约会|朋友|家里/.test(text) ? '恋爱' : '生活',
        priority: 2, done: false, due: date, estMin: Math.max(15, Math.min(duration, 240)), createdAt: new Date().toISOString(), note: '小助手加的'
      };
      ZW.state.todos.unshift(todo2);
      ZW.save();
      if (date === today() || ZW.state.plans[date]) replan(date);
      return { text: '已把「' + title + '」加进' + fmtDay(date) + '的待办，并按新任务重排了计划。如果时间说错了，告诉我正确的日期就行。', changed: true, date: date };
    }

    // 兜底：先记成待办
    ZW.state.todos.unshift({
      id: U.uid('todo'), title: text, cat: '生活', priority: 2, done: false, due: date,
      estMin: duration, createdAt: new Date().toISOString(), note: '小助手兜底记录'
    });
    ZW.save();
    if (date === today() || ZW.state.plans[date]) replan(date);
    return { text: '这句话我没完全归类，先记成了' + fmtDay(date) + '的待办并重排。你可以补一句时间，例如“明天下午3点”。', changed: true, date: date };
  };

  /* ---------------------------- 聊天界面 ---------------------------- */
  var modalEntry = null;
  function ensureWelcome() {
    if (!messages().length) {
      push('assistant', '我是工作台里的小助手。你可以直接告诉我临时任务或状态，我会帮你改今天/近几天的计划。\n例如：“明天下午3点面试”“今天太累了轻一点”“后天加一个改PPT 1小时”。');
    }
  }
  function renderMessages(box) {
    box.innerHTML = messages().map(function (m) {
      return '<div class="assistant-msg ' + (m.role === 'user' ? 'user' : 'bot') + '">' +
        ui.nl2br(m.text) +
        (m.actions && m.actions.length ? '<div class="row wrap gap-4 mt-8">' + m.actions.map(function (a) { return '<button class="chip" data-assistant-act="' + (a.act || '') + '">' + ui.esc(a.label) + '</button>'; }).join('') + '</div>' : '') +
        '</div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }
  function send(text, root) {
    var input = root.querySelector('#assistant-input');
    if (!input || !input.value.trim()) return;
    var value = input.value.trim();
    input.value = '';
    push('user', value);
    var box = root.querySelector('.assistant-messages');
    renderMessages(box);
    var reply;
    try {
      reply = assistant.handle(value);
    } catch (e) {
      console.error(e);
      reply = { text: '我刚刚没处理成功：' + (e.message || '未知错误') + '。可以换一种说法，或者去手动调整计划。', changed: false };
    }
    push('assistant', reply.text, reply.actions);
    renderMessages(box);
    if (reply.changed) {
      setTimeout(function () {
        try { ZW.rerender({ keepScroll: true }); } catch (e) {}
        if (reply.date) ui.toast(fmtDay(reply.date) + '的计划已更新', { type: 'success', duration: 1800 });
      }, 200);
    }
  }
  assistant.open = function () {
    if (modalEntry) return;
    ensureWelcome();
    var root = document.createElement('div');
    root.className = 'assistant-panel';
    root.innerHTML = '<div class="assistant-messages"></div>' +
      '<div class="assistant-quick row wrap gap-4"></div>' +
      '<div class="assistant-input-row"><input class="input" id="assistant-input" placeholder="例：明天下午3点面试 / 今天太累了轻一点" maxlength="120"><button class="btn btn-primary" id="assistant-send">发送</button></div>';
    var box = root.querySelector('.assistant-messages');
    renderMessages(box);
    var quick = ['今天太累了，轻一点', '明天下午3点面试', '后天加一个改PPT，1小时', '看看我明天还有什么'];
    quick.forEach(function (q) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.textContent = q;
      b.addEventListener('click', function () {
        var input = root.querySelector('#assistant-input');
        input.value = q;
        send(q, root);
      });
      root.querySelector('.assistant-quick').appendChild(b);
    });
    root.querySelector('#assistant-send').addEventListener('click', function () { send(null, root); });
    root.querySelector('#assistant-input').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); send(null, root); }
    });
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-assistant-act]');
      if (!b) return;
      var act = b.getAttribute('data-assistant-act');
      if (act === 'today') { if (modalEntry) modalEntry.close(); ZW.navigate('today'); }
      if (act === 'calendar') { if (modalEntry) modalEntry.close(); ZW.navigate('calendar'); }
      if (act === 'mood') { if (modalEntry) modalEntry.close(); ZW.navigate('mood'); }
    });
    modalEntry = ui.modal({
      title: '小助手', sub: '临时任务 / 改今天或近几天的计划，直接说',
      body: root, wide: true, className: 'assistant-modal',
      footer: [
        { label: '清空对话', kind: 'btn-ghost', onClick: function (close) { ZW.state.assistant.messages = []; ZW.save(); close(); setTimeout(assistant.open, 60); } },
        { label: '关闭', kind: 'btn-primary' }
      ],
      onClose: function () { modalEntry = null; }
    });
    setTimeout(function () { root.querySelector('#assistant-input').focus(); }, 80);
  };

  /* 全局悬浮按钮 */
  function injectFab() {
    if (document.getElementById('assistant-fab')) return;
    var btn = document.createElement('button');
    btn.id = 'assistant-fab';
    btn.className = 'assistant-fab';
    btn.type = 'button';
    btn.title = '小助手：加临时任务 / 改计划';
    btn.innerHTML = '<span class="fab-ico">💬</span><span class="fab-label">小助手</span>';
    btn.addEventListener('click', assistant.open);
    document.body.appendChild(btn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectFab);
  else injectFab();
})(typeof window !== 'undefined' ? window : globalThis);
